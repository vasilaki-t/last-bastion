import {FROST_MOUNTAINS_MAP,type FrostMountainsObjectId,type FrostMountainsSpecies,type FrostMountainsGate} from './forgottenFrostMountainsMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type FrostMissionStage=0|1|2|3|4|5;
export type FrostMissionState={hero:FlPoint;stage:number;claimed:FrostMountainsObjectId[];kills:Partial<Record<FrostMountainsSpecies,number>>;mobs:readonly {id:FrostMountainsObjectId;hp:number}[]};
type FrostReward={gold:number;xp:number;crystals:number;souls:number};
const id=(k:string):FrostMountainsObjectId=>`frost:${k}`;
const R=(gold=0,xp=0,crystals=0,souls=0):FrostReward=>({gold,xp,crystals,souls});
export const FROST_STORY=[
 {ru:'Снег над дозором',en:'Snow over the watch',descRu:'Поговори с Хранителем перевалов в Снежном дозоре.',descEn:'Speak to the Pass keeper at Snow Watch.',dialogRu:'Экспедиция пропала. Проверь лагерь в долине и найди её провизию.',dialogEn:'The expedition is missing. Inspect the valley camp and recover its supplies.',reward:R()},
 {ru:'Забытый лагерь',en:'Abandoned camp',descRu:'Осмотри лагерь в долине, найди провизию экспедиции и вернись за пропуском на нижний перевал.',descEn:'Inspect the valley camp, recover expedition supplies and return for lower pass access.',dialogRu:'Провизия найдена. Теперь можно идти на нижний перевал. Найди след проводника.',dialogEn:'The supplies are found. The lower pass is open; find the guide’s trail.',reward:R(75,65)},
 {ru:'След проводника',en:'The guide’s trail',descRu:'Осмотри средний перевал, спаси пропавшего проводника и доложи Хранителю для допуска на высокий перевал.',descEn:'Survey the middle pass, rescue the lost guide and report for high pass access.',dialogRu:'Проводник спасён. Высокий перевал открыт. Печать вершины укажет путь к дракону.',dialogEn:'The guide is safe. High pass access granted. The summit seal reveals the way to the dragon.',reward:R(100,85,6)},
 {ru:'Печать вершины',en:'Summit seal',descRu:'Найди Печать вершины, осмотри высокий перевал, победи Стража вершины и доложи Хранителю.',descEn:'Recover the summit seal, survey the high pass, defeat the Summit guardian and report.',dialogRu:'Страж повержен. Открой Врата дракона и уходи с отмеченных зон его ледяных атак.',dialogEn:'The guardian is defeated. Open the Dragon gate and evade its marked icy attacks.',reward:R(125,110,7)},
 {ru:'Ледяной дракон',en:'Ice Dragon',descRu:'Открой Врата дракона, победи Ледяного дракона и доложи Хранителю, чтобы открыть четвёртый слот оружия.',descEn:'Open the Dragon gate, defeat the Ice Dragon and report to unlock weapon slot four.',dialogRu:'Перевалы свободны. Теперь можно одновременно экипировать четыре оружия.',dialogEn:'The passes are free. Four weapons can now be equipped together.',reward:R(170,180,10,7)},
] as const;
const claimAt:Record<string,number>={valleyCamp:1,supplyToken:1,frozenCache:1,mountainScout:2,climber:2,secretGate:2,secretChest:2,iceSeal:3,summitKeeper:3,bossGate:4};
const missionIds=new Set([...Object.keys(claimAt),'keeper'].map(id));
export const flFrostIsMissionId=(key:FrostMountainsObjectId)=>missionIds.has(key);
const has=(s:FrostMissionState,k:string)=>s.claimed.includes(id(k));
const uniqueKilled=(s:FrostMissionState,k:string,species:FrostMountainsSpecies)=>s.kills[species]===1&&s.mobs.some(m=>m.id===id(k)&&m.hp===0);
const cavernKilled=(s:FrostMissionState)=>uniqueKilled(s,'cavernWarden','cavernWarden');
const guardianKilled=(s:FrostMissionState)=>uniqueKilled(s,'guardian','summitGuardian');
const dragonKilled=(s:FrostMissionState)=>uniqueKilled(s,'frostDragon','frostDragon');
/** Permits derive from completed keeper turn-ins, not mutable duplicate gate flags. */
export function flFrostMissionGates(s:FrostMissionState):ReadonlySet<FrostMountainsGate>{
 const gates=new Set<FrostMountainsGate>();if(s.stage>=2)gates.add('lowerPermit');if(s.stage>=3)gates.add('highPermit');
 if(has(s,'secretGate'))gates.add('secret');if(has(s,'bossGate'))gates.add('boss');return gates;
}
export function flFrostMissionReady(s:FrostMissionState,stage=s.stage){switch(stage){
 case 0:return true;
 case 1:return has(s,'valleyCamp')&&has(s,'supplyToken');
 case 2:return has(s,'mountainScout')&&has(s,'climber');
 case 3:return has(s,'iceSeal')&&has(s,'summitKeeper')&&guardianKilled(s);
 case 4:return has(s,'bossGate')&&dragonKilled(s);
 default:return false;
}}
export type FrostMissionGoal={kind:'object'|'site'|'mob';id:FrostMountainsObjectId};
const goal=(kind:FrostMissionGoal['kind'],k:string):FrostMissionGoal=>({kind,id:id(k)});
export function flFrostMissionGoal(s:FrostMissionState):FrostMissionGoal|null{
 if(s.stage===5)return null;if(flFrostMissionReady(s))return goal('object','keeper');
 switch(s.stage){
 case 1:return !has(s,'valleyCamp')?goal('site','valleyCamp'):goal('object','supplyToken');
 case 2:return !has(s,'mountainScout')?goal('site','mountainScout'):goal('object','climber');
 case 3:return !has(s,'iceSeal')?goal('object','iceSeal'):!has(s,'summitKeeper')?goal('site','summitKeeper'):goal('mob','guardian');
 case 4:return has(s,'bossGate')?goal('mob','frostDragon'):goal('object','bossGate');
 default:return null;
 }
}
/** Optional surface cache and ice cavern never gate the climb or slot reward. */
export function flFrostOptionalGoal(s:FrostMissionState,kind:'cache'|'cavern'):FrostMissionGoal|null{
 if(kind==='cache')return s.stage>=1&&!has(s,'frozenCache')?goal('object','frozenCache'):null;
 if(s.stage<2||has(s,'secretChest'))return null;
 return !has(s,'secretGate')?goal('object','secretGate'):!cavernKilled(s)?goal('mob','cavernWarden'):goal('object','secretChest');
}
export function flFrostMissionMobAllowed(s:FrostMissionState,key:FrostMountainsObjectId){
 if(key===id('cavernWarden'))return s.stage>=2&&has(s,'secretGate');
 if(key===id('guardian'))return s.stage>=3&&has(s,'iceSeal')&&has(s,'summitKeeper');
 if(key===id('frostDragon'))return s.stage>=4&&has(s,'bossGate');
 return true;
}
export type FrostAction={claim?:FrostMountainsObjectId;nextStage?:FrostMissionStage;reward:FrostReward;slotMilestone?:4};
export function flFrostMissionPlan(s:FrostMissionState,key:FrostMountainsObjectId):FrostAction|null{
 const gates=flFrostMissionGates(s);
 if(!flFrostIsMissionId(key)||!FROST_MOUNTAINS_MAP.walkable(s.hero,gates))return null;
 const o=FROST_MOUNTAINS_MAP.objects.find(o=>o.id===key)??FROST_MOUNTAINS_MAP.sites.find(o=>o.id===key);
 if(!o||o.gate&&!gates.has(o.gate)||flGridDistance(o.p,s.hero)>1)return null;
 if(key===id('keeper')){
  if(!Number.isInteger(s.stage)||s.stage<0||s.stage>=5||!flFrostMissionReady(s))return null;
  return {nextStage:(s.stage+1) as FrostMissionStage,reward:{...FROST_STORY[s.stage].reward},...(s.stage===4?{slotMilestone:4 as const}:{})};
 }
 if(s.claimed.includes(key))return null;
 const main=flFrostMissionGoal(s),cache=flFrostOptionalGoal(s,'cache'),cavern=flFrostOptionalGoal(s,'cavern');
 if(![main,cache,cavern].some(g=>g?.id===key&&g.kind!=='mob'))return null;
 return {claim:key,reward:key===id('frozenCache')?R(55,0,3):key===id('secretChest')?R(100,0,5):R()};
}
/** Ordinary actions only. Final keeper must validate and atomically grant actual shared slot 4 via world adapter. */
export function flFrostApplyMission(s:FrostMissionState,h:FrostReward,key:FrostMountainsObjectId){
 const a=flFrostMissionPlan(s,key);if(!a||a.slotMilestone)return false;
 if(a.claim)s.claimed.push(a.claim);if(a.nextStage!==undefined)s.stage=a.nextStage;
 for(const k of Object.keys(a.reward) as (keyof FrostReward)[])h[k]+=a.reward[k];return true;
}
/** Call after canonical region reader validates map/claims, mob HP and counters. */
export function flFrostMissionValid(s:FrostMissionState){
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>5||new Set(s.claimed).size!==s.claimed.length)return false;
 for(const [key,stage] of Object.entries(claimAt))if(has(s,key)&&s.stage<stage)return false;
 if(has(s,'supplyToken')&&!has(s,'valleyCamp')||has(s,'climber')&&!has(s,'mountainScout')||has(s,'summitKeeper')&&!has(s,'iceSeal')||has(s,'bossGate')&&!flFrostMissionReady(s,3)||has(s,'secretChest')&&(!has(s,'secretGate')||!cavernKilled(s)))return false;
 for(const [key,species] of [['cavernWarden','cavernWarden'],['guardian','summitGuardian'],['frostDragon','frostDragon']] as const){
  const mob=s.mobs.find(m=>m.id===id(key)),k=s.kills[species];
  if(!mob||!(k===0||k===1)||((mob.hp===0)!==(k===1))||k===1&&!flFrostMissionMobAllowed(s,id(key)))return false;
 }
 for(let i=0;i<s.stage;i++)if(!flFrostMissionReady(s,i))return false;
 return true;
}
export function flFrostMissionPreserved(a:FrostMissionState,b:FrostMissionState){return b.stage>=a.stage&&a.claimed.every(k=>b.claimed.includes(k))&&(['cavernWarden','summitGuardian','frostDragon'] as const).every(k=>(b.kills[k]??0)>=(a.kills[k]??0));}
