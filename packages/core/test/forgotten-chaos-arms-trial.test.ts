import {it,expect} from 'vitest';
import fs from 'node:fs';
import {CHAOS_ARMS_IDS,CHAOS_ARMS_REWARD} from '../src/forgottenChaosArmsTrial';
import {CHAOS_LANDS_MAP as map} from '../src/forgottenChaosLandsMap';
import {flCreateChaosLands,flReadChaosLands,flChaosMove,flChaosPath,flChaosArmsTrial,flChaosAvailable,flChaosStep,flChaosEquip,flChaosAbility,flChaosLandsPreservesProgress,FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {chaosContractAccept,chaosContractBoard} from '../src/forgottenChaosLandsContracts';
import {flGridDistance} from '../src/forgottenRegionalCombat';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('five actual weapon hits, save/revisit and once-only reward '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;
 const active=flRebirthActive(w);active.activeRegion='chaos';const s=structuredClone(active.regions.chaos!),h=structuredClone(active.hero);
 const task=chaosContractBoard(s,s.contracts)[0];expect(chaosContractAccept(s,s.contracts,task.id)).toBe(true);const prior=structuredClone(s);
 const keeper=map.objects.find(o=>o.id==='chaos:keeper')!.p;
 expect(s.armsTrial).toBe(0);expect(s.armsProof).toEqual([]);for(const q of flChaosPath(s,keeper,1))expect(flChaosMove(s,q)).toBe(true);expect(flChaosArmsTrial(s,h)).toBe(true);expect(s.armsTrial).toBe(1);expect(flChaosArmsTrial(s,h)).toBe(false);
 if(h.abilityCd===0){flChaosAbility(s,h,w.v===4?w.cycle:'0');expect(s.armsProof).toEqual([]);}
 for(let i=1;i<5;i++)expect(flChaosEquip(h,i,null)).toBe(true);
 for(const id of CHAOS_ARMS_IDS){
  expect(flChaosEquip(h,0,id)).toBe(true);expect(s.armsProof).not.toContain(id);
  const m=flChaosAvailable(s).filter(m=>!m.raid).sort((a,b)=>flGridDistance(s.hero,a.p)-flGridDistance(s.hero,b.p))[0];if(!m)throw Error('no live enemy');
  for(const q of flChaosPath(s,m.p,1,true))expect(flChaosMove(s,q)).toBe(true);
  expect(s.armsProof).not.toContain(id);const from=h.weaponCrit?.[id]??0;
  for(let i=0;i<30&&!s.armsProof.includes(id);i++)flChaosStep(s,h,m.id,true,w.v===4?w.cycle:'0');
  expect(s.armsProof).toContain(id);expect(h.weaponCrit?.[id]).not.toBe(from);expect(flReadChaosLands(s)).toEqual(s);
 }
 expect(s.armsProof).toEqual(CHAOS_ARMS_IDS);
 for(const q of flChaosPath(s,keeper,1))expect(flChaosMove(s,q)).toBe(true);
 const before={gold:h.gold,xp:h.xp,crystals:h.crystals};
 expect(flChaosArmsTrial(s,h)).toBe(true);expect(s.armsTrial).toBe(2);expect(flChaosArmsTrial(s,h)).toBe(false);expect({gold:h.gold-before.gold,xp:h.xp-before.xp,crystals:h.crystals-before.crystals}).toEqual(CHAOS_ARMS_REWARD);
 expect(s.contracts).toEqual(prior.contracts);expect(s.stage).toBe(prior.stage);expect(s.claimed).toEqual(prior.claimed);
 for(const q of flChaosPath(s,map.home))expect(flChaosMove(s,q)).toBe(true);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'chaos',local:s,hero:h},'fire',...a);if(!out.ok)throw Error(out.reason);
 const reload=flReadRebirthWorld(JSON.stringify(out.world),...a)!;const a1=flRebirthActive(reload);
 const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'fire',local:a1.regions.fire!,hero:h},'chaos',...a);if(!back.ok)throw Error(back.reason);
 const local=flRebirthActive(back.world).regions.chaos!;expect(local.armsTrial).toBe(2);expect(local.armsProof).toEqual(CHAOS_ARMS_IDS);expect(local.contracts).toEqual(prior.contracts);expect(flChaosLandsPreservesProgress(local,{...local,armsTrial:0,armsProof:[]})).toBe(false);expect(flReadChaosLands({...local,armsProof:['sword','sword','axe','hammer','hook']})).toBeNull();expect(flReadChaosLands({...local,armsProof:['sword']})).toBeNull();if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
it('absent pair migration only and no pre-story proof',()=>{const {armsTrial,armsProof,...old}=flCreateChaosLands();expect(flReadChaosLands(old)?.armsTrial).toBe(0);expect(flReadChaosLands({...old,armsTrial:0})).toBeNull();expect(flReadChaosLands({...old,armsTrial:1,armsProof:[]})).toBeNull();expect(flReadChaosLands({...old,armsTrial:0,armsProof:['sword']})).toBeNull();});
