import {establishP2pRoom} from './p2pRoom';
// Browser presence transports; deterministic protocol lives in the testable lockstep module.
import type {NetPeer,Transport} from './lockstep';
export {DELAY,Lockstep} from './lockstep';
export type {NetPeer,Transport,Start} from './lockstep';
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
  return establishP2pRoom(peer,hub,create,code);
}
