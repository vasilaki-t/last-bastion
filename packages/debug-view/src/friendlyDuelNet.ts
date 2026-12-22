import type {Transport,NetPeer} from './lockstep';
import {beginFriendly,resolveFriendly,friendlyAllowed,isDuelAction,readDuelKit,FRIENDLY_RULES,FRIENDLY_ROUNDS,type DuelKit,type FriendlyDuel,type Side} from './friendlyDuel';
import type {ArenaAction} from './arena';
import type {DuelReplay,ReplayRound} from './friendlyReplay';
export type FriendlyStart={mode:'friendly';rules:number;gid:string;players:[string,string];kits:[DuelKit,DuelKit]};
type Entry={round:number;commit:string;action?:ArenaAction;nonce?:string};
type Wire={friendly:number;gid:string;entries:Entry[];leave?:true};
const isId=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{4,96}$/.test(x);
const digest=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const nonceOk=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const randomNonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
export function readFriendlyStart(raw:unknown):FriendlyStart|undefined{
 if(!raw||typeof raw!=='object')return;
 const v=raw as Partial<FriendlyStart>;
 if(v.mode!=='friendly'||v.rules!==FRIENDLY_RULES||!isId(v.gid)||!Array.isArray(v.players)||v.players.length!==2||!v.players.every(isId)||v.players[0]===v.players[1]||!Array.isArray(v.kits)||v.kits.length!==2)return;
 const a=readDuelKit(v.kits[0]),b=readDuelKit(v.kits[1]);if(!a||!b)return;
 return {mode:'friendly',rules:FRIENDLY_RULES,gid:v.gid,players:[v.players[0],v.players[1]],kits:[a,b]};
}
export async function commitment(gid:string,round:number,side:Side,action:ArenaAction,nonce:string){
 const data=new TextEncoder().encode(JSON.stringify([FRIENDLY_RULES,gid,round,side,action,nonce]));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
}
function readWire(raw:unknown,gid:string):Wire|undefined{
 if(!raw||typeof raw!=='object')return;
 const v=raw as Partial<Wire>;
 if(v.friendly!==FRIENDLY_RULES||v.gid!==gid||!Array.isArray(v.entries)||v.entries.length>FRIENDLY_ROUNDS||v.leave!==undefined&&v.leave!==true)return;
 const entries:Entry[]=[];
 for(const [index,e] of v.entries.entries()){
  if(!e||e.round!==index+1||!digest(e.commit)||((e.action!==undefined||e.nonce!==undefined)&&(!isDuelAction(e.action)||!nonceOk(e.nonce))))return;
  entries.push({round:e.round,commit:e.commit,...(e.action!==undefined?{action:e.action,nonce:e.nonce}:{})});
 }
 return {friendly:FRIENDLY_RULES,gid,entries,...(v.leave?{leave:true}:{})};
}
/**
 * Each participant commits to one action, salt and round before revealing.
 * A full small log survives message coalescing and relay reconnects. No action
 * or damage is accepted from the network as authoritative; replay is local.
 * Friendly only: no server-authoritative rating or coins.
 */
