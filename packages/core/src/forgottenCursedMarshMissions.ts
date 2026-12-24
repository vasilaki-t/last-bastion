import {CURSED_MARSH_MAP,type CursedMarshObjectId,type CursedMarshSpecies,type CursedMarshGate} from './forgottenCursedMarshMap';
import {flGridPath,flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type MarshMissionStage=0|1|2|3|4|5;
export type MarshMissionState={hero:FlPoint;stage:number;claimed:CursedMarshObjectId[];kills:Partial<Record<CursedMarshSpecies,number>>;mobs:readonly {id:CursedMarshObjectId;hp:number}[]};
type MarshReward={gold:number;xp:number;crystals:number;souls:number};
const id=(k:string):CursedMarshObjectId=>`marsh:${k}`;
const R=(gold=0,xp=0,crystals=0,souls=0):MarshReward=>({gold,xp,crystals,souls});
export const MARSH_STORY=[
 {ru:'Туман над переправой',en:'Fog over the crossing',descRu:'Поговори с Хранителем переправ.',descEn:'Speak to the Crossing keeper.',dialogRu:'Один из разведчиков не вернулся. Осмотри затерянную деревню и найди его.',dialogEn:'One of our scouts never returned. Search the lost hamlet and find them.',reward:R()},
 {ru:'След в тумане',en:'Tracks in the mist',descRu:'Осмотри деревню, спаси разведчика, поговори с травницей, найди целебную траву и вернись.',descEn:'Inspect the hamlet, rescue the scout, speak to the herbalist, find the healing herb and report.',dialogRu:'Травница вылечит разведчика. Она знает три оберега, из которых туман пьёт силу.',dialogEn:'The herbalist can treat the scout. She knows three wards that sustain the fog.',reward:R(65,55)},
 {ru:'Три оберега',en:'Three wards',descRu:'Осмотри святилище. Очисти три оберега в любом порядке, затем доложи Хранителю.',descEn:'Inspect the shrine. Cleanse all three wards in any order and report to the keeper.',dialogRu:'Обереги очищены. Теперь можно осмотреть кладбище и найти Сердце болот.',dialogEn:'The wards are cleansed. Search the graveyard and find the Marsh heart.',reward:R(75,70,5)},
 {ru:'Сердце болот',en:'Heart of the marsh',descRu:'Осмотри кладбище, найди Сердце болот, победи кладбищенского стража и вернись.',descEn:'Inspect the graveyard, recover the Marsh heart, defeat the Grave guardian and report.',dialogRu:'Страж побеждён. Врата некроманта открываются; следи за проклятыми областями и предупреждениями.',dialogEn:'The guardian is defeated. Open the Necromancer gate; watch cursed cells and warnings.',reward:R(95,95,6)},
 {ru:'Последнее проклятие',en:'The final curse',descRu:'Открой Врата некроманта, победи его и доложи Хранителю, чтобы открыть вампиризм.',descEn:'Open the Necromancer gate, defeat the Necromancer, then report to unlock lifesteal.',dialogRu:'Проклятие рассеяно. Теперь подлинные удары героя способны восстанавливать здоровье.',dialogEn:'The curse is broken. Your actual attacks can now restore health.',reward:R(135,145,8,6)},
] as const;
const wards=['ward1','ward2','ward3'] as const;
const claimAt:Record<string,number>={village:1,lostScout:1,herbalist:1,herb:1,villageChest:1,witchShrine:2,ward1:2,ward2:2,ward3:2,cryptRuins:2,cryptGate:2,secretChest:2,graveyard:3,swampRelic:3,bossGate:4};
const missionIds=new Set([...Object.keys(claimAt),'keeper'].map(id));
export const flMarshIsMissionId=(key:CursedMarshObjectId)=>missionIds.has(key);
const has=(s:MarshMissionState,k:string)=>s.claimed.includes(id(k));
const allWards=(s:MarshMissionState)=>wards.every(k=>has(s,k));
const uniqueKilled=(s:MarshMissionState,k:string,species:CursedMarshSpecies)=>s.kills[species]===1&&s.mobs.some(m=>m.id===id(k)&&m.hp===0);
const cryptKilled=(s:MarshMissionState)=>uniqueKilled(s,'cryptWarden','cryptWarden');
const guardianKilled=(s:MarshMissionState)=>uniqueKilled(s,'guardian','graveGuardian');
const necromancerKilled=(s:MarshMissionState)=>uniqueKilled(s,'necromancer','necromancer');
export const flMarshMissionGates=(s:MarshMissionState)=>new Set<CursedMarshGate>([...(has(s,'cryptGate')?['crypt' as const]:[]),...(has(s,'bossGate')?['necromancer' as const]:[])]);
export function flMarshMissionReady(s:MarshMissionState,stage=s.stage){switch(stage){
 case 0:return true;
 case 1:return has(s,'village')&&has(s,'lostScout')&&has(s,'herbalist')&&has(s,'herb');
 case 2:return has(s,'witchShrine')&&allWards(s);
 case 3:return has(s,'graveyard')&&has(s,'swampRelic')&&guardianKilled(s);
 case 4:return has(s,'bossGate')&&necromancerKilled(s);
 default:return false;
}}
export type MarshMissionGoal={kind:'object'|'site'|'mob';id:CursedMarshObjectId};
const goal=(kind:MarshMissionGoal['kind'],k:string):MarshMissionGoal=>({kind,id:id(k)});
function nearestWard(s:MarshMissionState){
 const gates=flMarshMissionGates(s),grid={width:CURSED_MARSH_MAP.width,height:CURSED_MARSH_MAP.height,walkable:(p:FlPoint)=>CURSED_MARSH_MAP.walkable(p,gates)};
 return wards.filter(k=>!has(s,k)).map(k=>{
  const p=CURSED_MARSH_MAP.objects.find(o=>o.id===id(k))!.p,d=flGridDistance(s.hero,p),path=d<=1?[]:flGridPath(grid,s.hero,p,1);
  return {k,n:d<=1?0:path.length||Infinity};
 }).sort((a,b)=>a.n-b.n)[0]?.k;
}
export function flMarshMissionGoal(s:MarshMissionState):MarshMissionGoal|null{
 if(s.stage===5)return null;if(flMarshMissionReady(s))return goal('object','keeper');
 switch(s.stage){
 case 1:return !has(s,'village')?goal('site','village'):!has(s,'lostScout')?goal('object','lostScout'):!has(s,'herbalist')?goal('object','herbalist'):goal('object','herb');
 case 2:{if(!has(s,'witchShrine'))return goal('site','witchShrine');const ward=nearestWard(s);return ward?goal('object',ward):null;}
 case 3:return !has(s,'graveyard')?goal('site','graveyard'):!has(s,'swampRelic')?goal('object','swampRelic'):goal('mob','guardian');
 case 4:return has(s,'bossGate')?goal('mob','necromancer'):goal('object','bossGate');
 default:return null;
 }
}
/** Independent optional exploration. Neither reward is required for the story or the lifesteal milestone. */
export function flMarshOptionalGoal(s:MarshMissionState,kind:'village'|'crypt'):MarshMissionGoal|null{
 if(kind==='village')return s.stage>=1&&has(s,'lostScout')&&!has(s,'villageChest')?goal('object','villageChest'):null;
 if(s.stage<2||!has(s,'lostScout')||has(s,'secretChest'))return null;
 return !has(s,'cryptRuins')?goal('site','cryptRuins'):!has(s,'cryptGate')?goal('object','cryptGate'):!cryptKilled(s)?goal('mob','cryptWarden'):goal('object','secretChest');
}
export function flMarshMissionMobAllowed(s:MarshMissionState,key:CursedMarshObjectId){
 if(key===id('cryptWarden'))return s.stage>=2&&has(s,'cryptGate');
 if(key===id('guardian'))return s.stage>=3&&has(s,'graveyard')&&has(s,'swampRelic');
 if(key===id('necromancer'))return s.stage>=4&&has(s,'bossGate');
 return true;
}
export type MarshAction={claim?:CursedMarshObjectId;nextStage?:MarshMissionStage;reward:MarshReward;lifestealMilestone?:1};
export function flMarshMissionPlan(s:MarshMissionState,key:CursedMarshObjectId):MarshAction|null{
 if(!flMarshIsMissionId(key)||!CURSED_MARSH_MAP.walkable(s.hero,flMarshMissionGates(s)))return null;
 const o=CURSED_MARSH_MAP.objects.find(o=>o.id===key)??CURSED_MARSH_MAP.sites.find(o=>o.id===key);
 if(!o||flGridDistance(o.p,s.hero)>1)return null;
 if(key===id('keeper')){
  if(!Number.isInteger(s.stage)||s.stage<0||s.stage>=5||!flMarshMissionReady(s))return null;
  return {nextStage:(s.stage+1) as MarshMissionStage,reward:{...MARSH_STORY[s.stage].reward},...(s.stage===4?{lifestealMilestone:1 as const}:{})};
 }
 if(s.claimed.includes(key))return null;
 // Any uncleansed ward is legal after the shrine; the guide's nearest ward is guidance, not a forced sequence.
 const freeWard=s.stage===2&&has(s,'witchShrine')&&wards.some(k=>key===id(k));
 const g=flMarshMissionGoal(s),village=flMarshOptionalGoal(s,'village'),crypt=flMarshOptionalGoal(s,'crypt');
 if(!freeWard&&![g,village,crypt].some(g=>g?.id===key&&g.kind!=='mob'))return null;
 return {claim:key,reward:key===id('villageChest')?R(45,0,2):key===id('secretChest')?R(85,0,4):R()};
}
/** Ordinary actions only. Final keeper must validate and atomically grant real shared lifesteal with the world adapter. */
export function flMarshApplyMission(s:MarshMissionState,h:MarshReward,key:CursedMarshObjectId){
 const a=flMarshMissionPlan(s,key);if(!a||a.lifestealMilestone)return false;
 if(a.claim)s.claimed.push(a.claim);if(a.nextStage!==undefined)s.stage=a.nextStage;
 for(const k of Object.keys(a.reward) as (keyof MarshReward)[])h[k]+=a.reward[k];return true;
}
/** Call after canonical region reader validates map/claims, local mob HP and counters. */
export function flMarshMissionValid(s:MarshMissionState){
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>5||new Set(s.claimed).size!==s.claimed.length)return false;
 for(const [key,stage] of Object.entries(claimAt))if(has(s,key)&&s.stage<stage)return false;
 if(has(s,'lostScout')&&!has(s,'village')||has(s,'herbalist')&&!has(s,'lostScout')||has(s,'herb')&&!has(s,'herbalist')||has(s,'villageChest')&&!has(s,'lostScout')||wards.some(k=>has(s,k))&&!has(s,'witchShrine')||has(s,'swampRelic')&&!has(s,'graveyard')||has(s,'bossGate')&&!flMarshMissionReady(s,3)||has(s,'cryptRuins')&&!has(s,'lostScout')||has(s,'cryptGate')&&!has(s,'cryptRuins')||has(s,'secretChest')&&(!has(s,'cryptGate')||!cryptKilled(s)))return false;
 for(const [key,species] of [['cryptWarden','cryptWarden'],['guardian','graveGuardian'],['necromancer','necromancer']] as const){
  const mob=s.mobs.find(m=>m.id===id(key)),k=s.kills[species];
  if(!mob||!(k===0||k===1)||((mob.hp===0)!==(k===1))||k===1&&!flMarshMissionMobAllowed(s,id(key)))return false;
 }
 for(let i=0;i<s.stage;i++)if(!flMarshMissionReady(s,i))return false;
 return true;
}
export function flMarshMissionPreserved(a:MarshMissionState,b:MarshMissionState){return b.stage>=a.stage&&a.claimed.every(k=>b.claimed.includes(k))&&(['cryptWarden','graveGuardian','necromancer'] as const).every(k=>(b.kills[k]??0)>=(a.kills[k]??0));}
