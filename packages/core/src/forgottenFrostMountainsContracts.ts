/** Inactive design-only contract engine candidate. Do not import into runtime until actual
 * Frost combat, renewable pine and ore, region world storage, and balance are verified. */
import {FROST_MOUNTAINS_MAP,type FrostMountainsObjectId,type FrostMountainsSpecies} from './forgottenFrostMountainsMap';
import {flFrostMissionGates,flFrostMissionValid,type FrostMissionState} from './forgottenFrostMountainsMissions';
type Repeat=Extract<FrostMountainsSpecies,'frostWolf'|'iceBoar'|'snowWisp'|'frostBandit'|'frostRare'>;
type Hunt={kind:'hunt';species:Repeat;need:number};type Supply={kind:'supply';resource:'wood'|'ore';need:number};
export type FrostContractGoal=Hunt|Supply;
type Reward={gold:number;xp:number;crystals:number;souls:number};
export type FrostContractHero=Reward&{ore:number;wood:number};
export type FrostContractContext=FrostMissionState&{completed:boolean};
export type FrostContract={id:string;npc:FrostMountainsObjectId;goals:readonly FrostContractGoal[];reward:Reward;titleRu:string;titleEn:string;descRu:string;descEn:string};
export type FrostContractBook={v:1;claimed:string[];active:null|{id:string;startKills:Partial<Record<Repeat,number>>}};
export const FROST_CATALOG_READY=false;
const regular:Repeat[]=['frostWolf','iceBoar','snowWisp','frostBandit'],amounts=[3,5,7,9,11];
const labels:Record<Repeat,{ru:string;en:string;weight:number}>={
 frostWolf:{ru:'Морозные волки',en:'Frost wolves',weight:1.5},
 iceBoar:{ru:'Ледяные кабаны',en:'Ice boars',weight:1.8},
 snowWisp:{ru:'Снежные духи',en:'Snow wisps',weight:1.8},
 frostBandit:{ru:'Горные разбойники',en:'Frost bandits',weight:2.1},
 frostRare:{ru:'Редкие ледяные звери',en:'Rare frost beasts',weight:6.5},
};
const hunt=(species:Repeat,need:number):Hunt=>({kind:'hunt',species,need});
const stock=(resource:'wood'|'ore',need:number):Supply=>({kind:'supply',resource,need});
const oid=(g:FrostContractGoal)=>g.kind==='hunt'?'h-'+g.species+'-'+g.need:g.resource+'-'+g.need;
export function frostContractObjectiveText(g:FrostContractGoal,lang:'ru'|'en'){
 return g.kind==='hunt'?(lang==='ru'?'Победить: ':'Defeat: ')+labels[g.species][lang]+' × '+g.need:(g.resource==='ore'?(lang==='ru'?'Сдать руду × ':'Deliver ore × '):(lang==='ru'?'Сдать стройматериал (морозная сосна/дерево) × ':'Deliver building stock (frost pine/wood) × '))+g.need;
}
function make(goals:FrostContractGoal[]):FrostContract{
 goals=goals.slice().sort((a,b)=>oid(a)<oid(b)?-1:oid(a)>oid(b)?1:0);
 // Provisional conservative DF-weight schedule. Recalibrate against actual Frost engine before activation.
 let effort=0;for(const g of goals)effort+=g.kind==='hunt'?g.need*labels[g.species].weight:g.need*(g.resource==='ore'?1.9:1.5);
 const supply=goals.some(g=>g.kind==='supply');
 return {id:'frost:v1:'+goals.map(oid).join('+'),npc:'frost:keeper',goals,
  reward:{gold:Math.min(110,Math.ceil(effort*2.2)+4),xp:Math.min(80,Math.ceil(effort*1.5)+3),crystals:Math.min(6,1+Math.floor(effort/10)),souls:Math.min(4,Math.floor(effort/14))},
  titleRu:supply?goals.length>1?'Поручение перевала':'Поставка припасов':goals.length>1?'Горный дозор':'Охотничий заказ',
  titleEn:supply?goals.length>1?'Pass commission':'Supply delivery':goals.length>1?'Mountain hunt':'Hunting order',
  descRu:goals.map(g=>frostContractObjectiveText(g,'ru')).join(' · '),descEn:goals.map(g=>frostContractObjectiveText(g,'en')).join(' · ')};
}
function generate(){
 const list:FrostContract[]=[],add=(...g:FrostContractGoal[])=>list.push(make(g));
 const single=regular.flatMap(m=>amounts.map(n=>hunt(m,n))),pairs:[Hunt,Hunt][]=[];
 for(let a=0;a<regular.length;a++)for(let b=a+1;b<regular.length;b++)for(const n of amounts)for(const k of amounts)pairs.push([hunt(regular[a],n),hunt(regular[b],k)]);
 const rare=[hunt('frostRare',1),hunt('frostRare',2)];
 for(const h of single)add(h);
 for(const p of pairs)add(...p);
 for(const r of rare){add(r);for(const h of single)add(r,h);}
 for(const res of ['wood','ore'] as const)for(let n=1;n<=4;n++){add(stock(res,n));for(const h of single)add(h,stock(res,n));for(const r of rare)add(r,stock(res,n));}
 for(const p of pairs)for(const res of ['wood','ore'] as const)for(let n=1;n<=2;n++)add(...p,stock(res,n));
 for(const m of regular)add(rare[0],hunt(m,3),stock('ore',3));
 return Object.freeze(list);
}
export const FROST_CONTRACTS=generate(),FROST_CONTRACT_BY_ID=new Map(FROST_CONTRACTS.map(q=>[q.id,q]));
export const newFrostContractBook=():FrostContractBook=>({v:1,claimed:[],active:null});
const eligible=(s:FrostContractContext)=>s.stage===5&&s.completed&&flFrostMissionValid(s);
type Kind='solo'|'pair'|'supply'|'mixed'|'expedition'|'rare';
function kind(q:FrostContract):Kind{if(q.goals.some(g=>g.kind==='hunt'&&g.species==='frostRare'))return 'rare';if(q.goals.length===1)return q.goals[0].kind==='supply'?'supply':'solo';if(q.goals.length===3)return 'expedition';return q.goals.some(g=>g.kind==='supply')?'mixed':'pair';}
/** Pure design/fixture API; runtime must require FROST_CATALOG_READY after verified integration. */
export function frostContractBoard(s:FrostContractContext,b:FrostContractBook){
 if(!eligible(s)||b.active)return [];
 const used=new Set(b.claimed),list:FrostContract[]=[],offset=b.claimed.length*53,len=FROST_CONTRACTS.length;
 const preferred:Kind[]=['solo','supply','mixed','expedition'];if(b.claimed.length%3===1)preferred[2]='rare';if(b.claimed.length%3===2)preferred[0]='pair';
 function pick(k?:Kind){for(let n=0;n<len;n++){const q=FROST_CONTRACTS[(offset+n*137)%len];if(used.has(q.id)||k&&kind(q)!==k)continue;used.add(q.id);list.push(q);return true;}return false;}
 for(const k of preferred)pick(k)||pick();return list;
}
const int=(n:unknown):n is number=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=1e9;
export function frostContractAccept(s:FrostContractContext,b:FrostContractBook,id:string){
 const q=frostContractBoard(s,b).find(q=>q.id===id);if(!q)return false;
 const startKills:Partial<Record<Repeat,number>>={};
 for(const g of q.goals)if(g.kind==='hunt'){const n=s.kills[g.species];if(!int(n))return false;startKills[g.species]=n;}
 b.active={id,startKills};return true;
}
export function frostContractProgress(s:FrostContractContext,h:FrostContractHero,b:FrostContractBook){
 const a=b.active,q=a&&FROST_CONTRACT_BY_ID.get(a.id);if(!a||!q)return [];
 return q.goals.map(g=>g.kind==='hunt'?{goal:g,done:Math.min(g.need,Math.max(0,(s.kills[g.species]??0)-(a.startKills[g.species]??s.kills[g.species]??0))),need:g.need}:{goal:g,done:Math.min(g.need,h[g.resource]),need:g.need});
}
export function frostContractClaim(s:FrostContractContext,h:FrostContractHero,b:FrostContractBook,npc:FrostMountainsObjectId){
 const q=b.active&&FROST_CONTRACT_BY_ID.get(b.active.id),o=FROST_MOUNTAINS_MAP.objects.find(o=>o.id===npc&&o.kind==='npc');
 if(!eligible(s)||!q||q.npc!==npc||!o||b.claimed.includes(q.id)||!FROST_MOUNTAINS_MAP.walkable(s.hero,flFrostMissionGates(s))||Math.abs(s.hero.x-o.p.x)+Math.abs(s.hero.y-o.p.y)>1||!int(h.ore)||!int(h.wood))return false;
 const p=frostContractProgress(s,h,b);if(!p.length||p.some(x=>x.done<x.need))return false;
 for(const g of q.goals)if(g.kind==='supply')h[g.resource]-=g.need;
 for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=q.reward[k];
 b.claimed.push(q.id);b.active=null;return true;
}
export function frostContractCancel(b:FrostContractBook){if(!b.active)return false;b.active=null;return true;}
export function frostContractValidate(raw:unknown,s:FrostContractContext):raw is FrostContractBook{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const b=raw as FrostContractBook;
 if(Object.keys(b).length!==3||b.v!==1||!Array.isArray(b.claimed)||b.claimed.length>1000||new Set(b.claimed).size!==b.claimed.length||b.claimed.some(id=>typeof id!=='string'||!FROST_CONTRACT_BY_ID.has(id)))return false;
 if(!eligible(s)&&(b.claimed.length||b.active!==null))return false;
 if(b.active===null)return true;
 const a=b.active,q=a&&FROST_CONTRACT_BY_ID.get(a.id);if(!a||typeof a!=='object'||Object.keys(a).length!==2||!q||b.claimed.includes(a.id)||!a.startKills||typeof a.startKills!=='object'||Array.isArray(a.startKills))return false;
 const keys=q.goals.filter((g):g is Hunt=>g.kind==='hunt').map(g=>g.species);
 return Object.keys(a.startKills).length===keys.length&&keys.every(k=>Object.hasOwn(a.startKills,k)&&int(a.startKills[k])&&int(s.kills[k])&&a.startKills[k]!<=s.kills[k]!);
}
export function frostContractPreserves(a:FrostContractContext,prev:FrostContractBook,next:FrostContractBook){
 if(!prev.claimed.every(k=>next.claimed.includes(k)))return false;
 if(!next.active)return true;
 const p=prev.active,n=next.active;
 return Object.entries(n.startKills).every(([k,v])=>int(v)&&v>=(p?.id===n.id?p.startKills[k as Repeat]!:a.kills[k as Repeat]??0));
}
