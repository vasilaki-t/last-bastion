// Playback lifecycle regression tests. Web Audio is entirely mocked: no audio is rendered.
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const source = readFileSync(path.join(__dirname, '../packages/debug-view/src/sfx.ts'), 'utf8');
const compiled = ts.transpileModule(source, {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS}, reportDiagnostics:true});
assert.equal(compiled.diagnostics.length, 0);
function fixture(initial = {}, options = {}) {
  let now = 1, id = 0, failInitialise = false;
  const timers = new Map(), intervals = new Map(), contexts = [], events = {}, documentEvents = {};
  class Param {
    value = 1;
    setValueAtTime() {}
    exponentialRampToValueAtTime() {}
  }
  class NodeStub {
    gain = new Param(); frequency = new Param(); Q = new Param(); threshold = new Param(); ratio = new Param();
    stops = []; started = false;
    connect(target) { return target; }
    addEventListener(type, fn) { if (type === 'ended') this.end = fn; }
    start() { this.started = true; }
    stop(...args) { this.stops.push(args); if (!args.length) this.end?.(); }
  }
  class ContextStub {
    state = 'suspended'; currentTime = 1; sampleRate = 0; destination = {}; gains = []; sources = []; transitions = [];
    constructor() { contexts.push(this); }
    addEventListener(type, fn) { if (type === 'statechange') this.onchange = fn; }
    createGain() { const node = new NodeStub(); this.gains.push(node); return node; }
    createDynamicsCompressor() { if (failInitialise) throw Error('unavailable'); return new NodeStub(); }
    createBiquadFilter() { return new NodeStub(); }
    createBuffer() { return {getChannelData: () => []}; }
    createBufferSource() { const node = new NodeStub(); this.sources.push(node); return node; }
    createOscillator() { const node = new NodeStub(); this.sources.push(node); return node; }
    resume() { this.transitions.push('running'); return this.reject ? Promise.reject(Error('interrupted')) : Promise.resolve(); }
    suspend() { this.transitions.push('suspended'); return this.reject ? Promise.reject(Error('interrupted')) : Promise.resolve(); }
    close() { this.set('closed'); return Promise.resolve(); }
    set(state) { this.state = state; this.onchange?.(); }
    flush() { for (const state of this.transitions) this.set(state); this.transitions = []; }
  }
  const sandbox = {
    exports: {}, AudioContext: ContextStub, performance: {now: () => now}, navigator: {},
    document: {hidden: false, addEventListener: (event, fn) => documentEvents[event] = fn},
    localStorage: {getItem(key) { if (options.denied) throw Error('denied'); return initial[key]; },
      setItem(key,value) { if (options.denied) throw Error('denied'); initial[key] = value; }},
    addEventListener: (event, fn) => events[event] = fn,
    setTimeout: fn => { timers.set(++id, fn); return id; }, clearTimeout: key => timers.delete(key),
    setInterval: fn => { intervals.set(++id, fn); return id; }, clearInterval: key => intervals.delete(key)
  };
  vm.runInNewContext(compiled.outputText,sandbox);
  const audio = sandbox.exports;
  return {audio,contexts,timers,intervals,events,initial,ctx:() => contexts.at(-1),
    flush:() => contexts.at(-1)?.flush(),
    hide(value) { sandbox.document.hidden = value; documentEvents.visibilitychange(); },
    event() { now += 1000; audio.soundEvents([{t:'gold',reason:'kill'}],{heroId:1}); },
    fail(value) { failInitialise = value; }};
}

test('legacy persisted mute, master gain, and no muted context wake', () => {
  const x = fixture({lb_mute:'1'}); x.audio.unlockAudio(); x.flush();
  assert.equal(x.ctx().state,'suspended'); assert.equal(x.ctx().gains[0].gain.value,0);
  x.events.pointerdown(); assert.equal(x.ctx().transitions.length,0);
  x.hide(true); x.hide(false); x.flush(); assert.equal(x.ctx().state,'suspended');
  x.audio.setMuted(false); x.flush(); assert.equal(x.ctx().state,'running');
  assert.equal(x.initial.lb_mute,'0'); assert.equal(x.ctx().gains[0].gain.value,1.4);
});

test('silence immediately cancels old voices and delayed events', () => {
  const x=fixture(); x.audio.unlockAudio(); x.flush(); x.event();
  assert.equal(x.timers.size,1); const voice=x.ctx().sources.at(-1);
  x.audio.setMuted(true); assert.equal(x.ctx().gains[0].gain.value,0);
  assert.equal(x.timers.size,0); assert(voice.stops.some(args=>args.length===0));
  const count=x.ctx().sources.length; x.event(); assert.equal(x.ctx().sources.length,count);
  x.audio.setMuted(false); x.flush(); assert.equal(x.timers.size,0);
  x.event(); x.hide(true); assert.equal(x.timers.size,0); x.flush();
  assert.equal(x.ctx().state,'suspended'); x.hide(false); x.flush(); assert.equal(x.ctx().state,'running');
});

