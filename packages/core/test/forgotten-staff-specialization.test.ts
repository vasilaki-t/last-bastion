import {readFileSync} from 'node:fs';
import {it,expect} from 'vitest';
import * as G from '../src/forgottenLands';
import * as DF from '../src/forgottenDeadForestCombat';
import * as CM from '../src/forgottenCrystalMinesCombat';
import * as M from '../src/forgottenCursedMarshCombat';
import * as W from '../src/forgottenFrostMountainsCombat';
import * as F from '../src/forgottenFireLandsCombat';
import * as K from '../src/forgottenChaosLandsCombat';
import {DEAD_FOREST_MAP} from '../src/forgottenDeadForestMap';
import {CRYSTAL_MINES_MAP} from '../src/forgottenCrystalMinesMap';
import {CURSED_MARSH_MAP} from '../src/forgottenCursedMarshMap';
import {FROST_MOUNTAINS_MAP} from '../src/forgottenFrostMountainsMap';
import {FIRE_LANDS_MAP} from '../src/forgottenFireLandsMap';
import {CHAOS_LANDS_MAP} from '../src/forgottenChaosLandsMap';
import {flReadChaosWorld,flRestoreChaosWorldGreen} from '../src/forgottenChaosWorld';
import {flWeaponPreview} from '../src/forgottenGearPreview';
import {flChooseStaffSpecialization,type FlStaffChoice} from '../src/forgottenStaffSpecialization';
import {flLifestealHeal} from '../src/forgottenCombatRules';
import {flGridCombatReach,flGridPath} from '../src/forgottenRegionalCombat';
const adapters=[DF.FL_DF_COMBAT_ADAPTER,CM.FL_CM_COMBAT_ADAPTER,M.FL_MARSH_COMBAT_ADAPTER,W.FL_FROST_COMBAT_ADAPTER,F.FL_FIRE_COMBAT_ADAPTER,K.FL_CHAOS_COMBAT_ADAPTER] as const;
const raw=readFileSync(new URL('fixtures/natural-chaos-complete-v3.json',import.meta.url),'utf8'),world=flReadChaosWorld(raw,...adapters)!;
if(!world)throw Error('actual natural save invalid');
const green=flRestoreChaosWorldGreen(world,...adapters)!;if(!green)throw Error('green restore');
const region=(id:string,s:any,h:any,grid:any,move:any,step:any,upgrade:any,defs:any,smith:G.FlPoint)=>({id,s,h,grid,move,step,upgrade,defs,smith});
const rs=[
 region('green',green,green,(s:G.FlState)=>({width:G.FL_WIDTH,height:G.FL_HEIGHT,walkable:(p:G.FlPoint)=>G.flWalkable(p,s)}),G.flMove,(s:any,h:any,id:string)=>G.flStep(s,id,undefined,true), (s:any,h:any)=>G.flUpgradeWeapon(s,'staff'),G.FL_MOBS,G.FL_OBJECTS.find(o=>o.id==='smith')!.p),
 region('deadforest',world.regions.deadforest,world.hero,DF.flDfGrid,DF.flDfMove,(s:any,h:any,id:string)=>DF.flDfStep(s,h,id,true),(s:any,h:any)=>DF.flDfUpgrade(s,h,'staff'),DF.DF_MOBS,DEAD_FOREST_MAP.objects.find(o=>o.id==='deadforest:merchant')!.p),
 region('crystal',world.regions.crystal,world.hero,CM.flCmGrid,CM.flCmMove,(s:any,h:any,id:string)=>CM.flCmStep(s,h,id,true),(s:any,h:any)=>CM.flCmUpgrade(s,h,'staff'),CM.CM_MOBS,CRYSTAL_MINES_MAP.objects.find(o=>o.id==='crystal:merchant')!.p),
 region('marsh',world.regions.marsh,world.hero,M.flMarshGrid,M.flMarshMove,(s:any,h:any,id:string)=>M.flMarshStep(s,h,id,'0'),(s:any,h:any)=>M.flMarshUpgrade(s,h,'staff'),M.MARSH_MOBS,CURSED_MARSH_MAP.objects.find(o=>o.id==='marsh:merchant')!.p),
 region('winter',world.regions.winter,world.hero,W.flFrostGrid,W.flFrostMove,(s:any,h:any,id:string)=>W.flFrostStep(s,h,id,true),(s:any,h:any)=>W.flFrostUpgrade(s,h,'staff'),W.FROST_MOBS,FROST_MOUNTAINS_MAP.objects.find(o=>o.id==='frost:merchant')!.p),
 region('fire',world.regions.fire,world.hero,F.flFireGrid,F.flFireMove,(s:any,h:any,id:string)=>F.flFireStep(s,h,id,true),(s:any,h:any)=>F.flFireUpgrade(s,h,'staff'),F.FIRE_MOBS,FIRE_LANDS_MAP.objects.find(o=>o.id==='fire:merchant')!.p),
 region('chaos',world.regions.chaos,world.hero,K.flChaosGrid,K.flChaosMove,(s:any,h:any,id:string)=>K.flChaosStep(s,h,id,true),(s:any,h:any)=>K.flChaosUpgrade(s,h,'staff'),K.CHAOS_MOBS,CHAOS_LANDS_MAP.objects.find(o=>o.id==='chaos:merchant')!.p)
];
const check=(b:boolean,msg:string)=>{if(!b)throw Error(msg)};
const close=(a:number,b:number)=>Math.abs(a-b)<1e-7;
for(const r of rs)it('actual '+r.id+' rank5 staff range, real attack, fifth phase, cooldown, lifesteal and paid upgrades',()=>{
 const s=structuredClone(r.s),h=r.id==='green'?s:structuredClone(r.h);
 // Actual legal smith/merchant route and four real upgrade purchases from
 // previously earned natural wallet; controlled clone, no save writes.
 for(const p of flGridPath(r.grid(s),s.hero,r.smith,r.id==='green'?1:2))check(r.move(s,p),'route failed '+r.id);
 const earnedCrystals=h.crystals;let purchases=0;while(h.weaponLevels.staff<5){check(r.upgrade(s,h),'upgrade failed '+r.id);purchases++;}
 check(earnedCrystals-h.crystals===40&&purchases===4,'bad actual cost');
 h.slots=['staff',null,null,null,null];h.pet=null;
 const g=r.grid(s);let hero:G.FlPoint|undefined;
 for(let y=1;y<g.height-1&&!hero;y++)for(let x=1;x<g.width-6;x++)if([0,1,2,3,4,5].every(d=>g.walkable({x:x+d,y}))&&[3,4,5].every(d=>flGridCombatReach(g,{x,y},{x:x+d,y},d))){hero={x,y};break;}
 check(!!hero,'no actual straight path '+r.id);
 const m=s.mobs.filter((m:any)=>!m.raid&&r.defs[m.kind].range===1&&r.defs[m.kind].respawn>0).sort((a:any,b:any)=>r.defs[b.kind].hp-r.defs[a.kind].hp)[0];
 check(!!m,'no actor fixture');const initial=JSON.stringify({s,...(r.id==='green'?{}:{h})});
 const results:any[]=[];
 for(const mode of ['neutral','focus','reach'] as FlStaffChoice[])for(const distance of [3,4,5])for(const phase of [0,4]){
  const clone=JSON.parse(initial),a=clone.s,b=r.id==='green'?a:clone.h;
  if(mode!=='neutral')check(flChooseStaffSpecialization(b,mode,true,false),'choose '+mode);
  a.hero={...hero};a.mobs=[{...m,p:{x:hero!.x+distance,y:hero!.y},hp:r.defs[m.kind].hp,cd:0,respawnAt:0}];a.raidActive=false;a.tick=3;delete a.periodicRaid;
  b.weaponCd=[0,0,0,0,0];b.weaponCrit={sword:0,axe:0,hammer:0,staff:phase,hook:0};b.hp=G.flMaxHp(b)-50;
  const hp=a.mobs[0].hp,heroHp=b.hp,preview=flWeaponPreview(b,'staff'),expected=distance<=preview.range?(phase===4?preview.fifth:preview.normal):0;
  expect(G.flEquippedRange(b)).toBe(preview.range);expect(flGridPath(r.grid(a),a.hero,a.mobs[0].p,G.flEquippedRange(b),true).length).toBe(Math.max(0,distance-preview.range));
  r.step(a,b,m.id);
  const delta=hp-a.mobs[0].hp;check(close(delta,expected),r.id+' '+mode+' distance'+distance+' phase'+phase+' '+delta+' != '+expected);
  check(b.weaponCrit.staff===(expected?(phase+1)%5:phase),'phase');
  check(b.weaponCd[0]===(expected?preview.interval:0),'cooldown');
  check(close(b.hp-heroHp,flLifestealHeal(delta,b.stats.lifesteal,G.flMaxHp(b))),'lifesteal '+r.id+' '+(b.hp-heroHp));
  results.push({mode,distance,phase,damage:delta,cd:b.weaponCd[0],range:preview.range});
 }
 expect(results).toHaveLength(18);
});

