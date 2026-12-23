// Co-op networking: a presence-only transport and lockstep on top of the deterministic core.
// Each player publishes (as presence, absolute state) the commands they issued, each scheduled DELAY ticks ahead,
// plus `upTo`: the last tick for which all their commands are published. Every page steps the same Game and only
// up to the smallest `upTo` among players, so all pages apply the same commands on the same ticks.
import { ITEM_SLOTS,PACK_SLOTS,type Command,type Game } from '@lb/core';

export interface NetPeer { id: string; me: boolean; state: Record<string, unknown> }
export interface ConnectionInfo{phase:'online'|'reconnecting'|'failed';code?:string;seconds?:number;attempt?:number;waiting?:{id:string;seconds:number}[]}
export interface Transport { kind: 'claude' | 'local' | 'p2p' | 'relay'; lead?: string; me: string; connected(): boolean; connectionInfo?():ConnectionInfo; close?(): void; diag(): string; set(patch: Record<string, unknown>): void; onPeers(fn: (peers: NetPeer[]) => void): void; peers(): NetPeer[] }

export const DELAY = 8; // ticks of input delay (0.4 s at 20 Hz): hides network latency
type Wire = [number, number, Command]; // [seq, tick, command]
export interface Start { expedition?: import('@lb/core').ExpeditionRun; rules?: number; gid: string; seed: number; diff: string; endless: boolean; players: string[]; heroes: string[]; chapter?: number; carryFrom?: string; adaptive?: boolean; waves?: number; campaignHeroTuning?:boolean; campaignDifficultyRevision?:boolean }

/** Presence packets contain a contiguous command log suffix and a sequence watermark.
 * A missing command never grants permission to simulate past it. */
