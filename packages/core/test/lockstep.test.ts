import {describe,it,expect,vi} from 'vitest';
import {Game,ITEM_SLOTS,PACK_SLOTS,type Command} from '../src';
import {Lockstep,type NetPeer,type Start,type Transport} from '../../debug-view/src/lockstep';

const ids=['alice','bob','charlie','dana'];
function harness(n=2){
 const players=ids.slice(0,n), heroes=['warrior','mage','niva','roma'].slice(0,n);
 const start:Start={rules:13,gid:'network-test',seed:193,diff:'normal',endless:false,players,heroes};
 const states=players.map(()=>({} as Record<string,unknown>)), games=players.map(()=>new Game(start.seed,heroes[0],undefined,{coop:heroes,difficulty:start.diff}));
 const peers=(me:number,visible=players.map((_,i)=>i)):NetPeer[]=>visible.map(i=>({id:players[i],me:i===me,state:states[i]}));
 const transports=players.map((id,i):Transport=>({kind:'local',me:id,connected:()=>true,diag:()=>'',set:patch=>Object.assign(states[i],structuredClone(patch)),onPeers:()=>{},peers:()=>peers(i)}));
 const engines=games.map((g,i)=>new Lockstep(g,start,i,transports[i]));
 function step(i:number){const l=engines[i],g=games[i];if(g.tick>=l.limit())return false;l.feed();g.step();g.view(i);l.stepped();g.events.length=0;return true;}
 function round(visible=players.map((_,i)=>i)){
  for(const i of visible)engines[i].publish();
  for(const i of visible)engines[i].receive(peers(i,visible));
  for(const i of visible)step(i);
 }
 return {players,start,states,games,engines,peers,step,round};
}
const frame=(gid:string,seq:number,upTo:number,cmds:unknown[]=[],ack:Record<string,number>={},h?:[number,string])=>({gid,seq,upTo,cmds,ack,...(h?{h}:{})});
describe('loss-tolerant deterministic lockstep',()=>{
 it('keeps all participants in the quorum after a prolonged outage, then resumes the exact same state',()=>{
  vi.useFakeTimers();
  try{
   const h=harness(4);for(let t=0;t<40;t++)h.round();
   // New command belongs to the absent player. It has not reached any other client yet.
   expect(h.engines[3].send({t:'moveTo',x:14,y:-12})).toBe(true);
   expect(h.engines[0].send({t:'callWave'})).toBe(true);
   for(let t=0;t<40;t++){vi.advanceTimersByTime(1000);h.round([0,1,2]);}
   const frozen=h.games.map(g=>g.tick);
   expect(frozen[0]).toBeLessThanOrEqual(frozen[3]+8);
   expect(frozen[1]).toBe(frozen[0]);expect(frozen[2]).toBe(frozen[0]);
   expect(h.engines[0].missingPlayers).toEqual([3]);expect(h.engines[0].waitingFor).toContain(3);
   expect((h.states[0].net as any).cmds).toHaveLength(1); // nobody may discard Dana's unacknowledged input
   for(let t=0;t<900;t++)h.round();
   const hashes=h.engines.map(e=>e.hashes.get(800));
   expect(hashes.every(x=>typeof x==='string'&&x===hashes[0])).toBe(true);
   expect(h.engines.every(e=>!e.desync)).toBe(true);
  }finally{vi.useRealTimers();}
 });
 it('does not advance a promise past a gap; retransmission is contiguous, duplicate-safe and bound to sender',()=>{
  const h=harness(),l=h.engines[0],g=h.games[0];
  h.states[1].net=frame(h.start.gid,0,7);l.receive(h.peers(0));expect(l.limit()).toBe(7);
  h.states[1].net=frame(h.start.gid,2,20,[[2,10,{t:'moveTo',x:16,y:-9,p:0}]]);
  l.receive(h.peers(0));expect(l.limit()).toBe(7);l.publish();expect((h.states[0].net as any).ack.bob).toBe(0);
  h.states[1].net=frame(h.start.gid,2,20,[[1,9,{t:'learn',key:'Q',p:0}],[2,10,{t:'moveTo',x:16,y:-9,p:0}]]);
  l.receive(h.peers(0));l.receive(h.peers(0));l.publish();expect((h.states[0].net as any).ack.bob).toBe(2);
  while(h.step(0)){}
  g.view(0);expect(g.hero.skills.Q).toBe(0);g.view(1);expect(g.hero.skills.Q).toBe(1);
  expect(g.tick).toBe(20);expect(l.desync).toBe(false);
 });
 it('never treats a partial suffix or invalid command as a completed frame; late commands halt',()=>{
  const h=harness(),l=h.engines[0];
  h.states[1].net=frame(h.start.gid,2,12,[[1,8,{t:'move',dx:1,dy:0}]]);
  l.receive(h.peers(0));expect(l.limit()).toBe(0);l.publish();expect((h.states[0].net as any).ack.bob).toBe(1);
  h.states[1].net=frame(h.start.gid,2,12,[[2,9,{t:'moveTo',x:NaN,y:3}]]);
  l.receive(h.peers(0));expect(l.desync).toBe(true);expect(l.limit()).toBe(0);l.publish();expect((h.states[0].net as any).halt).toBe(true);
  const other=harness();other.states[1].net=frame(other.start.gid,0,12);other.engines[0].receive(other.peers(0));
  other.states[1].net=frame(other.start.gid,1,20,[[1,8,{t:'callWave'}]]);other.engines[0].receive(other.peers(0));expect(other.engines[0].desync).toBe(true);
 });
 it('stalls on a delayed hash mismatch and broadcasts halt to the other clients',()=>{
  const h=harness(),l=h.engines[0],g=h.games[0];
  h.states[1].net=frame(h.start.gid,0,150,[],{},[100,'deadbeef']);l.receive(h.peers(0));
  while(h.step(0)&&g.tick<100){}
  expect(g.tick).toBe(100);expect(l.desync).toBe(true);expect(l.limit()).toBe(100);
  l.publish();h.engines[1].receive(h.peers(1));expect(h.engines[1].desync).toBe(true);
 });
 it('holds commands until every participant acknowledges them and rejects impossible acknowledgements',()=>{
  const h=harness(3),l=h.engines[0];l.send({t:'callWave'});l.publish();
  h.states[1].net=frame(h.start.gid,0,7,[],{alice:1});h.states[2].net=frame(h.start.gid,0,7,[],{alice:10000});
  l.receive(h.peers(0));l.publish();expect((h.states[0].net as any).cmds).toHaveLength(1);
  l.receive(h.peers(0,[0,1]));l.publish();expect((h.states[0].net as any).cmds).toHaveLength(1);
  h.states[2].net=frame(h.start.gid,0,7,[],{alice:1});l.receive(h.peers(0));l.publish();expect((h.states[0].net as any).cmds).toHaveLength(0);
 });
 it('accepts each real action, rejects malformed values and bounds command memory',()=>{
  const h=harness(),l=h.engines[0];
  const commands:Command[]=[{t:'move',dx:1,dy:0},{t:'moveTo',x:5,y:7},{t:'attack',target:8},{t:'callWave'},
   {t:'speed',v:3},{t:'cast',key:'Q',x:2,y:4},{t:'learn',key:'W'},{t:'pointToStat',stat:'int'},
   {t:'talent',tier:3,choice:1},{t:'buy',plaza:true,item:'iron_sword',keep:['boots']},{t:'reforge',item:'iron_sword'},
   {t:'sell',slot:8},{t:'use',slot:0},{t:'returnScroll'},{t:'autoRepair',on:true},{t:'autoGear',config:{style:'balanced',reserve:1}},{t:'dodge'},
   {t:'toBackpack',slot:8},{t:'fromBackpack',slot:5},{t:'buyTome',plaza:true},{t:'buyBook',id:'str_book'},
   {t:'buyStat',stat:'str',amount:100},{t:'bastion',upgrade:'repair'},{t:'guard'},{t:'tower',kind:'ice'},
   {t:'towerUp'},{t:'boon',i:2}];
  for(const c of commands)expect(l.send(c),JSON.stringify(c)).toBe(true);
  expect(l.send({t:'move',dx:Infinity,dy:0})).toBe(false);expect(l.send({t:'speed',v:99})).toBe(false);
  for(let i=commands.length;i<256;i++)expect(l.send({t:'guard'})).toBe(true);
  expect(l.send({t:'guard'})).toBe(false);l.publish();expect((h.states[0].net as any).cmds).toHaveLength(256);
 });
});

