import type {NetPeer,Transport,ConnectionInfo} from './lockstep';
import {readExpeditionRoute,type ExpeditionRouteId} from '@lb/core';

/** Only TLS relays are accepted on public pages; insecure sockets are restricted to loopback dev tests. */
export function readRelayUrl(raw:string):string|undefined{
  if(!raw.trim())return;
  try{
    const u=new URL(raw.trim()),local=['localhost','127.0.0.1','[::1]'].includes(u.hostname);
    if(u.username||u.password||u.hash||u.search||u.href.length>240||!(u.protocol==='wss:'||u.protocol==='ws:'&&local))return;
    return u.toString();
  }catch{return;}
}

/** Account-free WebSocket presence, with a private per-tab resume credential. The relay never simulates combat. */
export async function relayTransport(url:string,code:string,create:boolean):Promise<Transport>{
  const endpoint=readRelayUrl(url);
  if(!endpoint)throw new Error('invalid-relay');
  let resumeMs=120000,lostAt=0;const reconnect=new Map<string,number>();
  let ws:WebSocket|null=null,me='',lead='',token='',up=false,closed=false,terminal=false,err='',tries=0;
  let mine:Record<string,unknown>={};const states=new Map<string,Record<string,unknown>>();
  const fns:((p:NetPeer[])=>void)[]=[];
  let timer:ReturnType<typeof setTimeout>|undefined,retry:ReturnType<typeof setTimeout>|undefined,pending=false;
  let ready:()=>void=()=>{},fail:(e:Error)=>void=()=>{};
  const initial=new Promise<void>((a,b)=>{ready=a;fail=b;});
  const list=():NetPeer[]=>[{id:me,me:true,state:mine},...[...states].filter(([id])=>id!==me).map(([id,state])=>({id,me:false,state}))];
  const notify=()=>{if(!me)return;const l=list();for(const fn of fns)fn(l);};
  const flush=()=>{
    if(pending||closed)return;pending=true;queueMicrotask(()=>{
      pending=false;if(closed)return;
      if(up&&ws?.readyState===WebSocket.OPEN){
        try{
          if(ws.bufferedAmount>256*1024)ws.close(4001,'backpressure');
          else ws.send(JSON.stringify({t:'state',state:mine}));
        }catch{ws.close();}
      }
      notify();
    });
  };
  const close=()=>{
    if(closed)return;closed=true;up=false;clearTimeout(timer);clearTimeout(retry);
    if(ws?.readyState===WebSocket.OPEN){try{ws.send(JSON.stringify({t:'leave'}));}catch{}}
    ws?.close();states.clear();reconnect.clear();removeEventListener('pagehide',close);
  };
  const schedule=()=>{
    if(closed||terminal)return;
    const remaining=lostAt?resumeMs-(Date.now()-lostAt):resumeMs;
    if(remaining<=0){terminal=true;err='resume-expired';notify();return;}
    clearTimeout(retry);retry=setTimeout(dial,Math.min(remaining,8000,1000*2**Math.min(tries++,3)));
  };
  function dial(){
    if(closed||terminal)return;
    if(lostAt&&Date.now()-lostAt>=resumeMs){terminal=true;err='resume-expired';notify();return;}
    const sock=new WebSocket(endpoint!);ws=sock;let welcomed=false;
    timer=setTimeout(()=>{if(sock===ws&&!welcomed){err='timeout';sock.close();}},12000);
    sock.onopen=()=>{
      if(sock!==ws||closed)return;
      sock.send(JSON.stringify({t:'hello',room:code,mode:me?'resume':create?'create':'join',...(me?{peer:me,token}:{})}));
    };
    sock.onmessage=e=>{
      if(sock!==ws||closed||typeof e.data!=='string')return;
      let m:Record<string,unknown>;
      try{m=JSON.parse(e.data);}catch{return;}
      if(!m||typeof m!=='object')return;
      if(m.t==='welcome'&&!welcomed&&typeof m.peer==='string'&&typeof m.token==='string'&&typeof m.lead==='string'){
        if(me&&(me!==m.peer||lead!==m.lead||token!==m.token)){terminal=true;err='identity-changed';sock.close();return;}
        me=m.peer;lead=m.lead;token=m.token;welcomed=true;up=true;tries=0;err='';lostAt=0;
        if(typeof m.resumeMs==='number'&&Number.isFinite(m.resumeMs)&&m.resumeMs>=1&&m.resumeMs<=600000)resumeMs=m.resumeMs;
        clearTimeout(timer);
        ready();flush();return;
      }
      if(m.t==='error'&&typeof m.code==='string'){
        err=m.code;
        if(me&&m.code!=='already-connected'&&m.code!=='rate-limit'&&m.code!=='server-full')terminal=true;
        if(!me)fail(new Error(err));
        sock.close();return;
      }
      if(m.t==='peers'&&welcomed&&m.peers&&typeof m.peers==='object'&&!Array.isArray(m.peers)){
        const entries=Object.entries(m.peers);if(entries.length>4)return;
        states.clear();
        for(const [id,state] of entries)if(id!==me&&state&&typeof state==='object'&&!Array.isArray(state))states.set(id,state as Record<string,unknown>);
        reconnect.clear();
        if(m.reconnect&&typeof m.reconnect==='object'&&!Array.isArray(m.reconnect)){
          const waits=Object.entries(m.reconnect);if(waits.length<=4)for(const [id,ms] of waits)if(id!==me&&!states.has(id)&&typeof ms==='number'&&Number.isFinite(ms)&&ms>=0&&ms<=600000)reconnect.set(id,Date.now()+ms);
        }
        notify();
      }
    };
    sock.onerror=()=>{if(sock===ws&&!err)err='network';};
    sock.onclose=()=>{
      if(sock!==ws)return;
      clearTimeout(timer);up=false;states.clear();reconnect.clear();if(me&&!lostAt)lostAt=Date.now();notify();
      if(closed)return;
      if(!me){fail(new Error(err||'network'));return;}
      if(!err)err='reconnecting';
      schedule();
    };
  }
  dial();
  try{await initial;}catch(e){close();throw e;}
  addEventListener('pagehide',close,{once:true});
  const connectionInfo=():ConnectionInfo=>({phase:terminal||closed?'failed':up?'online':'reconnecting',
    ...(err?{code:err}:{}),...(lostAt?{seconds:Math.max(0,Math.ceil((resumeMs-Date.now()+lostAt)/1000)),attempt:tries}:{}),
    waiting:[...reconnect].map(([id,deadline])=>({id,seconds:Math.max(0,Math.ceil((deadline-Date.now())/1000))}))});
  return {kind:'relay',connectionInfo,get me(){return me;},get lead(){return lead;},connected:()=>!closed&&up&&ws?.readyState===WebSocket.OPEN,close,
    diag:()=>`room ${code}${err?' · '+err:''}`,set:patch=>{mine={...mine,...patch};for(const key of Object.keys(patch))if(patch[key]===null)delete mine[key];flush();},
    onPeers:fn=>{fns.push(fn);setTimeout(()=>fn(list()),0);},peers:list};
}

