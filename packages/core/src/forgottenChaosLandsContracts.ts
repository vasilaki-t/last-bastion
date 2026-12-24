/** Inactive design-only contract engine candidate. Do not import into runtime until actual
 * Chaos combat, renewable timber and ore, region world storage, and balance are verified. */
import {CHAOS_LANDS_MAP,type ChaosLandsObjectId,type ChaosLandsSpecies} from './forgottenChaosLandsMap';
import {flChaosMissionGates,flChaosMissionValid,type ChaosMissionState} from './forgottenChaosLandsMissions';
type Repeat=Extract<ChaosLandsSpecies,'riftHound'|'voidBoar'|'chaosWisp'|'chaosBandit'|'chaosRare'>;
type Hunt={kind:'hunt';species:Repeat;need:number};type Supply={kind:'supply';resource:'wood'|'ore';need:number};
export type ChaosContractGoal=Hunt|Supply;
type Reward={gold:number;xp:number;crystals:number;souls:number};
export type ChaosContractHero=Reward&{ore:number;wood:number};
export type ChaosContractContext=ChaosMissionState&{completed:boolean};
export type ChaosContract={id:string;npc:ChaosLandsObjectId;goals:readonly ChaosContractGoal[];reward:Reward;titleRu:string;titleEn:string;descRu:string;descEn:string};
export type ChaosContractBook={v:1;claimed:string[];active:null|{id:string;startKills:Partial<Record<Repeat,number>>}};
export const CHAOS_CATALOG_READY=true;
const regular:Repeat[]=['riftHound','voidBoar','chaosWisp','chaosBandit'],amounts=[3,5,7,9,11];
const labels:Record<Repeat,{ru:string;en:string;weight:number}>={
 riftHound:{ru:'Гончие разлома',en:'Rift hounds',weight:1.9},
 voidBoar:{ru:'Кабаны пустоты',en:'Void boars',weight:2.2},
 chaosWisp:{ru:'Духи хаоса',en:'Chaos wisps',weight:2.2},
 chaosBandit:{ru:'Разбойники хаоса',en:'Chaos bandits',weight:2.5},
 chaosRare:{ru:'Редкие звери хаоса',en:'Rare chaos beasts',weight:7.5},
};
const hunt=(species:Repeat,need:number):Hunt=>({kind:'hunt',species,need});
const stock=(resource:'wood'|'ore',need:number):Supply=>({kind:'supply',resource,need});
const oid=(g:ChaosContractGoal)=>g.kind==='hunt'?'h-'+g.species+'-'+g.need:g.resource+'-'+g.need;
export function chaosContractObjectiveText(g:ChaosContractGoal,lang:'ru'|'en'){
 return g.kind==='hunt'?(lang==='ru'?'Победить: ':'Defeat: ')+labels[g.species][lang]+' × '+g.need:(g.resource==='ore'?(lang==='ru'?'Сдать руду × ':'Deliver ore × '):(lang==='ru'?'Сдать стройматериал (пустотная древесина/ветви) × ':'Deliver building stock (void timber/branches) × '))+g.need;
}
function make(goals:ChaosContractGoal[]):ChaosContract{
 goals=goals.slice().sort((a,b)=>oid(a)<oid(b)?-1:oid(a)>oid(b)?1:0);
 // Provisional conservative DF-weight schedule. Recalibrate against actual Chaos engine before activation.
 let effort=0;for(const g of goals)effort+=g.kind==='hunt'?g.need*labels[g.species].weight:g.need*(g.resource==='ore'?1.9:1.5);
 const supply=goals.some(g=>g.kind==='supply');
 return {id:'chaos:v1:'+goals.map(oid).join('+'),npc:'chaos:keeper',goals,
  reward:{gold:Math.min(110,Math.ceil(effort*2.2)+4),xp:Math.min(80,Math.ceil(effort*1.5)+3),crystals:Math.min(6,1+Math.floor(effort/10)),souls:Math.min(4,Math.floor(effort/14))},
  titleRu:supply?goals.length>1?'Поручение мироздания':'Поставка припасов':goals.length>1?'Дозор разлома':'Охотничий заказ',
  titleEn:supply?goals.length>1?'Reality commission':'Supply delivery':goals.length>1?'Rift hunt':'Hunting order',
  descRu:goals.map(g=>chaosContractObjectiveText(g,'ru')).join(' · '),descEn:goals.map(g=>chaosContractObjectiveText(g,'en')).join(' · ')};
}
function generate(){
 const list:ChaosContract[]=[],add=(...g:ChaosContractGoal[])=>list.push(make(g));
 const single=regular.flatMap(m=>amounts.map(n=>hunt(m,n))),pairs:[Hunt,Hunt][]=[];
 for(let a=0;a<regular.length;a++)for(let b=a+1;b<regular.length;b++)for(const n of amounts)for(const k of amounts)pairs.push([hunt(regular[a],n),hunt(regular[b],k)]);
 const rare=[hunt('chaosRare',1),hunt('chaosRare',2)];
 for(const h of single)add(h);
 for(const p of pairs)add(...p);
 for(const r of rare){add(r);for(const h of single)add(r,h);}
 for(const res of ['wood','ore'] as const)for(let n=1;n<=4;n++){add(stock(res,n));for(const h of single)add(h,stock(res,n));for(const r of rare)add(r,stock(res,n));}
 for(const p of pairs)for(const res of ['wood','ore'] as const)for(let n=1;n<=2;n++)add(...p,stock(res,n));
 for(const m of regular)add(rare[0],hunt(m,3),stock('ore',3));
 return Object.freeze(list);
}
export const CHAOS_CONTRACTS=generate(),CHAOS_CONTRACT_BY_ID=new Map(CHAOS_CONTRACTS.map(q=>[q.id,q]));
export const newChaosContractBook=():ChaosContractBook=>({v:1,claimed:[],active:null});
const eligible=(s:ChaosContractContext)=>s.stage===5&&s.completed&&flChaosMissionValid(s);
type Kind='solo'|'pair'|'supply'|'mixed'|'expedition'|'rare';
function kind(q:ChaosContract):Kind{if(q.goals.some(g=>g.kind==='hunt'&&g.species==='chaosRare'))return 'rare';if(q.goals.length===1)return q.goals[0].kind==='supply'?'supply':'solo';if(q.goals.length===3)return 'expedition';return q.goals.some(g=>g.kind==='supply')?'mixed':'pair';}
/** Pure design/fixture API; runtime must require CHAOS_CATALOG_READY after verified integration. */
export function chaosContractBoard(s:ChaosContractContext,b:ChaosContractBook){
 if(!eligible(s)||b.active)return [];
 const used=new Set(b.claimed),list:ChaosContract[]=[],offset=b.claimed.length*53,len=CHAOS_CONTRACTS.length;
 const preferred:Kind[]=['solo','supply','mixed','expedition'];if(b.claimed.length%3===1)preferred[2]='rare';if(b.claimed.length%3===2)preferred[0]='pair';
 function pick(k?:Kind){for(let n=0;n<len;n++){const q=CHAOS_CONTRACTS[(offset+n*137)%len];if(used.has(q.id)||k&&kind(q)!==k)continue;used.add(q.id);list.push(q);return true;}return false;}
 for(const k of preferred)pick(k)||pick();return list;
}
const int=(n:unknown):n is number=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=1e9;
export function chaosContractAccept(s:ChaosContractContext,b:ChaosContractBook,id:string){
 const q=chaosContractBoard(s,b).find(q=>q.id===id);if(!q)return false;
 const startKills:Partial<Record<Repeat,number>>={};
 for(const g of q.goals)if(g.kind==='hunt'){const n=s.kills[g.species];if(!int(n))return false;startKills[g.species]=n;}
 b.active={id,startKills};return true;
}
export function chaosContractProgress(s:ChaosContractContext,h:ChaosContractHero,b:ChaosContractBook){
 const a=b.active,q=a&&CHAOS_CONTRACT_BY_ID.get(a.id);if(!a||!q)return [];
 return q.goals.map(g=>g.kind==='hunt'?{goal:g,done:Math.min(g.need,Math.max(0,(s.kills[g.species]??0)-(a.startKills[g.species]??s.kills[g.species]??0))),need:g.need}:{goal:g,done:Math.min(g.need,h[g.resource]),need:g.need});
}
export function chaosContractClaim(s:ChaosContractContext,h:ChaosContractHero,b:ChaosContractBook,npc:ChaosLandsObjectId){
 const q=b.active&&CHAOS_CONTRACT_BY_ID.get(b.active.id),o=CHAOS_LANDS_MAP.objects.find(o=>o.id===npc&&o.kind==='npc');
 if(!eligible(s)||!q||q.npc!==npc||!o||b.claimed.includes(q.id)||!CHAOS_LANDS_MAP.walkable(s.hero,flChaosMissionGates(s))||Math.abs(s.hero.x-o.p.x)+Math.abs(s.hero.y-o.p.y)>1||!int(h.ore)||!int(h.wood))return false;
 const p=chaosContractProgress(s,h,b);if(!p.length||p.some(x=>x.done<x.need))return false;
 for(const g of q.goals)if(g.kind==='supply')h[g.resource]-=g.need;
 for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=q.reward[k];
 b.claimed.push(q.id);b.active=null;return true;
}
export function chaosContractCancel(b:ChaosContractBook){if(!b.active)return false;b.active=null;return true;}
export function chaosContractValidate(raw:unknown,s:ChaosContractContext):raw is ChaosContractBook{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const b=raw as ChaosContractBook;
 if(Object.keys(b).length!==3||b.v!==1||!Array.isArray(b.claimed)||b.claimed.length>1000||new Set(b.claimed).size!==b.claimed.length||b.claimed.some(id=>typeof id!=='string'||!CHAOS_CONTRACT_BY_ID.has(id)))return false;
 if(!eligible(s)&&(b.claimed.length||b.active!==null))return false;
 if(b.active===null)return true;
 const a=b.active,q=a&&CHAOS_CONTRACT_BY_ID.get(a.id);if(!a||typeof a!=='object'||Object.keys(a).length!==2||!q||b.claimed.includes(a.id)||!a.startKills||typeof a.startKills!=='object'||Array.isArray(a.startKills))return false;
 const keys=q.goals.filter((g):g is Hunt=>g.kind==='hunt').map(g=>g.species);
 return Object.keys(a.startKills).length===keys.length&&keys.every(k=>Object.hasOwn(a.startKills,k)&&int(a.startKills[k])&&int(s.kills[k])&&a.startKills[k]!<=s.kills[k]!);
}
export function chaosContractPreserves(a:ChaosContractContext,prev:ChaosContractBook,next:ChaosContractBook){
 if(!prev.claimed.every(k=>next.claimed.includes(k)))return false;
 if(!next.active)return true;
 const p=prev.active,n=next.active;
 return Object.entries(n.startKills).every(([k,v])=>int(v)&&v>=(p?.id===n.id?p.startKills[k as Repeat]!:a.kills[k as Repeat]??0));
}
