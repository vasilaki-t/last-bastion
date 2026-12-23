import type {FlState,FlObjectId} from './forgottenLands';
type Npc='elder'|'smith'|'scout';type RepeatMob='wolf'|'boar'|'sprite'|'goblin'|'rare';
type Hunt={kind:'hunt';mob:RepeatMob;need:number};type Supply={kind:'supply';ore:number;wood:number};type Patrol={kind:'patrol';need:number};
export type FlContractGoal=Hunt|Supply|Patrol;
type Reward={gold:number;xp:number;crystals:number;souls:number};
export type FlContract={id:string;region:'green';goals:readonly FlContractGoal[];npc:Npc;minQuest:number;reward:Reward;titleRu:string;titleEn:string;descRu:string;descEn:string};
export type FlContractBook={v:1;claimed:string[];active:null|{id:string;startKills:Partial<Record<RepeatMob,number>>;startPatrol:number}};
const mobs:RepeatMob[]=['wolf','boar','sprite','goblin'],targetCounts=[3,5,7,9,11];
const hunts=mobs.flatMap(mob=>targetCounts.map(need=>({kind:'hunt' as const,mob,need})));
const supply=(ore:number,wood:number):Supply=>({kind:'supply',ore,wood});
const deliveries=Array.from({length:25},(_,i)=>supply(Math.floor(i/5),i%5)).filter(g=>g.ore+g.wood>0);
const patrol=(need:number):Patrol=>({kind:'patrol',need});
const labels:Record<RepeatMob,{ru:string;en:string;weight:number}>={wolf:{ru:'Волки',en:'Wolves',weight:1},boar:{ru:'Кабаны',en:'Boars',weight:1.2},sprite:{ru:'Лесные духи',en:'Forest sprites',weight:1.2},goblin:{ru:'Гоблины',en:'Goblins',weight:1.6},rare:{ru:'Серебряные волки',en:'Silver wolves',weight:4}};
function objectiveId(g:FlContractGoal){return g.kind==='hunt'?'h-'+g.mob+'-'+g.need:g.kind==='supply'?'s-'+g.ore+'-'+g.wood:'p-'+g.need;}
export function flContractObjectiveText(g:FlContractGoal,lang:'ru'|'en'){
 if(g.kind==='hunt')return lang==='ru'?'Победить: '+labels[g.mob].ru+' × '+g.need:'Defeat: '+labels[g.mob].en+' × '+g.need;
 if(g.kind==='patrol')return lang==='ru'?'Выиграть боевые дозоры: '+g.need:'Win patrol raids: '+g.need;
 const a=[];if(g.ore)a.push((lang==='ru'?'руда: ':'ore: ')+g.ore);if(g.wood)a.push((lang==='ru'?'древесина: ':'wood: ')+g.wood);
 return (lang==='ru'?'Сдать ресурсы (':'Deliver supplies (')+a.join(', ')+')';
}
function make(goals:FlContractGoal[]):FlContract{
 goals=goals.slice().sort((a,b)=>objectiveId(a)<objectiveId(b)?-1:objectiveId(a)>objectiveId(b)?1:0);
 const hasPatrol=goals.some(g=>g.kind==='patrol'),hasSupply=goals.some(g=>g.kind==='supply');
 const npc:Npc=hasPatrol?'elder':hasSupply?'smith':'scout',minQuest=hasPatrol?6:hasSupply?2:1;
 let effort=0;for(const g of goals){if(g.kind==='hunt')effort+=g.need*labels[g.mob].weight;if(g.kind==='supply')effort+=g.ore*1.8+g.wood*1.5;if(g.kind==='patrol')effort+=g.need*12;}
 const reward={gold:Math.min(95,Math.ceil(effort*2.2)+4),xp:Math.min(65,Math.ceil(effort*1.5)+3),crystals:Math.min(6,1+Math.floor(effort/10)),souls:Math.min(4,Math.floor(effort/14))};
 const titleRu=hasPatrol?'Дозор рубежей':hasSupply&&goals.length>1?'Полевой заказ':hasSupply?'Запасы для кузницы':goals.length>1?'Совместная охота':'Охотничий заказ';
 const titleEn=hasPatrol?'Frontier patrol':hasSupply&&goals.length>1?'Field order':hasSupply?'Smithy supplies':goals.length>1?'Combined hunt':'Hunting order';
 return {id:'green:v1:'+goals.map(objectiveId).join('+'),region:'green',goals,npc,minQuest,reward,titleRu,titleEn,descRu:goals.map(g=>flContractObjectiveText(g,'ru')).join(' · '),descEn:goals.map(g=>flContractObjectiveText(g,'en')).join(' · ')};
}
function generate(){
 const list:FlContract[]=[];const add=(...g:FlContractGoal[])=>list.push(make(g));
 for(const h of hunts)add(h);
 for(let a=0;a<mobs.length;a++)for(let b=a+1;b<mobs.length;b++)for(const aa of targetCounts)for(const bb of targetCounts)add({kind:'hunt',mob:mobs[a],need:aa},{kind:'hunt',mob:mobs[b],need:bb});
 for(const s of deliveries)add(s);
 for(const h of hunts)for(const s of deliveries)add(h,s);
 for(let a=0;a<mobs.length;a++)for(let b=a+1;b<mobs.length;b++)for(let i=0;i<targetCounts.length;i++)for(let j=0;j<targetCounts.length;j++){
  if((i+j)%5===4)continue;
  const ga:Hunt={kind:'hunt',mob:mobs[a],need:targetCounts[i]},gb:Hunt={kind:'hunt',mob:mobs[b],need:targetCounts[j]};add(ga,gb,supply(1,0));add(ga,gb,supply(0,2));
 }
 for(const n of [1,2]){add(patrol(n));for(const mob of mobs)for(const amount of [3,5,7])add(patrol(n),{kind:'hunt',mob,need:amount});}
 for(const n of [1,2]){const g:Hunt={kind:'hunt',mob:'rare',need:n};add(g);for(const h of hunts)add(g,h);for(const s of deliveries.filter(x=>x.ore<=2&&x.wood<=2).concat([supply(3,0)]))add(g,s);}
 return Object.freeze(list);
}
export const FL_GREEN_CONTRACTS=generate(),FL_CONTRACT_BY_ID=new Map(FL_GREEN_CONTRACTS.map(q=>[q.id,q]));
export const newFlContractBook=():FlContractBook=>({v:1,claimed:[],active:null});
type FlOfferKind='solo'|'pair'|'supply'|'mixed'|'expedition'|'rare'|'patrol';
export function flContractKind(q:FlContract):FlOfferKind{
 const kinds=q.goals;if(kinds.some(g=>g.kind==='patrol'))return 'patrol';if(kinds.some(g=>g.kind==='hunt'&&g.mob==='rare'))return 'rare';if(kinds.length===1&&kinds[0].kind==='supply')return 'supply';if(kinds.length===1)return 'solo';if(kinds.length===3)return 'expedition';return kinds.some(g=>g.kind==='supply')?'mixed':'pair';
}
export function flContractBoard(s:FlState,book:FlContractBook,limit=4){
 if(book.active)return [];
 const used=new Set(book.claimed),result:FlContract[]=[];
 const len=FL_GREEN_CONTRACTS.length,max=Math.max(0,Math.min(4,Math.floor(limit))),offset=book.claimed.length*53;
 const preferred:FlOfferKind[]=s.quest>=6?['solo','supply','expedition','patrol']:s.quest>=2?['solo','supply','mixed','expedition']:['solo','pair','pair','rare'];
 if(s.quest>=2&&book.claimed.length%3===1)preferred[2]='rare';if(s.quest>=2&&book.claimed.length%3===2)preferred[0]='pair';
 function pick(kind?:FlOfferKind){for(let n=0;n<len;n++){const q=FL_GREEN_CONTRACTS[(offset+n*137)%len];if(s.quest<q.minQuest||used.has(q.id)||kind&&flContractKind(q)!==kind)continue;used.add(q.id);result.push(q);return true;}return false;}
 for(let i=0;i<max;i++)pick(preferred[i])||pick();return result;
}
export function flContractStats(s:FlState,book:FlContractBook){const used=new Set(book.claimed);return {claimed:book.claimed.length,total:FL_GREEN_CONTRACTS.length,available:FL_GREEN_CONTRACTS.filter(q=>s.quest>=q.minQuest&&!used.has(q.id)).length};}
export function flAcceptContract(s:FlState,book:FlContractBook,id:string){
 const q=flContractBoard(s,book).find(q=>q.id===id);if(book.active||!q)return false;
 const startKills:Partial<Record<RepeatMob,number>>={};for(const g of q.goals)if(g.kind==='hunt')startKills[g.mob]=s.kills[g.mob];book.active={id,startKills,startPatrol:s.patrolRaids};return true;
}
export function flContractProgress(s:FlState,book:FlContractBook){
 const a=book.active,q=a&&FL_CONTRACT_BY_ID.get(a.id);if(!a||!q)return [];
 return q.goals.map(g=>g.kind==='hunt'?{goal:g,done:Math.min(g.need,Math.max(0,s.kills[g.mob]-(a.startKills[g.mob]??s.kills[g.mob]))),need:g.need}:g.kind==='patrol'?{goal:g,done:Math.min(g.need,Math.max(0,s.patrolRaids-a.startPatrol)),need:g.need}:{goal:g,done:Math.min(g.ore,s.ore)+Math.min(g.wood,s.wood),need:g.ore+g.wood});
}
const npcPoints:Record<Npc,{x:number;y:number}>={elder:{x:21,y:17},smith:{x:27,y:17},scout:{x:24,y:20}};
export function flClaimContract(s:FlState,book:FlContractBook,npc:FlObjectId){
 const a=book.active,q=a&&FL_CONTRACT_BY_ID.get(a.id);if(!a||!q||q.npc!==npc||s.quest<q.minQuest||book.claimed.includes(a.id)||Math.abs(s.hero.x-npcPoints[q.npc].x)+Math.abs(s.hero.y-npcPoints[q.npc].y)>1)return false;
 const progress=flContractProgress(s,book);if(!progress.length||progress.some(p=>p.done<p.need))return false;
 for(const g of q.goals)if(g.kind==='supply'){s.ore-=g.ore;s.wood-=g.wood;}
 s.gold+=q.reward.gold;s.xp+=q.reward.xp;s.crystals+=q.reward.crystals;s.souls+=q.reward.souls;book.claimed.push(a.id);book.active=null;return true;
}
export function flCancelContract(book:FlContractBook){if(!book.active)return false;book.active=null;return true;}
export function validateFlContractBook(raw:unknown,s:FlState):raw is FlContractBook{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;const b=raw as FlContractBook;
 if(b.v!==1||!Array.isArray(b.claimed)||b.claimed.length>1000||new Set(b.claimed).size!==b.claimed.length)return false;
 for(const id of b.claimed){if(typeof id!=='string'||!FL_CONTRACT_BY_ID.has(id)||s.quest<FL_CONTRACT_BY_ID.get(id)!.minQuest)return false;}
 if(b.active===null)return true;const a=b.active;if(!a||typeof a!=='object'||typeof a.id!=='string'||b.claimed.includes(a.id))return false;
 const q=FL_CONTRACT_BY_ID.get(a.id);if(!q||s.quest<q.minQuest||!a.startKills||typeof a.startKills!=='object'||Array.isArray(a.startKills)||!Number.isInteger(a.startPatrol)||a.startPatrol<0||a.startPatrol>s.patrolRaids)return false;
 const keys=q.goals.filter((g):g is Hunt=>g.kind==='hunt').map(g=>g.mob);if(Object.keys(a.startKills).length!==keys.length||!keys.every(k=>Object.hasOwn(a.startKills,k)))return false;
 return keys.every(k=>Number.isInteger(a.startKills[k])&&a.startKills[k]!>=0&&a.startKills[k]!<=s.kills[k]);
}
