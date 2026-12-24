import {expect,it} from 'vitest';
import {FIRE_LANDS_MAP as map,type FireLandsObjectId} from '../src/forgottenFireLandsMap';
import {flFireApplyMission,flFireMissionGoal,flFireMissionGates,flFireMissionPlan,flFireMissionValid,flFireMissionMobAllowed,flFireMissionPreserved,flFireOptionalGoal,type FireMissionState} from '../src/forgottenFireLandsMissions';
import {flGridPath,flGridDistance} from '../src/forgottenRegionalCombat';
const id=(k:string):FireLandsObjectId=>`fire:${k}`;
const create=():FireMissionState=>({hero:{...map.home},stage:0,claimed:[],kills:Object.fromEntries(map.spawns.map(m=>[m.species,0])),mobs:map.spawns.map(m=>({id:m.id,hp:100}))});
const wallet=()=>({gold:0,xp:0,crystals:0,souls:0});
function walk(s:FireMissionState,key:FireLandsObjectId){
 const p=[...map.objects,...map.sites,...map.spawns].find(o=>o.id===key)!.p,gates=flFireMissionGates(s);
 for(const n of flGridPath({width:map.width,height:map.height,walkable:p=>map.walkable(p,gates)},s.hero,p,1)){expect(flGridDistance(s.hero,n)).toBe(1);expect(map.walkable(n,gates)).toBe(true);s.hero=n;}
 expect(flGridDistance(s.hero,p)).toBeLessThanOrEqual(1);
}
function defeatFixture(s:FireMissionState,key:FireLandsObjectId){
 const def=map.spawns.find(o=>o.id===key)!;expect(flFireMissionMobAllowed(s,key)).toBe(true);
 // Mission-unit fixture only; the final combat and world adapters must test the real boss kill.
 s.kills[def.species]=1;expect(flFireMissionValid(s)).toBe(false);s.mobs.find(m=>m.id===key)!.hp=0;expect(flFireMissionValid(s)).toBe(true);
}
function act(s:FireMissionState,h:ReturnType<typeof wallet>,key:string){walk(s,id(key));expect(flFireApplyMission(s,h,id(key))).toBe(true);expect(flFireMissionValid(s)).toBe(true);}
it('17 mandatory actual goals, no vault or stock grind, final legendary only with unique Demon death',()=>{
 const s=create(),h=wallet(),seen:string[]=[];expect(flFireMissionValid(s)).toBe(true);expect(flFireApplyMission(s,h,id('keeper'))).toBe(false);
 expect(map.walkable({x:44,y:5},flFireMissionGates(s))).toBe(false);
 for(let i=0;i<30;i++){
  const g=flFireMissionGoal(s)!;seen.push(g.id);walk(s,g.id);
  if(g.kind==='mob'){defeatFixture(s,g.id);continue;}
  const plan=flFireMissionPlan(s,g.id)!;expect(plan).toBeDefined();
  if(plan.legendaryMilestone){expect(plan).toEqual({nextStage:5,reward:{gold:220,xp:230,crystals:14,souls:9},legendaryMilestone:true});const before=JSON.stringify({s,h});expect(flFireApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);break;}
  expect(flFireApplyMission(s,h,g.id)).toBe(true);expect(flFireMissionValid(s)).toBe(true);
  expect(flFireMissionGates(s).has('vault')).toBe(false);
  if(g.id!==id('keeper')){const before=JSON.stringify({s,h});expect(flFireApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);}
  const restored=JSON.parse(JSON.stringify(s));expect(flFireMissionValid(restored)).toBe(true);expect(flFireMissionPreserved(s,restored)).toBe(true);
 }
 expect(seen.slice(0,5)).toEqual(['keeper','ashCamp','lostSmith','keeper','magmaCrossing'].map(id));
 expect(new Set(seen.slice(5,8))).toEqual(new Set(['ember1','ember2','ember3'].map(id)));
 expect(seen.slice(8)).toEqual(['keeper','infernalForge','forgeSeal','summitGate','guardian','keeper','bossGate','demonLord','keeper'].map(id));
 expect(seen.length).toBe(17);expect(s.stage).toBe(4);expect(h).toEqual({gold:395,xp:340,crystals:18,souls:0});
 const bad=JSON.parse(JSON.stringify(s)) as FireMissionState;bad.claimed=bad.claimed.filter(k=>k!==id('ember2'));expect(flFireMissionValid(bad)).toBe(false);expect(flFireMissionPreserved(s,bad)).toBe(false);
 const stale=JSON.parse(JSON.stringify(s)) as FireMissionState;stale.stage=1;expect(flFireMissionValid(stale)).toBe(false);expect(flFireMissionPreserved(s,stale)).toBe(false);
});
it('embers are any order, survey and forge prerequisites prevent premature gate or forged claims',()=>{
 const s=create(),h=wallet();act(s,h,'keeper');walk(s,id('lostSmith'));expect(flFireApplyMission(s,h,id('lostSmith'))).toBe(false);act(s,h,'ashCamp');act(s,h,'lostSmith');act(s,h,'keeper');
 walk(s,id('ember3'));expect(flFireApplyMission(s,h,id('ember3'))).toBe(false);act(s,h,'magmaCrossing');act(s,h,'ember3');act(s,h,'ember1');act(s,h,'ember2');act(s,h,'keeper');
 expect(flFireMissionMobAllowed(s,id('guardian'))).toBe(false);walk(s,id('bossGate'));expect(flFireApplyMission(s,h,id('bossGate'))).toBe(false);
 const forged=create();forged.stage=5;expect(flFireMissionValid(forged)).toBe(false);s.claimed.push('fire:unknown');expect(flFireMissionValid(s)).toBe(false);
});
it('optional vault independently pays once only after site, gate and real Warden proof',()=>{
 const s=create(),h=wallet();expect(flFireOptionalGoal(s)).toBeNull();act(s,h,'keeper');act(s,h,'ashCamp');act(s,h,'lostSmith');act(s,h,'keeper');
 expect(flFireOptionalGoal(s)?.id).toBe(id('vaultRuins'));walk(s,id('secretGate'));expect(flFireApplyMission(s,h,id('secretGate'))).toBe(false);act(s,h,'vaultRuins');act(s,h,'secretGate');
 expect(flFireOptionalGoal(s)?.id).toBe(id('cinderWarden'));walk(s,id('secretChest'));expect(flFireApplyMission(s,h,id('secretChest'))).toBe(false);walk(s,id('cinderWarden'));defeatFixture(s,id('cinderWarden'));act(s,h,'secretChest');
 expect(h.gold).toBe(220);expect(h.crystals).toBe(6);expect(flFireOptionalGoal(s)).toBeNull();expect(flFireApplyMission(s,h,id('secretChest'))).toBe(false);
 expect(s.stage).toBe(2);expect(flFireMissionGoal(s)?.id).toBe(id('magmaCrossing'));expect(flFireMissionValid(s)).toBe(true);
});

it('legal portal discovery is preserved but never a mission target, no forged claims accepted',()=>{
 const s=create(),h=wallet();walk(s,id('portal'));expect(flFireMissionPlan(s,id('portal'))).toBeNull();
 s.claimed.push(id('portal'));expect(flFireMissionValid(s)).toBe(true);expect(flFireMissionGoal(s)?.id).toBe(id('keeper'));
 act(s,h,'keeper');const restored=JSON.parse(JSON.stringify(s));expect(flFireMissionValid(restored)).toBe(true);expect(flFireMissionPreserved(s,restored)).toBe(true);
 const rolled=JSON.parse(JSON.stringify(s));rolled.claimed=[];expect(flFireMissionPreserved(s,rolled)).toBe(false);
 const duplicate=JSON.parse(JSON.stringify(s));duplicate.claimed.push(id('portal'));expect(flFireMissionValid(duplicate)).toBe(false);
 for(const forged of ['fire:keeper','fire:ore1','fire:unknown','frost:portal']){const bad=JSON.parse(JSON.stringify(s));bad.claimed.push(forged);expect(flFireMissionValid(bad)).toBe(false);}
});