import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate,flPreviewRebirth} from '../src/forgottenRebirthWorld';
import {flReadGreenWorldSave,flMigrateGreenSave} from '../src/forgottenWorldSave';
import {chaosContractBoard,chaosContractAccept} from '../src/forgottenChaosLandsContracts';
import {chaosContractRouteKey} from '../src/forgottenChaosContractGuide';
import type {FlChaosRegion} from '../src/forgottenChaosWorld';
import {flStaffSpecializationCard} from '../../debug-view/src/forgottenStaffSpecializationView';
const methods:Record<string,{home:G.FlPoint;choose:(s:any,h:any,mode:FlStaffChoice)=>boolean}>={
 green:{home:G.FL_HOME,choose:(s,h,mode)=>G.flSpecializeStaff(s,mode)},
 deadforest:{home:DEAD_FOREST_MAP.home,choose:DF.flDfSpecializeStaff},
 crystal:{home:CRYSTAL_MINES_MAP.home,choose:CM.flCmSpecializeStaff},
 marsh:{home:CURSED_MARSH_MAP.home,choose:M.flMarshSpecializeStaff},
 winter:{home:FROST_MOUNTAINS_MAP.home,choose:W.flFrostSpecializeStaff},
 fire:{home:FIRE_LANDS_MAP.home,choose:F.flFireSpecializeStaff},
 chaos:{home:CHAOS_LANDS_MAP.home,choose:K.flChaosSpecializeStaff},
};
it('legacy v1 neutral saves byte-compatible and canonical optional rank5 ownership',()=>{
 const s=G.newForgottenLands(),old=G.serializeForgottenLands(s);
 expect(G.serializeForgottenLands(G.readForgottenLands(old)!)).toBe(old);
 const w=flMigrateGreenSave(old)!;expect(w.hero).not.toHaveProperty('staffSpecialization');expect(w.regions.green).not.toHaveProperty('staffSpecialization');
 expect(G.readForgottenLands(JSON.stringify({...s,staffSpecialization:'focus'}))).toBeNull();
 const hero=structuredClone(s);hero.owned.push('staff');hero.weaponLevels.staff=5;hero.staffSpecialization='focus';
 const valid=flMigrateGreenSave(JSON.stringify(hero))!;expect(valid.hero.staffSpecialization).toBe('focus');expect(valid.regions.green).not.toHaveProperty('staffSpecialization');
 expect(flReadGreenWorldSave(JSON.stringify(valid))).toEqual(valid);
 expect(flReadGreenWorldSave(JSON.stringify({...valid,regions:{green:{...valid.regions.green,staffSpecialization:'focus'}}}))).toBeNull();
 for(const bad of ['neutral','wrong',1,null])expect(G.readForgottenLands(JSON.stringify({...hero,staffSpecialization:bad}))).toBeNull();
});
it.each(['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])('actual %s travels seven regions, reverses at each merchant, retains data and resets on voluntary rebirth',file=>{
 let w=flReadRebirthWorld(readFileSync(new URL('fixtures/'+file,import.meta.url),'utf8'),...adapters)!;
 expect(w).not.toBeNull();expect(flRebirthActive(w).hero).not.toHaveProperty('staffSpecialization');
 expect(flReadRebirthWorld(JSON.stringify(w),...adapters)).toEqual(w);
 const route=['chaos','fire','winter','marsh','crystal','deadforest','green','deadforest','crystal','marsh','winter','fire','chaos'] as FlChaosRegion[];
 for(let i=0;i<route.length;i++){
  const regionId=route[i],r=rs.find(r=>r.id===regionId)!,m=methods[regionId],active=flRebirthActive(w);
  expect(active.activeRegion).toBe(regionId);
  const s:any=regionId==='green'?flRestoreChaosWorldGreen(active,...adapters)!:structuredClone(active.regions[regionId]);
  const h:any=regionId==='green'?s:structuredClone(active.hero);
  const before=JSON.stringify(h);const bad=structuredClone(s);bad.hero={...m.home};if(regionId!=='green')expect(m.choose(bad,h,'reach')).toBe(false);
  expect(JSON.stringify(h)).toBe(before);
  // Actual path to smith, paid upgrades only once (natural earned crystals).
  for(const p of flGridPath(r.grid(s),s.hero,r.smith,regionId==='green'?1:2))expect(r.move(s,p)).toBe(true);
  const crystal=h.crystals;while(h.weaponLevels.staff<5)expect(r.upgrade(s,h)).toBe(true);
  expect(crystal-h.crystals).toBe(i===0?40:0);
  const protectedState=()=>{const {staffSpecialization:_ignore,...rest}=h;return JSON.stringify(rest)};
  const stable=protectedState();const raid=structuredClone(s);raid.raidActive=true;
  // Region-local switch must refuse while any actual raid is active.
  if(regionId==='green'){const old=raid.staffSpecialization;expect(m.choose(raid,raid,'reach')).toBe(false);expect(raid.staffSpecialization).toBe(old);}
  else expect(m.choose(raid,h,'reach')).toBe(false);
  for(const mode of ['focus','reach','neutral'] as const){
   if(h.staffSpecialization!==(mode==='neutral'?undefined:mode))expect(m.choose(s,h,mode)).toBe(true);
   expect(protectedState()).toBe(stable);
   expect(h.staffSpecialization).toBe(mode==='neutral'?undefined:mode);
  }
  expect(m.choose(s,h,i%2?'reach':'focus')).toBe(true);
  const mode=h.staffSpecialization!;
  for(const p of flGridPath(r.grid(s),s.hero,m.home,1))expect(r.move(s,p)).toBe(true);
  const cap=regionId==='green'?{region:'green',state:s,pet:active.hero.pet}:{region:regionId,local:s,hero:h};
  const result=flPrepareRebirthCandidate(w,w.revision,cap as any,route[i+1],...adapters);
  expect(result.ok,JSON.stringify(result)).toBe(true);if(!result.ok)throw Error(result.reason);
  w=result.world;expect(flRebirthActive(w).hero.staffSpecialization).toBe(mode);
  expect(flRebirthActive(w).hero.weaponLevels.staff).toBe(5);
  expect(flReadRebirthWorld(JSON.stringify(w),...adapters)).toEqual(w);
 }
 const p=flPreviewRebirth(w,'vigor',...adapters)!;expect(p).not.toBeNull();expect(JSON.parse(p.backupRaw).v).toBe(w.v);
 const done=flPrepareRebirthCandidate(w,w.revision,{region:'rebirth',confirm:true,revision:w.revision,boon:'vigor',backupRaw:p.backupRaw},undefined,...adapters);
 expect(done.ok).toBe(true);if(!done.ok)throw Error(done.reason);
 expect(flRebirthActive(done.world).hero).not.toHaveProperty('staffSpecialization');expect(flRebirthActive(done.world).hero.weaponLevels.staff).toBe(1);expect(flRebirthActive(done.world).hero.owned).toEqual(['sword']);
});
it('actual Chaos path cache and exact mode cards respond to changed staff reach without slot change',()=>{
 const s=structuredClone(world.regions.chaos!),h=structuredClone(world.hero);h.slots=['staff',null,null,null,null];h.weaponLevels.staff=5;
 if(!s.contracts.active){const c=chaosContractBoard(s,s.contracts).find(q=>q.goals[0].kind==='hunt')!;expect(chaosContractAccept(s,s.contracts,c.id)).toBe(true);}
 const before=chaosContractRouteKey(s,h);h.staffSpecialization='focus';const focus=chaosContractRouteKey(s,h);h.staffSpecialization='reach';const reach=chaosContractRouteKey(s,h);
 expect(new Set([before,focus,reach]).size).toBe(3);
 const card=flStaffSpecializationCard(h,(_r,e)=>e,'0',true,false);expect(card).toContain('data-staff-specialization="reach"');expect(card).toContain('range 3');expect(card).toContain('range 4');expect(card).toContain('range 5');
 expect(flStaffSpecializationCard(h,(_r,e)=>e,'0',true,true)).toContain('Wait until the raid ends');
});

