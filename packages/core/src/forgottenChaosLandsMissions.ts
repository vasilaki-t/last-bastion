import {CHAOS_LANDS_MAP,type ChaosLandsObjectId,type ChaosLandsSpecies,type ChaosLandsGate} from './forgottenChaosLandsMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type ChaosMissionStage=0|1|2|3|4|5;
export type ChaosMissionState={hero:FlPoint;stage:number;claimed:ChaosLandsObjectId[];kills:Partial<Record<ChaosLandsSpecies,number>>;mobs:readonly {id:ChaosLandsObjectId;hp:number}[]};
type ChaosReward={gold:number;xp:number;crystals:number;souls:number};
const id=(k:string):ChaosLandsObjectId=>`chaos:${k}`;
const R=(gold=0,xp=0,crystals=0,souls=0):ChaosReward=>({gold,xp,crystals,souls});
export const CHAOS_STORY=[
 {ru:'Последний рубеж',en:'Last refuge',descRu:'Поговори с Хранителем мироздания.',descEn:'Speak to the Reality keeper.',dialogRu:'Архивариус исчез. Найди лагерь на осколке и спаси его.',dialogEn:'The archivist vanished. Find the Shard camp and rescue him.',reward:R()},
 {ru:'Спасение архивариуса',en:'Rescue the archivist',descRu:'Осмотри лагерь, спаси архивариуса и доложи Хранителю.',descEn:'Survey the camp, rescue the archivist and report back.',dialogRu:'Три якоря удерживают мир. Исследуй память, время и материю.',dialogEn:'Three anchors hold the world together. Explore memory, time and matter.',reward:R(120,100)},
 {ru:'Три якоря',en:'Three anchors',descRu:'Осмотри руины памяти, шпиль времени и разлом материи. Восстанови каждый якорь.',descEn:'Survey the Memory ruins, Time spire and Matter fracture. Restore each anchor.',dialogRu:'Якоря восстановлены. Найди последнюю печать порядка и разведай святилище.',dialogEn:'The anchors are restored. Find the last seal of order and scout the sanctum.',reward:R(170,150,10)},
 {ru:'Последняя печать',en:'The last seal',descRu:'Найди печать порядка, осмотри святилище Хаоса и победи стража.',descEn:'Recover the seal of order, scout the Chaos sanctum and defeat the guardian.',dialogRu:'Врата Бога Хаоса готовы открыться. Следи за отмеченными зонами атак.',dialogEn:'The Chaos God gate can now open. Watch marked attack areas.',reward:R(210,190,14)},
 {ru:'Бог Хаоса',en:'Chaos God',descRu:'Победи Бога Хаоса и доложи Хранителю. Откроются пятый слот и возможность перерождения по твоему выбору.',descEn:'Defeat the Chaos God and report. Unlock weapon slot five and optional rebirth.',dialogRu:'Мир спасён. Пятое оружие доступно. Ты сам решаешь, когда начать новое прохождение.',dialogEn:'The world is saved. A fifth weapon is available. You decide when to begin a new journey.',reward:R(300,320,20,12)},
] as const;
const claimAt:Record<string,number>={shatteredCamp:1,lostArchivist:1,memoryRuins:2,riftAnchor1:2,timeSpire:2,riftAnchor2:2,matterFracture:2,riftAnchor3:2,riftRuins:2,secretGate:2,secretChest:2,chaosRelic:3,chaosSanctum:3,bossGate:4};
const missionIds=new Set([...Object.keys(claimAt),'keeper'].map(id));
export const flChaosIsMissionId=(key:ChaosLandsObjectId)=>missionIds.has(key);
const has=(s:ChaosMissionState,k:string)=>s.claimed.includes(id(k));
const uniqueKilled=(s:ChaosMissionState,k:string,species:ChaosLandsSpecies)=>s.kills[species]===1&&s.mobs.some(m=>m.id===id(k)&&m.hp===0);
const wardenKilled=(s:ChaosMissionState)=>uniqueKilled(s,'riftWarden','riftWarden');
const guardianKilled=(s:ChaosMissionState)=>uniqueKilled(s,'guardian','chaosGuardian');
const godKilled=(s:ChaosMissionState)=>uniqueKilled(s,'chaosGod','chaosGod');
const anchors=['memoryRuins','riftAnchor1','timeSpire','riftAnchor2','matterFracture','riftAnchor3'] as const;
export function flChaosMissionGates(s:ChaosMissionState):ReadonlySet<ChaosLandsGate>{
 const gates=new Set<ChaosLandsGate>();if(has(s,'secretGate'))gates.add('rift');if(has(s,'bossGate'))gates.add('god');return gates;
}
export function flChaosMissionReady(s:ChaosMissionState,stage=s.stage){switch(stage){
 case 0:return true;
 case 1:return has(s,'shatteredCamp')&&has(s,'lostArchivist');
 case 2:return anchors.every(k=>has(s,k));
 case 3:return has(s,'chaosRelic')&&has(s,'chaosSanctum')&&guardianKilled(s);
 case 4:return has(s,'bossGate')&&godKilled(s);
 default:return false;
}}
export type ChaosMissionGoal={kind:'object'|'site'|'mob';id:ChaosLandsObjectId};
const goal=(kind:ChaosMissionGoal['kind'],k:string):ChaosMissionGoal=>({kind,id:id(k)});
export function flChaosMissionGoal(s:ChaosMissionState):ChaosMissionGoal|null{
 if(s.stage===5)return null;if(flChaosMissionReady(s))return goal('object','keeper');
 switch(s.stage){
 case 1:return !has(s,'shatteredCamp')?goal('site','shatteredCamp'):goal('object','lostArchivist');
 case 2:{const k=anchors.find(k=>!has(s,k))!;return goal(k.startsWith('riftAnchor')?'object':'site',k);}
 case 3:return !has(s,'chaosRelic')?goal('object','chaosRelic'):!has(s,'chaosSanctum')?goal('site','chaosSanctum'):goal('mob','guardian');
 case 4:return has(s,'bossGate')?goal('mob','chaosGod'):goal('object','bossGate');
 default:return null;
 }
}
/** Optional rift shrine never gates the main route or rebirth eligibility. */
export function flChaosOptionalGoal(s:ChaosMissionState):ChaosMissionGoal|null{
 if(s.stage<2||has(s,'secretChest'))return null;
 return !has(s,'riftRuins')?goal('site','riftRuins'):!has(s,'secretGate')?goal('object','secretGate'):!wardenKilled(s)?goal('mob','riftWarden'):goal('object','secretChest');
}
export function flChaosMissionMobAllowed(s:ChaosMissionState,key:ChaosLandsObjectId){
 if(key===id('riftWarden'))return s.stage>=2&&has(s,'secretGate');
 if(key===id('guardian'))return s.stage>=3&&has(s,'chaosRelic')&&has(s,'chaosSanctum');
 if(key===id('chaosGod'))return s.stage>=4&&has(s,'bossGate');
 return true;
}
export type ChaosAction={claim?:ChaosLandsObjectId;nextStage?:ChaosMissionStage;reward:ChaosReward;slotMilestone?:5;rebirthMilestone?:true};
export function flChaosMissionPlan(s:ChaosMissionState,key:ChaosLandsObjectId):ChaosAction|null{
 const gates=flChaosMissionGates(s);
 if(!flChaosIsMissionId(key)||!CHAOS_LANDS_MAP.walkable(s.hero,gates))return null;
 const o=CHAOS_LANDS_MAP.objects.find(o=>o.id===key)??CHAOS_LANDS_MAP.sites.find(o=>o.id===key);
 if(!o||o.gate&&!gates.has(o.gate)||flGridDistance(o.p,s.hero)>1)return null;
 if(key===id('keeper')){
  if(!Number.isInteger(s.stage)||s.stage<0||s.stage>=5||!flChaosMissionReady(s))return null;
  return {nextStage:(s.stage+1) as ChaosMissionStage,reward:{...CHAOS_STORY[s.stage].reward},...(s.stage===4?{slotMilestone:5 as const,rebirthMilestone:true as const}:{})};
 }
 if(s.claimed.includes(key))return null;
 const main=flChaosMissionGoal(s),optional=flChaosOptionalGoal(s);
 if(![main,optional].some(g=>g?.id===key&&g.kind!=='mob'))return null;
 return {claim:key,reward:key===id('secretChest')?R(160,0,8):R()};
}
/** Final keeper is deferred to atomic world milestone; no ordinary action can grant slot 5 or trigger rebirth. */
export function flChaosApplyMission(s:ChaosMissionState,h:ChaosReward,key:ChaosLandsObjectId){
 const a=flChaosMissionPlan(s,key);if(!a||a.slotMilestone||a.rebirthMilestone)return false;
 if(a.claim)s.claimed.push(a.claim);if(a.nextStage!==undefined)s.stage=a.nextStage;
 for(const k of Object.keys(a.reward) as (keyof ChaosReward)[])h[k]+=a.reward[k];return true;
}
export function flChaosMissionValid(s:ChaosMissionState){
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>5||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>k!==id('portal')&&(!k.startsWith('chaos:')||!Object.prototype.hasOwnProperty.call(claimAt,k.slice(6)))))return false;
 for(const [key,stage] of Object.entries(claimAt))if(has(s,key)&&s.stage<stage)return false;
 if(has(s,'lostArchivist')&&!has(s,'shatteredCamp')||anchors.some((k,i)=>has(s,k)&&anchors.slice(0,i).some(prev=>!has(s,prev)))||has(s,'chaosSanctum')&&!has(s,'chaosRelic')||has(s,'bossGate')&&!flChaosMissionReady(s,3)||has(s,'secretGate')&&!has(s,'riftRuins')||has(s,'secretChest')&&(!has(s,'secretGate')||!wardenKilled(s)))return false;
 for(const [key,species] of [['riftWarden','riftWarden'],['guardian','chaosGuardian'],['chaosGod','chaosGod']] as const){
  const mob=s.mobs.find(m=>m.id===id(key)),k=s.kills[species];
  if(!mob||!(k===0||k===1)||((mob.hp===0)!==(k===1))||k===1&&!flChaosMissionMobAllowed(s,id(key)))return false;
 }
 for(let i=0;i<s.stage;i++)if(!flChaosMissionReady(s,i))return false;
 return true;
}
export function flChaosMissionPreserved(a:ChaosMissionState,b:ChaosMissionState){return b.stage>=a.stage&&a.claimed.every(k=>b.claimed.includes(k))&&(['riftWarden','chaosGuardian','chaosGod'] as const).every(k=>(b.kills[k]??0)>=(a.kills[k]??0));}
