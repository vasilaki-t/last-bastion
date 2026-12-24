import {it,expect} from 'vitest';
import fs from 'node:fs';
import {FL_HOME,FL_OBJECTS,flAbility,flInteract,flMove,flPath,flStartRaid,flStep,flSetPeriodicRaids,readForgottenLands,serializeForgottenLands,type FlState} from '../src/forgottenLands';
import {flMigrateWorld} from '../src/forgottenWorldTransition';
import {flReadRebirthWorld,flPrepareRebirthCandidate,flRebirthActive} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
const completed=()=>readForgottenLands(fs.readFileSync(new URL('./fixtures/natural-green-complete-v1.json',import.meta.url),'utf8'))!;
function closeFinal(s:FlState){const raid=s.mobs.filter(m=>m.raid);expect(raid.length).toBeGreaterThan(0);for(const m of raid.slice(0,-1)){m.hp=0;m.respawnAt=0;}const last=raid.at(-1)!;last.hp=1;last.p={x:FL_HOME.x-1,y:FL_HOME.y};s.hero={...FL_HOME};s.abilityCd=0;s.abilityUnlocked=true;}
it('actual last story raid ability immediately saves and unlocks real next region, no duplicate victory reward',()=>{
 const s=completed();s.completed=false;s.quest=5;s.defense=2;s.patrolRaids=0;s.hero={...FL_HOME};s.mobs=s.mobs.filter(m=>!m.id.startsWith('east'));s.landmarks=s.landmarks.filter(id=>!id.startsWith('east'));s.raidActive=false;s.nextRaidAt=0;
 expect(flStartRaid(s)).toBe(true);closeFinal(s);expect(readForgottenLands(serializeForgottenLands(s))).not.toBeNull();
 expect(flAbility(s)).toBe(true);expect(s.defense).toBe(3);expect(s.raidActive).toBe(false);expect(s.nextRaidAt).toBe(0);expect(s.mobs.some(m=>m.raid)).toBe(false);const gold=s.gold;
 const loaded=readForgottenLands(serializeForgottenLands(s));expect(loaded).toEqual(s);flStep(s);expect(s.defense).toBe(3);expect(s.gold).toBe(gold);
 const elder=FL_OBJECTS.find(o=>o.id==='elder')!.p;for(const p of flPath(s,s.hero,elder,1))expect(flMove(s,p)).toBe(true);expect(flInteract(s,'elder')).toBe(true);expect(s.completed).toBe(true);expect(s.unlockedSlots).toBe(2);
 for(const p of flPath(s,s.hero,FL_HOME))expect(flMove(s,p)).toBe(true);
 const migrated=flMigrateWorld(serializeForgottenLands(s));const w=flReadRebirthWorld(JSON.stringify(migrated),...a);if(!w)throw Error('legacy world migration failed');const out=flPrepareRebirthCandidate(w,w.revision,{region:'green',state:s},'deadforest',...a);if(!out.ok)throw Error(out.reason);
 expect(flRebirthActive(out.world).activeRegion).toBe('deadforest');expect(flRebirthActive(out.world).hero.unlockedSlots).toBe(2);expect(flRebirthActive(out.world).regions.deadforest?.stage).toBe(0);
 expect(flReadRebirthWorld(JSON.stringify(out.world),...a)).not.toBeNull();
});
it('actual final patrol ability commits once; optional periodic final still commits once',()=>{
 for(const periodic of [false,true]){
 const s=completed();s.hero={...FL_HOME};s.raidActive=false;s.nextRaidAt=0;
 if(periodic){s.hero={x:24,y:18};expect(flSetPeriodicRaids(s,true)).toBe(true);s.periodicRaid!.dueAt=s.tick+1;flStep(s);}else expect(flStartRaid(s)).toBe(true);
 closeFinal(s);const prior=s.patrolRaids;expect(flAbility(s)).toBe(true);expect(s.raidActive).toBe(false);expect(s.patrolRaids).toBe(prior+Number(!periodic));expect(readForgottenLands(serializeForgottenLands(s))).toEqual(s);
 const gold=s.gold;flStep(s);expect(s.gold).toBe(gold);expect(s.patrolRaids).toBe(prior+Number(!periodic));
 }
});

it('scaled actual raid hit with fractional bastion health is saveable; corrupt health rejected',()=>{
 const s=completed();s.hero={...FL_HOME};s.raidActive=false;s.nextRaidAt=0;expect(flStartRaid(s)).toBe(true);
 // Isolate the actual damage calculation by placing one valid attacker next to the bastion.
 const raider=s.mobs.find(m=>m.raid)!;raider.p={x:24,y:18};raider.cd=0;
 const prior=s.bastionHp;flStep(s,undefined,undefined,false,'1');expect(s.bastionHp).toBeLessThan(prior);expect(Number.isInteger(s.bastionHp)).toBe(false);
 expect(readForgottenLands(serializeForgottenLands(s))).toEqual(s);
 for(const hp of [0,-1,Infinity,NaN,s.bastionMax+.1])expect(readForgottenLands(serializeForgottenLands({...s,bastionHp:hp}))).toBeNull();
});
