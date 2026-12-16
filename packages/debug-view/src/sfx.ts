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
function play(kind: string, gap: number, fn: () => void) {
  const now = performance.now();
  if ((last[kind] ?? 0) + gap > now) return;
  last[kind] = now; fn();
}
export function soundEvents(ev: GameEvent[], g: Game) {
  for (const e of ev) {
    if (e.t === 'attack' && e.source === g.heroId) play('hit', 90, () => tone(e.ranged ? 660 : 180, 0.07, e.ranged ? 'triangle' : 'square', 0.04, e.ranged ? -200 : -60));
    else if (e.t === 'gold' && e.reason === 'kill') play('coin', 120, () => { tone(1320, 0.06, 'triangle', 0.035); setTimeout(() => tone(1760, 0.08, 'triangle', 0.03), 50); });
    else if (e.t === 'cast') play('cast', 60, () => tone(320, 0.25, 'sawtooth', 0.05, 500));
    else if (e.t === 'levelUp') play('lvl', 300, () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.06), i * 70)));
    else if (e.t === 'heroDied') play('die', 500, () => tone(220, 0.6, 'sawtooth', 0.07, -160));
    else if (e.t === 'waveStarted') play('wave', 500, () => { tone(110, 0.5, 'square', 0.05); if (e.boss) setTimeout(() => tone(82, 0.9, 'sawtooth', 0.07), 300); });
    else if (e.t === 'bought' || e.t === 'upgraded') play('buy', 100, () => tone(880, 0.12, 'triangle', 0.05, 220));
    else if (e.t === 'enemyAbility' && (e.ability === 'stomp' || e.ability === 'fire_ring' || e.ability === 'explode')) play('boom', 150, () => tone(90, 0.4, 'sawtooth', 0.08, -50));
  }
}
