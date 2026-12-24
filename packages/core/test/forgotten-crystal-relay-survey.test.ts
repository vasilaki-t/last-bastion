import {expect,it} from 'vitest';
import fs from 'node:fs';
import {CM_RELAY_REWARD,CM_RELAY_STEPS,flCmRelayGoal} from '../src/forgottenCrystalRelaySurvey';
import {CRYSTAL_MINES_MAP as map} from '../src/forgottenCrystalMinesMap';
import {flCreateCrystalMines,flReadCrystalMines,flCmMove,flCmPath,flCmRelayInteract,flCmInteractResource,FL_CM_COMBAT_ADAPTER,flCrystalMinesPreservesProgress} from '../src/forgottenCrystalMinesCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {cmContractAccept,cmContractBoard} from '../src/forgottenCrystalMinesContracts';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('real quest sequence, exact one-time reward and travel/save retention '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;
 const active=flRebirthActive(w);active.activeRegion='crystal';const s=structuredClone(active.regions.crystal!),h=structuredClone(active.hero);
 expect(s.relaySurvey).toBe(0);expect(flCmRelayGoal(s)?.id).toBe('crystal:keeper');
 const task=cmContractBoard(s,s.contracts)[0];expect(cmContractAccept(s,s.contracts,task.id)).toBe(true);
 const old=structuredClone(s),before={gold:h.gold,xp:h.xp,crystals:h.crystals};
 expect(flCmRelayInteract(s,h,'crystal:relay')).toBe(false);
 for(let i=0;i<CM_RELAY_STEPS.length;i++){
 const goal=CM_RELAY_STEPS[i],p=[...map.objects,...map.sites].find(r=>r.id===goal.id)!.p;
 for(const q of flCmPath(s,p,1))expect(flCmMove(s,q)).toBe(true);
 expect(s.relaySurvey).toBe(i); // actual walk never claims
 if(goal.id!=='crystal:keeper')expect(flCmInteractResource(s,h,goal.id)).toBe(false); // story interaction already used / no generic side claim
 expect(flCmRelayInteract(s,h,goal.id)).toBe(true);
 expect(s.relaySurvey).toBe(i+1);expect(flReadCrystalMines(s)).toEqual(s);
 if(i<3)expect({gold:h.gold,xp:h.xp,crystals:h.crystals}).toEqual(before);
 }
 expect(flCmRelayGoal(s)).toBeNull();expect(flCmRelayInteract(s,h,'crystal:keeper')).toBe(false);
 expect({gold:h.gold-before.gold,xp:h.xp-before.xp,crystals:h.crystals-before.crystals}).toEqual(CM_RELAY_REWARD);
 expect(s.claimed).toEqual(old.claimed);expect(s.kills).toEqual(old.kills);expect(s.contracts).toEqual(old.contracts);expect(s.stage).toBe(old.stage);
 for(const q of flCmPath(s,map.home))expect(flCmMove(s,q)).toBe(true);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'crystal',local:s,hero:h},'deadforest',...a);if(!out.ok)throw Error(out.reason);
 const a1=flRebirthActive(out.world),reload=flReadRebirthWorld(JSON.stringify(out.world),...a)!;
 const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'deadforest',local:a1.regions.deadforest!,hero:h},'crystal',...a);if(!back.ok)throw Error(back.reason);
 const local=flRebirthActive(back.world).regions.crystal!;expect(local.relaySurvey).toBe(4);expect(local.contracts).toEqual(old.contracts);
 expect(flCmRelayInteract(local,h,'crystal:keeper')).toBe(false);
 expect(flCrystalMinesPreservesProgress(local,{...local,relaySurvey:0})).toBe(false);
 expect(flPrepareRebirthCandidate(back.world,back.world.revision,{region:'crystal',local:{...local,relaySurvey:0},hero:h},undefined,...a)).toEqual({ok:false,reason:'invalid'});
 if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
it('old absent migration only, invalid stages and pre-story claims refused',()=>{
 const fresh=flCreateCrystalMines(),{relaySurvey,...legacy}=fresh;expect(flReadCrystalMines(legacy)?.relaySurvey).toBe(0);
 for(const v of [null,{},-1,1,4,5,3.2,'1'])expect(flReadCrystalMines({...legacy,relaySurvey:v})).toBeNull();
 expect(flCmRelayGoal(fresh)).toBeNull();
});
