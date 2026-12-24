import {expect,it} from 'vitest';
import {FROST_MOUNTAINS_MAP as map,type FrostMountainsObjectId} from '../src/forgottenFrostMountainsMap';
import {flFrostApplyMission,flFrostMissionGoal,flFrostMissionGates,flFrostMissionPlan,flFrostMissionValid,flFrostMissionMobAllowed,flFrostMissionPreserved,flFrostOptionalGoal,type FrostMissionState} from '../src/forgottenFrostMountainsMissions';
import {flGridPath,flGridDistance} from '../src/forgottenRegionalCombat';
const id=(k:string):FrostMountainsObjectId=>`frost:${k}`;
const create=():FrostMissionState=>({hero:{...map.home},stage:0,claimed:[],kills:Object.fromEntries(map.spawns.map(m=>[m.species,0])),mobs:map.spawns.map(m=>({id:m.id,hp:100}))});
const wallet=()=>({gold:0,xp:0,crystals:0,souls:0});
function walk(s:FrostMissionState,key:FrostMountainsObjectId){
 const p=[...map.objects,...map.sites,...map.spawns].find(o=>o.id===key)!.p,gates=flFrostMissionGates(s);
 for(const n of flGridPath({width:map.width,height:map.height,walkable:p=>map.walkable(p,gates)},s.hero,p,1)){expect(flGridDistance(s.hero,n)).toBe(1);expect(map.walkable(n,gates)).toBe(true);s.hero=n;}
 expect(flGridDistance(s.hero,p)).toBeLessThanOrEqual(1);
}
function defeatFixture(s:FrostMissionState,key:FrostMountainsObjectId){
 const def=map.spawns.find(o=>o.id===key)!;expect(flFrostMissionMobAllowed(s,key)).toBe(true);
 // Mission-unit fixture only; the final combat and world adapters must test the real boss kill.
 s.kills[def.species]=1;expect(flFrostMissionValid(s)).toBe(false);s.mobs.find(m=>m.id===key)!.hp=0;expect(flFrostMissionValid(s)).toBe(true);
}
function act(s:FrostMissionState,h:ReturnType<typeof wallet>,key:string){walk(s,id(key));expect(flFrostApplyMission(s,h,id(key))).toBe(true);expect(flFrostMissionValid(s)).toBe(true);}
it('14 actual main goals reachable, physical lower/high gates follow keeper turn-ins, final plan is atomic fourth slot only',()=>{
 const s=create(),h=wallet();expect(flFrostMissionValid(s)).toBe(true);expect(flFrostApplyMission(s,h,id('keeper'))).toBe(false);
 expect(map.walkable({x:14,y:19},flFrostMissionGates(s))).toBe(false);expect(map.walkable({x:21,y:10},flFrostMissionGates(s))).toBe(false);expect(map.walkable({x:42,y:4},flFrostMissionGates(s))).toBe(false);
 expect(!flFrostMissionMobAllowed(s,id('guardian'))&&!flFrostMissionMobAllowed(s,id('frostDragon'))).toBe(true);
 const seen:string[]=[];
 for(let i=0;i<30;i++){
  const g=flFrostMissionGoal(s)!;expect(g).toBeDefined();seen.push(g.id);walk(s,g.id);
  if(g.kind==='mob'){defeatFixture(s,g.id);continue;}
  const plan=flFrostMissionPlan(s,g.id)!;expect(plan).toBeDefined();
  if(plan.slotMilestone){expect(plan).toEqual({nextStage:5,reward:{gold:170,xp:180,crystals:10,souls:7},slotMilestone:4});const before=JSON.stringify({s,h});expect(flFrostApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);break;}
  expect(flFrostApplyMission(s,h,g.id)).toBe(true);expect(flFrostMissionValid(s)).toBe(true);
  expect(flFrostMissionGates(s).has('lowerPermit')).toBe(s.stage>=2);expect(flFrostMissionGates(s).has('highPermit')).toBe(s.stage>=3);
  if(s.stage===2){expect(map.walkable({x:14,y:19},flFrostMissionGates(s))).toBe(true);expect(map.walkable({x:21,y:10},flFrostMissionGates(s))).toBe(false);}
  if(s.stage>=3)expect(map.walkable({x:21,y:10},flFrostMissionGates(s))).toBe(true);
  if(g.id!==id('keeper')){const before=JSON.stringify({s,h});expect(flFrostApplyMission(s,h,g.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(before);}
  const restored=JSON.parse(JSON.stringify(s));expect(flFrostMissionValid(restored)).toBe(true);expect(flFrostMissionPreserved(s,restored)).toBe(true);
 }
 expect(seen).toEqual(['keeper','valleyCamp','supplyToken','keeper','mountainScout','climber','keeper','iceSeal','summitKeeper','guardian','keeper','bossGate','frostDragon','keeper'].map(id));
 expect(s.stage).toBe(4);expect(h).toEqual({gold:300,xp:260,crystals:13,souls:0});expect(s.claimed).not.toContain(id('secretGate'));expect(s.claimed).not.toContain(id('frozenCache'));
 const bad=JSON.parse(JSON.stringify(s)) as FrostMissionState;bad.claimed=bad.claimed.filter(k=>k!==id('supplyToken'));expect(flFrostMissionValid(bad)).toBe(false);expect(flFrostMissionPreserved(s,bad)).toBe(false);
 const stale=JSON.parse(JSON.stringify(s)) as FrostMissionState;stale.stage=1;expect(flFrostMissionValid(stale)).toBe(false);expect(flFrostMissionPreserved(s,stale)).toBe(false);
});
it('the two permits are not collectible flags and cannot be forged by visiting a future site',()=>{
 const s=create(),h=wallet();act(s,h,'keeper');
 expect(flFrostMissionPlan(s,id('mountainScout'))).toBeNull();walk(s,id('supplyToken'));expect(flFrostApplyMission(s,h,id('supplyToken'))).toBe(false);act(s,h,'valleyCamp');act(s,h,'supplyToken');
 expect(s.stage).toBe(1);expect(flFrostMissionGates(s).size).toBe(0);act(s,h,'keeper');expect([...flFrostMissionGates(s)]).toEqual(['lowerPermit']);act(s,h,'mountainScout');act(s,h,'climber');
 expect(flFrostMissionGates(s).has('highPermit')).toBe(false);act(s,h,'keeper');expect([...flFrostMissionGates(s)]).toEqual(['lowerPermit','highPermit']);
 const forged=create();forged.stage=2;expect(flFrostMissionValid(forged)).toBe(false);
});
it('surface cache and ice cavern are optional, only the unique Warden death permits the chest, each pays once',()=>{
 const s=create(),h=wallet();expect(flFrostOptionalGoal(s,'cache')).toBeNull();expect(flFrostOptionalGoal(s,'cavern')).toBeNull();act(s,h,'keeper');act(s,h,'frozenCache');expect(h.gold).toBe(55);expect(h.crystals).toBe(3);expect(flFrostOptionalGoal(s,'cache')).toBeNull();expect(flFrostApplyMission(s,h,id('frozenCache'))).toBe(false);
 act(s,h,'valleyCamp');act(s,h,'supplyToken');act(s,h,'keeper');expect(flFrostOptionalGoal(s,'cavern')?.id).toBe(id('secretGate'));act(s,h,'secretGate');
 expect(flFrostOptionalGoal(s,'cavern')?.id).toBe(id('cavernWarden'));walk(s,id('secretChest'));expect(flFrostApplyMission(s,h,id('secretChest'))).toBe(false);walk(s,id('cavernWarden'));defeatFixture(s,id('cavernWarden'));act(s,h,'secretChest');
 expect(h.gold).toBe(230);expect(h.crystals).toBe(8);expect(flFrostOptionalGoal(s,'cavern')).toBeNull();expect(flFrostApplyMission(s,h,id('secretChest'))).toBe(false);
 expect(s.stage).toBe(2);expect(flFrostMissionGoal(s)?.id).toBe(id('mountainScout'));expect(flFrostMissionValid(s)).toBe(true);
});
