// Co-op networking: a presence-only transport and lockstep on top of the deterministic core.
// Each player publishes (as presence, absolute state) the commands they issued, each scheduled DELAY ticks ahead,
// plus `upTo`: the last tick for which all their commands are published. Every page steps the same Game and only
// up to the smallest `upTo` among players, so all pages apply the same commands on the same ticks.
import type { Command, Game } from '@lb/core';

export interface NetPeer { id: string; me: boolean; state: Record<string, unknown> }
export interface Transport { kind: 'claude' | 'local' | 'p2p'; lead?: string; me: string; connected(): boolean; close?(): void; diag(): string; set(patch: Record<string, unknown>): void; onPeers(fn: (peers: NetPeer[]) => void): void; peers(): NetPeer[] }

/** claude.ai room: the page's shared room (everyone who has this artifact open). null when this view cannot use rooms at all. */
/** Why the last claudeTransport() returned null (shown in the lobby). */
export let roomWhy = '';
export async function claudeTransport(): Promise<Transport | null> {
  let err = '';
  try {
    const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude; if (!c?.use) { roomWhy = 'страница открыта не внутри claude.ai (нет window.claude)'; return null; }
    const room = await Promise.race([c.use('room'), new Promise(r => setTimeout(() => r('timeout'), 15000))]) as RoomLike | null | 'timeout';
    if (room === 'timeout') { roomWhy = 'платформа не ответила за 15 с'; return null; }
    if (!room) { roomWhy = 'платформа не даёт этому просмотру подключиться к комнате (вход не выполнен, публичная ссылка или приложение без поддержки)'; return null; }
    let me = '';
    const conv = (ps: readonly RoomPeer[]): NetPeer[] => ps.filter(p => p.kind !== 'agent').map(p => { if (p.sameTab) me = p.peer; return { id: p.peer, me: !!p.sameTab, state: (p.presence ?? {}) as Record<string, unknown> }; });
    conv(room.peers());
    const onErr = (e: { code: string }) => { err = e.code; };
    room.onConnection(() => undefined, onErr);
    const t: Transport = {
      kind: 'claude', get me() { return me; }, connected: () => room.connected(),
      set: patch => { void room.presence(patch).catch((e: { code?: string }) => { err = e?.code ?? 'error'; }); },
      onPeers: fn => { room.onPeers(ch => fn(conv(ch.peers)), onErr); },
      peers: () => conv(room.peers()),
      diag: () => `всего на странице: ${room.peers().length}${err ? ' · ошибка: ' + err : ''}`,
    };
    return t;
  } catch (e) { err = String((e as { code?: string })?.code ?? e); roomWhy = 'ошибка: ' + err; return null; }
}
interface RoomPeer { peer: string; sameTab: boolean; kind: string; presence: Record<string, unknown> }
interface RoomLike { connected(): boolean; peers(): readonly RoomPeer[]; presence(p: Record<string, unknown>): Promise<void>; onPeers(fn: (c: { peers: readonly RoomPeer[] }) => void, onError?: (e: { code: string }) => void): void; onConnection(fn: (c: boolean) => void, onError?: (e: { code: string }) => void): void }

/** Same-browser transport over BroadcastChannel (tabs of one browser): for local testing with #coop-local. */
export function localTransport(): Transport {
  const ch = new BroadcastChannel('lb-coop'), me = Math.random().toString(36).slice(2, 10);
  let mine: Record<string, unknown> = {}; const others = new Map<string, { state: Record<string, unknown>; at: number }>();
  const fns: ((p: NetPeer[]) => void)[] = [];
  const list = (): NetPeer[] => [{ id: me, me: true, state: mine }, ...[...others].map(([id, o]) => ({ id, me: false, state: o.state }))];
  const notify = () => { const l = list(); for (const f of fns) f(l); };
  const send = () => { if(open)ch.postMessage({ id: me, state: mine }); };
  ch.onmessage = e => { const d = e.data as { id: string; state: Record<string, unknown>; bye?: boolean }; if (d.bye) others.delete(d.id); else others.set(d.id, { state: d.state, at: Date.now() }); notify(); };
  const ping=setInterval(() => { send(); const now = Date.now(); let ch2 = false; for (const [id, o] of others) if (now - o.at > 3000) { others.delete(id); ch2 = true; } if (ch2) notify(); }, 500);
  let open=true;const bye=()=>{if(open){open=false;ch.postMessage({id:me,bye:true});}};addEventListener('pagehide',bye,{once:true});
  let pending = false;
  return {
    kind: 'local', me, close:()=>{clearInterval(ping);bye();ch.close();}, connected: () => true, diag: () => 'локальная проверка',
    set: patch => { mine = { ...mine, ...patch }; for (const k of Object.keys(patch)) if (patch[k] === null) delete mine[k]; if (!pending) { pending = true; queueMicrotask(() => { pending = false; send(); notify(); }); } },
    onPeers: fn => { fns.push(fn); setTimeout(() => fn(list()), 0); },
    peers: list,
  };
}