export class FriendlyDuelNet{
 readonly side:Side;readonly other:Side;
 state:FriendlyDuel;error:string|null=null;left=false;peerLeft=false;
 private my:Entry[]=[];private theirs:Entry[]=[];private resolved:ReplayRound[]=[];
 private secret:{round:number;action:ArenaAction;nonce:string}|null=null;
 private pending=false;private pumping=false;private dirty=false;
 private sentLeave=false;
 constructor(readonly transport:Transport,readonly start:FriendlyStart,private updated:()=>void=()=>{}){
  const side=start.players.indexOf(transport.me);if(side!==0&&side!==1)throw new Error('not-a-player');
  this.side=side;this.other=(1-side) as Side;this.state=beginFriendly(start.kits);
  transport.onPeers(()=>this.schedule());this.publish();this.schedule();
 }
 completedReplay():DuelReplay|undefined{if(this.state.winner===null)return;return {rules:FRIENDLY_RULES,kits:this.start.kits.map(k=>({...k})) as [DuelKit,DuelKit],moves:this.resolved.map(m=>[...m]),side:this.side};}
 get waiting(){return this.pending||this.secret!==null||this.my.length>=this.state.round;}
 get peerPresent(){const peer=this.transport.peers().some(p=>p.id===this.start.players[this.other]);const info=this.transport.connectionInfo?.();return peer&&info?.phase!=='failed'&&!info?.waiting?.some(x=>x.id===this.start.players[this.other]);}
 get canChoose(){return !this.error&&!this.left&&!this.peerLeft&&this.state.winner===null&&!this.waiting&&this.transport.connected()&&this.peerPresent;}
 get peerCommitted(){return !!this.theirs[this.state.round-1];}
 private publish(){this.transport.set({net:{friendly:FRIENDLY_RULES,gid:this.start.gid,entries:this.my.map(e=>({...e})),...(this.sentLeave?{leave:true}:{})}});}
 private fail(message:string){this.error=message;this.updated();}
 async choose(action:ArenaAction){
  if(!this.canChoose||!friendlyAllowed(this.state,this.side,action))return false;
  this.pending=true;this.updated();
  const round=this.state.round,nonce=randomNonce();
  try{
   const commit=await commitment(this.start.gid,round,this.side,action,nonce);
   if(this.left||this.peerLeft||this.error||this.state.round!==round)return false;
   this.secret={round,action,nonce};this.my.push({round,commit});this.publish();this.schedule();return true;
  }catch{this.fail('commit-failed');return false;}
  finally{this.pending=false;this.updated();}
 }
 leave(){if(this.left)return;this.left=true;this.sentLeave=true;this.publish();this.updated();}
 private schedule(){
  this.dirty=true;if(this.pumping)return;
  this.pumping=true;void (async()=>{try{while(this.dirty){this.dirty=false;await this.pump();}}catch{this.fail('invalid-reveal');}finally{this.pumping=false;this.updated();}})();
 }
 private async pump(){
  if(this.error||this.left||this.peerLeft||this.state.winner!==null)return;
  const remote=this.transport.peers().find(p=>p.id===this.start.players[this.other]);
  if(!remote)return; // relay may reconnect; UI reports absence, never award a forfeit
  const raw=remote.state.net;if(raw===undefined)return;
  const wire=readWire(raw,this.start.gid);if(!wire){if((raw as {gid?:unknown})?.gid===this.start.gid)this.fail('invalid-wire');return;} // unrelated previous match snapshot
  if(wire.leave){this.peerLeft=true;return;}
  for(const e of wire.entries){
   const old=this.theirs[e.round-1];
   if(old&&(old.commit!==e.commit||old.action!==undefined&&(e.action!==old.action||e.nonce!==old.nonce))){this.fail('commit-changed');return;}
   if(!old||old.action===undefined)this.theirs[e.round-1]=e;
  }
  const r=this.state.round,own=this.my[r-1],peer=this.theirs[r-1];
  if(!own||!peer)return;
  if(this.secret&&this.secret.round===r&&own.action===undefined){
   this.my[r-1]={...own,action:this.secret.action,nonce:this.secret.nonce};this.secret=null;this.publish();this.dirty=true;
  }
  const reveal=this.my[r-1];if(reveal.action===undefined||peer.action===undefined||!peer.nonce)return;
  if(!friendlyAllowed(this.state,this.other,peer.action)||await commitment(this.start.gid,r,this.other,peer.action,peer.nonce)!==peer.commit){this.fail('invalid-reveal');return;}
  if(this.left||this.error||this.state.round!==r)return;
  const actions:[ArenaAction,ArenaAction]=this.side===0?[reveal.action,peer.action]:[peer.action,reveal.action];
  const next=resolveFriendly(this.state,actions);if(next===this.state){this.fail('invalid-action');return;}
  this.resolved.push([...actions]);this.state=next;this.updated();
 }
}
