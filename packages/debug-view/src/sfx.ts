// Tiny synthesized sound effects (Web Audio, no files). Starts after the first user gesture.
import type { Game, GameEvent } from '@lb/core';

let ctx: AudioContext | null = null, master: GainNode | null = null, paused = false;
let muted = (() => { try { return localStorage.getItem('lb_mute') === '1'; } catch { return false; } })();
const last: Record<string, number> = {};
let ambient: GainNode | null = null;
export function unlockAudio() {
  try {
    // iOS: play through the silent switch like a game/app would (Safari 16.4+).
    const as = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (as) as.type = 'playback';
    if (!ctx) {
      ctx = new AudioContext();
      // Master chain: a compressor keeps stacked effects from clipping on small phone speakers.
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6;
      master = ctx.createGain(); master.gain.value = 1.4; master.connect(comp).connect(ctx.destination);
    }
    if (!paused) void ctx.resume(); startAmbient();
  } catch { ctx = null; }
}
/** Phones suspend audio after app switches or calls: wake it on the next touch. */
addEventListener('pointerdown', () => { if (ctx && ctx.state !== 'running' && !paused) void ctx.resume(); }, true);
export function setAudioPaused(p: boolean) { paused = p; if (!ctx) return; if (p) void ctx.suspend(); else void ctx.resume(); }
/** Quiet wind (filtered noise) and an occasional bird. */
function startAmbient() {
  if (!ctx || ambient) return;
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  ambient = ctx.createGain(); ambient.gain.value = muted ? 0 : 0.05;
  src.connect(lp).connect(ambient).connect(master!); src.start();
  setInterval(() => { if (!muted && Math.random() < 0.5) { const f = 2200 + Math.random() * 1200; tone(f, 0.08, 'sine', 0.02, 600); setTimeout(() => tone(f * 1.2, 0.07, 'sine', 0.015, -400), 120); } }, 4000);
}
export function setMuted(m: boolean) { muted = m; if (ambient) ambient.gain.value = m ? 0 : 0.05; try { localStorage.setItem('lb_mute', m ? '1' : '0'); } catch { /* ignore */ } }
export function isMuted() { return muted; }
function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!); o.start(t); o.stop(t + dur);
  if (freq < 240) { // phone speakers barely play low notes: add a quieter upper harmonic so thuds stay audible
    const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 3, t);
    if (slide) o2.frequency.exponentialRampToValueAtTime(Math.max(120, (freq + slide) * 3), t + dur);
    g2.gain.setValueAtTime(vol * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur); o2.connect(g2).connect(master!); o2.start(t); o2.stop(t + dur);
  }
}
let noiseBuf: AudioBuffer | null = null;
/** Filtered white-noise burst with a sweeping cutoff: whooshes, crackles, fire, impacts. */
function noise(dur: number, vol: number, type: BiquadFilterType, f0: number, f1: number, q = 1) {
  if (!ctx || muted) return;
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master!); src.start(t, Math.random() * 0.5); src.stop(t + dur);
}
const later = (ms: number, f: () => void) => setTimeout(f, ms);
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
  const now = performance.now();
  if ((last[kind] ?? 0) + gap > now) return;
  last[kind] = now; fn();
}
export function soundEvents(ev: GameEvent[], g: Game) {
  for (const e of ev) {
    if (e.t === 'attack' && e.source === g.heroId) play('hit', 90, () => tone(e.ranged ? 660 : 180, 0.07, e.ranged ? 'triangle' : 'square', 0.04, e.ranged ? -200 : -60));
    else if (e.t === 'gold' && e.reason === 'kill') play('coin', 120, () => { tone(1320, 0.06, 'triangle', 0.035); setTimeout(() => tone(1760, 0.08, 'triangle', 0.03), 50); });
    else if (e.t === 'cast') play('cast', 60, () => {
      const a = g.ability(e.key), eff = ((a?.effects ?? []) as unknown as Record<string, unknown>[]);
      const flat = eff.flatMap(x => x.type === 'delayed' ? [x, ...((x.effects as Record<string, unknown>[]) ?? [])] : [x]);
      abilitySound(new Set(flat.map(x => String(x.type))), flat);
    });
    else if (e.t === 'levelUp') play('lvl', 300, () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.06), i * 70)));
    else if(e.t==='dodged' && (e.p===undefined || e.p===g.cur))play('dodge',120,()=>tone(410,.13,'triangle',.035,-215));
    else if (e.t === 'heroDied') play('die', 500, () => tone(220, 0.6, 'sawtooth', 0.07, -160));
    else if (e.t === 'waveStarted') play('wave', 500, () => { tone(110, 0.5, 'square', 0.05); if (e.boss) setTimeout(() => tone(82, 0.9, 'sawtooth', 0.07), 300); });
    else if (e.t === 'bought' || e.t === 'upgraded') play('buy', 100, () => tone(880, 0.12, 'triangle', 0.05, 220));
    else if (e.t === 'enemyAbility' && (e.ability === 'stomp' || e.ability === 'fire_ring' || e.ability === 'explode')) play('boom', 150, () => tone(90, 0.4, 'sawtooth', 0.08, -50));
  }
}
