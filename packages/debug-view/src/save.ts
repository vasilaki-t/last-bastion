import {CURRENT_BUILD as BUILD,isCurrentRosterBuild} from './saveFingerprint';
// Run save/resume by command log: the core is deterministic (seeded RNG, fixed tick, command-driven),
// so a run is fully described by its seed, options and the commands with the tick they were issued on.
import { content, farm, legacyDifficulty, expeditionDifficulty, expeditionHeroes, BOSS_VARIANT_IDS, type Content } from '@lb/content';
import { ADDED_HERO_IDS, ADDED_ITEM_IDS, LATEST_HERO_IDS } from '../../content/src/extraRoster';
import {challengeSpecFromRun} from './friendChallenge';
import { Game, readExpedition, type Carry, type Command, type ExpeditionRun } from '@lb/core';

const KEY = 'lb_run_v1', EXP_KEY = 'lb_expedition_run_v1', CHALLENGE_KEY='lb_friend_challenge_run_v1';
const saveKey=(expedition:boolean,challenge=false)=>challenge?CHALLENGE_KEY:expedition?EXP_KEY:KEY;
export interface SaveMeta { seed: number; hero: string; difficulty: string; endless: boolean; chapter?: number; carry?: Carry[]; adaptive?: boolean; waves?: number; expedition?: ExpeditionRun; legacyBalance?: boolean; campaignHeroTuning?:boolean; campaignDifficultyRevision?:boolean; campaignSoloV5?:boolean; campaignSoloV6?:boolean }
interface SaveData extends SaveMeta { campaignTerrainThroughTick?: number; campaignHealingThroughTick?: number; campaignPacingThroughTick?: number; campaignBroodThroughTick?:number; expeditionHeroTuning?: boolean; farmThroughTick?: number; mobilityThroughTick?: number; itemTradeThroughTick?: number; soloGuardThroughTick?: number; classicThroughTick?: number; previousThroughTick?: number; legacyThroughTick?: number; v: 1; build: number; tick: number; wave: number; level: number; savedAt: number; cmds: [number, Command][] }

// Old campaigns keep their own rules (including item selection and RNG), so a replay
// cannot silently turn into a different fight. New runs use the calibrated profiles.
export const legacyContent:Content = {
  ...content, difficulty:legacyDifficulty,
  heroes:Object.fromEntries(Object.entries(content.heroes).filter(([id])=>!ADDED_HERO_IDS.includes(id) && !LATEST_HERO_IDS.includes(id))),
  items:content.items.filter(i=>!ADDED_ITEM_IDS.includes(i.id)),
  enemies:Object.fromEntries(Object.entries(content.enemies).filter(([id])=>!BOSS_VARIANT_IDS.includes(id))),
};
const PRE_DODGE=3682988999, PRE_HERO_TUNING=2178102133, PRE_BALANCE=269835977, PRE_MOBILITY=3940331526, PRE_TRADE=472358521, SOLO=3525110928, CLASSIC=556047840, PREVIOUS=1595832183, ORIGINAL=2613699486;

