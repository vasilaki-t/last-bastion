import {describe,it,expect} from 'vitest';
import fs from 'node:fs';
import {DF_WAYMARKS,flDfWaymarkStatus,flDfFollowTrail,type DfWaymark} from '../src/forgottenDeadForestWaymarks';
import {dfId,flReadDeadForest,flDfGrid,flDfPath,flDfMove,flDfInteractResource,flDfReturn,type FlDfHero,type FlDeadForestCombatSnapshot} from '../src/forgottenDeadForestCombat';
import {flPetUpgrade} from '../src/forgottenPetEquipment';
import {DEAD_FOREST_MAP as map} from '../src/forgottenDeadForestMap';
import {flDfBridgeSeal} from '../src/forgottenDeadForestLandmarks';
const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8')).active;
function source(){
 const s=flReadDeadForest(raw.regions.deadforest)!,h=structuredClone(raw.hero) as FlDfHero;
 expect(flDfBridgeSeal(s.landmarks)).toBe(true);expect(flDfWaymarkStatus(s,h,'center')).toBe('bell');
 // Existing gameplay actions: walk near merchant, actual gear upgrade, walk to return stone and activate.
 for(const p of flDfPath(s,{x:22,y:20},1))expect(flDfMove(s,p)).toBe(true);
 const u=flPetUpgrade(h.pet,'trailBell',h.crystals,true);expect(u.ok).toBe(true);if(u.ok){h.pet=u.pet;h.crystals=u.crystals;}
 expect(flDfWaymarkStatus(s,h,'center')).toBe('portal');
 for(const p of flDfPath(s,{x:27,y:18},1))expect(flDfMove(s,p)).toBe(true);
 expect(flDfInteractResource(s,h,dfId('portal'))).toBe(true);expect(s.hero).toEqual(map.home);
 return {s,h};
}
describe('earned forest-wisp outbound waymarks',()=>{
 it('real geometry, shared cooldown and only position/CD mutation; old save valid',()=>{
  const {s,h}=source();expect(DF_WAYMARKS.map(m=>flDfPath(s,m.p).length)).toEqual([25,12,22]);
  for(const mark of DF_WAYMARKS){
   expect(flDfGrid(s).walkable(mark.p)).toBe(true);expect(flDfWaymarkStatus(s,h,mark.id)).toBe('ready');
   const before=structuredClone({s,h});expect(flDfFollowTrail(s,h,mark.id)).toBe(true);
   expect(s).toEqual({...before.s,hero:mark.p});expect(h).toEqual({...before.h,returnCd:45});expect(flReadDeadForest(s)).not.toBeNull();
   expect(flDfReturn(s,h)).toBe(false);expect(flDfFollowTrail(s,h,mark.id)).toBe(false);
   h.returnCd=0;expect(flDfReturn(s,h)).toBe(true);expect(s.hero).toEqual(map.home);h.returnCd=0;
  }
 });
 it('all denied paths leave both host objects exact',()=>{
  const blocked:[string,(s:FlDeadForestCombatSnapshot,h:FlDfHero)=>void,DfWaymark][]=[
   ['story',s=>{s.completed=false;},'center'],['crossings',s=>{s.landmarks=s.landmarks.filter(x=>!x.endsWith('westBridge'));},'center'],
   ['bell',(_s,h)=>{h.pet!.gear='wardCharm';},'center'],['bell',(_s,h)=>{h.pet!.upgrades=[];},'center'],
   ['portal',s=>{s.claimed=s.claimed.filter(x=>x!==dfId('portal'));},'center'],['raid',s=>{s.raidActive=true;},'center'],
   ['cooldown',(_s,h)=>{h.returnCd=1;},'center'],['departure',s=>{s.hero={x:15,y:18};},'center'],
   ['danger',s=>{const m=s.mobs.find(m=>m.kind==='ashWolf')!;m.hp=1;m.p={...s.hero};},'center'],
   ['danger',s=>{const m=s.mobs.find(m=>m.kind==='ashWolf')!;m.hp=1;m.p={x:24,y:9};},'center'],
   ['blocked',()=>{},'forged' as DfWaymark],
  ];
  for(const [reason,mutate,id] of blocked){const {s,h}=source();mutate(s,h);const before=JSON.stringify({s,h});expect(flDfWaymarkStatus(s,h,id)).toBe(reason);expect(flDfFollowTrail(s,h,id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);}
 });
});