/** Peer-to-peer over WebRTC (PeerJS; its public server only introduces the players): works without any account,
 * on a page hosted outside claude.ai. The room creator is the hub: everyone sends it their state and it relays the whole list. */
export async function p2pTransport(code: string, create: boolean, server?: string): Promise<Transport> {
  const { Peer } = await import('peerjs');
  const hub = 'lbastion-' + code.toLowerCase();
  const opts = server ? { host: server.split(':')[0], port: +(server.split(':')[1] ?? 9000), path: '/', secure: false } : {};
  const peer = create ? new Peer(hub, opts) : new Peer(opts);
  try { await new Promise<void>((ok,bad)=>{
    const timer=setTimeout(()=>bad(new Error('timeout')),12000);
    peer.once('open',()=>{clearTimeout(timer);ok();});
    peer.once('error',e=>{clearTimeout(timer);bad(e);});
  }); } catch(e) {peer.destroy();throw e;}
  const me = peer.id; let mine: Record<string, unknown> = {}; const states = new Map<string, Record<string, unknown>>();
  const fns: ((p: NetPeer[]) => void)[] = []; let err = '', up = create;
  const list = (): NetPeer[] => [{ id: me, me: true, state: mine }, ...[...states].filter(([id]) => id !== me).map(([id, state]) => ({ id, me: false, state }))];
  const notify = () => { const l = list(); for (const f of fns) f(l); };
  type Conn = ReturnType<typeof peer.connect>;
  const conns = new Map<string, Conn>(); let toHub: Conn | null = null;
  const all = () => ({ t: 'p', peers: Object.fromEntries([[me, mine], ...states]) });
  let pending = false, destroyed = false;
  const close=()=>{if(!destroyed){destroyed=true;peer.destroy();}};
  const flush = () => { if (pending || destroyed) return; pending = true; queueMicrotask(() => { pending = false; if(destroyed)return;
    if (create) { const m = all(); for (const c of conns.values()) if (c.open) c.send(m); } else if (toHub?.open) toHub.send({ t: 's', state: mine });
    notify(); }); };
  if (create) {
    peer.on('connection', c => {
      c.on('open', () => { conns.set(c.peer, c); c.send(all()); });
      c.on('data', d => { const m = d as { t: string; state: Record<string, unknown> }; if (m.t === 's') { states.set(c.peer, m.state); flush(); } });
      c.on('close', () => { conns.delete(c.peer); states.delete(c.peer); flush(); });
    });
  } else {
    try { await new Promise<void>((ok, bad) => {
      toHub = peer.connect(hub, { reliable: true });
      toHub.on('open', () => { up = true; ok(); });
      toHub.on('data', d => { const m = d as { t: string; peers: Record<string, Record<string, unknown>> }; if (m.t === 'p') { states.clear(); for (const [id, st] of Object.entries(m.peers)) if (id !== me) states.set(id, st); notify(); } });
      toHub.on('close', () => { up = false; err = 'ведущий вышел'; states.clear(); notify(); });
      peer.on('error', e => { err = String((e as { type?: string }).type ?? e); bad(e); });
      setTimeout(() => bad(new Error('timeout')), 12000);
    }); } catch(e) {peer.destroy();throw e;}
  }
  peer.on('disconnected', () => { try { peer.reconnect(); } catch { /* gone */ } });
  addEventListener('pagehide', close, {once:true});
  return {
    kind: 'p2p', me, lead: hub, close, connected: () => !destroyed && up && (create || !!toHub?.open),
    diag: () => `комната ${code.toUpperCase()}${err ? ' · ' + err : ''}`,
    set: patch => { mine = { ...mine, ...patch }; for (const k of Object.keys(patch)) if (patch[k] === null) delete mine[k]; flush(); },
    onPeers: fn => { fns.push(fn); setTimeout(() => fn(list()), 0); },
    peers: list,
  };
}

