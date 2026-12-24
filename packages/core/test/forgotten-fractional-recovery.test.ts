import {it,expect} from 'vitest';
import fs from 'node:fs';
import {FORGOTTEN_SAVE_KEY,serializeForgottenLands,readForgottenLands} from '../src/forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY,FL_LEGACY_BACKUP_KEY,type FlStorage} from '../src/forgottenWorldStorage';
import {flLegacyStart,flCommitLegacyGreen} from '../src/forgottenLegacyStorage';
import {flReadRebirthWorld,flRebirthActive,flOpenRebirthStorage,flCommitRebirthStorage} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
const mock=(initial:Record<string,string>)=>{const data=new Map(Object.entries(initial)),writes:string[]=[];const storage:FlStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v);}};return {storage,data,writes};};
it('v1 corrected primary wins over older backup, old bytes and leases respected',()=>{
 const s=readForgottenLands(fs.readFileSync(new URL('./fixtures/natural-green-complete-v1.json',import.meta.url),'utf8'))!;const backup=serializeForgottenLands(s);
 s.bastionHp=s.bastionMax-.375;s.gold+=321;s.tick+=11;const primary=serializeForgottenLands(s);
 const {storage,data,writes}=mock({[FORGOTTEN_SAVE_KEY]:primary,[FL_LEGACY_BACKUP_KEY]:backup});
 const open=flOpenRebirthStorage(storage,...a);if(!open.ok)throw Error(open.reason);expect(open.session.source).toBe('v1-primary');expect(writes).toEqual([]);
 const legacy=flLegacyStart(open)!;expect(legacy.recovered).toBe(false);expect(legacy.state.gold).toBe(s.gold);expect(legacy.state.bastionHp).toBe(s.bastionHp);expect(legacy.state.tick).toBe(s.tick);
 const committed=flCommitLegacyGreen(storage,legacy.lease,{...legacy.state,tick:s.tick+1});expect(committed.ok).toBe(true);expect(data.get(FL_LEGACY_BACKUP_KEY)).toBe(primary);expect(readForgottenLands(data.get(FORGOTTEN_SAVE_KEY)!)?.gold).toBe(s.gold);
 expect(flCommitLegacyGreen(storage,legacy.lease,legacy.state)).toEqual({ok:false,reason:'conflict'});
 const bad=mock({[FORGOTTEN_SAVE_KEY]:JSON.stringify({...s,bastionHp:-1}),[FL_LEGACY_BACKUP_KEY]:backup});const fallback=flOpenRebirthStorage(bad.storage,...a);expect(fallback.ok&&fallback.session.source).toBe('v1-backup');expect(bad.writes).toEqual([]);
});
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])for(const reg of ['green','deadforest','crystal','marsh','winter','fire','chaos'] as const)it(fixture+' '+reg+' corrected primary selected over older backup without rewrite',()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...a)!;const active=flRebirthActive(w);active.activeRegion=reg;const backup=JSON.stringify(w);const z=active.regions[reg]!;
 z.bastionHp=z.bastionMax-.375;active.hero.gold+=321;w.revision++;active.revision=w.revision;
 const primary=JSON.stringify(w),m=mock({[FORGOTTEN_WORLD_SAVE_KEY]:primary,[FL_WORLD_BACKUP_KEY]:backup});const opened=flOpenRebirthStorage(m.storage,...a);if(!opened.ok)throw Error(opened.reason);expect(opened.session.source).toBe('v2-primary');expect(m.writes).toEqual([]);
 const recovered=flRebirthActive(opened.session.world);expect(recovered.regions[reg]?.bastionHp).toBe(z.bastionHp);expect(recovered.regions[reg]?.tick).toBe(z.tick);expect(recovered.hero.gold).toBe(active.hero.gold);expect(opened.session.world.revision).toBe(w.revision);expect(m.data.get(FORGOTTEN_WORLD_SAVE_KEY)).toBe(primary);expect(m.data.get(FL_WORLD_BACKUP_KEY)).toBe(backup);
 // Commit exact canonical capture from the restored primary; transport-specific discriminants remain explicit.
 if(reg==='chaos'){
  const local=recovered.regions.chaos!,hero=recovered.hero;
  const commit=flCommitRebirthStorage(m.storage,opened.session,opened.session.world.revision,{region:'chaos',local,hero},undefined,...a);if(!commit.ok)throw Error(commit.reason);expect(m.data.get(FL_WORLD_BACKUP_KEY)).toBe(primary);expect(flRebirthActive(commit.session.world).hero.gold).toBe(hero.gold);expect(flRebirthActive(commit.session.world).regions.chaos?.bastionHp).toBe(z.bastionHp);
  expect(flCommitRebirthStorage(m.storage,opened.session,opened.session.world.revision,{region:'chaos',local,hero},undefined,...a)).toEqual({ok:false,reason:'conflict'});
 }
 z.bastionHp=-.1;const invalid=mock({[FORGOTTEN_WORLD_SAVE_KEY]:JSON.stringify(w),[FL_WORLD_BACKUP_KEY]:backup});const fallback=flOpenRebirthStorage(invalid.storage,...a);expect(fallback.ok&&fallback.session.source).toBe('v2-backup');expect(invalid.writes).toEqual([]);
});