const MAX_UNACKED=256, MAX_TICK=100_000_000;
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const str=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(v);
const skill=(v:unknown)=>['Q','W','E','R'].includes(v as string);
const stat=(v:unknown)=>['str','agi','int'].includes(v as string);
function readCommand(raw:unknown,player:number):Command|undefined {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
  const c=raw as Record<string,unknown>,slot=()=>integer(c.slot,0,8),plaza=()=>c.plaza===undefined||typeof c.plaza==='boolean';
  // Rebuild only fields known to the engine; the wire cannot choose a different hero.
  let out:Record<string,unknown>;
  switch(c.t){
    case 'move':if(!finite(c.dx,-1,1)||!finite(c.dy,-1,1))return;out={t:c.t,dx:c.dx,dy:c.dy};break;
    case 'moveTo':if(!finite(c.x,-10000,10000)||!finite(c.y,-10000,10000))return;out={t:c.t,x:c.x,y:c.y};break;
    case 'rescue':if(!integer(c.target,0,3))return;out={t:c.t,target:c.target};break;
    case 'attack':if(!integer(c.target,0,1_000_000))return;out={t:c.t,target:c.target};break;
    case 'speed':if(!integer(c.v,1,3))return;out={t:c.t,v:c.v};break;
    case 'cast':if(!skill(c.key)||c.x!==undefined&&!finite(c.x,-10000,10000)||c.y!==undefined&&!finite(c.y,-10000,10000))return;out={t:c.t,key:c.key,...(c.x!==undefined?{x:c.x}:{}),...(c.y!==undefined?{y:c.y}:{})};break;
    case 'learn':if(!skill(c.key))return;out={t:c.t,key:c.key};break;
    case 'pointToStat':if(!stat(c.stat))return;out={t:c.t,stat:c.stat};break;
    case 'talent':if(!integer(c.tier,0,30)||!integer(c.choice,0,1))return;out={t:c.t,tier:c.tier,choice:c.choice};break;
    case 'buy':case 'reforge':
      if(!plaza()||!str(c.item)||c.keep!==undefined&&(!Array.isArray(c.keep)||c.keep.length>ITEM_SLOTS+PACK_SLOTS||!c.keep.every(str)))return;
      out={t:c.t,item:c.item,...(c.plaza!==undefined?{plaza:c.plaza}:{}),...(c.t==='buy'&&Array.isArray(c.keep)?{keep:[...c.keep]}:{})};break;
    case 'sell':case 'use':case 'toBackpack':case 'fromBackpack':
      if(!slot()||!plaza())return;out={t:c.t,slot:c.slot,...(c.t==='sell'&&c.plaza!==undefined?{plaza:c.plaza}:{})};break;
    case 'buyBook':if(!plaza()||!str(c.id))return;out={t:c.t,id:c.id,...(c.plaza!==undefined?{plaza:c.plaza}:{})};break;
    case 'buyStat':if(!plaza()||!stat(c.stat)||c.amount!==undefined&&!integer(c.amount,1,100))return;out={t:c.t,stat:c.stat,...(c.amount!==undefined?{amount:c.amount}:{}),...(c.plaza!==undefined?{plaza:c.plaza}:{})};break;
    case 'bastion':if(!plaza()||!['hp','armor','dps','repair'].includes(c.upgrade as string))return;out={t:c.t,upgrade:c.upgrade,...(c.plaza!==undefined?{plaza:c.plaza}:{})};break;
    case 'tower':if(!plaza()||!['arrow','fire','ice','poison'].includes(c.kind as string))return;out={t:c.t,kind:c.kind,...(c.plaza!==undefined?{plaza:c.plaza}:{})};break;
    case 'buyTome':case 'towerUp':if(!plaza())return;out={t:c.t,...(c.plaza!==undefined?{plaza:c.plaza}:{})};break;
    case 'holdPosition':case 'autoBuilder':case 'autoRepair':if(typeof c.on!=='boolean')return;out={t:c.t,on:c.on};break;
    case 'prepareGear':if(!['balanced','assault','guardian'].includes(c.style as string)||!integer(c.reserve,0,2)||!integer(c.cap,0,1000000000))return;out={t:c.t,style:c.style,reserve:c.reserve,cap:c.cap};break;
    case 'autoGear':{
      if(c.config===null){out={t:c.t,config:null};break;}
      if(!c.config||typeof c.config!=='object'||Array.isArray(c.config))return;
      const a=c.config as Record<string,unknown>;
      if(!['balanced','assault','guardian'].includes(a.style as string)||!integer(a.reserve,0,2))return;
      out={t:c.t,config:{style:a.style,reserve:a.reserve}};break;
    }
    case 'fieldWork':if(!integer(c.gate,0,15)||!integer(c.wave,3,10))return;out={t:c.t,gate:c.gate,wave:c.wave};break;
    case 'boon':if(!integer(c.i,0,10))return;out={t:c.t,i:c.i};break;
    case 'builderNext':case 'guard':case 'dodge':case 'callWave':case 'returnScroll':case 'manaDraught':out={t:c.t};break;
    default:return;
  }
  return {...out,p:player} as Command;
}
/** Lockstep driver. A disconnected participant stays in the quorum until the match ends. */
export class Lockstep {
  private seq=0;private lastTick=0;private promised=0;
  private delay(){return DELAY*Math.max(1,this.game.speed);}
  private mine:Wire[]=[];
  private inbox:Wire[][];private seen:number[];private upTo:number[];private lastQueuedTick:number[];
  private ackFrom:number[];private remoteHashes:Map<number,string>[];
  hashes=new Map<number,string>();desync=false;waitingFor:number[]=[];missingPlayers:number[]=[];
  constructor(readonly game:Game,readonly start:Start,readonly me:number,private t:Transport){
    const n=start.players.length;
    this.inbox=Array.from({length:n},()=>[]);this.seen=Array(n).fill(0);
    this.upTo=Array(n).fill(0);this.ackFrom=Array(n).fill(0);this.lastQueuedTick=Array(n).fill(0);
    this.remoteHashes=Array.from({length:n},()=>new Map());
  }
  /** Limit memory without deleting any command that another participant has not acknowledged. */
  send(c:Command):boolean{
    if(this.desync||this.mine.length>=MAX_UNACKED)return false;
    const cmd=readCommand(c,this.me);if(!cmd)return false;
    const tick=Math.max(this.game.tick+this.delay(),this.lastTick,this.promised+1);
    this.lastTick=tick;const w:Wire=[++this.seq,tick,cmd];
    this.mine.push(w);this.inbox[this.me].push(w);this.seen[this.me]=this.seq;return true;
  }
  receive(peers:NetPeer[]){
    const byId=new Map(peers.map(p=>[p.id,p]));this.missingPlayers=[];
    this.start.players.forEach((id,p)=>{
      if(p===this.me)return;
      const peer=byId.get(id);
      if(!peer){this.missingPlayers.push(p);return;} // keep the previous promise, even after minutes offline
      const frame=peer.state?.net as {gid?:unknown;upTo?:unknown;seq?:unknown;cmds?:unknown;ack?:Record<string,unknown>;h?:unknown;halt?:unknown}|undefined;
      if(!frame||frame.gid!==this.start.gid||!integer(frame.seq,0,MAX_TICK)||!integer(frame.upTo,0,MAX_TICK)||!Array.isArray(frame.cmds)||frame.cmds.length>MAX_UNACKED)return;
      if(frame.halt===true)this.desync=true;
      const ack=frame.ack?.[this.start.players[this.me]];
      if(integer(ack,0,this.seq))this.ackFrom[p]=Math.max(this.ackFrom[p],ack);
      const h=frame.h;
      if(Array.isArray(h)&&integer(h[0],100,MAX_TICK)&&h[0]%100===0&&typeof h[1]==='string'&&/^[a-f0-9]{1,8}$/.test(h[1])){
        const remote=this.remoteHashes[p],prior=remote.get(h[0]);if(prior!==undefined&&prior!==h[1])this.desync=true;
        remote.set(h[0],h[1]);if(remote.size>20)remote.delete(remote.keys().next().value!);
        const mine=this.hashes.get(h[0]);if(mine!==undefined&&mine!==h[1])this.desync=true;
      }
      if(frame.seq<this.seen[p])return; // old presence, already processed
      for(const raw of frame.cmds){
        if(!Array.isArray(raw)||raw.length!==3||!integer(raw[0],1,frame.seq))return;
        const [seq,tick,c]=raw;
        if(seq<=this.seen[p])continue;
        if(seq!==this.seen[p]+1)return; // missing packet: wait for the sender's full unacknowledged suffix
        const cmd=readCommand(c,p);
        if(!cmd||!integer(tick,1,MAX_TICK)||tick<this.game.tick||tick<=this.upTo[p]||tick<this.lastQueuedTick[p]){this.desync=true;return;}
        this.inbox[p].push([seq,tick,cmd]);this.seen[p]=seq;this.lastQueuedTick[p]=tick;
      }
      // Do not trust a later tick until EVERY command in that frame is present.
      if(this.seen[p]===frame.seq)this.upTo[p]=Math.max(this.upTo[p],frame.upTo);
    });
  }
  limit(){
    let m=this.game.tick+this.delay()-1;
    this.waitingFor=[];
    this.upTo.forEach((u,p)=>{if(p!==this.me){if(u<=this.game.tick)this.waitingFor.push(p);m=Math.min(m,u);}});
    return this.desync?this.game.tick:m;
  }
  feed(){
    const t=this.game.tick;
    for(const q of this.inbox)while(q.length&&q[0][1]<=t){const w=q.shift()!;this.game.push(w[2]);}
  }
  stepped(){
    if(this.game.tick%100!==0)return;
    const tick=this.game.tick,hash=this.game.stateHash();this.hashes.set(tick,hash);
    if(this.hashes.size>20)this.hashes.delete(this.hashes.keys().next().value!);
    for(const remote of this.remoteHashes){const h=remote.get(tick);if(h!==undefined&&h!==hash)this.desync=true;}
  }
  publish(){
    const minAck=Math.min(...this.start.players.map((_,p)=>p===this.me?Infinity:this.ackFrom[p]));
    this.mine=this.mine.filter(w=>w[0]>minAck);
    const last=[...this.hashes].pop(),seen:Record<string,number>={};
    this.start.players.forEach((id,p)=>{if(p!==this.me)seen[id]=this.seen[p];});
    this.t.set({net:{gid:this.start.gid,seq:this.seq,upTo:(this.promised=Math.max(this.promised,this.game.tick+this.delay()-1)),cmds:this.mine,ack:seen,...(this.desync?{halt:true}:{}),...(last?{h:last}:{})}});
  }
}
