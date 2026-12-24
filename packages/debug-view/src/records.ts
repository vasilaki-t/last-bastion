// Personal records per hero, difficulty and mode: kept on the device and, inside claude.ai, in the player's private cloud doc.
import { cloudRef, store } from './save';

import {RECORDS_KEY as KEY,recKey,betterRecord as better,readPersonalRecords,mergePersonalRecords,type Rec,type RecordParty} from './recordData';
export type {Rec} from './recordData';
export {recKey} from './recordData';
let recs=readPersonalRecords(store().getItem(KEY));
export function reloadLocalRecords(){recs=mergePersonalRecords(recs,readPersonalRecords(store().getItem(KEY)));}

export function getRecord(hero: string, diff: string, endless: boolean,party:RecordParty=0): Rec | undefined { return recs[recKey(hero, diff, endless,party)]; }
/** Stores the run if it beats the record; returns the previous record (undefined if none) and whether it is new. */
export function submitRecord(hero: string, diff: string, endless: boolean, r: Rec,party:RecordParty=0): { prev?: Rec; isNew: boolean } {
  const k = recKey(hero, diff, endless,party), prev = recs[k], isNew = better(prev, r);
  if (isNew) { recs = { ...recs, [k]: r }; save(); }
  return { prev, isNew };
}
function save() {
  const json = JSON.stringify(recs);
  try { store().setItem(KEY, json); } catch { /* ignore */ }
  void cloudRef('records').then(d => d?.set({ json })).catch(() => undefined);
}
/** Merge the cloud copy (best of both per key); resolves true if anything changed. */
export async function syncRecords(): Promise<boolean> {
  try {
    const d = await cloudRef('records'); if (!d) return false;
    const snap = await d.get(); const raw = snap.exists ? snap.data().json : null;
    const remote = typeof raw === 'string' ? readPersonalRecords(raw) : {};
    let changed = false; const merged = { ...recs };
    for (const [k, r] of Object.entries(remote)) if (better(merged[k], r)) { merged[k] = r; changed = true; }
    const missingRemote = Object.keys(merged).some(k => !remote[k] || better(remote[k], merged[k]));
    recs = merged;
    if (changed || missingRemote) save();
    return changed;
  } catch { return false; }
}
