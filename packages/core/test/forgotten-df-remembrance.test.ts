import {expect,it} from 'vitest';
import fs from 'node:fs';
import {DF_REMEMBRANCE_REWARD,DF_REMEMBRANCE_STEPS,flDfRemembranceGoal} from '../src/forgottenDeadForestRemembrance';
import {DEAD_FOREST_MAP as map} from '../src/forgottenDeadForestMap';
import {flCreateDeadForest,flReadDeadForest,flDfMove,flDfPath,flDfRemember,flDfInteractResource,FL_DF_COMBAT_ADAPTER,flDeadForestPreservesProgress} from '../src/forgottenDeadForestCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {dfContractAccept,dfContractBoard} from '../src/forgottenDeadForestContracts';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('real quest sequence, exact one-time reward and travel/save retention '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;
 const active=flRebirthActive(w);active.activeRegion='deadforest';const s=structuredClone(active.regions.deadforest!),h=structuredClone(active.hero);
 expect(s.remembrance).toBe(0);expect(flDfRemembranceGoal(s)?.id).toBe('deadforest:keeper');
 const task=dfContractBoard(s,s.contracts)[0];expect(dfContractAccept(s,s.contracts,task.id)).toBe(true);
 const old=structuredClone(s),before={gold:h.gold,xp:h.xp,crystals:h.crystals};
 expect(flDfRemember(s,h,'deadforest:shrine')).toBe(false);
 for(let i=0;i<DF_REMEMBRANCE_STEPS.length;i++){
 const goal=DF_REMEMBRANCE_STEPS[i],p=[...map.objects,...map.sites].find(r=>r.id===goal.id)!.p;
 for(const q of flDfPath(s,p,1))expect(flDfMove(s,q)).toBe(true);
 expect(s.remembrance).toBe(i); // actual walk never claims
 if(goal.id!=='deadforest:keeper')expect(flDfInteractResource(s,h,goal.id)).toBe(false); // story interaction already used / no generic side claim
 expect(flDfRemember(s,h,goal.id)).toBe(true);
 expect(s.remembrance).toBe(i+1);expect(flReadDeadForest(s)).toEqual(s);
 if(i<3)expect({gold:h.gold,xp:h.xp,crystals:h.crystals}).toEqual(before);
 }
 expect(flDfRemembranceGoal(s)).toBeNull();expect(flDfRemember(s,h,'deadforest:keeper')).toBe(false);
 expect({gold:h.gold-before.gold,xp:h.xp-before.xp,crystals:h.crystals-before.crystals}).toEqual(DF_REMEMBRANCE_REWARD);
 expect(s.claimed).toEqual(old.claimed);expect(s.kills).toEqual(old.kills);expect(s.contracts).toEqual(old.contracts);expect(s.stage).toBe(old.stage);
 for(const q of flDfPath(s,map.home))expect(flDfMove(s,q)).toBe(true);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'deadforest',local:s,hero:h},'crystal',...a);if(!out.ok)throw Error(out.reason);
 const a1=flRebirthActive(out.world),reload=flReadRebirthWorld(JSON.stringify(out.world),...a)!;
 const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'crystal',local:a1.regions.crystal!,hero:h},'deadforest',...a);if(!back.ok)throw Error(back.reason);
 const local=flRebirthActive(back.world).regions.deadforest!;expect(local.remembrance).toBe(4);expect(local.contracts).toEqual(old.contracts);
 expect(flDfRemember(local,h,'deadforest:keeper')).toBe(false);
 expect(flDeadForestPreservesProgress(local,{...local,remembrance:0})).toBe(false);
 expect(flPrepareRebirthCandidate(back.world,back.world.revision,{region:'deadforest',local:{...local,remembrance:0},hero:h},undefined,...a)).toEqual({ok:false,reason:'invalid'});
 if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
it('old absent migration only, invalid stages and pre-story claims refused',()=>{
 const fresh=flCreateDeadForest(),{remembrance,...legacy}=fresh;expect(flReadDeadForest(legacy)?.remembrance).toBe(0);
 for(const v of [null,{},-1,1,4,5,3.2,'1'])expect(flReadDeadForest({...legacy,remembrance:v})).toBeNull();
 expect(flDfRemembranceGoal(fresh)).toBeNull();
});
