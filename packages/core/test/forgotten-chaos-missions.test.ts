import {expect,it} from 'vitest';
import {CHAOS_LANDS_MAP as map,type ChaosLandsObjectId} from '../src/forgottenChaosLandsMap';
import {flChaosApplyMission,flChaosMissionGoal,flChaosMissionGates,flChaosMissionPlan,flChaosMissionValid,flChaosMissionMobAllowed,flChaosMissionPreserved,flChaosOptionalGoal,type ChaosMissionState} from '../src/forgottenChaosLandsMissions';
import {flGridPath,flGridDistance} from '../src/forgottenRegionalCombat';
const id=(k:string):ChaosLandsObjectId=>`chaos:${k}`;
const create=():ChaosMissionState=>({hero:{...map.home},stage:0,claimed:[],kills:Object.fromEntries(map.spawns.map(m=>[m.species,0])),mobs:map.spawns.map(m=>({id:m.id,hp:100}))});
const wallet=()=>({gold:0,xp:0,crystals:0,souls:0});
function walk(s:ChaosMissionState,key:ChaosLandsObjectId){
 const p=[...map.objects,...map.sites,...map.spawns].find(o=>o.id===key)!.p,gates=flChaosMissionGates(s);
 for(const n of flGridPath({width:map.width,height:map.height,walkable:p=>map.walkable(p,gates)},s.hero,p,1)){expect(flGridDistance(s.hero,n)).toBe(1);expect(map.walkable(n,gates)).toBe(true);s.hero=n;}
 expect(flGridDistance(s.hero,p)).toBeLessThanOrEqual(1);
}
function defeatFixture(s:ChaosMissionState,key:ChaosLandsObjectId){
 const def=map.spawns.find(o=>o.id===key)!;expect(flChaosMissionMobAllowed(s,key)).toBe(true);
 // Mission-unit fixture only; the final combat and world adapters must test the real boss kill.
 s.kills[def.species]=1;expect(flChaosMissionValid(s)).toBe(false);s.mobs.find(m=>m.id===key)!.hp=0;expect(flChaosMissionValid(s)).toBe(true);
}
function act(s:ChaosMissionState,h:ReturnType<typeof wallet>,key:string){walk(s,id(key));expect(flChaosApplyMission(s,h,id(key))).toBe(true);expect(flChaosMissionValid(s)).toBe(true);}
it('18 mandatory actual goals, no shrine or stock grind, final fifth slot and eligibility only with unique God death',()=>{
 const s=create(),h=wallet(),seen:string[]=[];expect(flChaosMissionValid(s)).toBe(true);expect(flChaosApplyMission(s,h,id('keeper'))).toBe(false);
 expect(map.walkable({x:47,y:7},flChaosMissionGates(s))).toBe(false);
 for(let i=0;i<30;i++){
  const g=flChaosMissionGoal(s)!;seen.push(g.id);walk(s,g.id);
  if(g.kind==='mob'){defeatFixture(s,g.id);continue;}
  const plan=flChaosMissionPlan(s,g.id)!;expect(plan).toBeDefined();
  if(plan.rebirthMilestone){expect(plan).toEqual({nextStage:5,reward:{gold:300,xp:320,crystals:20,souls:12},slotMilestone:5,rebirthMilestone:true});const before=JSON.stringify({s,h});expect(flChaosApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);break;}
  expect(flChaosApplyMission(s,h,g.id)).toBe(true);expect(flChaosMissionValid(s)).toBe(true);
  expect(flChaosMissionGates(s).has('rift')).toBe(false);
  if(g.id!==id('keeper')){const before=JSON.stringify({s,h});expect(flChaosApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);}
  const restored=JSON.parse(JSON.stringify(s));expect(flChaosMissionValid(restored)).toBe(true);expect(flChaosMissionPreserved(s,restored)).toBe(true);
 }
 expect(seen).toEqual(['keeper','shatteredCamp','lostArchivist','keeper','memoryRuins','riftAnchor1','timeSpire','riftAnchor2','matterFracture','riftAnchor3','keeper','chaosRelic','chaosSanctum','guardian','keeper','bossGate','chaosGod','keeper'].map(id));
 expect(seen.length).toBe(18);expect(s.stage).toBe(4);expect(h).toEqual({gold:500,xp:440,crystals:24,souls:0});
 const bad=JSON.parse(JSON.stringify(s)) as ChaosMissionState;bad.claimed=bad.claimed.filter(k=>k!==id('riftAnchor2'));expect(flChaosMissionValid(bad)).toBe(false);expect(flChaosMissionPreserved(s,bad)).toBe(false);
 const stale=JSON.parse(JSON.stringify(s)) as ChaosMissionState;stale.stage=1;expect(flChaosMissionValid(stale)).toBe(false);expect(flChaosMissionPreserved(s,stale)).toBe(false);
});
it('ordered anchors need their real surveys and cannot forge future gates',()=>{
 const s=create(),h=wallet();act(s,h,'keeper');walk(s,id('lostArchivist'));expect(flChaosApplyMission(s,h,id('lostArchivist'))).toBe(false);act(s,h,'shatteredCamp');act(s,h,'lostArchivist');act(s,h,'keeper');
 walk(s,id('riftAnchor1'));expect(flChaosApplyMission(s,h,id('riftAnchor1'))).toBe(false);act(s,h,'memoryRuins');act(s,h,'riftAnchor1');act(s,h,'timeSpire');act(s,h,'riftAnchor2');act(s,h,'matterFracture');act(s,h,'riftAnchor3');act(s,h,'keeper');
 expect(flChaosMissionMobAllowed(s,id('guardian'))).toBe(false);walk(s,id('bossGate'));expect(flChaosApplyMission(s,h,id('bossGate'))).toBe(false);
 const forged=create();forged.stage=5;expect(flChaosMissionValid(forged)).toBe(false);s.claimed.push('chaos:unknown');expect(flChaosMissionValid(s)).toBe(false);
});
it('optional rift shrine independently pays once only after site, gate and real Warden proof',()=>{
 const s=create(),h=wallet();expect(flChaosOptionalGoal(s)).toBeNull();act(s,h,'keeper');act(s,h,'shatteredCamp');act(s,h,'lostArchivist');act(s,h,'keeper');
 expect(flChaosOptionalGoal(s)?.id).toBe(id('riftRuins'));walk(s,id('secretGate'));expect(flChaosApplyMission(s,h,id('secretGate'))).toBe(false);act(s,h,'riftRuins');act(s,h,'secretGate');
 expect(flChaosOptionalGoal(s)?.id).toBe(id('riftWarden'));walk(s,id('secretChest'));expect(flChaosApplyMission(s,h,id('secretChest'))).toBe(false);walk(s,id('riftWarden'));defeatFixture(s,id('riftWarden'));act(s,h,'secretChest');
 expect(h.gold).toBe(280);expect(h.crystals).toBe(8);expect(flChaosOptionalGoal(s)).toBeNull();expect(flChaosApplyMission(s,h,id('secretChest'))).toBe(false);
 expect(s.stage).toBe(2);expect(flChaosMissionGoal(s)?.id).toBe(id('memoryRuins'));expect(flChaosMissionValid(s)).toBe(true);
});

it('legal portal discovery is preserved but never a mission target, no forged claims accepted',()=>{
 const s=create(),h=wallet();walk(s,id('portal'));expect(flChaosMissionPlan(s,id('portal'))).toBeNull();
 s.claimed.push(id('portal'));expect(flChaosMissionValid(s)).toBe(true);expect(flChaosMissionGoal(s)?.id).toBe(id('keeper'));
 act(s,h,'keeper');const restored=JSON.parse(JSON.stringify(s));expect(flChaosMissionValid(restored)).toBe(true);expect(flChaosMissionPreserved(s,restored)).toBe(true);
 const rolled=JSON.parse(JSON.stringify(s));rolled.claimed=[];expect(flChaosMissionPreserved(s,rolled)).toBe(false);
 const duplicate=JSON.parse(JSON.stringify(s));duplicate.claimed.push(id('portal'));expect(flChaosMissionValid(duplicate)).toBe(false);
 for(const forged of ['chaos:keeper','chaos:ore1','chaos:unknown','frost:portal']){const bad=JSON.parse(JSON.stringify(s));bad.claimed.push(forged);expect(flChaosMissionValid(bad)).toBe(false);}
});
