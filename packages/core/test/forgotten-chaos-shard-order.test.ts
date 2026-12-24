import {it,expect} from 'vitest';
import fs from 'node:fs';
import {CHAOS_SHARD_IDS,CHAOS_SHARD_ORDERS,newChaosShardOrder,flChaosShardStart,flChaosShardRead,flChaosShardSolve} from '../src/forgottenChaosShardOrder';
import {CHAOS_LANDS_MAP as map} from '../src/forgottenChaosLandsMap';
import {flCreateChaosLands,flReadChaosLands,flChaosMove,flChaosPath,flChaosLandsPreservesProgress,FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate,flPreviewRebirth,flOpenRebirthStorage,flCommitRebirthStorage,flRebirthCycle} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY} from '../src/forgottenWorldStorage';
import {chaosContractAccept,chaosContractBoard} from '../src/forgottenChaosLandsContracts';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('real mission gated puzzle, six permutations, explicit reads, no rewards, travel/reload and rollback '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;
 const active=flRebirthActive(w);active.activeRegion='chaos';const s=structuredClone(active.regions.chaos!),h=structuredClone(active.hero),oldHero=structuredClone(h);
 const task=chaosContractBoard(s,s.contracts)[0];expect(chaosContractAccept(s,s.contracts,task.id)).toBe(true);const prior=structuredClone(s);
 const keeper=map.objects.find(o=>o.id==='chaos:keeper')!.p,walk=(p:{x:number;y:number})=>{for(const q of flChaosPath(s,p))expect(flChaosMove(s,q)).toBe(true);};
 expect(s.shardOrder).toEqual(newChaosShardOrder());expect(flChaosShardRead(s,CHAOS_SHARD_IDS[0])).toBe(false);walk(keeper);expect(flChaosShardStart(s)).toBe(true);expect(flChaosShardStart(s)).toBe(false);expect(flChaosShardRead(s,CHAOS_SHARD_IDS[0])).toBe(false);
 for(const id of [CHAOS_SHARD_IDS[1],CHAOS_SHARD_IDS[0],CHAOS_SHARD_IDS[2]]){const n=s.shardOrder.clues.length;walk(map.objects.find(o=>o.id===id)!.p);expect(s.shardOrder.clues.length).toBe(n);expect(flChaosShardRead(s,id)).toBe(true);expect(flChaosShardRead(s,id)).toBe(false);expect(flReadChaosLands(s)).toEqual(s);}
 expect(flChaosShardSolve(s,CHAOS_SHARD_ORDERS[0])).toBe('unavailable');walk(keeper);const before=structuredClone(s);for(const order of CHAOS_SHARD_ORDERS){const copy=structuredClone(before),correct=order[0]===CHAOS_SHARD_IDS[2]&&order[1]===CHAOS_SHARD_IDS[1];expect(flChaosShardSolve(copy,order)).toBe(correct?'sealed':'wrong');if(!correct)expect(copy).toEqual(before);}
 expect(flChaosShardSolve(s,[CHAOS_SHARD_IDS[2],CHAOS_SHARD_IDS[1],CHAOS_SHARD_IDS[0]])).toBe('sealed');expect(flChaosShardSolve(s,CHAOS_SHARD_ORDERS[0])).toBe('unavailable');expect(h).toEqual(oldHero);expect(s.claimed).toEqual(prior.claimed);expect(s.contracts).toEqual(prior.contracts);expect(s.kills).toEqual(prior.kills);expect(s.armsTrial).toBe(prior.armsTrial);expect(s.armsProof).toEqual(prior.armsProof);
 expect(flReadChaosLands(s)).toEqual(s);expect(flChaosLandsPreservesProgress(s,{...s,shardOrder:newChaosShardOrder()})).toBe(false);walk(map.home);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'chaos',local:s,hero:h},'fire',...a);if(!out.ok)throw Error(out.reason);const reload=flReadRebirthWorld(JSON.stringify(out.world),...a)!;expect(flRebirthActive(reload).regions.chaos!.shardOrder.sealed).toBe(true);
 const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'fire',local:flRebirthActive(reload).regions.fire!,hero:h},'chaos',...a);if(!back.ok)throw Error(back.reason);expect(flRebirthActive(back.world).regions.chaos!.shardOrder).toEqual(s.shardOrder);expect(flPreviewRebirth(back.world,'resolve',...a)?.backupRaw).toContain('"sealed":true');
 if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
 const raw=JSON.stringify(back.world),data=new Map([[FORGOTTEN_WORLD_SAVE_KEY,raw],[FL_WORLD_BACKUP_KEY,raw]]);let writes=0;
 const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{writes++;data.set(k,v);}};
 const opened=flOpenRebirthStorage(store,...a);if(!opened.ok)throw Error(opened.reason);const preview=flPreviewRebirth(opened.session.world,'resolve',...a)!;expect(preview.backupRaw).toContain('"sealed":true');expect(writes).toBe(0);
 const next=flCommitRebirthStorage(store,opened.session,preview.revision,{region:'rebirth',confirm:true,revision:preview.revision,boon:preview.boon,backupRaw:preview.backupRaw},undefined,...a);if(!next.ok)throw Error(next.reason);
 expect(flRebirthActive(next.session.world).regions.chaos).toBeUndefined();expect(flRebirthActive(next.session.world).hero.unlockedSlots).toBe(1);expect(flRebirthCycle(next.session.world)).not.toBe(flRebirthCycle(back.world));

});
it('strict malformed, premature, duplicate, forged seal and absent-field migration',()=>{
 const s=flCreateChaosLands(),{shardOrder,...old}=s;expect(flReadChaosLands(old)?.shardOrder).toEqual(newChaosShardOrder());
 for(const v of [null,{}, {started:true,clues:[],sealed:false},{started:false,clues:[CHAOS_SHARD_IDS[0]],sealed:false},{started:false,clues:[],sealed:true},{started:false,clues:[],sealed:false,forged:true}])expect(flReadChaosLands({...s,shardOrder:v})).toBeNull();
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8'),...a)!;const late=flRebirthActive(w).regions.chaos!;
 for(const v of [{started:true,clues:[CHAOS_SHARD_IDS[0],CHAOS_SHARD_IDS[0]],sealed:false},{started:true,clues:[CHAOS_SHARD_IDS[0]],sealed:true},{started:true,clues:['fire:keeper'],sealed:false}])expect(flReadChaosLands({...late,shardOrder:v})).toBeNull();
 expect(flChaosShardStart(s)).toBe(false);expect(flChaosShardRead(s,CHAOS_SHARD_IDS[0])).toBe(false);
});
