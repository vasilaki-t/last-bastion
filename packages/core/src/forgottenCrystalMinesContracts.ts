/** Inactive design-only contract engine candidate. Do not import into runtime until actual
 * Crystal combat, renewable ore, region world storage, and balance are verified. */
import {CRYSTAL_MINES_MAP,type CrystalMinesObjectId,type CrystalMinesSpecies} from './forgottenCrystalMinesMap';
import {flCmMissionGates,type CmMissionState} from './forgottenCrystalMinesMissions';
type Repeat=Extract<CrystalMinesSpecies,'crystalCrawler'|'stoneBoar'|'prismWisp'|'oreBandit'|'geodeBeast'>;
type Hunt={kind:'hunt';species:Repeat;need:number};type Supply={kind:'supply';ore:number};
export type CmContractGoal=Hunt|Supply;
type Reward={gold:number;xp:number;crystals:number;souls:number};
export type CmContractHero=Reward&{ore:number};
export type CmContractContext=CmMissionState&{completed:boolean};
export type CmContract={id:string;npc:CrystalMinesObjectId;goals:readonly CmContractGoal[];reward:Reward;titleRu:string;titleEn:string;descRu:string;descEn:string};
export type CmContractBook={v:1;claimed:string[];active:null|{id:string;startKills:Partial<Record<Repeat,number>>}};
export const CM_CATALOG_READY=false;
const regular:Repeat[]=['crystalCrawler','stoneBoar','prismWisp','oreBandit'],amounts=[3,5,7,9,11];
const labels:Record<Repeat,{ru:string;en:string;weight:number}>={
 crystalCrawler:{ru:'Кристальные ползуны',en:'Crystal crawlers',weight:1.3},
 stoneBoar:{ru:'Каменные кабаны',en:'Stone boars',weight:1.6},
 prismWisp:{ru:'Призменные духи',en:'Prism wisps',weight:1.6},
 oreBandit:{ru:'Шахтные разбойники',en:'Ore bandits',weight:1.9},
 geodeBeast:{ru:'Кристаллические звери',en:'Geode beasts',weight:6},
};
const hunt=(species:Repeat,need:number):Hunt=>({kind:'hunt',species,need});
const ore=(n:number):Supply=>({kind:'supply',ore:n});
const oid=(g:CmContractGoal)=>g.kind==='hunt'?'h-'+g.species+'-'+g.need:'o-'+g.ore;
export function cmContractObjectiveText(g:CmContractGoal,lang:'ru'|'en'){
 return g.kind==='hunt'?(lang==='ru'?'Победить: ':'Defeat: ')+labels[g.species][lang]+' × '+g.need:(lang==='ru'?'Сдать руду × ':'Deliver ore × ')+g.ore;
}
function make(goals:CmContractGoal[]):CmContract{
 goals=goals.slice().sort((a,b)=>oid(a)<oid(b)?-1:oid(a)>oid(b)?1:0);
 // Provisional conservative DF-weight schedule. Recalibrate against actual Crystal engine before activation.
 let effort=0;for(const g of goals)effort+=g.kind==='hunt'?g.need*labels[g.species].weight:g.ore*1.8;
 const supply=goals.some(g=>g.kind==='supply');
 return {id:'crystal:v1:'+goals.map(oid).join('+'),npc:'crystal:keeper',goals,
  reward:{gold:Math.min(110,Math.ceil(effort*2.2)+4),xp:Math.min(80,Math.ceil(effort*1.5)+3),crystals:Math.min(6,1+Math.floor(effort/10)),souls:Math.min(4,Math.floor(effort/14))},
  titleRu:supply?goals.length>1?'Поручение Мастера':'Поставка руды':goals.length>1?'Шахтный дозор':'Охотничий заказ',
  titleEn:supply?goals.length>1?'Mine commission':'Ore delivery':goals.length>1?'Mine hunt':'Hunting order',
  descRu:goals.map(g=>cmContractObjectiveText(g,'ru')).join(' · '),descEn:goals.map(g=>cmContractObjectiveText(g,'en')).join(' · ')};
}
function generate(){
 const list:CmContract[]=[],add=(...g:CmContractGoal[])=>list.push(make(g));
 const single=regular.flatMap(m=>amounts.map(n=>hunt(m,n))),pairs:[Hunt,Hunt][]=[];
 for(let a=0;a<regular.length;a++)for(let b=a+1;b<regular.length;b++)for(const n of amounts)for(const k of amounts)pairs.push([hunt(regular[a],n),hunt(regular[b],k)]);
 const rare=[hunt('geodeBeast',1),hunt('geodeBeast',2)];
 for(const h of single)add(h);
 for(const p of pairs)add(...p);
 for(const r of rare){add(r);for(const h of single)add(r,h);}
 for(let n=1;n<=8;n++){add(ore(n));for(const h of single)add(h,ore(n));for(const r of rare)add(r,ore(n));}
 for(const p of pairs)for(let n=1;n<=4;n++)add(...p,ore(n));
 for(const m of regular)add(rare[0],hunt(m,3),ore(2));
 return Object.freeze(list);
}
export const CM_CONTRACTS=generate(),CM_CONTRACT_BY_ID=new Map(CM_CONTRACTS.map(q=>[q.id,q]));
export const newCmContractBook=():CmContractBook=>({v:1,claimed:[],active:null});
const eligible=(s:CmContractContext)=>s.stage===5&&s.completed;
type Kind='solo'|'pair'|'supply'|'mixed'|'expedition'|'rare';
function kind(q:CmContract):Kind{if(q.goals.some(g=>g.kind==='hunt'&&g.species==='geodeBeast'))return 'rare';if(q.goals.length===1)return q.goals[0].kind==='supply'?'supply':'solo';if(q.goals.length===3)return 'expedition';return q.goals.some(g=>g.kind==='supply')?'mixed':'pair';}
/** Pure design/fixture API; runtime must require CM_CATALOG_READY after verified integration. */
export function cmContractBoard(s:CmContractContext,b:CmContractBook){
 if(!eligible(s)||b.active)return [];
 const used=new Set(b.claimed),list:CmContract[]=[],offset=b.claimed.length*53,len=CM_CONTRACTS.length;
 const preferred:Kind[]=['solo','supply','mixed','expedition'];if(b.claimed.length%3===1)preferred[2]='rare';if(b.claimed.length%3===2)preferred[0]='pair';
 function pick(k?:Kind){for(let n=0;n<len;n++){const q=CM_CONTRACTS[(offset+n*137)%len];if(used.has(q.id)||k&&kind(q)!==k)continue;used.add(q.id);list.push(q);return true;}return false;}
 for(const k of preferred)pick(k)||pick();return list;
}
const int=(n:unknown):n is number=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=1e9;
export function cmContractAccept(s:CmContractContext,b:CmContractBook,id:string){
 const q=cmContractBoard(s,b).find(q=>q.id===id);if(!q)return false;
 const startKills:Partial<Record<Repeat,number>>={};
 for(const g of q.goals)if(g.kind==='hunt'){const n=s.kills[g.species];if(!int(n))return false;startKills[g.species]=n;}
 b.active={id,startKills};return true;
}
export function cmContractProgress(s:CmContractContext,h:CmContractHero,b:CmContractBook){
 const a=b.active,q=a&&CM_CONTRACT_BY_ID.get(a.id);if(!a||!q)return [];
 return q.goals.map(g=>g.kind==='hunt'?{goal:g,done:Math.min(g.need,Math.max(0,(s.kills[g.species]??0)-(a.startKills[g.species]??s.kills[g.species]??0))),need:g.need}:{goal:g,done:Math.min(g.ore,h.ore),need:g.ore});
}
export function cmContractClaim(s:CmContractContext,h:CmContractHero,b:CmContractBook,npc:CrystalMinesObjectId){
 const q=b.active&&CM_CONTRACT_BY_ID.get(b.active.id),o=CRYSTAL_MINES_MAP.objects.find(o=>o.id===npc&&o.kind==='npc');
 if(!eligible(s)||!q||q.npc!==npc||!o||b.claimed.includes(q.id)||!CRYSTAL_MINES_MAP.walkable(s.hero,flCmMissionGates(s))||Math.abs(s.hero.x-o.p.x)+Math.abs(s.hero.y-o.p.y)>1||!int(h.ore))return false;
 const p=cmContractProgress(s,h,b);if(!p.length||p.some(x=>x.done<x.need))return false;
 for(const g of q.goals)if(g.kind==='supply')h.ore-=g.ore;
 for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=q.reward[k];
 b.claimed.push(q.id);b.active=null;return true;
}
export function cmContractCancel(b:CmContractBook){if(!b.active)return false;b.active=null;return true;}
export function cmContractValidate(raw:unknown,s:CmContractContext):raw is CmContractBook{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const b=raw as CmContractBook;
 if(Object.keys(b).length!==3||b.v!==1||!Array.isArray(b.claimed)||b.claimed.length>1000||new Set(b.claimed).size!==b.claimed.length||b.claimed.some(id=>typeof id!=='string'||!CM_CONTRACT_BY_ID.has(id)))return false;
 if(!eligible(s)&&(b.claimed.length||b.active!==null))return false;
 if(b.active===null)return true;
 const a=b.active,q=a&&CM_CONTRACT_BY_ID.get(a.id);if(!a||typeof a!=='object'||Object.keys(a).length!==2||!q||b.claimed.includes(a.id)||!a.startKills||typeof a.startKills!=='object'||Array.isArray(a.startKills))return false;
 const keys=q.goals.filter((g):g is Hunt=>g.kind==='hunt').map(g=>g.species);
 return Object.keys(a.startKills).length===keys.length&&keys.every(k=>Object.hasOwn(a.startKills,k)&&int(a.startKills[k])&&int(s.kills[k])&&a.startKills[k]!<=s.kills[k]!);
}
export function cmContractPreserves(a:CmContractContext,prev:CmContractBook,next:CmContractBook){
 if(!prev.claimed.every(k=>next.claimed.includes(k)))return false;
 if(!next.active)return true;
 const p=prev.active,n=next.active;
 return Object.entries(n.startKills).every(([k,v])=>int(v)&&v>=(p?.id===n.id?p.startKills[k as Repeat]!:a.kills[k as Repeat]??0));
}
