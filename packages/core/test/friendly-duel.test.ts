import {expect,it} from 'vitest';
import {ARENA_HEROES,type ArenaHero,type ArenaAction} from '../../debug-view/src/arena';
import {beginFriendly,resolveFriendly,friendlyAllowed,duelStats,duelSkill,DUEL_ACTIONS,FRIENDLY_ROUNDS, type FriendlyDuel,type Side} from '../../debug-view/src/friendlyDuel';
import {FriendlyDuelNet,readFriendlyStart,commitment,type FriendlyStart} from '../../debug-view/src/friendlyDuelNet';
import {readDuelReplay} from '../../debug-view/src/friendlyReplay';
import type {Transport,NetPeer} from '../../debug-view/src/lockstep';
const kits=[{hero:'warrior',alt:false},{hero:'mage',alt:true}] as const;
const begin=()=>beginFriendly([{...kits[0]},{...kits[1]}]);
const ids=Object.keys(ARENA_HEROES) as ArenaHero[];
it('all 22 heroes and two styles have bounded deterministic independent duels, no profile rewards',()=>{
 for(const a of ids)for(const b of ids)for(const alt of [false,true]){
  let s=beginFriendly([{hero:a,alt},{hero:b,alt:!alt}]),r=0;
  while(s.winner===null){
   const choices=(i:Side)=>DUEL_ACTIONS.filter(a=>friendlyAllowed(s,i,a));
   const acts:[ArenaAction,ArenaAction]=[choices(0)[r%choices(0).length],choices(1)[(r+2)%choices(1).length]];
   const n=resolveFriendly(s,acts);expect(n).toEqual(resolveFriendly(structuredClone(s),acts));expect(n).not.toBe(s);
   expect(n.players[0].cell).toBeLessThan(n.players[1].cell);
   for(const p of n.players){expect(p.cell).toBeGreaterThanOrEqual(0);expect(p.cell).toBeLessThanOrEqual(6);expect(p.hp).toBeGreaterThanOrEqual(0);expect(p.hp).toBeLessThanOrEqual(duelStats(p).hp);expect(p.stamina).toBeGreaterThanOrEqual(0);expect(p.stamina).toBeLessThanOrEqual(8);}
   s=n;expect(++r).toBeLessThanOrEqual(FRIENDLY_ROUNDS);
  }
 }
});
it('hidden simultaneous movement changes reach, repeated guard weakens, skills on cooldown, lethal ties are draws',()=>{
 let s=begin();s.players[0].cell=1;s.players[1].cell=3;s.players[0].stamina=8;
 expect(friendlyAllowed(s,0,'heavy')).toBe(false);
 s=resolveFriendly(s,['advance','retreat']);expect(s.players[0].cell).toBeLessThan(s.players[1].cell);
 s=beginFriendly([{hero:'warrior',alt:false},{hero:'warrior',alt:false}]);s.players[0].cell=2;s.players[1].cell=3;
 s=resolveFriendly(s,['quick','guard']);const first=s.last!.hits[0];
 s=resolveFriendly(s,['quick','guard']);expect(s.last!.hits[0]).toBeGreaterThan(first);
 s=resolveFriendly(s,['skill','guard']);expect(friendlyAllowed(s,0,'skill')).toBe(false);
 s.players[0].hp=s.players[1].hp=1;s.players[0].stamina=s.players[1].stamina=8;
 s=resolveFriendly(s,['quick','quick']);expect(s.winner).toBe('draw');
});
it('validation binds the start and cryptographic commitment to exact action and player',async()=>{
 const v={mode:'friendly',rules:1,gid:'duelabc1',players:['playerA','playerB'],kits:[...kits]};
 expect(readFriendlyStart(v)).toBeDefined();expect(readFriendlyStart({...v,players:['playerA','playerA']})).toBeUndefined();
 expect(readFriendlyStart({...v,kits:[{hero:'unknown',alt:false},kits[1]]})).toBeUndefined();
 const salt='0'.repeat(32),a=await commitment(v.gid,1,0,'guard',salt);
 expect(a).toHaveLength(64);expect(a).not.toBe(await commitment(v.gid,1,0,'advance',salt));expect(a).not.toBe(await commitment(v.gid,1,1,'guard',salt));
});
const delay=()=>new Promise(r=>setTimeout(r,3));
async function until(test:()=>boolean){for(let i=0;i<100&&!test();i++)await delay();expect(test()).toBe(true);}
function room(){
 const states=[{},{}] as Record<string,unknown>[],callbacks=[[],[]] as ((peers:NetPeer[])=>void)[][],players=['playerA','playerB'],conn=[true,true];
 const peers=(me:number):NetPeer[]=>players.map((id,i)=>({id,me:i===me,state:structuredClone(states[i])}));
 const notify=()=>{for(let i=0;i<2;i++)if(conn[i])for(const fn of callbacks[i])fn(peers(i));};
 const transports=players.map((me,i)=>({kind:'local',me,connected:()=>conn[i],connectionInfo:()=>({phase:conn[i]?'online':'reconnecting',waiting:!conn[1-i]?[{id:players[1-i],seconds:4}]:[]}),diag:()=>'',set:(patch:Record<string,unknown>)=>{Object.assign(states[i],structuredClone(patch));queueMicrotask(notify);},onPeers:(fn:(peers:NetPeer[])=>void)=>{callbacks[i].push(fn);},peers:()=>peers(i)} as Transport));
 return {states,transports,notify,conn,players};
}
it('real commit/reveal controller never reveals before both choices, coalesced logs synchronize through reconnect',async()=>{
 const r=room(),start:FriendlyStart={mode:'friendly',rules:1,gid:'duelabc1',players:['playerA','playerB'],kits:[{...kits[0]},{...kits[1]}]};
 const a=new FriendlyDuelNet(r.transports[0],start),b=new FriendlyDuelNet(r.transports[1],start);
 expect(await a.choose('advance')).toBe(true);await delay();
 const first=(r.states[0].net as {entries:Record<string,unknown>[]}).entries[0];expect(first.commit).toBeTruthy();expect(first.action).toBeUndefined();expect(first.nonce).toBeUndefined();
 expect(await a.choose('retreat')).toBe(false);
 expect(await b.choose('advance')).toBe(true);await until(()=>a.state.round===2&&b.state.round===2);expect(a.state).toEqual(b.state);
 expect(await a.choose('guard')).toBe(true);r.conn[1]=false;expect(await a.choose('guard')).toBe(false);expect(await b.choose('guard')).toBe(false);await delay();expect(a.state.round).toBe(2);
 r.conn[1]=true;r.notify();expect(await b.choose('guard')).toBe(true);await until(()=>a.state.round===3&&b.state.round===3);expect(a.state).toEqual(b.state);
 b.leave();await until(()=>a.peerLeft);expect(a.state.winner).toBeNull();expect(a.completedReplay()).toBeUndefined();expect(b.completedReplay()).toBeUndefined();
});
it('rejects mismatched remote reveal without granting result or advancing',async()=>{
 const r=room(),start:FriendlyStart={mode:'friendly',rules:1,gid:'duelabc2',players:['playerA','playerB'],kits:[{...kits[0]},{...kits[1]}]};
 const a=new FriendlyDuelNet(r.transports[0],start);await a.choose('advance');
 const salt='1'.repeat(32),hash=await commitment(start.gid,1,1,'guard',salt);
 r.states[1].net={friendly:1,gid:start.gid,entries:[{round:1,commit:hash,action:'advance',nonce:salt}]};r.notify();
 await until(()=>a.error==='invalid-reveal');expect(a.state.round).toBe(1);expect(a.state.winner).toBeNull();
});

