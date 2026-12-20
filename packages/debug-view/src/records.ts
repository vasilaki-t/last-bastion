// Personal records per hero, difficulty and mode: kept on the device and, inside claude.ai, in the player's private cloud doc.
import { cloudRef, store } from './save';

export interface Rec { wave: number; level: number; kills: number; won: boolean; at: number }
const KEY = 'lb_records_v1';
export const recKey = (hero: string, diff: string, endless: boolean) => `${hero}|${diff}|${endless ? 'e' : 'c'}`;
let recs: Record<string, Rec> = (() => { try { return JSON.parse(store().getItem(KEY) ?? '{}'); } catch { return {}; } })();
const better = (a: Rec | undefined, b: Rec) => !a || b.wave > a.wave || (b.wave === a.wave && ((b.won !== a.won ? b.won : b.kills > a.kills)));

export function getRecord(hero: string, diff: string, endless: boolean): Rec | undefined { return recs[recKey(hero, diff, endless)]; }
/** Stores the run if it beats the record; returns the previous record (undefined if none) and whether it is new. */
export function submitRecord(hero: string, diff: string, endless: boolean, r: Rec): { prev?: Rec; isNew: boolean } {
  const k = recKey(hero, diff, endless), prev = recs[k], isNew = better(prev, r);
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
    const remote = typeof raw === 'string' ? JSON.parse(raw) as Record<string, Rec> : {};
    let changed = false; const merged = { ...recs };
    for (const [k, r] of Object.entries(remote)) if (better(merged[k], r)) { merged[k] = r; changed = true; }
    const missingRemote = Object.keys(merged).some(k => !remote[k] || better(remote[k], merged[k]));
    recs = merged;
    if (changed || missingRemote) save();
    return changed;
  } catch { return false; }
}
