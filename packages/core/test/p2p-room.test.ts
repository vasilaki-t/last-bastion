import {afterEach,describe,expect,it,vi} from 'vitest';
import {establishP2pRoom} from '../../debug-view/src/p2pRoom';
import type {Transport} from '../../debug-view/src/lockstep';
class Bus{
 events=new Map<string,((...args:any[])=>void)[]>();
 on(e:string,fn:(...args:any[])=>void){this.events.set(e,[...(this.events.get(e)??[]),fn]);return this;}
 emit(e:string,...a:any[]){for(const fn of this.events.get(e)??[])fn(...a);}
}
class Conn extends Bus{
 open=false;other!:Conn;
 constructor(readonly peer:string){super()}
 send(v:unknown){if(!this.open)throw Error('closed');const other=this.other;queueMicrotask(()=>{if(other.open)other.emit('data',structuredClone(v))});}
 close(){if(!this.open&&!this.other.open)return;this.open=false;this.other.open=false;this.emit('close');this.other.emit('close');}
}
const peers=new Map<string,FakePeer>();
class FakePeer extends Bus{
 disconnected=false;destroyed=false;connections:Conn[]=[];dialCount=0;
 constructor(readonly id:string){super();peers.set(id,this);}
 connect(id:string){this.dialCount++;const remote=peers.get(id),c=new Conn(id),d=new Conn(this.id);c.other=d;d.other=c;this.connections.push(c);
 if(remote&&!remote.destroyed){remote.connections.push(d);remote.emit('connection',d);queueMicrotask(()=>{c.open=true;d.open=true;d.emit('open');c.emit('open');});}return c;}
 reconnect(){this.disconnected=false;this.emit('open',this.id);}
 destroy(){this.destroyed=true;for(const c of this.connections)c.close();peers.delete(this.id);}
}
const cast=(p:FakePeer)=>p as unknown as Parameters<typeof establishP2pRoom>[0];
const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
const start=async()=>{vi.useFakeTimers({now:Date.UTC(2026,11,23),toFake:['setTimeout','clearTimeout','Date']});const host=new FakePeer('lbastion-abcd'),guest=new FakePeer('guest-one');const h=await establishP2pRoom(cast(host),host.id,true,'ABCD'),g=await establishP2pRoom(cast(guest),host.id,false,'ABCD');await settle();return {host,guest,h,g};};
afterEach(()=>{for(const p of peers.values())p.destroy();peers.clear();vi.useRealTimers();});
describe('direct PeerJS room reconnection',()=>{
 it('rejoins with the same peer and publishes the queued state after a closed data channel',async()=>{
  const {host,guest,h,g}=await start();h.set({start:{gid:'match',players:[h.me,g.me]}});g.set({net:{seq:1,cmds:[[1,10,{t:'guard'}]]}});await settle();
  expect(h.peers().find(p=>p.id===g.me)?.state.net).toMatchObject({seq:1});const old=guest.connections[0];old.close();await settle();
  expect(g.connectionInfo?.().phase).toBe('reconnecting');expect(h.peers().some(p=>p.id===g.me)).toBe(false);expect(h.connectionInfo?.().waiting?.[0].id).toBe(g.me);
  g.set({net:{seq:2,cmds:[[1,10,{t:'guard'}],[2,11,{t:'guard'}]]}});await vi.advanceTimersByTimeAsync(600);await settle();
  expect(g.connected()).toBe(true);expect(guest.dialCount).toBe(2);expect(g.me).toBe('guest-one');
  expect(h.peers().find(p=>p.id===g.me)?.state.net).toMatchObject({seq:2});expect(g.peers().find(p=>p.id===h.me)?.state.start).toMatchObject({gid:'match'});expect(h.connectionInfo?.().waiting).toEqual([]);
  // A stale close from the old channel cannot evict the replacement.
  old.other.emit('close');old.other.emit('data',{t:'s',state:{net:{seq:0}}});await settle();expect(h.peers().find(p=>p.id===g.me)?.state.net).toMatchObject({seq:2});g.close?.();h.close?.();
 });
 it('recovers broker signaling and stops retry on explicit leave',async()=>{
  const {guest,h,g}=await start();guest.disconnected=true;guest.emit('disconnected');guest.connections[0].close();await vi.advanceTimersByTimeAsync(1500);await settle();
  expect(g.connected()).toBe(true);const count=guest.dialCount;g.close?.();await vi.advanceTimersByTimeAsync(130000);expect(guest.dialCount).toBe(count);h.close?.();
 });
 it('bounds retries to two minutes if host disappears; never invents a win or changes identity',async()=>{
  const {host,guest,h,g}=await start();h.close?.();await vi.advanceTimersByTimeAsync(130000);await settle();
  expect(g.connectionInfo?.().phase).toBe('failed');expect(g.connected()).toBe(false);expect(g.me).toBe('guest-one');expect(guest.dialCount).toBeLessThan(20);g.close?.();
 });
 it('rejects malformed peer packets without changing a real opponent state',async()=>{
  const {guest,h,g}=await start();g.set({net:{seq:1}});await settle();const c=guest.connections[0];c.other.emit('data',{t:'s',state:[]});c.emit('data',{t:'p',peers:{fake:{}}});await settle();
  expect(h.peers().find(x=>x.id===g.me)?.state.net).toEqual({seq:1});expect(g.peers().some(x=>x.id==='fake')).toBe(false);g.close?.();h.close?.();
 });
});