it('three consecutive guards exhaust stance, skill protection differs, and both sides resolve stamina effects symmetrically',()=>{
 const p=beginFriendly([{hero:'warrior',alt:false},{hero:'warrior',alt:false}]);p.players[0].cell=2;p.players[1].cell=3;
 let s=p;for(let i=0;i<3;i++)s=resolveFriendly(s,['guard','guard']);
 expect(s.players[0].guardStreak).toBe(3);expect(friendlyAllowed(s,0,'guard')).toBe(false);expect(friendlyAllowed(s,0,'quick')).toBe(true);
 s=resolveFriendly(s,['quick','quick']);expect(s.players[0].guardStreak).toBe(0);
 const a=beginFriendly([{hero:'shaman',alt:false},{hero:'chronist',alt:true}]);a.players[0].cell=2;a.players[1].cell=4;a.players[0].stamina=8;a.players[1].stamina=8;
 const b=beginFriendly([{hero:'chronist',alt:true},{hero:'shaman',alt:false}]);b.players[0].cell=2;b.players[1].cell=4;b.players[0].stamina=8;b.players[1].stamina=8;
 const x=resolveFriendly(a,['skill','skill']),y=resolveFriendly(b,['skill','skill']);
 expect(x.players[0].stamina).toBe(y.players[1].stamina);expect(x.players[1].stamina).toBe(y.players[0].stamina);
 expect(x.players[0].hp).toBe(y.players[1].hp);expect(x.players[1].hp).toBe(y.players[0].hp);
});

it('completed verified duel exports identical resolved action logs, no secrets or participant IDs',async()=>{
 const r=room(),start:FriendlyStart={mode:'friendly',rules:1,gid:'duelreplay1',players:['playerA','playerB'],kits:[{...kits[0]},{...kits[1]}]};
 const a=new FriendlyDuelNet(r.transports[0],start),b=new FriendlyDuelNet(r.transports[1],start);
 for(let i=0;i<30&&a.state.winner===null;i++){
  const aa=DUEL_ACTIONS.filter(x=>friendlyAllowed(a.state,0,x)),bb=DUEL_ACTIONS.filter(x=>friendlyAllowed(b.state,1,x));
  await Promise.all([a.choose(aa.includes('heavy')?'heavy':aa.includes('quick')?'quick':aa[0]),b.choose(bb.includes('heavy')?'heavy':bb.includes('quick')?'quick':bb[0])]);
  await until(()=>a.state.winner!==null&&b.state.winner!==null||a.state.round===i+2&&b.state.round===i+2);
 }
 const ar=a.completedReplay()!,br=b.completedReplay()!;expect(ar.moves).toEqual(br.moves);expect(ar.side).toBe(0);expect(br.side).toBe(1);
 expect(readDuelReplay(ar)?.states.at(-1)).toEqual(a.state);expect(readDuelReplay(br)?.states.at(-1)).toEqual(b.state);
 expect(JSON.stringify(ar)).not.toMatch(/nonce|commit|playerA|playerB/);
});
