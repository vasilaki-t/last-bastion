import {expect,it} from 'vitest';
import {COMPANION_RECORD_KEY,companionResult,readCompanionRecords,mergeCompanionRecords,validCompanionRecord,type CompanionRecord} from '../../debug-view/src/companionRecords';
import {newCompanionTraining} from '../../debug-view/src/companionTraining';
import {exportBackup,readBackup,planBackup,applyBackup} from '../../debug-view/src/profileBackup';
const row:CompanionRecord={hero:'warrior',ally:'niva',route:'meadow',difficulty:'normal',won:true,waves:10,wall:70,seconds:120,at:1};
it('records a win ahead of a loss, then waves, wall and time for the same exact pair/map/difficulty',()=>{
 const lost={...row,won:false,waves:9,wall:100,seconds:110,at:2},better={...row,wall:80,seconds:200,at:3};
 expect(mergeCompanionRecords([row],[lost])).toEqual([row]);expect(mergeCompanionRecords([row],[better])).toEqual([better]);
 expect(mergeCompanionRecords([row],[{...row,ally:'archer'}])).toHaveLength(2);
 expect(validCompanionRecord({...row,waves:9})).toBeNull();expect(validCompanionRecord({...row,ally:'warrior'})).toBeNull();
 const g=newCompanionTraining({hero:'warrior',ally:'niva',route:'meadow',difficulty:'normal',seed:1});expect(companionResult(g,1)).toBeNull();
});
it('portable training records merge separately and cannot add any player XP',()=>{
 const make=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}};
 const a=make(),b=make();a.setItem(COMPANION_RECORD_KEY,JSON.stringify({version:1,records:[row]}));
 const backup=readBackup(JSON.stringify(exportBackup(a,1).backup))!,plan=planBackup(b,backup);expect(plan.changes.map(x=>x.key)).toEqual([COMPANION_RECORD_KEY]);expect(applyBackup(b,plan)).toBe('ok');
 expect(readCompanionRecords(b.getItem(COMPANION_RECORD_KEY))).toEqual([row]);expect(planBackup(b,backup).changes).toEqual([]);
});
