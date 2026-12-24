import {expect,it} from 'vitest';
import fs from 'node:fs';
import {CRYSTAL_MINES_MAP as map,type CrystalMinesGate} from '../src/forgottenCrystalMinesMap';
import {FL_CM_LANDMARKS,flCmDiscover,flCmValidateLandmarks,flCmTunnelSeal} from '../src/forgottenCrystalMinesLandmarks';
import {flGridPath,flGridCombatReach} from '../src/forgottenRegionalCombat';
import {flCreateCrystalMines,flReadCrystalMines,flCmPath,flCmMove,flCrystalMinesPreservesProgress,FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {cmContractBoard,cmContractAccept,cmContractProgress} from '../src/forgottenCrystalMinesContracts';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {flReadExpeditionPassport} from '../src/forgottenExpeditionPassport';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
it('8 real ungated sites, all actual shortest paths with both gates closed, no fake discovery',()=>{
 const gates=new Set<CrystalMinesGate>(),grid={width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)};
 expect(FL_CM_LANDMARKS).toHaveLength(8);for(const l of FL_CM_LANDMARKS){expect(l.p).toEqual(map.sites.find(x=>x.id===l.sourceId)?.p);expect(flGridPath(grid,map.home,l.p).length).toBeGreaterThan(0);}
 for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y};expect(flCmDiscover([],p,gates)).toEqual(FL_CM_LANDMARKS.filter(l=>flGridCombatReach(grid,p,l.p,2)).map(l=>l.id));}
 const s=flCreateCrystalMines(),before=structuredClone(s);
 for(const l of FL_CM_LANDMARKS)for(const p of flCmPath(s,l.p))expect(flCmMove(s,p)).toBe(true);
 expect(s.landmarks).toHaveLength(8);expect(flCmTunnelSeal(s.landmarks)).toBe(true);expect(s.stage).toBe(0);expect(s.claimed).toEqual([]);expect(s.kills).toEqual(before.kills);expect(s.contracts).toEqual(before.contracts);expect(s.nodes).toEqual(before.nodes);expect(flReadCrystalMines(s)).toEqual(s);
 const {landmarks,...old}=s;expect(flReadCrystalMines(old)?.landmarks).toEqual([]);expect(flCrystalMinesPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
 for(const bad of [null,{},[landmarks[0],landmarks[0]],['frost:landmark:highPass'],['crystal:landmark:secretChest']])expect(flReadCrystalMines({...old,landmarks:bad})).toBeNull();
 expect(flCmValidateLandmarks(landmarks,gates)).toBe(true);
});
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('old world migrate, actual contract and passport unaffected; '+fixture,()=>{
 const raw=fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),w=flReadRebirthWorld(raw,...a)!;expect(w).not.toBeNull();
 const active=flRebirthActive(w);expect(active.regions.crystal!.landmarks).toEqual([]);
 // Structural active-region fixture; current contract accepted by actual API, no fabricated discoveries.
 active.activeRegion='crystal';const s=structuredClone(active.regions.crystal!),h=structuredClone(active.hero);
 const contract=cmContractBoard(s,s.contracts)[0];expect(cmContractAccept(s,s.contracts,contract.id)).toBe(true);
 const initialContract=structuredClone(s.contracts),progress=cmContractProgress(s,h,s.contracts),passport=flReadExpeditionPassport(JSON.stringify(w));
 for(const l of FL_CM_LANDMARKS)for(const p of flCmPath(s,l.p))expect(flCmMove(s,p)).toBe(true);
 expect(s.landmarks).toHaveLength(8);for(const p of flCmPath(s,map.home))expect(flCmMove(s,p)).toBe(true);
 const save=flPrepareRebirthCandidate(w,w.revision,{region:'crystal',local:s,hero:h},undefined,...a);if(!save.ok)throw Error(save.reason);
 const next=flRebirthActive(save.world);expect(next.hero).toEqual(h);expect(next.regions.crystal!.contracts).toEqual(initialContract);expect(cmContractProgress(next.regions.crystal!,next.hero,next.regions.crystal!.contracts)).toEqual(progress);expect(flReadExpeditionPassport(JSON.stringify(save.world))?.current.stamps).toEqual(passport?.current.stamps);
 const out=flPrepareRebirthCandidate(save.world,save.world.revision,{region:'crystal',local:s,hero:h},'deadforest',...a);if(!out.ok)throw Error(out.reason);
 const back=flPrepareRebirthCandidate(out.world,out.world.revision,{region:'deadforest',local:flRebirthActive(out.world).regions.deadforest!,hero:h},'crystal',...a);if(!back.ok)throw Error(back.reason);
 expect(flRebirthActive(back.world).regions.crystal!.landmarks).toEqual(s.landmarks);expect(flRebirthActive(back.world).regions.crystal!.contracts).toEqual(initialContract);
 expect(flPrepareRebirthCandidate(back.world,back.world.revision,{region:'crystal',local:{...s,landmarks:[]},hero:h},undefined,...a)).toEqual({ok:false,reason:'invalid'});
 if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
