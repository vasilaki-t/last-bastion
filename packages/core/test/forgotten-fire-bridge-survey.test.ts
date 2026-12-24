import {it,expect} from 'vitest';
import fs from 'node:fs';
import {FIRE_BRIDGE_PATH,FIRE_BRIDGE_REWARD,flFireBridgeTarget,flFireBridgeGoal} from '../src/forgottenFireBridgeSurvey';
import {FIRE_LANDS_MAP as map} from '../src/forgottenFireLandsMap';
import {flCreateFireLands,flReadFireLands,flFireMove,flFirePath,flFireBridgeSurvey,flFireReturn,flFireGates,flFireLandsPreservesProgress,FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {fireContractAccept,fireContractBoard} from '../src/forgottenFireLandsContracts';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('actual cardinal bridge crossing, interrupted partial and retained completed quest '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;
 const active=flRebirthActive(w);active.activeRegion='fire';const s=structuredClone(active.regions.fire!),h=structuredClone(active.hero);
 const task=fireContractBoard(s,s.contracts)[0];expect(fireContractAccept(s,s.contracts,task.id)).toBe(true);const prior=structuredClone(s),before={gold:h.gold,xp:h.xp,crystals:h.crystals};
 expect(s.bridgeSurvey).toBe(0);expect(s.bridgeProgress).toBe(0);
 for(let i=0;i<2;i++){const p=flFireBridgeTarget(s);if(!p)throw Error('missing target');for(const q of flFirePath(s,p,i===0?1:0))expect(flFireMove(s,q)).toBe(true);expect(s.bridgeSurvey).toBe(i);expect(flFireBridgeSurvey(s,h)).toBe(true);}
 expect(s.bridgeSurvey).toBe(2);
 expect(FIRE_BRIDGE_PATH.map(p=>map.walkable(p,flFireGates(s)))).toEqual([true,true,true,true,true]);expect(FIRE_BRIDGE_PATH.slice(1,4).map(p=>map.terrain(p))).toEqual(['bridge','bridge','bridge']);
 expect(flFireMove(s,FIRE_BRIDGE_PATH[1])).toBe(true);expect(s.bridgeProgress).toBe(1);expect(flReadFireLands(s)).toEqual(s);
 expect(flReadFireLands({...s,hero:FIRE_BRIDGE_PATH[0]})).toBeNull();
 expect(flFireMove(s,FIRE_BRIDGE_PATH[0])).toBe(true);expect(s.bridgeProgress).toBe(0);expect(s.bridgeSurvey).toBe(2);
 expect(flFireMove(s,FIRE_BRIDGE_PATH[4])).toBe(false);expect(flFireBridgeSurvey(s,h)).toBe(false);
 const copy=structuredClone(s),hh=structuredClone(h);expect(flFireMove(copy,FIRE_BRIDGE_PATH[1])).toBe(true);if(copy.claimed.includes('fire:portal')){hh.returnCd=0;expect(flFireReturn(copy,hh)).toBe(true);expect(copy.bridgeProgress).toBe(0);expect(copy.bridgeSurvey).toBe(2);}
 for(const p of FIRE_BRIDGE_PATH.slice(1)){expect(flFireMove(s,p)).toBe(true);expect(flReadFireLands(s)).toEqual(s);}
 expect(s.bridgeSurvey).toBe(3);expect(s.bridgeProgress).toBe(0);expect(s.hero).toEqual(FIRE_BRIDGE_PATH[4]);expect({gold:h.gold,xp:h.xp,crystals:h.crystals}).toEqual(before);
 const keeper=flFireBridgeTarget(s);if(!keeper)throw Error('no keeper');for(const q of flFirePath(s,keeper,1))expect(flFireMove(s,q)).toBe(true);expect(flFireBridgeSurvey(s,h)).toBe(true);expect(s.bridgeSurvey).toBe(4);expect(flFireBridgeGoal(s)).toBeNull();expect(flFireBridgeSurvey(s,h)).toBe(false);expect({gold:h.gold-before.gold,xp:h.xp-before.xp,crystals:h.crystals-before.crystals}).toEqual(FIRE_BRIDGE_REWARD);
 expect(s.contracts).toEqual(prior.contracts);expect(s.stage).toBe(prior.stage);expect(s.kills).toEqual(prior.kills);expect(s.claimed).toEqual(prior.claimed);
 for(const q of flFirePath(s,map.home))expect(flFireMove(s,q)).toBe(true);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'fire',local:s,hero:h},'winter',...a);if(!out.ok)throw Error(out.reason);
 const reload=flReadRebirthWorld(JSON.stringify(out.world),...a)!;const a1=flRebirthActive(reload);
 const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'winter',local:a1.regions.winter!,hero:h},'fire',...a);if(!back.ok)throw Error(back.reason);
 const local=flRebirthActive(back.world).regions.fire!;expect(local.bridgeSurvey).toBe(4);expect(local.contracts).toEqual(prior.contracts);expect(flFireLandsPreservesProgress(local,{...local,bridgeSurvey:0})).toBe(false);expect(flPrepareRebirthCandidate(back.world,back.world.revision,{region:'fire',local:{...local,bridgeSurvey:0},hero:h},undefined,...a)).toEqual({ok:false,reason:'invalid'});if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
it('absent pair migration only, invalid/orphan partial refused',()=>{const {bridgeSurvey,bridgeProgress,...old}=flCreateFireLands();expect(flReadFireLands(old)?.bridgeSurvey).toBe(0);expect(flReadFireLands({...old,bridgeSurvey:0})).toBeNull();expect(flReadFireLands({...old,bridgeProgress:0})).toBeNull();for(const v of [null,{},-1,1,4,5,3.2,'1'])expect(flReadFireLands({...old,bridgeSurvey:v,bridgeProgress:0})).toBeNull();});
