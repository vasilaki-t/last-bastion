import {it,expect} from 'vitest';
import fs from 'node:fs';
import {FROST_RECALL_STEPS,FROST_RECALL_REWARD,flFrostRecallGoal,flFrostRecallReady} from '../src/forgottenFrostRecallTrial';
import {FROST_MOUNTAINS_MAP as map} from '../src/forgottenFrostMountainsMap';
import {flCreateFrostMountains,flReadFrostMountains,flFrostMove,flFrostPath,flFrostRecallTrial,flFrostReturn,flFrostGates,flFrostMountainsPreservesProgress,FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {frostContractAccept,frostContractBoard} from '../src/forgottenFrostMountainsContracts';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('actual recall only from marked summit, save preserved '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;
 const active=flRebirthActive(w);active.activeRegion='winter';const s=structuredClone(active.regions.winter!),h=structuredClone(active.hero);
 const task=frostContractBoard(s,s.contracts)[0];expect(frostContractAccept(s,s.contracts,task.id)).toBe(true);const prior=structuredClone(s),before={gold:h.gold,xp:h.xp,crystals:h.crystals};
 expect(s.recallTrial).toBe(0);expect(flFrostRecallGoal(s)?.id).toBe('frost:keeper');
 for(let i=0;i<3;i++){const id=FROST_RECALL_STEPS[i].id,p=[...map.objects,...map.sites].find(r=>r.id===id)!.p;for(const q of flFrostPath(s,p,1))expect(flFrostMove(s,q)).toBe(true);expect(s.recallTrial).toBe(i);expect(flFrostRecallTrial(s,h,id)).toBe(true);expect(s.recallTrial).toBe(i+1);expect(flReadFrostMountains(s)).toEqual(s);}
 expect(flFrostRecallReady(s,flFrostGates(s))).toBe(true);expect(flFrostRecallTrial(s,h,'frost:summitPass')).toBe(false);
 h.returnCd=1;expect(flFrostReturn(s,h)).toBe(false);expect(s.recallTrial).toBe(3);h.returnCd=0;
 // A normal recall elsewhere does not qualify, even after the survey.
 const homeCopy=structuredClone(s),hCopy=structuredClone(h);for(const q of flFrostPath(homeCopy,map.home))expect(flFrostMove(homeCopy,q)).toBe(true);expect(flFrostReturn(homeCopy,hCopy)).toBe(true);expect(homeCopy.recallTrial).toBe(3);expect(hCopy.gold).toBe(before.gold);
 expect(flReadFrostMountains({...s,claimed:s.claimed.filter(x=>x!=='frost:portal')})).toBeNull();expect(flReadFrostMountains({...s,landmarks:s.landmarks.filter(x=>x!=='frost:landmark:summitPass')})).toBeNull();
 expect(flFrostReturn(s,h)).toBe(true);expect(s.hero).toEqual(map.home);expect(h.returnCd).toBe(45);expect(s.recallTrial).toBe(4);expect(flFrostRecallGoal(s)).toBeNull();expect({gold:h.gold-before.gold,xp:h.xp-before.xp,crystals:h.crystals-before.crystals}).toEqual(FROST_RECALL_REWARD);
 h.returnCd=0;expect(flFrostReturn(s,h)).toBe(true);expect(h.gold-before.gold).toBe(FROST_RECALL_REWARD.gold);expect(s.contracts).toEqual(prior.contracts);expect(s.stage).toBe(prior.stage);expect(s.kills).toEqual(prior.kills);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'winter',local:s,hero:h},'marsh',...a);if(!out.ok)throw Error(out.reason);
 const reload=flReadRebirthWorld(JSON.stringify(out.world),...a)!;const a1=flRebirthActive(reload);
 const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'marsh',local:a1.regions.marsh!,hero:h},'winter',...a);if(!back.ok)throw Error(back.reason);
 const local=flRebirthActive(back.world).regions.winter!;expect(local.recallTrial).toBe(4);expect(local.contracts).toEqual(prior.contracts);expect(flFrostMountainsPreservesProgress(local,{...local,recallTrial:0})).toBe(false);
 expect(flPrepareRebirthCandidate(back.world,back.world.revision,{region:'winter',local:{...local,recallTrial:0},hero:h},undefined,...a)).toEqual({ok:false,reason:'invalid'});if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
it('old absent migration and pre-story stages refused',()=>{const {recallTrial,...old}=flCreateFrostMountains();expect(flReadFrostMountains(old)?.recallTrial).toBe(0);for(const v of [null,{},-1,1,4,5,3.2,'1'])expect(flReadFrostMountains({...old,recallTrial:v})).toBeNull();});
