import {expect,it} from 'vitest';
import fs from 'node:fs';
import {flReadExpeditionPassport} from '../src/forgottenExpeditionPassport';
import {renderExpeditionPassport} from '../../debug-view/src/forgottenExpeditionPassportView';
import {flReadRebirthWorld,flPreviewRebirth,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {FL_GREEN_CONTRACTS} from '../src/forgottenLandsContracts';
import {DF_CONTRACTS} from '../src/forgottenDeadForestContracts';
import {CM_CONTRACTS} from '../src/forgottenCrystalMinesContracts';
import {MARSH_CONTRACTS} from '../src/forgottenCursedMarshContracts';
import {FROST_CONTRACTS} from '../src/forgottenFrostMountainsContracts';
import {FIRE_CONTRACTS} from '../src/forgottenFireLandsContracts';
import {CHAOS_CONTRACTS,chaosContractAccept,chaosContractBoard,chaosContractClaim} from '../src/forgottenChaosLandsContracts';
import {CHAOS_LANDS_MAP} from '../src/forgottenChaosLandsMap';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
const fixture=(n:string)=>fs.readFileSync(new URL('./fixtures/'+n,import.meta.url),'utf8');
it('actual old v3 final and v4 cycle1 natural fixtures: story completion is not a contract stamp or archived medal',()=>{
 const v3=flReadExpeditionPassport(fixture('natural-chaos-complete-v3.json'))!,v4=flReadExpeditionPassport(fixture('natural-chaos-complete-v4-old.json'))!;
 expect(v3.cycle).toBe('0');expect(v3.current.rows).toHaveLength(7);expect(v3.current.rows.every(r=>r.visited&&r.storyCompleted)).toBe(true);expect(v3.current.total).toBe(7000);expect(v3.current.stamps).toBe(0);expect(v3.current.medal).toBe(false);expect(v3.archive.records).toEqual([]);
 expect(v4.cycle).toBe('1');expect(v4.current.stamps).toBe(0);expect(v4.archive.records).toEqual([{cycle:'0',contracts:0,stamps:0,medal:false}]);
 expect(renderExpeditionPassport(v4,(_,en)=>en)).toContain('Recent archive (last 20)');expect(renderExpeditionPassport(v4,(ru)=>ru)).toContain('Паспорт экспедиции');
 expect(flReadExpeditionPassport('invalid')).toBeNull();
});
it('one actual successful claim counts; active contract and completed boss do not count',()=>{
 const raw=fixture('natural-chaos-complete-v3.json'),w=flReadRebirthWorld(raw,...a);if(!w||w.v!==3||!w.regions.chaos)throw Error('fixture');
 const s=w.regions.chaos,h=w.hero,q=chaosContractBoard(s,s.contracts).find(q=>q.goals.every(g=>g.kind==='hunt'))!;
 expect(chaosContractAccept(s,s.contracts,q.id)).toBe(true);
 expect(flReadExpeditionPassport(JSON.stringify(w))!.current.stamps).toBe(0);
 // Structural kill-counter fixture for this contract transaction; not a natural fight.
 for(const g of q.goals)if(g.kind==='hunt')s.kills[g.species]+=g.need;
 s.hero={...CHAOS_LANDS_MAP.objects.find(o=>o.id==='chaos:keeper')!.p};expect(chaosContractClaim(s,h,s.contracts,q.npc)).toBe(true);expect(chaosContractClaim(s,h,s.contracts,q.npc)).toBe(false);
 const before=JSON.stringify(w),p=flReadExpeditionPassport(before)!;expect(p.current.stamps).toBe(1);expect(p.current.rows.find(r=>r.id==='chaos')?.stamp).toBe(true);expect(p.current.medal).toBe(false);expect(JSON.stringify(w)).toBe(before);
});
it('all seven distinct real catalog IDs produce cosmetic stamp only; reset separates archived recent counts from current',()=>{
 const w=flReadRebirthWorld(fixture('natural-chaos-complete-v3.json'),...a);if(!w||w.v!==3)throw Error('fixture');
 // Structural saved-claim fixture: real catalog membership is validated by each local reader.
 const books=[FL_GREEN_CONTRACTS,DF_CONTRACTS,CM_CONTRACTS,MARSH_CONTRACTS,FROST_CONTRACTS,FIRE_CONTRACTS,CHAOS_CONTRACTS];
 const ids=['green','deadforest','crystal','marsh','winter','fire','chaos'] as const;
 ids.forEach((id,i)=>w.regions[id]!.contracts.claimed.push(books[i][0].id));
 const p=flReadExpeditionPassport(JSON.stringify(w))!;expect(p.current.stamps).toBe(7);expect(p.current.contracts).toBe(7);expect(p.current.medal).toBe(true);expect(renderExpeditionPassport(p,(_,en)=>en)).toContain('data-passport-medal');
 const before=JSON.stringify(w),preview=flPreviewRebirth(w,'vigor',...a)!;expect(preview).not.toBeNull();
 const r=flPrepareRebirthCandidate(w,w.revision,{region:'rebirth',confirm:true,revision:w.revision,boon:preview.boon,backupRaw:preview.backupRaw},undefined,...a);if(!r.ok)throw Error(r.reason);
 const after=flReadExpeditionPassport(JSON.stringify(r.world))!;expect(after.current.stamps).toBe(0);expect(after.current.medal).toBe(false);expect(after.current.rows.filter(r=>r.visited)).toHaveLength(1);expect(after.archive.medals).toBe(1);expect(after.archive.contracts).toBe(7);expect(after.archive.records).toEqual([{cycle:'0',contracts:7,stamps:7,medal:true}]);expect(JSON.stringify(w)).toBe(before);
 const invalid=structuredClone(r.world);if(invalid.v!==4)throw Error('fixture');invalid.history.recent[0].regions.chaos.contracts=999999;const archived=flReadExpeditionPassport(JSON.stringify(invalid))!;expect(archived.archive.unverifiedRecords).toBe(1);expect(archived.archive.medals).toBe(0);expect(archived.archive.contracts).toBe(0);
});
