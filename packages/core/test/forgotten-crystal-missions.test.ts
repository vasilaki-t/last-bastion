import {expect,it} from 'vitest';
import {CRYSTAL_MINES_MAP as map,type CrystalMinesObjectId} from '../src/forgottenCrystalMinesMap';
import {flCmApplyMission,flCmMissionGoal,flCmMissionGates,flCmMissionPlan,flCmMissionValid,flCmMissionMobAllowed,flCmMissionPreserved,flCmGrottoGoal,type CmMissionState} from '../src/forgottenCrystalMinesMissions';
import {flGridPath,flGridDistance} from '../src/forgottenRegionalCombat';
const id=(k:string):CrystalMinesObjectId=>`crystal:${k}`;
function create(){return {hero:{...map.home},stage:0,claimed:[],nodes:{},kills:Object.fromEntries(map.spawns.map(m=>[m.species,0])),mobs:map.spawns.map(m=>({id:m.id,hp:100}))} as CmMissionState;}
const wallet=()=>({gold:0,xp:0,crystals:0,souls:0});
function walk(s:CmMissionState,key:CrystalMinesObjectId){
 const p=[...map.objects,...map.sites,...map.spawns].find(o=>o.id===key)!.p;
 const route=flGridPath({width:map.width,height:map.height,walkable:p=>map.walkable(p,flCmMissionGates(s))},s.hero,p,1);
 for(const n of route){expect(flGridDistance(s.hero,n)).toBe(1);expect(map.walkable(n,flCmMissionGates(s))).toBe(true);s.hero=n;}
 expect(flGridDistance(s.hero,p)).toBeLessThanOrEqual(1);
}
function defeatFixture(s:CmMissionState,key:CrystalMinesObjectId){
 const def=map.spawns.find(o=>o.id===key)!;expect(flCmMissionMobAllowed(s,key)).toBe(true);
 // This is a mission-unit fixture; the actual combat engine must test actual deaths separately.
 s.kills[def.species]=1;expect(flCmMissionValid(s)).toBe(false);s.mobs.find(m=>m.id===key)!.hp=0;
 expect(flCmMissionValid(s)).toBe(true);
}
function reachStage2(s:CmMissionState,h:ReturnType<typeof wallet>){
 for(const key of ['keeper','collapsedShaft','minerRescue','keeper']){walk(s,id(key));expect(flCmApplyMission(s,h,id(key))).toBe(true);}
 expect(s.stage).toBe(2);
}
it('actual map geometry and all authored story goals are reachable; final keeper plan awaits atomic slot unlock',()=>{
 const s=create(),h=wallet();expect(flCmMissionValid(s)).toBe(true);expect(flCmApplyMission(s,h,id('keeper'))).toBe(false);
 expect(map.walkable({x:41,y:5},flCmMissionGates(s))).toBe(false);
 expect(!flCmMissionMobAllowed(s,id('guardian'))&&!flCmMissionMobAllowed(s,id('stoneTitan'))).toBe(true);
 const seen:string[]=[];
 for(let i=0;i<30;i++){
  const g=flCmMissionGoal(s)!;expect(g).toBeDefined();seen.push(g.id);walk(s,g.id);
  if(g.kind==='mob'){defeatFixture(s,g.id);continue;}
  if(/^crystal:ore[123]$/.test(g.id)){
   // Real adjacent map node proved reachable. Simulate resource engine recording its genuine harvest.
   expect(map.objects.find(o=>o.id===g.id)?.kind).toBe('ore');s.nodes[g.id]=90;continue;
  }
  const plan=flCmMissionPlan(s,g.id)!;expect(plan).toBeDefined();
  if(plan.slotMilestone){expect(plan).toEqual({nextStage:5,reward:{gold:110,xp:110,crystals:7,souls:5},slotMilestone:3});const before=JSON.stringify({s,h});expect(flCmApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);break;}
  expect(flCmApplyMission(s,h,g.id)).toBe(true);expect(flCmMissionValid(s)).toBe(true);
  if(g.id!==id('keeper')){const before=JSON.stringify({s,h});expect(flCmApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);}
  const restored=JSON.parse(JSON.stringify(s));expect(flCmMissionValid(restored)).toBe(true);expect(flCmMissionPreserved(s,restored)).toBe(true);
 }
 expect(seen).toEqual(['keeper','collapsedShaft','minerRescue','keeper','westVein','ore1','ore2','ore3','eastVein','keeper','relay','crystalRelic','guardian','keeper','bossGate','stoneTitan','keeper'].map(id));
 expect(s.stage).toBe(4);expect(h).toEqual({gold:195,xp:175,crystals:9,souls:0});expect(!s.claimed.includes(id('secretGate'))).toBe(true);expect(flCmMissionGoal(s)?.id).toBe(id('keeper'));
 const bad=JSON.parse(JSON.stringify(s)) as CmMissionState;delete bad.nodes[id('ore3')];expect(flCmMissionValid(bad)).toBe(false);expect(flCmMissionPreserved(s,bad)).toBe(false);
 const stale=JSON.parse(JSON.stringify(s)) as CmMissionState;stale.nodes[id('ore3')]=1;expect(flCmMissionValid(stale)).toBe(true);expect(flCmMissionPreserved(s,stale)).toBe(false);
});
it('grotto is optional and unlocked only after rescue; actual Warden death gates one unique chest',()=>{
 const s=create(),h=wallet();expect(flCmGrottoGoal(s)).toBeNull();walk(s,id('secretGate'));expect(flCmApplyMission(s,h,id('secretGate'))).toBe(false);reachStage2(s,h);
 walk(s,id('secretGate'));expect(flCmApplyMission(s,h,id('secretGate'))).toBe(true);expect(flCmMissionValid(s)).toBe(true);expect(flCmGrottoGoal(s)?.id).toBe(id('shaftWarden'));
 walk(s,id('secretChest'));expect(flCmApplyMission(s,h,id('secretChest'))).toBe(false);walk(s,id('shaftWarden'));defeatFixture(s,id('shaftWarden'));walk(s,id('secretChest'));
 const before={...h};expect(flCmApplyMission(s,h,id('secretChest'))).toBe(true);expect(h.gold).toBe(before.gold+60);expect(h.crystals).toBe(before.crystals+3);
 expect(flCmApplyMission(s,h,id('secretChest'))).toBe(false);expect(flCmGrottoGoal(s)).toBeNull();expect(s.stage).toBe(2);expect(flCmMissionGoal(s)?.id).toBe(id('westVein'));expect(flCmMissionValid(s)).toBe(true);
});
it('samples use real persistent node history, not current ore stock or a repeat-grind requirement',()=>{
 const s=create(),h=wallet();reachStage2(s,h);
 for(const k of ['ore1','ore2','ore3']){walk(s,id(k));s.nodes[id(k)]=90;}
 walk(s,id('westVein'));expect(flCmApplyMission(s,h,id('westVein'))).toBe(true);expect(flCmMissionGoal(s)?.id).toBe(id('eastVein'));
 walk(s,id('eastVein'));expect(flCmApplyMission(s,h,id('eastVein'))).toBe(true);walk(s,id('keeper'));expect(flCmApplyMission(s,h,id('keeper'))).toBe(true);expect(s.stage).toBe(3);expect(flCmMissionValid(s)).toBe(true);
});
