import {DEAD_FOREST_MAP,type DeadForestObjectId,type DeadForestSpecies,type DeadForestGate} from './forgottenDeadForestMap';
import type {FlPoint} from './forgottenLands';
export type DfMissionStage=0|1|2|3|4|5;
export type DfMissionState={hero:FlPoint;stage:number;claimed:DeadForestObjectId[];kills:Partial<Record<DeadForestSpecies,number>>;mobs:readonly {id:DeadForestObjectId;hp:number}[]};
type DfReward={gold:number;xp:number;crystals:number;souls:number};
const id=(k:string):DeadForestObjectId=>`deadforest:${k}`;
const R=(gold=0,xp=0,crystals=0,souls=0):DfReward=>({gold,xp,crystals,souls});
export const DF_STORY=[
 {ru:'Чужой лес',en:'Unfamiliar forest',descRu:'Поговори с Хранителем лесного дозора.',descEn:'Speak to the Keeper at Forest Watch.',reward:R()},
 {ru:'Свет сторожки',en:'Light at the camp',descRu:'Осмотри лагерь, спаси лесоруба и доложи Хранителю.',descEn:'Search the camp, rescue the woodcutter and report to the Keeper.',reward:R(40,35)},
 {ru:'Пепел древних',en:'Ash of the ancients',descRu:'Осмотри Пепельное святилище, открой склеп, победи его Стража и вернись с находкой.',descEn:'Inspect the Ash shrine, enter the crypt, defeat its Warden and bring the find back.',reward:R(50,50,4)},
 {ru:'Сломанный корень',en:'Broken root',descRu:'Осмотри Руины рощи, найди Сердце рощи, победи Стража рощи и доложи Хранителю.',descEn:'Inspect the Grove ruins, recover the Grove heart, defeat the Grove Guardian and report.',reward:R(65,65,4)},
 {ru:'Сердце Энта',en:'Heart of the Ent',descRu:'Открой Врата энта, победи Древнего Энта и вернись к Хранителю, чтобы открыть питомца.',descEn:'Open the Ent gate, defeat the Ancient Ent and return to the Keeper to unlock a pet.',reward:R(95,90,6,4)},
] as const;
const claimAt:Record<string,number>={camp:1,rescue:1,shrine:2,cryptGate:2,secretChest:2,ruin:3,relic:3,bossGate:4};
const missionIds=new Set([...Object.keys(claimAt),'keeper'].map(id));
export const flDfIsMissionId=(key:DeadForestObjectId)=>missionIds.has(key);
const has=(s:DfMissionState,k:string)=>s.claimed.includes(id(k));
const uniqueKilled=(s:DfMissionState,k:string,species:DeadForestSpecies)=>s.kills[species]===1&&s.mobs.some(m=>m.id===id(k)&&m.hp===0);
const cryptKilled=(s:DfMissionState)=>uniqueKilled(s,'cryptWarden','cryptWarden');
const guardianKilled=(s:DfMissionState)=>uniqueKilled(s,'guardian','groveGuardian');
const entKilled=(s:DfMissionState)=>uniqueKilled(s,'ent','ancientEnt');
export const flDfMissionGates=(s:DfMissionState)=>new Set<DeadForestGate>([...(has(s,'cryptGate')?['crypt' as const]:[]),...(has(s,'bossGate')?['ent' as const]:[])]);
export function flDfMissionReady(s:DfMissionState,stage=s.stage){switch(stage){case 0:return true;case 1:return has(s,'camp')&&has(s,'rescue');case 2:return has(s,'shrine')&&has(s,'cryptGate')&&cryptKilled(s)&&has(s,'secretChest');case 3:return has(s,'ruin')&&has(s,'relic')&&guardianKilled(s);case 4:return has(s,'bossGate')&&entKilled(s);default:return false;}}
export type DfMissionGoal={kind:'object'|'site'|'mob';id:DeadForestObjectId};
const goal=(kind:DfMissionGoal['kind'],k:string):DfMissionGoal=>({kind,id:id(k)});
export function flDfMissionGoal(s:DfMissionState):DfMissionGoal|null{
 if(s.stage===5)return null;if(flDfMissionReady(s))return goal('object','keeper');
 switch(s.stage){case 1:return goal('object',has(s,'camp')?'rescue':'camp');
 case 2:return !has(s,'shrine')?goal('site','shrine'):!has(s,'cryptGate')?goal('object','cryptGate'):!cryptKilled(s)?goal('mob','cryptWarden'):goal('object','secretChest');
 case 3:return !has(s,'ruin')?goal('site','ruin'):!has(s,'relic')?goal('object','relic'):goal('mob','guardian');
 case 4:return has(s,'bossGate')?goal('mob','ent'):goal('object','bossGate');default:return null;}
}
export function flDfMissionMobAllowed(s:DfMissionState,key:DeadForestObjectId){
 if(key===id('cryptWarden'))return s.stage>=2&&has(s,'cryptGate');
 if(key===id('guardian'))return s.stage>=3&&has(s,'ruin')&&has(s,'relic');
 if(key===id('ent'))return s.stage>=4&&has(s,'bossGate');
 return true;
}
type DfAction={claim?:DeadForestObjectId;nextStage?:DfMissionStage;reward:DfReward;petMilestone?:true};
export function flDfMissionPlan(s:DfMissionState,key:DeadForestObjectId):DfAction|null{
 if(!flDfIsMissionId(key)||!DEAD_FOREST_MAP.walkable(s.hero,flDfMissionGates(s)))return null;
 const o=DEAD_FOREST_MAP.objects.find(o=>o.id===key)??DEAD_FOREST_MAP.sites.find(o=>o.id===key);
 if(!o||Math.abs(o.p.x-s.hero.x)+Math.abs(o.p.y-s.hero.y)>1)return null;
 if(key===id('keeper')){if(s.stage<0||s.stage>=5||!flDfMissionReady(s))return null;return {nextStage:(s.stage+1) as DfMissionStage,reward:{...DF_STORY[s.stage].reward},...(s.stage===4?{petMilestone:true as const}:{})};}
 const g=flDfMissionGoal(s);if(!g||g.id!==key||g.kind==='mob'||s.claimed.includes(key))return null;
 return {claim:key,reward:key===id('camp')?R(20):key===id('secretChest')?R(45,0,2):R()};
}
/** Stage 5 must use a separate validated atomic pet transaction. */
export function flDfApplyMission(s:DfMissionState,h:DfReward,key:DeadForestObjectId){const a=flDfMissionPlan(s,key);if(!a||a.petMilestone)return false;if(a.claim)s.claimed.push(a.claim);if(a.nextStage!==undefined)s.stage=a.nextStage;for(const k of Object.keys(a.reward) as (keyof DfReward)[])h[k]+=a.reward[k];return true;}
export function flDfMissionValid(s:DfMissionState){
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>5||new Set(s.claimed).size!==s.claimed.length)return false;
 for(const [key,stage] of Object.entries(claimAt))if(has(s,key)&&s.stage<stage)return false;
 if(has(s,'rescue')&&!has(s,'camp')||has(s,'cryptGate')&&!has(s,'shrine')||has(s,'secretChest')&&(!has(s,'cryptGate')||!cryptKilled(s))||has(s,'relic')&&!has(s,'ruin')||has(s,'bossGate')&&!flDfMissionReady(s,3))return false;
 for(const [key,species] of [['cryptWarden','cryptWarden'],['guardian','groveGuardian'],['ent','ancientEnt']] as const){const mob=s.mobs.find(m=>m.id===id(key)),k=s.kills[species];if(!mob||!(k===0||k===1)||((mob.hp===0)!==(k===1))||k===1&&!flDfMissionMobAllowed(s,id(key)))return false;}
 for(let i=0;i<s.stage;i++)if(!flDfMissionReady(s,i))return false;
 return true;
}
export function flDfMissionPreserved(a:DfMissionState,b:DfMissionState){return b.stage>=a.stage&&a.claimed.every(k=>b.claimed.includes(k))&&(['cryptWarden','groveGuardian','ancientEnt'] as const).every(k=>(b.kills[k]??0)>=(a.kills[k]??0));}

