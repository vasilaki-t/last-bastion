// Tiny synthesized sound effects (Web Audio, no files). Starts after the first user gesture.
import type { Game, GameEvent } from '@lb/core';

let ctx: AudioContext | null = null, master: GainNode | null = null, paused = false;
let muted = (() => { try { return localStorage.getItem('lb_mute') === '1'; } catch { return false; } })();
const last: Record<string, number> = {};
let ambient: GainNode | null = null;
let ambientTimer: ReturnType<typeof setInterval> | null = null, pageHidden = false, regionQuiet = false;
const pending = new Set<ReturnType<typeof setTimeout>>();
const voices = new Set<AudioScheduledSourceNode>();
function blocked() { return muted || paused || document.hidden || pageHidden || regionQuiet; }
function canPlay() { return !!ctx && !blocked() && ctx.state === 'running'; }
function trackVoice(src: AudioScheduledSourceNode) {
  voices.add(src); src.addEventListener('ended', () => voices.delete(src), { once: true });
}
function cancelTransient() {
  for (const id of pending) clearTimeout(id); pending.clear();
  for (const src of voices) { try { src.stop(); } catch { /* already ended */ } }
  voices.clear();
}
function syncAudio() {
  if (blocked() || ctx?.state !== 'running') cancelTransient();
  if (master) master.gain.value = blocked() ? 0 : 1.4;
  if (!ctx || ctx.state === 'closed') return;
  try {
    if (blocked()) void ctx.suspend().catch(() => {});
    else void ctx.resume().catch(() => {});
  } catch { /* browser interruption */ }
}
function resetAudio() {
  cancelTransient();
  if (ambientTimer !== null) clearInterval(ambientTimer);
  ambientTimer = null; ambient = null; noiseBuf = null; master = null;
  if (ctx && ctx.state !== 'closed') { try { void ctx.close().catch(() => {}); } catch {} }
  ctx = null;
}
export function unlockAudio() {
  try {
    // iOS: play through the silent switch like a game/app would (Safari 16.4+).
    const as = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (as) as.type = 'playback';
    if (ctx?.state === 'closed') resetAudio();
    if (!ctx) {
      ctx = new AudioContext();
      const session = ctx; session.addEventListener('statechange', () => { if (ctx === session && session.state !== 'running') cancelTransient(); });
      // Master chain: a compressor keeps stacked effects from clipping on small phone speakers.
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6;
      master = ctx.createGain(); master.gain.value = blocked() ? 0 : 1.4; master.connect(comp).connect(ctx.destination);
    }
    syncAudio(); startAmbient();
  } catch { resetAudio(); }
}
/** Phones suspend audio after app switches or calls: wake it on the next touch. */
addEventListener('pointerdown', () => { if (ctx && ctx.state !== 'running' && !blocked()) { if (ctx.state === 'closed') unlockAudio(); else syncAudio(); } }, true);
document.addEventListener('visibilitychange', syncAudio);
addEventListener('pagehide', () => { pageHidden = true; syncAudio(); });
addEventListener('pageshow', () => { pageHidden = false; syncAudio(); });
export function setAudioPaused(p: boolean) { paused = p; syncAudio(); }
/** Green Lands and Dead Forest have no dedicated audio; prevent classic ambience spillover. */
export function setAudioRegionQuiet(q: boolean) { if (regionQuiet !== q) { regionQuiet = q; syncAudio(); } }
/** Quiet wind (filtered noise) and an occasional bird. */
function startAmbient() {
  if (!ctx || ambient) return;
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  ambient = ctx.createGain(); ambient.gain.value = muted ? 0 : 0.05;
  src.connect(lp).connect(ambient).connect(master!); src.start();
  ambientTimer = setInterval(() => { if (canPlay() && Math.random() < 0.5) { const f = 2200 + Math.random() * 1200; tone(f, 0.08, 'sine', 0.02, 600); later(120, () => tone(f * 1.2, 0.07, 'sine', 0.015, -400)); } }, 4000);
}
export function setMuted(m: boolean) { muted = m; if (ambient) ambient.gain.value = m ? 0 : 0.05; syncAudio(); try { localStorage.setItem('lb_mute', m ? '1' : '0'); } catch { /* ignore */ } }
export function isMuted() { return muted; }
function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, slide = 0) {
  if (!ctx || !canPlay()) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!); trackVoice(o); o.start(t); o.stop(t + dur);
  if (freq < 240) { // phone speakers barely play low notes: add a quieter upper harmonic so thuds stay audible
    const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 3, t);
    if (slide) o2.frequency.exponentialRampToValueAtTime(Math.max(120, (freq + slide) * 3), t + dur);
    g2.gain.setValueAtTime(vol * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur); o2.connect(g2).connect(master!); trackVoice(o2); o2.start(t); o2.stop(t + dur);
  }
}
let noiseBuf: AudioBuffer | null = null;
/** Filtered white-noise burst with a sweeping cutoff: whooshes, crackles, fire, impacts. */
function noise(dur: number, vol: number, type: BiquadFilterType, f0: number, f1: number, q = 1) {
  if (!ctx || !canPlay()) return;
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master!); trackVoice(src); src.start(t, Math.random() * 0.5); src.stop(t + dur);
}
const later = (ms: number, f: () => void) => {
  if (!canPlay()) return;
  const id = setTimeout(() => { pending.delete(id); if (canPlay()) f(); }, ms);
  pending.add(id);
};
/** A sound per kind of ability, picked from its effects. */
function abilitySound(types: Set<string>, eff: Record<string, unknown>[]) {
  const has = (t: string) => types.has(t), any = (k: string) => eff.some(e => e[k] !== undefined && e[k] !== 0 && e[k] !== false);
  if (has('chain')) { for (let i = 0; i < 4; i++) later(i * 45, () => noise(0.09, 0.14, 'highpass', 3000, 1500)); tone(1800, 0.25, 'sawtooth', 0.025, -1200); return; }
  if (has('summon')) { tone(220, 0.5, 'sine', 0.06, 440); later(120, () => tone(660, 0.35, 'triangle', 0.035, 220)); noise(0.5, 0.03, 'bandpass', 600, 2400, 3); return; }
  if (has('heal_self') || has('heal_bastion') || (has('zone') && any('heal'))) { [523, 659, 784].forEach((f, i) => later(i * 80, () => tone(f, 0.35, 'sine', 0.045))); return; }
  if (has('shield') || has('invulnerable')) { tone(330, 0.45, 'triangle', 0.05, 110); later(60, () => tone(990, 0.5, 'sine', 0.03)); return; }
  if (has('blink') || has('stealth')) { tone(1200, 0.2, 'sine', 0.04, -900); noise(0.25, 0.06, 'bandpass', 4000, 800, 2); return; }
  if (has('dash')) { noise(0.3, 0.12, 'bandpass', 500, 2500, 1.5); return; }
  if (has('projectiles') && any('explodeRadius')) { noise(0.35, 0.1, 'lowpass', 900, 3000); tone(160, 0.3, 'sawtooth', 0.04, 120); return; } // fire
  if (has('slow_area') || (has('zone') && any('slow'))) { [1568, 2093, 2637].forEach((f, i) => later(i * 40, () => tone(f, 0.25, 'sine', 0.025))); noise(0.4, 0.05, 'highpass', 5000, 2500); return; } // ice
  if (has('projectiles')) { noise(0.15, 0.08, 'bandpass', 1500, 3500, 2); tone(700, 0.12, 'triangle', 0.03, -300); return; }
  if (has('buff') || has('empower_attack') || has('mark') || has('curse')) { tone(196, 0.35, 'square', 0.035, 196); later(90, () => tone(392, 0.3, 'triangle', 0.035, 200)); return; }
  if (has('damage_area') || has('stun_area') || has('delayed') || has('zone')) { tone(70, 0.45, 'sawtooth', 0.09, -30); noise(0.35, 0.12, 'lowpass', 1200, 200); return; } // impact
  tone(320, 0.25, 'sawtooth', 0.05, 500);
}
function play(kind: string, gap: number, fn: () => void) {
  if (!canPlay()) return;
  const now = performance.now();
  if (last[kind] !== undefined && last[kind] + gap > now) return;
  last[kind] = now; fn();
}
export function soundEvents(ev: GameEvent[], g: Game) {
  for (const e of ev) {
    if (e.t === 'attack' && e.source === g.heroId) play('hit', 90, () => tone(e.ranged ? 660 : 180, 0.07, e.ranged ? 'triangle' : 'square', 0.04, e.ranged ? -200 : -60));
    else if (e.t === 'gold' && e.reason === 'kill') play('coin', 120, () => { tone(1320, 0.06, 'triangle', 0.035); later(50, () => tone(1760, 0.08, 'triangle', 0.03)); });
    else if (e.t === 'cast') play('cast', 60, () => {
      const a = g.ability(e.key), eff = ((a?.effects ?? []) as unknown as Record<string, unknown>[]);
      const flat = eff.flatMap(x => x.type === 'delayed' ? [x, ...((x.effects as Record<string, unknown>[]) ?? [])] : [x]);
      abilitySound(new Set(flat.map(x => String(x.type))), flat);
    });
    else if (e.t === 'levelUp') play('lvl', 300, () => [523, 659, 784, 1046].forEach((f, i) => later(i * 70, () => tone(f, 0.14, 'triangle', 0.06))));
    else if(e.t==='dodged' && (e.p===undefined || e.p===g.cur))play('dodge',120,()=>tone(410,.13,'triangle',.035,-215));
    else if (e.t === 'heroDied') play('die', 500, () => tone(220, 0.6, 'sawtooth', 0.07, -160));
    else if (e.t === 'waveStarted') play('wave', 500, () => { tone(110, 0.5, 'square', 0.05); if (e.boss) later(300, () => tone(82, 0.9, 'sawtooth', 0.07)); });
    else if (e.t === 'bought' || e.t === 'upgraded') play('buy', 100, () => tone(880, 0.12, 'triangle', 0.05, 220));
    else if (e.t === 'enemyAbility' && (e.ability === 'stomp' || e.ability === 'fire_ring' || e.ability === 'explode')) play('boom', 150, () => tone(90, 0.4, 'sawtooth', 0.08, -50));
  }
}
