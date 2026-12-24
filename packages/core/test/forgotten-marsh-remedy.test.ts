import {expect,it} from 'vitest';
import fs from 'node:fs';
import {MARSH_REMEDY_REWARD,MARSH_REMEDY_STEPS,flMarshRemedyGoal,flMarshRemedyReady} from '../src/forgottenMarshRemedy';
import {CURSED_MARSH_MAP as map} from '../src/forgottenCursedMarshMap';
import {flCreateCursedMarsh,flReadCursedMarsh,flMarshMove,flMarshPath,flMarshRemedy,flMarshInteractResource,FL_MARSH_COMBAT_ADAPTER,flCursedMarshPreservesProgress} from '../src/forgottenCursedMarshCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {marshContractAccept,marshContractBoard} from '../src/forgottenCursedMarshContracts';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('real quest sequence, exact one-time reward and travel/save retention '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;
 const active=flRebirthActive(w);active.activeRegion='marsh';const s=structuredClone(active.regions.marsh!),h=structuredClone(active.hero);
 expect(s.remedy).toBe(0);expect(flMarshRemedyGoal(s)?.ids[0]).toBe('marsh:herbalist');
 const task=marshContractBoard(s,s.contracts)[0];expect(marshContractAccept(s,s.contracts,task.id)).toBe(true);
 const old=structuredClone(s),before={gold:h.gold,xp:h.xp,souls:h.souls};
 expect(flMarshRemedy(s,h,'marsh:reed1')).toBe(false);
 for(let i=0;i<MARSH_REMEDY_STEPS.length;i++){
 const id=MARSH_REMEDY_STEPS[i].ids[i===1?1:0];if(!id)throw Error(`missing step ${i}`);const p=map.objects.find(r=>r.id===id)!.p;
 for(const q of flMarshPath(s,p,1))expect(flMarshMove(s,q)).toBe(true);
 expect(s.remedy).toBe(i); // actual walk never claims
 if(i===1){s.nodes['marsh:reed1']=s.tick+90;s.nodes['marsh:reed2']=s.tick;expect(flMarshRemedyReady(s,'marsh:reed1')).toBe(false);expect(flMarshRemedyReady(s,'marsh:reed2')).toBe(true);}
 const wood=h.wood;expect(flMarshRemedy(s,h,id)).toBe(true);expect(h.wood).toBe(wood);if(i===1)expect(s.nodes[id]).toBe(s.tick+90);
 expect(s.remedy).toBe(i+1);expect(flReadCursedMarsh(s)).toEqual(s);
 if(i<3)expect({gold:h.gold,xp:h.xp,souls:h.souls}).toEqual(before);
 }
 expect(flMarshRemedyGoal(s)).toBeNull();expect(flMarshRemedy(s,h,'marsh:keeper')).toBe(false);
 expect({gold:h.gold-before.gold,xp:h.xp-before.xp,souls:h.souls-before.souls}).toEqual(MARSH_REMEDY_REWARD);
 expect(s.claimed).toEqual(old.claimed);expect(s.kills).toEqual(old.kills);expect(s.contracts).toEqual(old.contracts);expect(s.stage).toBe(old.stage);
 for(const q of flMarshPath(s,map.home))expect(flMarshMove(s,q)).toBe(true);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'marsh',local:s,hero:h},'crystal',...a);if(!out.ok)throw Error(out.reason);
 const a1=flRebirthActive(out.world),reload=flReadRebirthWorld(JSON.stringify(out.world),...a)!;
 const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'crystal',local:a1.regions.crystal!,hero:h},'marsh',...a);if(!back.ok)throw Error(back.reason);
 const local=flRebirthActive(back.world).regions.marsh!;expect(local.remedy).toBe(4);expect(local.contracts).toEqual(old.contracts);
 expect(flMarshRemedy(local,h,'marsh:keeper')).toBe(false);
 expect(flCursedMarshPreservesProgress(local,{...local,remedy:0})).toBe(false);
 expect(flPrepareRebirthCandidate(back.world,back.world.revision,{region:'marsh',local:{...local,remedy:0},hero:h},undefined,...a)).toEqual({ok:false,reason:'invalid'});
 if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
it('old absent migration only, invalid stages and pre-story claims refused',()=>{
 const fresh=flCreateCursedMarsh(),{remedy,...legacy}=fresh;expect(flReadCursedMarsh(legacy)?.remedy).toBe(0);
 for(const v of [null,{},-1,1,4,5,3.2,'1'])expect(flReadCursedMarsh({...legacy,remedy:v})).toBeNull();
 expect(flMarshRemedyGoal(fresh)).toBeNull();
});
