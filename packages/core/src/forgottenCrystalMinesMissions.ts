import {CRYSTAL_MINES_MAP,type CrystalMinesObjectId,type CrystalMinesSpecies,type CrystalMinesGate} from './forgottenCrystalMinesMap';
import type {FlPoint} from './forgottenLands';
export type CmMissionStage=0|1|2|3|4|5;
export type CmMissionState={hero:FlPoint;stage:number;claimed:CrystalMinesObjectId[];nodes:Partial<Record<CrystalMinesObjectId,number>>;kills:Partial<Record<CrystalMinesSpecies,number>>;mobs:readonly {id:CrystalMinesObjectId;hp:number}[]};
type CmReward={gold:number;xp:number;crystals:number;souls:number};
const id=(k:string):CrystalMinesObjectId=>`crystal:${k}`;
const R=(gold=0,xp=0,crystals=0,souls=0):CmReward=>({gold,xp,crystals,souls});
export const CM_STORY=[
 {ru:'Шахтёрский дозор',en:'Mine Watch',descRu:'Поговори с Мастером шахт у дозора.',descEn:'Speak to the Mine master at Mine Watch.',dialogRu:'Горняки исчезают, а кристаллы бьют током. Найди шахтёра у обвала.',dialogEn:'Miners are disappearing and crystals crackle with power. Find the miner at the collapsed shaft.',reward:R()},
 {ru:'След пропавшего',en:'Missing miner',descRu:'Осмотри обвал шахты, спаси пропавшего шахтёра и доложи Мастеру.',descEn:'Inspect the collapsed shaft, rescue the missing miner and report to the master.',dialogRu:'Шахтёр жив! Теперь нужны следы трёх месторождений, чтобы понять, откуда идёт энергия.',dialogEn:'The miner is safe! Survey the three deposits to learn where the energy comes from.',reward:R(55,45)},
 {ru:'Карта жил',en:'Vein survey',descRu:'Осмотри западную и восточную жилы, добыв пробу на каждом из трёх месторождений. Руда останется у тебя.',descEn:'Survey the west and east veins, sampling each of the three deposits. Keep the ore.',dialogRu:'Все пробы показывают один источник. Осмотри разбитый ретранслятор и найди Сердце кристалла.',dialogEn:'Every sample points to one source. Inspect the broken relay and recover the Crystal heart.',reward:R(60,55,4)},
 {ru:'Разбитый ретранслятор',en:'Broken relay',descRu:'Изучи ретранслятор, найди Сердце кристалла, победи Стража титана и вернись к Мастеру.',descEn:'Inspect the relay, find the Crystal heart, defeat the Titan guardian and return to the master.',dialogRu:'Страж повержен. Врата титана можно открыть; уклоняйся от предупреждённых ударов.',dialogEn:'The guardian is down. Open the Titan gate and evade its telegraphed strikes.',reward:R(80,75,5)},
 {ru:'Каменный титан',en:'Stone Titan',descRu:'Открой Врата титана, победи его и вернись к Мастеру за третьим слотом оружия.',descEn:'Open the Titan gate, defeat the Titan and report to the master to unlock weapon slot three.',dialogRu:'Шахты освобождены. Теперь три оружия могут сражаться одновременно.',dialogEn:'The mines are free. Three weapons can now fight together.',reward:R(110,110,7,5)},
] as const;
const claimAt:Record<string,number>={collapsedShaft:1,minerRescue:1,westVein:2,eastVein:2,relay:3,crystalRelic:3,bossGate:4,secretGate:2,secretChest:2};
const missionIds=new Set([...Object.keys(claimAt),'keeper'].map(id));
export const flCmIsMissionId=(key:CrystalMinesObjectId)=>missionIds.has(key);
const has=(s:CmMissionState,k:string)=>s.claimed.includes(id(k));
const samples=['ore1','ore2','ore3'] as const;
const sampled=(s:CmMissionState,k:string)=>Object.hasOwn(s.nodes,id(k))&&Number.isInteger(s.nodes[id(k)])&&s.nodes[id(k)]!>0;
const uniqueKilled=(s:CmMissionState,k:string,species:CrystalMinesSpecies)=>s.kills[species]===1&&s.mobs.some(m=>m.id===id(k)&&m.hp===0);
const wardenKilled=(s:CmMissionState)=>uniqueKilled(s,'shaftWarden','shaftWarden');
const guardianKilled=(s:CmMissionState)=>uniqueKilled(s,'guardian','titanGuardian');
const titanKilled=(s:CmMissionState)=>uniqueKilled(s,'stoneTitan','stoneTitan');
export const flCmMissionGates=(s:CmMissionState)=>new Set<CrystalMinesGate>([...(has(s,'secretGate')?['grotto' as const]:[]),...(has(s,'bossGate')?['titan' as const]:[])]);
export function flCmMissionReady(s:CmMissionState,stage=s.stage){switch(stage){
 case 0:return true;
 case 1:return has(s,'collapsedShaft')&&has(s,'minerRescue');
 case 2:return has(s,'westVein')&&has(s,'eastVein')&&samples.every(k=>sampled(s,k));
 case 3:return has(s,'relay')&&has(s,'crystalRelic')&&guardianKilled(s);
 case 4:return has(s,'bossGate')&&titanKilled(s);
 default:return false;
}}
export type CmMissionGoal={kind:'object'|'site'|'mob';id:CrystalMinesObjectId};
const goal=(kind:CmMissionGoal['kind'],k:string):CmMissionGoal=>({kind,id:id(k)});
export function flCmMissionGoal(s:CmMissionState):CmMissionGoal|null{
 if(s.stage===5)return null;
 if(flCmMissionReady(s))return goal('object','keeper');
 switch(s.stage){
 case 1:return !has(s,'collapsedShaft')?goal('site','collapsedShaft'):goal('object','minerRescue');
 case 2:{if(!has(s,'westVein'))return goal('site','westVein');const missing=samples.find(k=>!sampled(s,k));return missing?goal('object',missing):goal('site','eastVein');}
 case 3:return !has(s,'relay')?goal('object','relay'):!has(s,'crystalRelic')?goal('object','crystalRelic'):goal('mob','guardian');
 case 4:return has(s,'bossGate')?goal('mob','stoneTitan'):goal('object','bossGate');
 default:return null;
 }
}
/** Optional by choice. Never a prerequisite to the main Titan story. */
export function flCmGrottoGoal(s:CmMissionState):CmMissionGoal|null{
 if(s.stage<2||!has(s,'minerRescue')||has(s,'secretChest'))return null;
 return !has(s,'secretGate')?goal('object','secretGate'):!wardenKilled(s)?goal('mob','shaftWarden'):goal('object','secretChest');
}
export function flCmMissionMobAllowed(s:CmMissionState,key:CrystalMinesObjectId){
 if(key===id('shaftWarden'))return s.stage>=2&&has(s,'secretGate');
 if(key===id('guardian'))return s.stage>=3&&has(s,'relay')&&has(s,'crystalRelic');
 if(key===id('stoneTitan'))return s.stage>=4&&has(s,'bossGate');
 return true;
}
export type CmAction={claim?:CrystalMinesObjectId;nextStage?:CmMissionStage;reward:CmReward;slotMilestone?:3};
export function flCmMissionPlan(s:CmMissionState,key:CrystalMinesObjectId):CmAction|null{
 if(!flCmIsMissionId(key)||!CRYSTAL_MINES_MAP.walkable(s.hero,flCmMissionGates(s)))return null;
 const o=CRYSTAL_MINES_MAP.objects.find(o=>o.id===key)??CRYSTAL_MINES_MAP.sites.find(o=>o.id===key);
 if(!o||Math.abs(o.p.x-s.hero.x)+Math.abs(o.p.y-s.hero.y)>1)return null;
 if(key===id('keeper')){
  if(!Number.isInteger(s.stage)||s.stage<0||s.stage>=5||!flCmMissionReady(s))return null;
  return {nextStage:(s.stage+1) as CmMissionStage,reward:{...CM_STORY[s.stage].reward},...(s.stage===4?{slotMilestone:3 as const}:{})};
 }
 if(s.claimed.includes(key))return null;
 const g=flCmMissionGoal(s),side=flCmGrottoGoal(s);
 if(!(g&&g.id===key&&g.kind!=='mob'||side&&side.id===key&&side.kind!=='mob'))return null;
 // Grotto chest is its own one-time claim; do not fall through to generic loot.
 return {claim:key,reward:key===id('secretChest')?R(60,0,3):R()};
}
/** Non-final actions only. Third slot is awarded by the real shared hero transaction. */
export function flCmApplyMission(s:CmMissionState,h:CmReward,key:CrystalMinesObjectId){
 const a=flCmMissionPlan(s,key);if(!a||a.slotMilestone)return false;
 if(a.claim)s.claimed.push(a.claim);if(a.nextStage!==undefined)s.stage=a.nextStage;
 for(const k of Object.keys(a.reward) as (keyof CmReward)[])h[k]+=a.reward[k];return true;
}
/** Canonical region reader must also validate actual node IDs/time, mob HP and all non-mission claims. */
export function flCmMissionValid(s:CmMissionState){
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>5||new Set(s.claimed).size!==s.claimed.length)return false;
 for(const [key,stage] of Object.entries(claimAt))if(has(s,key)&&s.stage<stage)return false;
 if(has(s,'minerRescue')&&!has(s,'collapsedShaft')||has(s,'eastVein')&&(!has(s,'westVein')||!samples.every(k=>sampled(s,k)))||has(s,'crystalRelic')&&!has(s,'relay')||has(s,'bossGate')&&!flCmMissionReady(s,3)||has(s,'secretGate')&&!has(s,'minerRescue')||has(s,'secretChest')&&(!has(s,'secretGate')||!wardenKilled(s)))return false;
 for(const [key,species] of [['shaftWarden','shaftWarden'],['guardian','titanGuardian'],['stoneTitan','stoneTitan']] as const){
  const mob=s.mobs.find(m=>m.id===id(key)),k=s.kills[species];
  if(!mob||!(k===0||k===1)||((mob.hp===0)!==(k===1))||k===1&&!flCmMissionMobAllowed(s,id(key)))return false;
 }
 for(let i=0;i<s.stage;i++)if(!flCmMissionReady(s,i))return false;
 return true;
}
export function flCmMissionPreserved(a:CmMissionState,b:CmMissionState){
 return b.stage>=a.stage&&a.claimed.every(k=>b.claimed.includes(k))&&samples.every(k=>!sampled(a,k)||sampled(b,k)&&b.nodes[id(k)]!>=a.nodes[id(k)]!)&&(['shaftWarden','titanGuardian','stoneTitan'] as const).every(k=>(b.kills[k]??0)>=(a.kills[k]??0));
}
