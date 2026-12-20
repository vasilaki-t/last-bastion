// Run save/resume by command log: the core is deterministic (seeded RNG, fixed tick, command-driven),
// so a run is fully described by its seed, options and the commands with the tick they were issued on.
import { content, farm } from '@lb/content';
import { Game, RETURN_SCROLL, readExpedition, type Carry, type Command, type ExpeditionRun } from '@lb/core';

const KEY = 'lb_run_v1', EXP_KEY = 'lb_expedition_run_v1';
const saveKey=(expedition:boolean)=>expedition?EXP_KEY:KEY;
export interface SaveMeta { seed: number; hero: string; difficulty: string; endless: boolean; chapter?: number; carry?: Carry[]; adaptive?: boolean; waves?: number; expedition?: ExpeditionRun }
interface SaveData extends SaveMeta { mobilityThroughTick?: number; itemTradeThroughTick?: number; soloGuardThroughTick?: number; classicThroughTick?: number; previousThroughTick?: number; legacyThroughTick?: number; v: 1; build: number; tick: number; wave: number; level: number; savedAt: number; cmds: [number, Command][] }

/** Content fingerprint: a save only replays correctly against the same balance data. */
// Older builds replay through their saved tick before switching rules.
function fingerprint(rules: string, legacy = false) { const cfg = legacy ? { ...content, items: content.items.filter(i => i.id !== RETURN_SCROLL) } : content; const s = rules + JSON.stringify(cfg) + (rules === 'chapters-1' ? '' : JSON.stringify(farm)); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const BUILD = fingerprint('chapters-7'), PRE_MOBILITY = fingerprint('chapters-6', true), PRE_TRADE = fingerprint('chapters-5', true), SOLO = 3525110928, CLASSIC = 556047840, PREVIOUS = 1595832183, ORIGINAL = fingerprint('chapters-1', true); // shipped chapters-2 fingerprint before the farm rebalance

/** localStorage when the page may use it, else an in-memory stand-in (the cloud copy below then carries the run). */
const memStore = new Map<string, string>();
const mem = { getItem: (k: string) => memStore.get(k) ?? null, setItem: (k: string, v: string) => { memStore.set(k, v); }, removeItem: (k: string) => { memStore.delete(k); } };
function store(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return mem; } }

// ---------- cloud copy (claude.ai artifact db, private to the player) ----------
type Snap = { exists: boolean; data(): Record<string, unknown> };
type DocRef = { get(): Promise<Snap>; set(v: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
let cloudDoc: Promise<DocRef | null> | null = null, cloudBusy = false, cloudTick = -1, cloudAt = 0;
const cloudDocs = new Map<string, Promise<DocRef | null>>();
/** The player's private document `name` (null when the page runs outside claude.ai or signed out). */
export function cloudRef(name: string): Promise<DocRef | null> {
  let d = cloudDocs.get(name); if (d) return d;
  d = (async () => {
    try {
      const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude; if (!c?.use) return null;
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]) as [{ doc(p: string): DocRef } | null, { id(): Promise<string> } | null];
      if (!db || !user) return null;
      const id = await user.id(); return id ? db.doc(`data/users/${id}/${name}`) : null;
    } catch { return null; }
  })();
  cloudDocs.set(name, d); return d;
}
function cloud(): Promise<DocRef | null> { cloudDoc ??= cloudRef('run'); return cloudDoc; }
export { store };
/** Pull a newer run from the cloud into the local store; resolves true if one was taken. */
export async function syncFromCloud(): Promise<boolean> {
  const d = await cloud(); if (!d) return false;
  try {
    const snap = await d.get(); if (!snap.exists) return false;
    const raw = snap.data().json; if (typeof raw !== 'string') return false;
    const c = JSON.parse(raw) as SaveData, local = savedRun();
    if (local && local.savedAt >= c.savedAt) return false;
    store().setItem(KEY, raw); return true;
  } catch { return false; }
}
function pushCloud(json: string | null, force = false) {
  if (cloudBusy || !game) return;
  const now = Date.now(); if (!force && now - cloudAt < 20000) return;
  if (json && json.length > 600_000) return; // keep the document small
  cloudBusy = true; cloudAt = now; const tick = game.tick;
  void cloud().then(d => d ? (json ? d.set({ json }) : d.delete()).then(() => { cloudTick = tick; }) : undefined).catch(() => { /* offline: local copy stays */ }).finally(() => { cloudBusy = false; });
}

