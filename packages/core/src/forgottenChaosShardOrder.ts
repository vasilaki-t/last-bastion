import {CHAOS_LANDS_MAP as map,type ChaosLandsObjectId} from './forgottenChaosLandsMap';
import type {FlPoint} from './forgottenLands';
export const CHAOS_SHARD_IDS=['chaos:riftAnchor1','chaos:riftAnchor2','chaos:riftAnchor3'] as const;
export type ChaosShardId=typeof CHAOS_SHARD_IDS[number];
export type ChaosShardOrder={started:boolean;clues:ChaosShardId[];sealed:boolean};
type State={stage:number;completed:boolean;claimed:ChaosLandsObjectId[];hero:FlPoint;shardOrder:ChaosShardOrder};
export const newChaosShardOrder=():ChaosShardOrder=>({started:false,clues:[],sealed:false});
export const CHAOS_SHARD_CLUES:Record<ChaosShardId,{name:readonly [string,string];text:readonly [string,string]}>={
 'chaos:riftAnchor1':{name:['Память','Memory'],text:['Я не первый.','I am not first.']},
 'chaos:riftAnchor2':{name:['Время','Time'],text:['Иду сразу после Материи.','I follow Matter immediately.']},
 'chaos:riftAnchor3':{name:['Материя','Matter'],text:['Я не последний.','I am not last.']}
};
export const CHAOS_SHARD_ORDERS=CHAOS_SHARD_IDS.flatMap(a=>CHAOS_SHARD_IDS.filter(b=>b!==a).map(b=>[a,b,CHAOS_SHARD_IDS.find(c=>c!==a&&c!==b)!] as const));
export const isChaosShardId=(id:unknown):id is ChaosShardId=>(CHAOS_SHARD_IDS as readonly unknown[]).includes(id);
export const flChaosShardEligible=(s:Pick<State,'stage'|'completed'|'claimed'>)=>s.completed&&s.stage===5&&CHAOS_SHARD_IDS.every(id=>s.claimed.includes(id));
export const flChaosShardNear=(s:Pick<State,'hero'>,id:ChaosLandsObjectId)=>{const o=map.objects.find(o=>o.id===id);return !!o&&Math.abs(s.hero.x-o.p.x)+Math.abs(s.hero.y-o.p.y)<=1;};
export function flChaosShardValid(s:State){const q=s.shardOrder;return !!q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).length===3&&typeof q.started==='boolean'&&typeof q.sealed==='boolean'&&Array.isArray(q.clues)&&q.clues.every(isChaosShardId)&&new Set(q.clues).size===q.clues.length&&(!q.started?!q.sealed&&q.clues.length===0:flChaosShardEligible(s))&&(!q.sealed||q.started&&q.clues.length===3);}
export function flChaosShardPreserves(a:ChaosShardOrder,b:ChaosShardOrder){return (!a.started||b.started)&&(!a.sealed||b.sealed)&&a.clues.every(id=>b.clues.includes(id));}
export function flChaosShardStart(s:State){if(!flChaosShardValid(s)||!flChaosShardEligible(s)||s.shardOrder.started||!flChaosShardNear(s,'chaos:keeper'))return false;s.shardOrder.started=true;return true;}
export function flChaosShardRead(s:State,id:ChaosShardId){if(!flChaosShardValid(s)||!s.shardOrder.started||s.shardOrder.sealed||!isChaosShardId(id)||s.shardOrder.clues.includes(id)||!flChaosShardNear(s,id))return false;s.shardOrder.clues.push(id);return true;}
export function flChaosShardSolve(s:State,order:readonly unknown[]):'sealed'|'wrong'|'unavailable'{if(!flChaosShardValid(s)||!s.shardOrder.started||s.shardOrder.sealed||s.shardOrder.clues.length!==3||!flChaosShardNear(s,'chaos:keeper')||!Array.isArray(order)||order.length!==3||!order.every(isChaosShardId)||new Set(order).size!==3)return 'unavailable';if(order[0]!=='chaos:riftAnchor3'||order[1]!=='chaos:riftAnchor2'||order[2]!=='chaos:riftAnchor1')return 'wrong';s.shardOrder.sealed=true;return 'sealed';}