export const DELAY = 8; // ticks of input delay (0.4 s at 20 Hz): hides network latency
type Wire = [number, number, Command]; // [seq, tick, command]
export interface Start { expedition?: import('@lb/core').ExpeditionRun; rules?: number; gid: string; seed: number; diff: string; endless: boolean; players: string[]; heroes: string[]; chapter?: number; carryFrom?: string; adaptive?: boolean; waves?: number }

/** Lockstep driver for one co-op game. */
export class Lockstep {
  private seq = 0; private lastTick = 0; private promised = 0;
  private delay() { return DELAY * Math.max(1, this.game.speed); }
  private mine: Wire[] = [];
  private inbox: Wire[][]; private seen: number[]; private upTo: number[];
  private gone: boolean[]; private ackFrom: number[]; private lastSeen: number[];
  hashes = new Map<number, string>(); desync = false; waitingFor: number[] = [];
  constructor(readonly game: Game, readonly start: Start, readonly me: number, private t: Transport) {
    const n = start.players.length;
    this.inbox = Array.from({ length: n }, () => []); this.seen = Array(n).fill(0); this.upTo = Array(n).fill(0); this.gone = Array(n).fill(false); this.ackFrom = Array(n).fill(0); this.lastSeen = Array(n).fill(Date.now());
  }
  /** Queue one of my commands DELAY ticks ahead (never earlier than one already queued). */
  send(c: Command) {
    // Never at or before a tick already promised as complete (the delay grows with the shared speed).
    const tick = Math.max(this.game.tick + this.delay(), this.lastTick, this.promised + 1); this.lastTick = tick;
    const w: Wire = [++this.seq, tick, { ...c, p: this.me }];
    this.mine.push(w); this.inbox[this.me].push(w); this.seen[this.me] = this.seq;
  }
  /** Read the others' published state. */
  receive(peers: NetPeer[]) {
    const byId = new Map(peers.map(p => [p.id, p]));
    this.start.players.forEach((id, p) => {
      if (p === this.me) return;
      const peer = byId.get(id);
      if (!peer) { if (Date.now() - this.lastSeen[p] > 4000) this.gone[p] = true; return; } // away for 4 s: left, no longer waited for
      this.lastSeen[p] = Date.now(); this.gone[p] = false;
      const net = peer.state.net as { gid: string; upTo: number; cmds: Wire[]; ack?: Record<string, number>; h?: [number, string] } | undefined;
      if (!net || net.gid !== this.start.gid) return;
      this.ackFrom[p] = Math.max(this.ackFrom[p], net.ack?.[this.start.players[this.me]] ?? 0);
      for (const w of net.cmds) if (w[0] > this.seen[p]) { this.inbox[p].push(w); this.seen[p] = w[0]; }
      this.upTo[p] = Math.max(this.upTo[p], net.upTo);
      if (net.h) { const mineH = this.hashes.get(net.h[0]); if (mineH && mineH !== net.h[1]) this.desync = true; }
    });
  }
  /** Highest tick every player has fully published. */
  limit() {
    let m = this.game.tick + this.delay() - 1;
    this.waitingFor = [];
    this.upTo.forEach((u, p) => { if (p !== this.me && !this.gone[p]) { if (u <= this.game.tick) this.waitingFor.push(p); m = Math.min(m, u); } });
    return m;
  }
  /** Feed this tick's commands (all players, fixed order) before stepping. */
  feed() {
    const t = this.game.tick;
    for (let p = 0; p < this.inbox.length; p++) {
      const q = this.inbox[p]; q.sort((a, b) => a[0] - b[0]);
      while (q.length && q[0][1] <= t) { const w = q.shift()!; this.game.push(w[2]); }
    }
  }
  /** After a step: remember the state hash now and then, to spot a desync. */
  stepped() { if (this.game.tick % 100 === 0) { this.hashes.set(this.game.tick, this.game.stateHash()); if (this.hashes.size > 20) this.hashes.delete(this.hashes.keys().next().value!); } }
  /** Publish my commands that some player may not have yet, and my upTo. */
  publish() {
    const minAck = Math.min(...this.start.players.map((_, p) => p === this.me || this.gone[p] ? Infinity : this.ackFrom[p]));
    this.mine = this.mine.filter(w => w[0] > minAck); // keep everything someone may still miss
    const last = [...this.hashes].pop();
    const seen: Record<string, number> = {}; this.start.players.forEach((id, p) => { if (p !== this.me) seen[id] = this.seen[p]; });
    this.t.set({ net: { gid: this.start.gid, upTo: (this.promised = Math.max(this.promised, this.game.tick + this.delay() - 1)), cmds: this.mine, ack: seen, ...(last ? { h: last } : {}) } });
  }
}