it('a safe recipe purchase can protect all inventory and backpack IDs across lockstep, not just nine equipped slots',()=>{
 const h=harness(),keep=['boots','dagger','tunic','leather_armor','hood','iron_ring','amulet_vigor','vampire_fang',
 'quiver','crystal_shard','mana_stone','belt_strength','robe_wisdom','ring_regen'];
 for(const g of h.games){
  g.view(0);g.w.x[g.heroId]=0;g.w.y[g.heroId]=0;g.gold=10000;g.hero.items=['iron_sword',...keep.slice(0,8)];g.hero.backpack=keep.slice(8);g.refreshGrid();
 }
 expect(keep.length).toBe(ITEM_SLOTS+PACK_SLOTS-1);
 expect(h.engines[0].send({t:'buy',item:'duelist_blade',plaza:true,keep})).toBe(true);
 expect(h.engines[0].send({t:'buy',item:'duelist_blade',plaza:true,keep:[...keep,'wind_boots','extra']})).toBe(false);
 for(let i=0;i<45;i++)h.round();
 for(const g of h.games){g.view(0);expect(g.hero.items).toContain('duelist_blade');expect(g.hero.items).toHaveLength(9);expect(g.hero.backpack).toEqual(keep.slice(8));expect(g.hero.items.filter(id=>keep.includes(id)).sort()).toEqual(keep.slice(0,8).sort());}
 expect(h.games[0].stateHash()).toBe(h.games[1].stateHash());
 expect(h.engines.every(e=>!e.desync)).toBe(true);
});