/** localStorage when the page may use it, else an in-memory stand-in (the cloud copy below then carries the run). */
const memStore = new Map<string, string>();
const mem = { getItem: (k: string) => memStore.get(k) ?? null, setItem: (k: string, v: string) => { memStore.set(k, v); }, removeItem: (k: string) => { memStore.delete(k); } };
// Some embedded/anonymous browsers allow the game but deny durable storage.
export function canPersistRun():boolean{
  const key='lb_storage_probe_v1';
  try{const s=globalThis.localStorage;s.setItem(key,'1');const ok=s.getItem(key)==='1';s.removeItem(key);return ok;}catch{return false;}
}
function store(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> { try { const s = globalThis.localStorage; s.getItem('x'); return s; } catch { return mem; } }

// ---------- cloud copy (claude.ai artifact db, private to the player) ----------
type Snap = { exists: boolean; data(): Record<string, unknown> };
type DocRef = { get(): Promise<Snap>; set(v: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
let cloudDoc: Promise<DocRef | null> | null = null, cloudBusy = false, cloudTick = -1, cloudCommandCount = -1, cloudGame:Game|null=null, cloudAt = 0;
const cloudDocs = new Map<string, Promise<DocRef | null>>();
/** The player's private document `name` (null when the page runs outside claude.ai or signed out). */
export function cloudRef(name: string): Promise<DocRef | null> {
  let d = cloudDocs.get(name); if (d) return d;
  d = (async () => {
    try {
      const c = (globalThis as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude; if (!c?.use) return null;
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
  cloudBusy = true; cloudAt = now; const source=game,tick=source.tick,count=cmds.length;
  void cloud().then(d => d ? (json ? d.set({ json }) : d.delete()).then(() => { cloudTick = tick;cloudCommandCount=count;cloudGame=source; }) : undefined).catch(() => { /* offline: local copy stays */ }).finally(() => { cloudBusy = false; });
}

let meta: SaveMeta | null = null, cmds: [number, Command][] = [], game: Game | null = null, savedTick = -1, savedCommandCount = -1;

/** Start recording a run: every command pushed to the game is logged with its tick. */
export function track(g: Game, m: SaveMeta, prior: [number, Command][] = []) {
  game = g; meta = m; cmds = prior; savedTick = -1;savedCommandCount=-1;
  const orig = g.push.bind(g);
  g.push = (c: Command) => { cmds.push([g.tick, c]); orig(c); };
}
export function persist(force = false) {
  const s = store(); if (!game || !meta || (game.tick === savedTick && cmds.length===savedCommandCount && game.state === 'playing')) return;
  const realm=!!meta.expedition, key=saveKey(realm,!!meta.expedition?.friendChallenge);
  if (game.state !== 'playing') { s.removeItem(key); if(!realm)pushCloud(null, true); return; }
  const d: SaveData = { v: 1, build: BUILD, ...meta, expeditionHeroTuning:game.expeditionHeroTuning,campaignHeroTuning:game.campaignHeroTuning,campaignDifficultyRevision:game.campaignDifficultyRevision,campaignSoloV5:game.campaignSoloV5,campaignSoloV6:game.campaignSoloV6, campaignTerrainThroughTick: game.campaignTerrainThroughTick, campaignHealingThroughTick:game.campaignHealingThroughTick, campaignPacingThroughTick:game.campaignPacingThroughTick, campaignBroodThroughTick:game.campaignBroodThroughTick, farmThroughTick:game.farmThroughTick, mobilityThroughTick: game.mobilityThroughTick, itemTradeThroughTick: game.itemTradeThroughTick, soloGuardThroughTick: game.soloGuardThroughTick, classicThroughTick: game.classicThroughTick, previousThroughTick: game.previousThroughTick, legacyThroughTick: game.legacyThroughTick, tick: game.tick, wave: game.wave, level: game.hero.level, savedAt: Date.now(), cmds };
  const json = JSON.stringify(d);
  try { s.setItem(key, json); savedTick = game.tick;savedCommandCount=cmds.length; } catch { /* quota or blocked: keep playing */ }
  if (!realm && (game!==cloudGame||game.tick!==cloudTick||cmds.length!==cloudCommandCount)) pushCloud(json, force);
}
export function clearSave(realm = false,challenge=false) { store().removeItem(saveKey(realm,challenge)); if(!realm&&!challenge)void cloud().then(d => d?.delete()).catch(() => undefined); if(!!meta?.expedition===realm&&(!!meta?.expedition?.friendChallenge)===challenge)stopTracking(); }
export function stopTracking() { meta = null; game = null; cmds = []; }

export function savedRun(realm=false,challenge=false): (SaveData & { compatible: boolean }) | null {
  try { const raw = store().getItem(saveKey(realm,challenge)); if (!raw) return null; const d = JSON.parse(raw) as SaveData; if (d.v !== 1 || !Object.hasOwn(content.heroes,d.hero) || (realm ? !readExpedition(d.expedition,1) : !!d.expedition)||challenge!== (!!d.expedition?.friendChallenge)) return null; if(challenge&&(!realm||!isCurrentRosterBuild(d.build,d.hero)||d.legacyBalance||d.endless||d.adaptive||d.carry||d.expeditionHeroTuning===false||!challengeSpecFromRun(d.seed,d.hero,d.difficulty,d.expedition)||readExpedition(d.expedition,1)?.friendChallenge!==d.expedition?.friendChallenge))return null; return { ...d, legacyBalance:(!isCurrentRosterBuild(d.build,d.hero) && d.build!==PRE_DODGE && d.build!==PRE_HERO_TUNING) || d.legacyBalance===true, compatible: isCurrentRosterBuild(d.build,d.hero) || d.build===PRE_DODGE || d.build===PRE_HERO_TUNING || d.build === PRE_BALANCE || d.build === PRE_MOBILITY || d.build === PRE_TRADE || d.build === SOLO || d.build === CLASSIC || d.build === PREVIOUS || d.build === ORIGINAL }; } catch { return null; }
}
/** Rebuild the saved run by replaying its commands; yields to the browser between chunks. */
export async function resume(onProgress: (k: number) => void,realm=false,challenge=false): Promise<Game | null> {
  const d = savedRun(realm,challenge); if (!d || !d.compatible) return null;
  const legacyBalance=d.legacyBalance===true;
  const currentTerrain=isCurrentRosterBuild(d.build,d.hero) || d.build===PRE_DODGE || d.build===PRE_HERO_TUNING;
  const g = new Game(d.seed, d.hero, legacyBalance?legacyContent:undefined, { legacyBalance, campaignHeroTuning:d.campaignHeroTuning===true,campaignDifficultyRevision:d.campaignDifficultyRevision===true,campaignSoloV5:d.campaignSoloV5===true,campaignSoloV6:d.campaignSoloV6===true, expeditionHeroTuning:(isCurrentRosterBuild(d.build,d.hero) || d.build===PRE_DODGE) && d.expeditionHeroTuning!==false, difficulty: d.difficulty, endless: d.endless, chapter: d.chapter, carry: d.carry, adaptive: d.adaptive, waves: d.waves, expedition:d.expedition, mobilityThroughTick: currentTerrain || d.build === PRE_BALANCE ? d.mobilityThroughTick ?? -1 : d.tick });
  // Saves written before campaign terrain routing must reproduce their historical direct orders.
  g.campaignTerrainThroughTick=d.campaignTerrainThroughTick??d.tick;
  g.campaignHealingThroughTick=d.campaignHealingThroughTick??d.tick;
  g.campaignPacingThroughTick=d.campaignPacingThroughTick??d.tick;
  g.campaignBroodThroughTick=d.campaignBroodThroughTick??d.tick;
  g.farmThroughTick = currentTerrain ? d.farmThroughTick??-1 : d.tick;
  const modern = currentTerrain || d.build === PRE_BALANCE || d.build === PRE_MOBILITY || d.build === PRE_TRADE;
  g.itemTradeThroughTick = currentTerrain || d.build === PRE_BALANCE || d.build === PRE_MOBILITY ? d.itemTradeThroughTick ?? -1 : d.tick;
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
  track(g, { seed: d.seed, hero: d.hero, difficulty: d.difficulty, endless: d.endless, chapter: d.chapter, carry: d.carry, adaptive: d.adaptive, waves: d.waves, expedition:d.expedition, legacyBalance,campaignHeroTuning:g.campaignHeroTuning,campaignDifficultyRevision:g.campaignDifficultyRevision,campaignSoloV5:g.campaignSoloV5,campaignSoloV6:g.campaignSoloV6 }, d.cmds.slice());
  return g;
}