/** Bilingual display-only checklist; derived from the actual serialized goals. */
export function flDfMissionObjectives(s:DfMissionState,stage=s.stage){
 const a=(ru:string,en:string,done:boolean)=>({ru,en,done});
 switch(stage){
  case 0:return [a('Поговорить с Хранителем','Speak to the Keeper',s.stage>0)];
  case 1:return [a('Осмотреть лагерь','Search the camp',has(s,'camp')),a('Спасти лесоруба','Rescue the woodcutter',has(s,'rescue')),a('Доложить Хранителю','Report to Keeper',s.stage>1)];
  case 2:return [a('Осмотреть святилище','Inspect Ash shrine',has(s,'shrine')),a('Открыть склеп','Open crypt',has(s,'cryptGate')),a('Победить Стража склепа','Defeat Crypt Warden',cryptKilled(s)),a('Взять тайник','Retrieve cache',has(s,'secretChest')),a('Доложить Хранителю','Report to Keeper',s.stage>2)];
  case 3:return [a('Осмотреть руины','Inspect ruins',has(s,'ruin')),a('Найти Сердце рощи','Recover Grove heart',has(s,'relic')),a('Победить Стража рощи','Defeat Grove Guardian',guardianKilled(s)),a('Доложить Хранителю','Report to Keeper',s.stage>3)];
  case 4:return [a('Открыть Врата энта','Open Ent gate',has(s,'bossGate')),a('Победить Древнего Энта','Defeat Ancient Ent',entKilled(s)),a('Доложить Хранителю','Report to Keeper',s.stage>4)];
  default:return [];
 }
}
export const DF_KEEPER_DIALOGUE=[
 ['Разведчики слышали шорох корней. Проверь лагерь лесорубов.','Scouts heard roots moving. Search the woodcutters’ camp.'],
 ['Пепельное святилище хранит след проклятия. Проверь склеп.','The Ash shrine may hold a clue to the curse. Investigate the crypt.'],
 ['Склеповой тайник указывает на Сердце рощи. Найди реликвию.','The crypt cache points to the Grove heart. Recover the relic.'],
 ['Врата доступны. Следи за тремя фазами Энта.','The gate can be opened. Watch the Ent’s three phases.'],
 ['Чаща освобождена. Первый питомец отправится с тобой.','The forest is free. Your first pet will travel with you.'],
] as const;