test('pause, visibility and BFCache are independent of mute', () => {
  const x=fixture(); x.audio.unlockAudio(); x.flush();
  x.audio.setAudioPaused(true); x.hide(true); x.hide(false); x.events.pointerdown(); x.flush();
  assert.equal(x.ctx().state,'suspended'); x.audio.setAudioPaused(false); x.flush(); assert.equal(x.ctx().state,'running');
  x.events.pagehide(); x.events.pointerdown(); x.flush(); assert.equal(x.ctx().state,'suspended');
  x.hide(true); x.events.pageshow(); x.flush(); assert.equal(x.ctx().state,'suspended');
  x.hide(false); x.flush(); assert.equal(x.ctx().state,'running');
  x.audio.setMuted(true); x.events.pagehide(); x.events.pageshow(); x.flush(); assert.equal(x.ctx().state,'suspended');
});

test('Green/Dead Forest quiet mode survives region travel and visibility without altering mute', () => {
  const x=fixture(); x.audio.unlockAudio(); x.flush(); x.event();
  x.audio.setAudioRegionQuiet(true); x.flush(); assert.equal(x.timers.size,0); assert.equal(x.ctx().state,'suspended');
  const contextCount=x.contexts.length; x.audio.setAudioRegionQuiet(true); // unchanged across internal region travel
  x.audio.setAudioPaused(false); x.hide(true); x.hide(false); x.events.pointerdown(); x.flush();
  assert.equal(x.contexts.length,contextCount); assert.equal(x.ctx().state,'suspended'); assert.equal(x.audio.isMuted(),false);
  x.audio.setAudioRegionQuiet(false); x.flush(); assert.equal(x.ctx().state,'running');
  x.audio.setAudioRegionQuiet(true); x.audio.setMuted(true); x.audio.setAudioRegionQuiet(false); x.flush();
  assert.equal(x.initial.lb_mute,'1'); assert.equal(x.ctx().state,'suspended');
  const view=readFileSync(path.join(__dirname,'../packages/debug-view/src/forgottenLandsView.ts'),'utf8');
  assert.match(view,/function launch\(\)\{setAudioRegionQuiet\(true\)/);
  assert.match(view,/function showMenu\(\)\{setAudioRegionQuiet\(false\)/);
  assert.equal((view.match(/setAudioRegionQuiet\((?:true|false)\)/g)||[]).length,2);
});

test('interrupted or closed context drops stale work and wakes only on eligible gesture', () => {
  const x=fixture(); x.audio.unlockAudio(); x.flush(); x.event();
  const old=x.ctx(); old.set('interrupted'); assert.equal(x.timers.size,0);
  x.events.pointerdown(); x.flush(); assert.equal(old.state,'running'); x.event();
  old.set('closed'); assert.equal(x.timers.size,0); x.events.pointerdown(); x.flush();
  assert.notEqual(x.ctx(),old); assert.equal(x.intervals.size,1); assert.equal(x.ctx().state,'running');
  old.onchange(); x.event(); assert.equal(x.timers.size,1);
  x.audio.setMuted(true); x.ctx().set('closed'); x.audio.unlockAudio(); x.flush();
  assert.equal(x.intervals.size,1); assert.equal(x.ctx().gains[0].gain.value,0);
  assert.equal(x.ctx().state,'suspended');
});

test('rapid transitions, failed initialisation, denied storage and rejected API are safe', async () => {
  const x=fixture(); x.audio.unlockAudio(); x.flush();
  x.audio.setMuted(true); x.audio.setMuted(false); x.audio.setAudioPaused(true); x.audio.setAudioPaused(false); x.flush();
  assert.equal(x.ctx().state,'running'); assert.equal(x.ctx().gains[0].gain.value,1.4);
  const y=fixture({lb_mute:'1'}); y.fail(true); y.audio.unlockAudio();
  assert.equal(y.ctx().state,'closed'); assert.equal(y.intervals.size,0);
  y.fail(false); y.audio.unlockAudio(); y.flush(); assert.equal(y.ctx().state,'suspended');
  assert.equal(y.ctx().gains[0].gain.value,0); assert.equal(y.intervals.size,1);
  const z=fixture({}, {denied:true}); z.audio.unlockAudio(); z.flush(); assert.equal(z.audio.isMuted(),false);
  z.audio.setMuted(true); assert.equal(z.audio.isMuted(),true); z.ctx().reject=true;
  z.events.pageshow(); z.audio.setMuted(false); await Promise.resolve();
});