import {createCrystalTacticalDefense} from '../src/forgottenCrystalTacticalDefense';
import {createFrostPractice} from '../src/forgottenFrostPractice';
it('private capped Crystal and Frost runs remain exactly neutral for actual earned rank5 staff modes, no hero save change',()=>{
 for(const r of [rs.find(x=>x.id==='crystal')!,rs.find(x=>x.id==='winter')!]){
  const s=structuredClone(r.s),h=structuredClone(r.h);
  for(const p of flGridPath(r.grid(s),s.hero,r.smith,2))expect(r.move(s,p)).toBe(true);
  let spent=h.crystals;while(h.weaponLevels.staff<5)expect(r.upgrade(s,h)).toBe(true);expect(spent-h.crystals).toBe(40);
  if(r.id==='crystal')for(const p of flGridPath(r.grid(s),s.hero,{x:21,y:17},1))expect(r.move(s,p)).toBe(true);
  const factory=r.id==='crystal'?createCrystalTacticalDefense:createFrostPractice;
  const runs=['neutral','focus','reach'].map(mode=>{
   const a=structuredClone(h);if(mode!=='neutral')expect(flChooseStaffSpecialization(a,mode as FlStaffChoice,true,false)).toBe(true);
   const before=JSON.stringify({s,a});const run=(factory as any)(s,a);expect(run).not.toBeNull();return {run,a,before};
  });
  for(let i=0;i<180;i++){const snapshots=runs.map(({run})=>run.step());expect(snapshots[1]).toEqual(snapshots[0]);expect(snapshots[2]).toEqual(snapshots[0]);}
  for(const {a,before} of runs)expect(JSON.stringify({s,a})).toBe(before);
 }
});
