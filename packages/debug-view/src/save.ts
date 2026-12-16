// Run save/resume by command log: the core is deterministic (seeded RNG, fixed tick, command-driven),
// so a run is fully described by its seed, options and the commands with the tick they were issued on.
import { content } from '@lb/content';
import { Game, type Command } from '@lb/core';

const KEY = 'lb_run_v1';
export interface SaveMeta { seed: number; hero: string; difficulty: string; endless: boolean }
interface SaveData extends SaveMeta { v: 1; build: number; tick: number; wave: number; level: number; savedAt: number; cmds: [number, Command][] }

/** Content fingerprint: a save only replays correctly against the same balance data. */
const BUILD = (() => { const s = JSON.stringify(content); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; })();

function store(): Storage | null { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return null; } }

let meta: SaveMeta | null = null, cmds: [number, Command][] = [], game: Game | null = null, savedTick = -1;

/** Start recording a run: every command pushed to the game is logged with its tick. */
export function track(g: Game, m: SaveMeta, prior: [number, Command][] = []) {
  game = g; meta = m; cmds = prior; savedTick = -1;
  const orig = g.push.bind(g);
  g.push = (c: Command) => { cmds.push([g.tick, c]); orig(c); };
}
export function persist() {
  const s = store(); if (!s || !game || !meta || (game.tick === savedTick && game.state === 'playing')) return;
  if (game.state !== 'playing') { s.removeItem(KEY); return; }
  const d: SaveData = { v: 1, build: BUILD, ...meta, tick: game.tick, wave: game.wave, level: game.hero.level, savedAt: Date.now(), cmds };
  try { s.setItem(KEY, JSON.stringify(d)); savedTick = game.tick; } catch { /* quota or blocked: keep playing */ }
}
export function clearSave() { store()?.removeItem(KEY); meta = null; game = null; cmds = []; }
export function stopTracking() { meta = null; game = null; cmds = []; }

export function savedRun(): (SaveData & { compatible: boolean }) | null {
  try { const raw = store()?.getItem(KEY); if (!raw) return null; const d = JSON.parse(raw) as SaveData; if (d.v !== 1) return null; return { ...d, compatible: d.build === BUILD }; } catch { return null; }
}
/** Rebuild the saved run by replaying its commands; yields to the browser between chunks. */
export async function resume(onProgress: (k: number) => void): Promise<Game | null> {
  const d = savedRun(); if (!d || !d.compatible) return null;
  const g = new Game(d.seed, d.hero, undefined, { difficulty: d.difficulty, endless: d.endless });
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
  track(g, { seed: d.seed, hero: d.hero, difficulty: d.difficulty, endless: d.endless }, d.cmds.slice());
  return g;
}