let meta: SaveMeta | null = null, cmds: [number, Command][] = [], game: Game | null = null, savedTick = -1;

/** Start recording a run: every command pushed to the game is logged with its tick. */
export function track(g: Game, m: SaveMeta, prior: [number, Command][] = []) {
  game = g; meta = m; cmds = prior; savedTick = -1;
  const orig = g.push.bind(g);
  g.push = (c: Command) => { cmds.push([g.tick, c]); orig(c); };
}
export function persist(force = false) {
  const s = store(); if (!game || !meta || (game.tick === savedTick && game.state === 'playing')) return;
  const realm=!!meta.expedition, key=saveKey(realm);
  if (game.state !== 'playing') { s.removeItem(key); if(!realm)pushCloud(null, true); return; }
  const d: SaveData = { v: 1, build: BUILD, ...meta, mobilityThroughTick: game.mobilityThroughTick, itemTradeThroughTick: game.itemTradeThroughTick, soloGuardThroughTick: game.soloGuardThroughTick, classicThroughTick: game.classicThroughTick, previousThroughTick: game.previousThroughTick, legacyThroughTick: game.legacyThroughTick, tick: game.tick, wave: game.wave, level: game.hero.level, savedAt: Date.now(), cmds };
  const json = JSON.stringify(d);
  try { s.setItem(key, json); savedTick = game.tick; } catch { /* quota or blocked: keep playing */ }
  if (!realm && game.tick !== cloudTick) pushCloud(json, force);
}
export function clearSave(realm = false) { store().removeItem(saveKey(realm)); if(!realm)void cloud().then(d => d?.delete()).catch(() => undefined); if(!!meta?.expedition===realm)stopTracking(); }
export function stopTracking() { meta = null; game = null; cmds = []; }

export function savedRun(realm=false): (SaveData & { compatible: boolean }) | null {
  try { const raw = store().getItem(saveKey(realm)); if (!raw) return null; const d = JSON.parse(raw) as SaveData; if (d.v !== 1 || (realm ? !readExpedition(d.expedition,1) : !!d.expedition)) return null; return { ...d, compatible: d.build === BUILD || d.build === PRE_MOBILITY || d.build === PRE_TRADE || d.build === SOLO || d.build === CLASSIC || d.build === PREVIOUS || d.build === ORIGINAL }; } catch { return null; }
}
/** Rebuild the saved run by replaying its commands; yields to the browser between chunks. */
export async function resume(onProgress: (k: number) => void,realm=false): Promise<Game | null> {
  const d = savedRun(realm); if (!d || !d.compatible) return null;
  const g = new Game(d.seed, d.hero, undefined, { difficulty: d.difficulty, endless: d.endless, chapter: d.chapter, carry: d.carry, adaptive: d.adaptive, waves: d.waves, expedition:d.expedition, mobilityThroughTick: d.build === BUILD ? d.mobilityThroughTick ?? -1 : d.tick });
  const modern = d.build === BUILD || d.build === PRE_MOBILITY || d.build === PRE_TRADE;
  g.itemTradeThroughTick = d.build === BUILD || d.build === PRE_MOBILITY ? d.itemTradeThroughTick ?? -1 : d.tick;
  g.soloGuardThroughTick = modern ? d.soloGuardThroughTick ?? -1 : d.tick;
  g.classicThroughTick = modern || d.build === SOLO ? d.classicThroughTick ?? -1 : d.tick;
  g.previousThroughTick = d.build === PREVIOUS ? d.tick : d.previousThroughTick ?? -1;
  g.legacyThroughTick = d.build === ORIGINAL ? d.tick : d.legacyThroughTick ?? -1;
  let i = 0;
  while (g.tick < d.tick && g.state === 'playing') {
    const until = performance.now() + 30;
    while (g.tick < d.tick && g.state === 'playing' && performance.now() < until) {
      while (i < d.cmds.length && d.cmds[i][0] <= g.tick) g.push(d.cmds[i++][1]);
      g.step(); g.events.length = 0;
    }
    onProgress(g.tick / d.tick);
    await new Promise(r => setTimeout(r, 0));
  }
  while (i < d.cmds.length) g.push(d.cmds[i++][1]); // commands issued after the last step
  track(g, { seed: d.seed, hero: d.hero, difficulty: d.difficulty, endless: d.endless, chapter: d.chapter, carry: d.carry, adaptive: d.adaptive, waves: d.waves, expedition:d.expedition }, d.cmds.slice());
  return g;
}
