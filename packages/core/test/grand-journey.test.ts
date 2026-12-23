import {it,expect} from 'vitest';
import {emptyGrand,startGrand,bindGrand,grandHero,grandChoices,grandContract,advanceGrand,readGrand,grandRecord,portableGrand,mergeGrand,type GrandResult,GRAND_KEY} from '../../debug-view/src/grandJourney';
import {exportBackup,readBackup,planBackup,applyBackup,type BackupStore} from '../../debug-view/src/profileBackup';
const hero='warrior';
it('links all six real routes in either branch order, optional seals never block progress, exact run ID and tier required',()=>{
 for(const first of ['winter','ash'] as const){
  let p=startGrand(emptyGrand(),hero,2);
  for(let i=0;i<6;i++){
   const legs=grandHero(p,hero).trail!.legs,choices=grandChoices(legs),route=i===1?first:choices[0],id='stage000'+i;
   p=bindGrand(p,hero,route,id);const result:GrandResult={hero,id,route,difficulty:'normal',contract:grandContract(i),won:true,cleared:10,medal:i%2===0,solo:true};
   for(const fake of [{...result,id:'wrong001'},{...result,hero:'mage'},{...result,solo:false},{...result,difficulty:'easy'},{...result,route:'winter' as const,contract:'arsenal' as const}])expect(advanceGrand(p,fake).advanced).toBe(false);
   expect(advanceGrand(p,{...result,won:false,cleared:3}).profile).toEqual(p);
   expect(advanceGrand(p,{...result,cleared:9}).profile).toEqual(p);
   const advanced=advanceGrand(p,result);expect(advanced.advanced).toBe(true);expect(advanced.complete).toBe(i===5);
   p=advanced.profile;expect(advanceGrand(p,result).profile).toBe(p);p=readGrand(JSON.stringify(p))!;
  }
  expect(grandHero(p,hero).trail!.legs.map(x=>x.route)).toEqual(['meadow',first,first==='winter'?'ash':'winter','swamp','desert','sunken']);
  expect(grandRecord(p,hero)).toEqual(['2',3]);expect(grandChoices(grandHero(p,hero).trail!.legs)).toEqual([]);
  expect(grandHero(startGrand(p,hero,3),hero).records).toEqual({2:3});
 }
});
it('a lost stage can be rebound for retry, but an older victory cannot advance it; progression separate by hero',()=>{
 let p=bindGrand(startGrand(emptyGrand(),hero,1),hero,'meadow','oldrun01');
 const r:GrandResult={hero,id:'oldrun01',route:'meadow',difficulty:'easy',contract:'warden',won:false,cleared:5,medal:false,solo:true};
 expect(advanceGrand(p,r).matched).toBe(true);p=bindGrand(p,hero,'meadow','newrun01');
 expect(advanceGrand(p,{...r,won:true,cleared:10}).matched).toBe(false);
 p=advanceGrand(p,{...r,id:'newrun01',won:true,cleared:10}).profile;
 expect(grandHero(p,hero).trail!.legs).toHaveLength(1);expect(grandHero(p,'mage').trail).toBeUndefined();
});
it('rejects invalid routes, duplicate stage, impossible tier and invalid pending; backup keeps local active journey',()=>{
 let p=bindGrand(startGrand(emptyGrand(),hero,1),hero,'meadow','journey01');
 p=advanceGrand(p,{hero,id:'journey01',route:'meadow',difficulty:'easy',contract:'warden',won:true,cleared:10,medal:true,solo:true}).profile;
 p=bindGrand(p,hero,'ash','journey02');
 expect(readGrand(JSON.stringify({...p,heroes:{warrior:{records:{},trail:{tier:2,legs:[{route:'sunken',medal:true}]}}}}))).toBeNull();
 expect(readGrand(JSON.stringify({...p,heroes:{warrior:{records:{1:9}}}}))).toBeNull();
 expect(readGrand(JSON.stringify({...p,heroes:{warrior:{records:{},trail:{tier:1,legs:[],pending:{id:'bad',route:'ash'}}}}}))).toBeNull();
 expect(grandHero(portableGrand(p),hero).trail!.pending).toBeUndefined();
 class Mem implements BackupStore{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const src=new Mem(),dst=new Mem();src.setItem(GRAND_KEY,JSON.stringify(p));const backup=readBackup(JSON.stringify(exportBackup(src,1).backup))!;
 expect(JSON.stringify(backup)).not.toContain('journey02');expect(applyBackup(dst,planBackup(dst,backup))).toBe('ok');expect(grandHero(readGrand(dst.getItem(GRAND_KEY))!,hero).trail!.legs).toHaveLength(1);
 expect(planBackup(dst,backup).changes).toEqual([]);
 const local=bindGrand(startGrand(emptyGrand(),hero,3),hero,'meadow','localrun1');dst.setItem(GRAND_KEY,JSON.stringify(local));
 expect(mergeGrand(local,p)).toEqual(local);expect(planBackup(dst,backup).changes).toEqual([]);
});
import {Game,emptyBonus} from '../src/index';
import {grandResultFromGame} from '../../debug-view/src/grandJourney';
it('uses actual won game final-wave accounting, not the pre-final clearedWave value',()=>{
 const g=new Game(19,hero,undefined,{difficulty:'easy',expedition:{id:'realrun01',bonus:[emptyBonus()],route:'meadow',contract:'warden',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1}});
 g.wave=g.lastWave;g.clearedWave=g.lastWave-1;g.state='won';
 const r=grandResultFromGame(g,true)!;expect(r.cleared).toBe(10);expect(r.won).toBe(true);expect(grandResultFromGame(g,false)).toBeUndefined();
 const p=bindGrand(startGrand(emptyGrand(),hero,1),hero,'meadow','realrun01');expect(advanceGrand(p,r).advanced).toBe(true);
});
import {preferredGrand} from '../../debug-view/src/grandJourney';
it('remembers the last selected unfinished hero and tier without replacing a local journey on import',()=>{
 let p=startGrand(emptyGrand(),'warrior',1);p=startGrand(p,'mage',3);expect(preferredGrand(p)?.hero).toBe('mage');expect(preferredGrand(p)?.trail.tier).toBe(3);
 p=bindGrand(p,'warrior','meadow','lastwarrior');expect(preferredGrand(readGrand(JSON.stringify(p))!)?.hero).toBe('warrior');
 const local=startGrand(emptyGrand(),'archer',2),merged=mergeGrand(local,p);
 expect(preferredGrand(merged)?.hero).toBe('archer');expect(preferredGrand(merged)?.trail.tier).toBe(2);
 const old=readGrand(JSON.stringify({version:1,heroes:{mage:{records:{},trail:{tier:4,legs:[]}}}}))!;
 expect(preferredGrand(old)?.hero).toBe('mage');
});

import {bindGrandReplay} from '../../debug-view/src/grandJourney';
function clearedTrail(n=6){
 let p=startGrand(emptyGrand(),hero,2);
 for(let i=0;i<n;i++){
  const route=grandChoices(grandHero(p,hero).trail!.legs)[0],id='cleared00'+i;
  p=bindGrand(p,hero,route,id);
  p=advanceGrand(p,{hero,id,route,difficulty:'normal',contract:grandContract(i),won:true,cleared:10,medal:i!==0&&i!==2,solo:true}).profile;
 }return p;
}
it('replays only a missed star on the exact original region, contract and tier; other legs and next stage are immutable',()=>{
 for(const n of [3,6]){
  const base=clearedTrail(n),original=grandHero(base,hero).trail!,p=bindGrandReplay(base,hero,0,'replay001'),trail=grandHero(p,hero).trail!;
  expect(trail.legs).toEqual(original.legs);expect(trail.pending).toEqual({id:'replay001',route:'meadow',replayIndex:0});
  expect(bindGrandReplay(base,hero,1,'replay002')).toBe(base);expect(bindGrandReplay(base,hero,n,'replay002')).toBe(base);
  expect(readGrand(JSON.stringify(p))).toEqual(p);
  const r:GrandResult={hero,id:'replay001',route:'meadow',difficulty:'normal',contract:'warden',won:true,cleared:10,medal:true,solo:true};
  for(const fake of [{...r,id:'different'},{...r,difficulty:'easy'},{...r,hero:'mage'},{...r,contract:'scout' as const},{...r,solo:false},{...r,won:false},{...r,medal:false},{...r,cleared:9}])expect(advanceGrand(p,fake).advanced).toBe(false);
  const out=advanceGrand(p,r);expect(out.replayed).toBe(true);expect(out.advanced).toBe(true);expect(out.complete).toBe(n===6);
  const improved=grandHero(out.profile,hero).trail!;expect(improved.legs.length).toBe(n);
  expect(improved.legs).toEqual(original.legs.map((l,i)=>i===0?{...l,medal:true}:l));expect(improved.pending).toBeUndefined();
  expect(grandChoices(improved.legs)).toEqual(grandChoices(original.legs));expect(advanceGrand(out.profile,r).profile).toBe(out.profile);
  if(n===6)expect(grandRecord(out.profile,hero)).toEqual(['2',5]);
 }
});
it('rejects tampered replay bindings, strips active replay in portable data and merges only stars in an identical local trail',()=>{
 const base=clearedTrail(),p=bindGrandReplay(base,hero,0,'replay001'),h=grandHero(p,hero);
 for(const pending of [{id:'replay001',route:'meadow',replayIndex:6},{id:'replay001',route:'winter',replayIndex:0},{id:'replay001',route:'winter',replayIndex:1}]){
  expect(readGrand(JSON.stringify({...p,heroes:{[hero]:{...h,trail:{...h.trail,pending}}}}))).toBeNull();
 }
 expect(grandHero(portableGrand(p),hero).trail!.pending).toBeUndefined();
 const earned=advanceGrand(p,{hero,id:'replay001',route:'meadow',difficulty:'normal',contract:'warden',won:true,cleared:10,medal:true,solo:true}).profile;
 expect(grandHero(mergeGrand(base,earned),hero).trail!.legs[0].medal).toBe(true);
 expect(grandHero(mergeGrand(p,earned),hero).trail!.pending).toEqual(h.trail!.pending);
 expect(grandHero(mergeGrand(p,earned),hero).trail!.legs[0].medal).toBe(false);
 expect(grandRecord(mergeGrand(base,earned),hero)).toEqual(['2',5]);
});
