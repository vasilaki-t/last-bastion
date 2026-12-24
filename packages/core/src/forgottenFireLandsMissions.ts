import {FIRE_LANDS_MAP,type FireLandsObjectId,type FireLandsSpecies,type FireLandsGate} from './forgottenFireLandsMap';
import {flGridDistance,flGridPath} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type FireMissionStage=0|1|2|3|4|5;
export type FireMissionState={hero:FlPoint;stage:number;claimed:FireLandsObjectId[];kills:Partial<Record<FireLandsSpecies,number>>;mobs:readonly {id:FireLandsObjectId;hp:number}[]};
type FireReward={gold:number;xp:number;crystals:number;souls:number};
const id=(k:string):FireLandsObjectId=>`fire:${k}`;
const R=(gold=0,xp=0,crystals=0,souls=0):FireReward=>({gold,xp,crystals,souls});
export const FIRE_STORY=[
 {ru:'Пепельный дозор',en:'Ash watch',descRu:'Поговори с Хранителем горна.',descEn:'Speak to the Forge keeper.',dialogRu:'Кузнец не вернулся. Осмотри лагерь и найди его на западе.',dialogEn:'The smith never returned. Inspect the camp and find him in the west.',reward:R()},
 {ru:'Пропавший кузнец',en:'The missing smith',descRu:'Осмотри Пепельный лагерь, спаси пропавшего кузнеца и вернись к Хранителю.',descEn:'Inspect Ash camp, rescue the missing smith and report back.',dialogRu:'Кузнец спасён. Переправься через лаву и найди три искры древней кузни.',dialogEn:'The smith is safe. Cross the lava and recover three ancient forge sparks.',reward:R(95,85)},
 {ru:'Три искры',en:'Three sparks',descRu:'Осмотри Лавовую переправу и собери три разные искры в любом порядке.',descEn:'Survey the Magma crossing and recover three distinct sparks in any order.',dialogRu:'Искры собраны. Найди печать древней кузни, осмотри цитадель и победи её стража.',dialogEn:'The sparks are recovered. Find the forge seal, survey the citadel and defeat its guardian.',reward:R(135,110,8)},
 {ru:'Печать древней кузни',en:'Ancient forge seal',descRu:'Осмотри древнюю кузню, возьми печать, разведай цитадель и победи Стража горна.',descEn:'Survey the ancient forge, recover its seal, scout the citadel and defeat the Forge guardian.',dialogRu:'Страж повержен. Открой врата демона и уходи с отмеченных зон огня.',dialogEn:'The guardian is defeated. Open the Demon gate and evade marked fire attacks.',reward:R(165,145,10)},
 {ru:'Повелитель демонов',en:'Demon Lord',descRu:'Победи Повелителя демонов и доложи Хранителю. Награда — легендарное снаряжение, четыре слота оружия сохраняются.',descEn:'Defeat the Demon Lord and report to receive legendary equipment. Four weapon slots remain.',dialogRu:'Горн свободен. Легендарная награда твоя; число оружейных слотов не изменилось.',dialogEn:'The forge is free. The legendary reward is yours; weapon slot count is unchanged.',reward:R(220,230,14,9)},
] as const;
const claimAt:Record<string,number>={ashCamp:1,lostSmith:1,magmaCrossing:2,ember1:2,ember2:2,ember3:2,vaultRuins:2,secretGate:2,secretChest:2,infernalForge:3,forgeSeal:3,summitGate:3,bossGate:4};
const missionIds=new Set([...Object.keys(claimAt),'keeper'].map(id));
export const flFireIsMissionId=(key:FireLandsObjectId)=>missionIds.has(key);
const has=(s:FireMissionState,k:string)=>s.claimed.includes(id(k));
const uniqueKilled=(s:FireMissionState,k:string,species:FireLandsSpecies)=>s.kills[species]===1&&s.mobs.some(m=>m.id===id(k)&&m.hp===0);
const wardenKilled=(s:FireMissionState)=>uniqueKilled(s,'cinderWarden','cinderWarden');
const guardianKilled=(s:FireMissionState)=>uniqueKilled(s,'guardian','forgeGuardian');
const demonKilled=(s:FireMissionState)=>uniqueKilled(s,'demonLord','demonLord');
const embers=['ember1','ember2','ember3'] as const;
export function flFireMissionGates(s:FireMissionState):ReadonlySet<FireLandsGate>{
 const gates=new Set<FireLandsGate>();if(has(s,'secretGate'))gates.add('vault');if(has(s,'bossGate'))gates.add('demon');return gates;
}
export function flFireMissionReady(s:FireMissionState,stage=s.stage){switch(stage){
 case 0:return true;
 case 1:return has(s,'ashCamp')&&has(s,'lostSmith');
 case 2:return has(s,'magmaCrossing')&&embers.every(k=>has(s,k));
 case 3:return has(s,'infernalForge')&&has(s,'forgeSeal')&&has(s,'summitGate')&&guardianKilled(s);
 case 4:return has(s,'bossGate')&&demonKilled(s);
 default:return false;
}}
export type FireMissionGoal={kind:'object'|'site'|'mob';id:FireLandsObjectId};
const goal=(kind:FireMissionGoal['kind'],k:string):FireMissionGoal=>({kind,id:id(k)});
function nearestEmber(s:FireMissionState){
 const gates=flFireMissionGates(s),walk=(p:FlPoint)=>FIRE_LANDS_MAP.walkable(p,gates);
 return embers.filter(k=>!has(s,k)).map(k=>{const o=FIRE_LANDS_MAP.objects.find(o=>o.id===id(k))!;const path=flGridPath({width:FIRE_LANDS_MAP.width,height:FIRE_LANDS_MAP.height,walkable:walk},s.hero,o.p,1);return {k,dist:flGridDistance(s.hero,o.p)<=1?0:path.length||Infinity};}).sort((a,b)=>a.dist-b.dist)[0]?.k;
}
export function flFireMissionGoal(s:FireMissionState):FireMissionGoal|null{
 if(s.stage===5)return null;if(flFireMissionReady(s))return goal('object','keeper');
 switch(s.stage){
 case 1:return !has(s,'ashCamp')?goal('site','ashCamp'):goal('object','lostSmith');
 case 2:return !has(s,'magmaCrossing')?goal('site','magmaCrossing'):goal('object',nearestEmber(s)!);
 case 3:return !has(s,'infernalForge')?goal('site','infernalForge'):!has(s,'forgeSeal')?goal('object','forgeSeal'):!has(s,'summitGate')?goal('site','summitGate'):goal('mob','guardian');
 case 4:return has(s,'bossGate')?goal('mob','demonLord'):goal('object','bossGate');
 default:return null;
 }
}
/** Optional vault never gates the main route, equipment or later travel. */
export function flFireOptionalGoal(s:FireMissionState):FireMissionGoal|null{
 if(s.stage<2||has(s,'secretChest'))return null;
 return !has(s,'vaultRuins')?goal('site','vaultRuins'):!has(s,'secretGate')?goal('object','secretGate'):!wardenKilled(s)?goal('mob','cinderWarden'):goal('object','secretChest');
}
export function flFireMissionMobAllowed(s:FireMissionState,key:FireLandsObjectId){
 if(key===id('cinderWarden'))return s.stage>=2&&has(s,'secretGate');
 if(key===id('guardian'))return s.stage>=3&&has(s,'infernalForge')&&has(s,'forgeSeal')&&has(s,'summitGate');
 if(key===id('demonLord'))return s.stage>=4&&has(s,'bossGate');
 return true;
}
export type FireAction={claim?:FireLandsObjectId;nextStage?:FireMissionStage;reward:FireReward;legendaryMilestone?:true};
export function flFireMissionPlan(s:FireMissionState,key:FireLandsObjectId):FireAction|null{
 const gates=flFireMissionGates(s);
 if(!flFireIsMissionId(key)||!FIRE_LANDS_MAP.walkable(s.hero,gates))return null;
 const o=FIRE_LANDS_MAP.objects.find(o=>o.id===key)??FIRE_LANDS_MAP.sites.find(o=>o.id===key);
 if(!o||o.gate&&!gates.has(o.gate)||flGridDistance(o.p,s.hero)>1)return null;
 if(key===id('keeper')){
  if(!Number.isInteger(s.stage)||s.stage<0||s.stage>=5||!flFireMissionReady(s))return null;
  return {nextStage:(s.stage+1) as FireMissionStage,reward:{...FIRE_STORY[s.stage].reward},...(s.stage===4?{legendaryMilestone:true as const}:{})};
 }
 if(s.claimed.includes(key))return null;
 const main=flFireMissionGoal(s),optional=flFireOptionalGoal(s),validEmber=s.stage===2&&has(s,'magmaCrossing')&&embers.some(k=>id(k)===key);
 if(!validEmber&&![main,optional].some(g=>g?.id===key&&g.kind!=='mob'))return null;
 return {claim:key,reward:key===id('secretChest')?R(125,0,6):R()};
}
/** Final keeper is deferred to atomic world milestone; no ordinary action can grant legendary or slot 5. */
export function flFireApplyMission(s:FireMissionState,h:FireReward,key:FireLandsObjectId){
 const a=flFireMissionPlan(s,key);if(!a||a.legendaryMilestone)return false;
 if(a.claim)s.claimed.push(a.claim);if(a.nextStage!==undefined)s.stage=a.nextStage;
 for(const k of Object.keys(a.reward) as (keyof FireReward)[])h[k]+=a.reward[k];return true;
}
export function flFireMissionValid(s:FireMissionState){
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>5||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>k!==id('portal')&&(!k.startsWith('fire:')||!Object.prototype.hasOwnProperty.call(claimAt,k.slice(5)))))return false;
 for(const [key,stage] of Object.entries(claimAt))if(has(s,key)&&s.stage<stage)return false;
 if(has(s,'lostSmith')&&!has(s,'ashCamp')||embers.some(k=>has(s,k))&&!has(s,'magmaCrossing')||has(s,'forgeSeal')&&!has(s,'infernalForge')||has(s,'summitGate')&&!has(s,'forgeSeal')||has(s,'bossGate')&&!flFireMissionReady(s,3)||has(s,'secretGate')&&!has(s,'vaultRuins')||has(s,'secretChest')&&(!has(s,'secretGate')||!wardenKilled(s)))return false;
 for(const [key,species] of [['cinderWarden','cinderWarden'],['guardian','forgeGuardian'],['demonLord','demonLord']] as const){
  const mob=s.mobs.find(m=>m.id===id(key)),k=s.kills[species];
  if(!mob||!(k===0||k===1)||((mob.hp===0)!==(k===1))||k===1&&!flFireMissionMobAllowed(s,id(key)))return false;
 }
 for(let i=0;i<s.stage;i++)if(!flFireMissionReady(s,i))return false;
 return true;
}
export function flFireMissionPreserved(a:FireMissionState,b:FireMissionState){return b.stage>=a.stage&&a.claimed.every(k=>b.claimed.includes(k))&&(['cinderWarden','forgeGuardian','demonLord'] as const).every(k=>(b.kills[k]??0)>=(a.kills[k]??0));}
