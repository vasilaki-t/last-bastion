import { describe, expect, it } from 'vitest';
import { appendRun, readHistory, localRanking, HISTORY_LIMIT, type RunEntry } from '../../debug-view/src/history';
const run=(n:number,override:Partial<RunEntry>={}):RunEntry=>({id:'solo-warrior-'+n,hero:'warrior',difficulty:'normal',mode:'solo',chapter:1,wave:10,won:true,level:3,kills:20,at:n,seconds:40,...override});
describe('battle journal and local rating',()=>{
 it('preserves repeated attempts, deduplicates run IDs, retains newest 250',()=>{
   const data=Array.from({length:265},(_,i)=>run(i)).reduce(appendRun,[]);
   expect(data).toHaveLength(HISTORY_LIMIT);
   expect(data[0].at).toBe(264);
   expect(data.at(-1)!.at).toBe(15);
   expect(appendRun(data,data[0])).toBe(data);
   expect(readHistory(JSON.stringify({version:1,runs:data}))).toEqual(data);
 });
 it('ranks one result per hero without mixing co-op, chapters or difficulty',()=>{
   const data=[
    run(1),run(2,{kills:300,won:false}),run(3,{hero:'lera',wave:11,won:false}),
    run(4,{mode:'coop',wave:75}),run(5,{difficulty:'hard',wave:99}),run(6,{chapter:2,wave:66})
   ];
   expect(localRanking(data,{mode:'solo',chapter:1,difficulty:'normal'}).map(x=>x.id)).toEqual([run(3).id,run(1).id]);
 });
 it('ignores broken data without altering records or saves',()=>{
   expect(readHistory('not-json')).toEqual([]);
   expect(readHistory(JSON.stringify({version:1,runs:[{},run(2,{hero:'__proto__'}),run(3)]}))).toEqual([run(3)]);
 });
});

it('keeps a completed contract in an expedition journal without changing legacy history',()=>{
 const row=run(16,{mode:'expedition',chapter:1,wave:10,won:true,contract:{id:'warden',tier:2,completed:true}});
 expect(readHistory(JSON.stringify({version:1,runs:[row]}))).toEqual([row]);
 const invalid=run(17,{mode:'expedition',chapter:1,wave:10,won:false,contract:{id:'warden',tier:1,completed:true}});
 expect(readHistory(JSON.stringify({version:1,runs:[invalid,row]}))).toEqual([row]);
});

it('group expedition contract records are kept in the correct regional ranking and deduplicated',()=>{
 const r:RunEntry={id:'group-contract-one',hero:'mage',mode:'expedition-coop',chapter:5,difficulty:'v2-hard',wave:10,level:24,kills:120,won:true,seconds:90,at:1000,contract:{id:'warden',tier:3,completed:true}};
 const rows=appendRun([],r);expect(rows).toEqual([r]);
 expect(readHistory(JSON.stringify({version:1,runs:rows}))).toEqual([r]);
 expect(localRanking(rows,{mode:'expedition-coop',chapter:5,difficulty:'v2-hard'})).toEqual([r]);
 expect(appendRun(rows,r)).toBe(rows);
});


it('keeps classic co-op rankings by party size and preserves unknown legacy sizes',()=>{
 const two=run(21,{mode:'coop',difficulty:'v4-normal',partySize:2,wave:30});
 const three=run(22,{mode:'coop',difficulty:'v4-normal',partySize:3,wave:40});
 const four=run(23,{mode:'coop',difficulty:'v4-normal',partySize:4,wave:50});
 const legacy=run(24,{mode:'coop',difficulty:'v4-normal',wave:99});
 const endless=run(25,{mode:'coop-endless',difficulty:'v4-normal',partySize:3,wave:100});
 const invalid=run(26,{mode:'solo',partySize:3});
 const rows=readHistory(JSON.stringify({version:1,runs:[two,three,four,legacy,endless,invalid]}));
 expect(rows).toHaveLength(5);
 const q={mode:'coop' as const,chapter:1,difficulty:'v4-normal'};
 expect(localRanking(rows,{...q,partySize:2})).toEqual([two]);
 expect(localRanking(rows,{...q,partySize:3})).toEqual([three]);
 expect(localRanking(rows,{...q,partySize:4})).toEqual([four]);
 expect(localRanking(rows,q)).toEqual([legacy]);
 expect(localRanking(rows,{...q,mode:'coop-endless',partySize:3})).toEqual([endless]);
});