export type ListedRelayRoom={code:string;players:number;expedition:boolean;rules:number;route?:ExpeditionRouteId;difficulty?:'easy'|'normal'|'hard'|'hell'};
export function readListedRelayRooms(raw:unknown,expedition:boolean):ListedRelayRoom[]|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;const v=raw as Record<string,unknown>;
 if(v.t!=='rooms'||v.version!==1||!Array.isArray(v.rooms)||v.rooms.length>32)return;
 const seen=new Set<string>(),out:ListedRelayRoom[]=[];
 for(const raw of v.rooms){if(!raw||typeof raw!=='object'||Array.isArray(raw))continue;const r=raw as Record<string,unknown>;
  if(typeof r.code!=='string'||!(/^(?:[A-Z0-9]{4}|[A-Z0-9]{6})$/).test(r.code)||seen.has(r.code)||!Number.isInteger(r.players)||Number(r.players)<1||Number(r.players)>3||r.expedition!==expedition||!Number.isSafeInteger(r.rules)||Number(r.rules)<1||Number(r.rules)>100000000)continue;
  const route=readExpeditionRoute(r.route),difficulty=['easy','normal','hard','hell'].find(d=>d===r.difficulty) as ListedRelayRoom['difficulty'];if(expedition&&(!route||!difficulty))continue;
  seen.add(r.code);out.push({code:r.code,players:Number(r.players),expedition,rules:Number(r.rules),...(expedition?{route,difficulty}:{})});
 }return out;
}
/** Read a room list only after a player explicitly searches their chosen relay. */
export async function listRelayRooms(url:string,expedition:boolean):Promise<ListedRelayRoom[]>{
 const endpoint=readRelayUrl(url);if(!endpoint)throw new Error('invalid-relay');
 return await new Promise<ListedRelayRoom[]>((resolve,reject)=>{
  const ws=new WebSocket(endpoint);let settled=false;
  const finish=(result?:ListedRelayRoom[],error='room-list-unavailable')=>{if(settled)return;settled=true;clearTimeout(timer);try{ws.close();}catch{}if(result)resolve(result);else reject(new Error(error));};
  const timer=setTimeout(()=>finish(undefined,'timeout'),6000);
  ws.onopen=()=>ws.send(JSON.stringify({t:'list',expedition}));
  ws.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>20000){finish();return;}try{const rows=readListedRelayRooms(JSON.parse(e.data),expedition);finish(rows);}catch{finish();}};
  ws.onerror=()=>finish(undefined,'network');ws.onclose=()=>finish();
 });
}
