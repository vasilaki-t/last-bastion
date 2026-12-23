import type {Peer,DataConnection} from 'peerjs';
import type {ConnectionInfo,NetPeer,Transport} from './lockstep';
const RESUME_MS=120_000, DIAL_MS=12_000;
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const peerId=(id:string)=>/^[a-zA-Z0-9_-]{1,96}$/.test(id);
/** The PeerJS ID stays stable for the lifetime of the tab. Only the data channel is redialled. */
export async function establishP2pRoom(peer:Peer,hub:string,create:boolean,code:string):Promise<Transport>{
 const me=peer.id,states=new Map<string,Record<string,unknown>>(),conns=new Map<string,DataConnection>(),waiting=new Map<string,number>();
 const fns:((p:NetPeer[])=>void)[]=[];
 let mine:Record<string,unknown>={},toHub:DataConnection|null=null,pending=false,closed=false,terminal=false,up=create,opened=create,lostAt=0,tries=0,err='';
 let retry:ReturnType<typeof setTimeout>|undefined,dialTimer:ReturnType<typeof setTimeout>|undefined,signalTimer:ReturnType<typeof setTimeout>|undefined;
 let ready:()=>void=()=>{},fail:(error:Error)=>void=()=>{};
 const initial=new Promise<void>((ok,bad)=>{ready=ok;fail=bad;});
 const list=():NetPeer[]=>[{id:me,me:true,state:mine},...[...states].filter(([id])=>id!==me).map(([id,state])=>({id,me:false,state}))];
 const notify=()=>{const l=list();for(const fn of fns)fn(l);};
 const nowWait=()=>{for(const [id,end] of waiting)if(end<=Date.now())waiting.delete(id);return Object.fromEntries([...waiting].map(([id,end])=>[id,Math.max(0,end-Date.now())]));};
 const all=()=>({t:'p',peers:Object.fromEntries([[me,mine],...states]),waiting:nowWait()});
 const close=()=>{if(closed)return;closed=true;up=false;clearTimeout(retry);clearTimeout(dialTimer);clearTimeout(signalTimer);if(!create&&toHub?.open)try{toHub.send({t:'bye'});}catch{}peer.destroy();states.clear();waiting.clear();globalThis.removeEventListener?.('pagehide',close);};
 const failInitial=(reason:string)=>{err=reason;fail(new Error(reason));};
 const schedule=()=>{
  if(closed||terminal||create||up||retry!==undefined)return;
  const remaining=RESUME_MS-(Date.now()-lostAt);
  if(remaining<=0){terminal=true;err='resume-expired';notify();return;}
  retry=setTimeout(()=>{retry=undefined;dial();},Math.min(remaining,8000,500*2**Math.min(tries++,4)));
 };
 const drop=(c:DataConnection,reason:string)=>{
  if(closed||c!==toHub)return;
  toHub=null;clearTimeout(dialTimer);up=false;states.clear();waiting.clear();err=reason;
  try{c.close();}catch{}
  if(!opened){failInitial(reason);return;}
  if(!lostAt)lostAt=Date.now();notify();schedule();
 };
 const flush=()=>{if(pending||closed)return;pending=true;queueMicrotask(()=>{
  pending=false;if(closed)return;
  if(create){const m=all();for(const c of conns.values())if(c.open)try{c.send(m);}catch{c.close();}}
  else if(toHub?.open)try{toHub.send({t:'s',state:mine});}catch{drop(toHub,'network');}
  notify();
 });};
 function dial(){
  if(closed||terminal||create||up||toHub)return;
  if(opened&&Date.now()-lostAt>=RESUME_MS){terminal=true;err='resume-expired';notify();return;}
  if(peer.disconnected){reconnectSignal();if(opened)schedule();else failInitial('network');return;}
  let c:DataConnection;try{c=peer.connect(hub,{reliable:true});}catch{if(opened)schedule();else failInitial('network');return;}
  toHub=c;
  dialTimer=setTimeout(()=>drop(c,'timeout'),Math.min(DIAL_MS,opened?Math.max(1,RESUME_MS-(Date.now()-lostAt)):DIAL_MS));
  c.on('open',()=>{
   if(closed||terminal||toHub!==c){c.close();return;}
   clearTimeout(dialTimer);clearTimeout(retry);retry=undefined;up=true;opened=true;lostAt=0;tries=0;err='';ready();flush();
  });
  c.on('data',raw=>{
   if(closed||toHub!==c||!c.open||!object(raw)||raw.t!=='p'||!object(raw.peers))return;
   const entries=Object.entries(raw.peers);if(entries.length>4||entries.some(([id,s])=>!peerId(id)||!object(s))||!Object.hasOwn(raw.peers,hub))return;
   states.clear();for(const [id,s] of entries)if(id!==me)states.set(id,s as Record<string,unknown>);
   waiting.clear();if(object(raw.waiting)&&Object.keys(raw.waiting).length<=3)for(const [id,ms] of Object.entries(raw.waiting))if(id!==me&&peerId(id)&&!states.has(id)&&typeof ms==='number'&&Number.isFinite(ms)&&ms>=0&&ms<=RESUME_MS)waiting.set(id,Date.now()+ms);
   notify();
  });
  c.on('close',()=>drop(c,'reconnecting'));c.on('error',()=>drop(c,'network'));
 }
 function reconnectSignal(){
  if(closed||terminal||peer.destroyed||!peer.disconnected||signalTimer!==undefined)return;
  signalTimer=setTimeout(()=>{signalTimer=undefined;if(closed||terminal||!peer.disconnected)return;try{peer.reconnect();}catch{}if(peer.disconnected)reconnectSignal();},1000);
 }
 peer.on('disconnected',reconnectSignal);
 peer.on('open',id=>{if(id!==me){terminal=true;err='identity-changed';if(toHub)drop(toHub,err);notify();return;}clearTimeout(signalTimer);signalTimer=undefined;if(opened&&!create&&!up&&!toHub){clearTimeout(retry);retry=undefined;dial();}});
 peer.on('error',e=>{if(closed)return;const reason=String(e.type??'network');if(peer.disconnected)reconnectSignal();if(!create&&toHub&&!toHub.open)drop(toHub,reason);else if(!opened)failInitial(reason);});
 if(create){
  peer.on('connection',c=>{
   if(closed||!peerId(c.peer)||c.peer===me){c.close();return;}
   c.on('open',()=>{
    if(closed){c.close();return;}
    nowWait();if(!conns.has(c.peer)&&!waiting.has(c.peer)&&conns.size+waiting.size>=3){c.close();return;}
    const old=conns.get(c.peer);conns.set(c.peer,c);waiting.delete(c.peer);
    if(old&&old!==c)old.close();
    flush();
   });
   c.on('data',raw=>{if(closed||conns.get(c.peer)!==c||!object(raw))return;if(raw.t==='bye'){conns.delete(c.peer);states.delete(c.peer);waiting.delete(c.peer);flush();c.close();return;}if(raw.t!=='s'||!object(raw.state))return;states.set(c.peer,raw.state);flush();});
   const gone=()=>{if(conns.get(c.peer)!==c)return;conns.delete(c.peer);states.delete(c.peer);waiting.set(c.peer,Date.now()+RESUME_MS);flush();};
   c.on('close',gone);c.on('error',()=>{gone();c.close();});
  });
  ready();
 }else dial();
 try{await initial;}catch(e){close();throw e;}
 globalThis.addEventListener?.('pagehide',close,{once:true});
 const connectionInfo=():ConnectionInfo=>({phase:closed||terminal?'failed':up?'online':'reconnecting',...(err?{code:err}:{}),...(lostAt?{seconds:Math.max(0,Math.ceil((RESUME_MS-Date.now()+lostAt)/1000)),attempt:tries}:{}),waiting:Object.entries(nowWait()).map(([id,ms])=>({id,seconds:Math.ceil(ms/1000)}))});
 return {kind:'p2p',me,lead:hub,close,connectionInfo,connected:()=>!closed&&!terminal&&up&&(create||!!toHub?.open),diag:()=>`room ${code.toUpperCase()}${err?' · '+err:''}`,
 set:patch=>{mine={...mine,...patch};for(const key of Object.keys(patch))if(patch[key]===null)delete mine[key];flush();},
 onPeers:fn=>{fns.push(fn);setTimeout(()=>fn(list()),0);},peers:list};
}
