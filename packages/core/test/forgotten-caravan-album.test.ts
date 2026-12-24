import fs from 'node:fs';
import {it,expect} from 'vitest';
import {createEastwoodCaravan,type EastwoodAction,type EastwoodBranch,type EastwoodEnding,type EastwoodWin} from '../src/forgottenEastwoodCaravan';
import {flPath,flMove,flDistance,readForgottenLands,FL_WEAPONS,type FlState} from '../src/forgottenLands';
import {FL_ADVENTURE_LEDGER_KEY as key,FL_CARAVAN_MEDALS,parseAdventureLedger,readAdventureLedger,recordCaravanWin,recordStealthWin,type AdventureWrite} from '../src/forgottenAdventureLedger';
function atScout(){const s=readForgottenLands(fs.readFileSync(new URL('./fixtures/natural-green-complete-v1.json',import.meta.url),'utf8'))!;for(const p of flPath(s,s.hero,{x:24,y:20},1))expect(flMove(s,p)).toBe(true);return s;}
function drive(o:FlState,branch:EastwoodBranch,ending:EastwoodEnding,onWin:(w:EastwoodWin)=>void,close=true){
 const run=createEastwoodCaravan(o,onWin)!;let s=run.snapshot();
 for(let i=0;i<1000&&s.status==='playing';i++){let action:EastwoodAction|undefined;
 if(s.phase==='choice'&&s.ready)action={kind:'branch',branch};
 else if(s.phase==='finalChoice'&&s.ready)action={kind:'finish',ending};
 else if(s.ready&&s.clearance&&['oreWinch','wood','cache','lever'].includes(s.phase))action={kind:'interact'};
 else if(s.hp<s.maxHp*.4&&s.pots)action={kind:'potion'};
 else if(s.actors.some(m=>flDistance(m.p,s.hero)<=3)&&s.abilityUnlocked&&!s.abilityCd)action={kind:'ability'};
 else if(s.moveReady){const m=s.actors.slice().sort((a,b)=>flDistance(a.p,s.cart)-flDistance(b.p,s.cart))[0],p=run.path(m?m.p:s.phase==='oreWinch'?s.goal:s.cart,close||!m?1:Math.max(...s.slots.map(k=>FL_WEAPONS[k].range)))[0];if(p)action={kind:'move',dx:p.x-s.hero.x,dy:p.y-s.hero.y};}
 s=run.step(action);}
 expect(run.step({kind:'interact'})).toEqual(s);return s;
}
it('all four actual delivered caravans earn one medal, V1 migrates only on first medal, DF best and world keys retained',()=>{
 const o=atScout(),before=JSON.stringify(o),v1='{"v":1,"stealth":{"west":56,"center":52}}',data=new Map([[key,v1],['lb_forgotten_world_v2','primary'],['lb_forgotten_world_v2_backup','backup']]),writes:string[]=[];
 const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{writes.push(k);data.set(k,v);}};
 expect(readAdventureLedger(store)).toMatchObject({ok:true,ledger:{v:1,stealth:{west:56,center:52}}});expect(data.get(key)).toBe(v1);expect(writes).toEqual([]);
 let results:AdventureWrite[]=[];const won=(w:EastwoodWin)=>results.push(recordCaravanWin(store,w,true));
 const abandoned=createEastwoodCaravan(o,won)!;abandoned.step({kind:'abandon'});expect(results).toEqual([]);
 expect(drive(o,'ore','return',won,false).status).toBe('lost');expect(results).toEqual([]);expect(data.get(key)).toBe(v1);
 for(const branch of ['ore','refuge'] as const)for(const ending of ['return','aid'] as const){const s=drive(o,branch,ending,won);expect(s.status).toBe('won');expect(s.cart).toEqual(ending==='return'?{x:24,y:20}:{x:49,y:21});}
 expect(results).toEqual(['saved','saved','saved','saved']);expect(writes).toEqual([key,key,key,key]);
 expect(readAdventureLedger(store)).toMatchObject({ok:true,ledger:{v:2,stealth:{west:56,center:52},caravan:Object.fromEntries(FL_CARAVAN_MEDALS.map(id=>[id,true]))}});
 expect(drive(o,'ore','return',won).status).toBe('won');expect(results.at(-1)).toBe('unchanged');expect(writes).toHaveLength(4);
 expect(recordStealthWin(store,{route:'west',turns:50},true)).toBe('saved');expect(readAdventureLedger(store)).toMatchObject({ok:true,ledger:{v:2,stealth:{west:50,center:52},caravan:Object.fromEntries(FL_CARAVAN_MEDALS.map(id=>[id,true]))}});
 expect(data.get('lb_forgotten_world_v2')).toBe('primary');expect(data.get('lb_forgotten_world_v2_backup')).toBe('backup');expect(JSON.stringify(o)).toBe(before);
});
it('malformed V2, forged branch/end, quota and stale compare preserve prior raw',()=>{
 for(const raw of ['{"v":2,"stealth":{},"caravan":{}}','{"v":2,"stealth":{},"caravan":{"ore:return":false}}','{"v":2,"stealth":{},"caravan":{"fake":true}}','{"v":2,"stealth":{"west":0},"caravan":{"ore:return":true}}','{"v":2,"stealth":{},"caravan":{"ore:return":true},"x":0}'])expect(parseAdventureLedger(raw)).toEqual({ok:false,reason:'invalid'});
 const v1='{"v":1,"stealth":{"west":56}}';let raw=v1,writes=0;
 const store={getItem:()=>raw,setItem:(_k:string,v:string)=>{writes++;raw=v;}};
 expect(recordCaravanWin(store,{branch:'fake',ending:'return'} as unknown as EastwoodWin,true)).toBe('invalid');expect(recordCaravanWin(store,{branch:'ore',ending:'return'},false)).toBe('unavailable');expect(writes).toBe(0);expect(raw).toBe(v1);
 expect(recordCaravanWin({getItem:()=>v1,setItem:()=>{throw Error('quota');}},{branch:'ore',ending:'return'},true)).toBe('unavailable');
 raw='{"v":2,"stealth":{},"caravan":{"fake":true}}';expect(recordCaravanWin(store,{branch:'ore',ending:'return'},true)).toBe('invalid');expect(writes).toBe(0);
});
