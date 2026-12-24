import {FL_GREEN_CONTRACTS} from './forgottenLandsContracts';
import {DEAD_FOREST_MAP,type DeadForestObjectId,type DeadForestSpecies} from './forgottenDeadForestMap';
import type {FlDeadForestCombatSnapshot,FlDfHero} from './forgottenDeadForestCombat';
type Repeat=Extract<DeadForestSpecies,'ashWolf'|'briarBoar'|'ashWisp'|'rootBandit'|'silverShade'>;
type Hunt={kind:'hunt';species:Repeat;need:number};type Supply={kind:'supply';ore:number;wood:number};
export type DfContractGoal=Hunt|Supply;
type DfReward={gold:number;xp:number;crystals:number;souls:number};
export type DfContract={id:string;goals:readonly DfContractGoal[];npc:DeadForestObjectId;reward:DfReward;titleRu:string;titleEn:string;descRu:string;descEn:string};
export type DfContractBook={v:1;claimed:string[];active:null|{id:string;startKills:Partial<Record<Repeat,number>>}};
const alias={wolf:'ashWolf',boar:'briarBoar',sprite:'ashWisp',goblin:'rootBandit',rare:'silverShade'} as const;
const regular:Repeat[]=['ashWolf','briarBoar','ashWisp','rootBandit'];
const labels:Record<Repeat,{ru:string;en:string;weight:number}>={ashWolf:{ru:'Пепельные волки',en:'Ash wolves',weight:1.3},briarBoar:{ru:'Колючие кабаны',en:'Briar boars',weight:1.6},ashWisp:{ru:'Пепельные духи',en:'Ash wisps',weight:1.6},rootBandit:{ru:'Корневые разбойники',en:'Root bandits',weight:1.9},silverShade:{ru:'Серебряные тени',en:'Silver shades',weight:6}};
const oid=(g:DfContractGoal)=>g.kind==='hunt'?'h-'+g.species+'-'+g.need:'s-'+g.ore+'-'+g.wood;
export function dfContractObjectiveText(g:DfContractGoal,lang:'ru'|'en'){
 if(g.kind==='hunt')return (lang==='ru'?'Победить: ':'Defeat: ')+labels[g.species][lang]+' × '+g.need;
 const a=[];if(g.ore)a.push((lang==='ru'?'руда: ':'ore: ')+g.ore);if(g.wood)a.push((lang==='ru'?'древесина: ':'wood: ')+g.wood);
 return (lang==='ru'?'Сдать ресурсы (':'Deliver supplies (')+a.join(', ')+')';
}
function make(goals:DfContractGoal[]):DfContract{
 goals=goals.slice().sort((a,b)=>oid(a)<oid(b)?-1:oid(a)>oid(b)?1:0);
 let effort=0;for(const g of goals)effort+=g.kind==='hunt'?g.need*labels[g.species].weight:g.ore*1.8+g.wood*1.5;
 const supply=goals.some(g=>g.kind==='supply');
 return {id:'deadforest:v1:'+goals.map(oid).join('+'),goals,npc:'deadforest:keeper',reward:{gold:Math.min(110,Math.ceil(effort*2.2)+4),xp:Math.min(80,Math.ceil(effort*1.5)+3),crystals:Math.min(6,1+Math.floor(effort/10)),souls:Math.min(4,Math.floor(effort/14))},titleRu:supply?goals.length>1?'Лесное поручение':'Запасы для дозора':goals.length>1?'Совместный дозор':'Охотничий заказ',titleEn:supply?goals.length>1?'Forest commission':'Watch supplies':goals.length>1?'Combined hunt':'Hunting order',descRu:goals.map(g=>dfContractObjectiveText(g,'ru')).join(' · '),descEn:goals.map(g=>dfContractObjectiveText(g,'en')).join(' · ')};
}
function generate(){
 const list:DfContract[]=[];
 for(const q of FL_GREEN_CONTRACTS)if(!q.goals.some(g=>g.kind==='patrol')){
  const goals=q.goals.flatMap((g):DfContractGoal[]=>g.kind==='hunt'?[{kind:'hunt',species:alias[g.mob],need:g.need}]:g.kind==='supply'?[{kind:'supply',ore:g.ore,wood:g.wood}]:[]);
  list.push(make(goals));
 }
 const stock:Supply={kind:'supply',ore:1,wood:1};
 for(let a=0;a<regular.length;a++)for(let b=a+1;b<regular.length;b++)for(const n of [3,5])for(const k of [3,5])list.push(make([{kind:'hunt',species:regular[a],need:n},{kind:'hunt',species:regular[b],need:k},stock]));
 list.push(make([{kind:'hunt',species:'silverShade',need:1},{kind:'hunt',species:'ashWolf',need:3},stock]),make([{kind:'hunt',species:'silverShade',need:2},{kind:'hunt',species:'rootBandit',need:3},stock]));
 return Object.freeze(list);
}
export const DF_CONTRACTS=generate(),DF_CONTRACT_BY_ID=new Map(DF_CONTRACTS.map(q=>[q.id,q]));
export const newDfContractBook=():DfContractBook=>({v:1,claimed:[],active:null});
const eligible=(s:FlDeadForestCombatSnapshot)=>s.stage===5&&s.completed;
type Kind='solo'|'pair'|'supply'|'mixed'|'expedition'|'rare';
function kind(q:DfContract):Kind{if(q.goals.some(g=>g.kind==='hunt'&&g.species==='silverShade'))return 'rare';if(q.goals.length===1)return q.goals[0].kind==='supply'?'supply':'solo';if(q.goals.length===3)return 'expedition';return q.goals.some(g=>g.kind==='supply')?'mixed':'pair';}
export function dfContractBoard(s:FlDeadForestCombatSnapshot,b:DfContractBook){
 if(!eligible(s)||b.active)return [];
 const used=new Set(b.claimed),list:DfContract[]=[],offset=b.claimed.length*53,len=DF_CONTRACTS.length;
 const preferred:Kind[]=['solo','supply','mixed','expedition'];if(b.claimed.length%3===1)preferred[2]='rare';if(b.claimed.length%3===2)preferred[0]='pair';
 function pick(k?:Kind){for(let n=0;n<len;n++){const q=DF_CONTRACTS[(offset+n*137)%len];if(used.has(q.id)||k&&kind(q)!==k)continue;used.add(q.id);list.push(q);return true;}return false;}
 for(const k of preferred)pick(k)||pick();return list;
}
export function dfContractAccept(s:FlDeadForestCombatSnapshot,b:DfContractBook,id:string){
 const q=dfContractBoard(s,b).find(q=>q.id===id);if(!q)return false;const startKills:Partial<Record<Repeat,number>>={};for(const g of q.goals)if(g.kind==='hunt')startKills[g.species]=s.kills[g.species];b.active={id,startKills};return true;
}
export function dfContractProgress(s:FlDeadForestCombatSnapshot,h:FlDfHero,b:DfContractBook){
 const a=b.active,q=a&&DF_CONTRACT_BY_ID.get(a.id);if(!a||!q)return [];
 return q.goals.map(g=>g.kind==='hunt'?{goal:g,done:Math.min(g.need,Math.max(0,s.kills[g.species]-(a.startKills[g.species]??s.kills[g.species]))),need:g.need}:{goal:g,done:Math.min(g.ore,h.ore)+Math.min(g.wood,h.wood),need:g.ore+g.wood});
}
export function dfContractClaim(s:FlDeadForestCombatSnapshot,h:FlDfHero,b:DfContractBook,npc:DeadForestObjectId){
 const q=b.active&&DF_CONTRACT_BY_ID.get(b.active.id);const o=DEAD_FOREST_MAP.objects.find(o=>o.id===npc&&o.kind==='npc');
 if(!eligible(s)||!q||q.npc!==npc||!o||b.claimed.includes(q.id)||Math.abs(s.hero.x-o.p.x)+Math.abs(s.hero.y-o.p.y)>1)return false;
 const p=dfContractProgress(s,h,b);if(!p.length||p.some(x=>x.done<x.need))return false;
 for(const g of q.goals)if(g.kind==='supply'){h.ore-=g.ore;h.wood-=g.wood;}
 for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=q.reward[k];
 b.claimed.push(q.id);b.active=null;return true;
}
export function dfContractCancel(b:DfContractBook){if(!b.active)return false;b.active=null;return true;}
export function dfContractValidate(raw:unknown,s:FlDeadForestCombatSnapshot):raw is DfContractBook{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const b=raw as DfContractBook;
 if(Object.keys(b).length!==3||b.v!==1||!Array.isArray(b.claimed)||b.claimed.length>1000||new Set(b.claimed).size!==b.claimed.length||b.claimed.some(id=>typeof id!=='string'||!DF_CONTRACT_BY_ID.has(id)))return false;
 if(!eligible(s)&&(b.claimed.length||b.active!==null))return false;
 if(b.active===null)return true;
 const a=b.active,q=a&&DF_CONTRACT_BY_ID.get(a.id);if(!a||typeof a!=='object'||Object.keys(a).length!==2||!q||b.claimed.includes(a.id)||!a.startKills||typeof a.startKills!=='object'||Array.isArray(a.startKills))return false;
 const keys=q.goals.filter((g):g is Hunt=>g.kind==='hunt').map(g=>g.species);return Object.keys(a.startKills).length===keys.length&&keys.every(k=>Object.hasOwn(a.startKills,k)&&Number.isInteger(a.startKills[k])&&a.startKills[k]!>=0&&a.startKills[k]!<=s.kills[k]);
}
export function dfContractPreserves(a:FlDeadForestCombatSnapshot,b:FlDeadForestCombatSnapshot){
 if(!a.contracts.claimed.every(k=>b.contracts.claimed.includes(k)))return false;
 const prev=a.contracts.active,next=b.contracts.active;
 if(!next)return true; // completed or explicitly cancelled
 // A new acceptance starts from current kills; reaccepting the same contract
 // may move the baseline forward, but never backward to credit pre-accept kills.
 return Object.entries(next.startKills).every(([species,count])=>{
  const k=species as Repeat;
  return count>=(prev?.id===next.id?prev.startKills[k]!:a.kills[k]);
 });
}
