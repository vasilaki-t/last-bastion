import {readTitanTrophies,mergeTitanTrophies,improveTitanTrophies,trophyMastery,type TitanTrophies} from './titanTrophies';
import {codexRoster} from './enemyCodex';
import {content,type StatKey} from '@lb/content';
import { STAT_KEYS, EXPEDITION_STAT_CAP, readBonus, emptyBonus, CONTRACT_IDS, partyContract, contractUnlocked, contractSeals, evaluateContract, readContractMedals, type ContractMedals, type ContractId, type ContractProgress, type ExpeditionBonus, EXPEDITION_ROUTES,readRouteRecords,contractTier,routeUnlocked,type ExpeditionRouteId,type RouteRecords,readEquipmentStyle,type EquipmentStyle,evaluateHeroFeats,type HeroFeatFacts,type ContractTier } from '@lb/core';

export const EXPEDITION_KEY='lb_expedition_v1';
export const ASCENT=[20,50,90,140,200,280,370,470,580,700,830,980] as const;
const MAX_XP=ASCENT[ASCENT.length-1], MAX_RUNS=150;
const names=Object.keys(content.heroes);

// Compact once-per-run flags. The cap means very old flags can only expire
// after earning more than the playable profile needs.
export type HeroFeatMedals=Partial<Record<'signature'|'counter',ContractTier>>;
export const featMedals=(raw:unknown):HeroFeatMedals=>{const out:HeroFeatMedals={};if(raw&&typeof raw==='object')for(const k of ['signature','counter'] as const){const v=(raw as Record<string,unknown>)[k];if(v===1||v===2||v===3||v===4)out[k]=v;}return out;};
export const heroFeatMastery=(h:ExpeditionHero)=>20*((h.feats?.signature??0)+(h.feats?.counter??0));
export type RegionalContractMedals=Partial<Record<ExpeditionRouteId,ContractMedals>>;
export const regionalContractEligible=(route:ExpeditionRouteId,id:ContractId)=>!partyContract(id)&&!(route==='sunken'&&(id==='scout'||id==='champion'||id==='siegeEconomy'));
export const regionalContractCount=(h:ExpeditionHero,route?:ExpeditionRouteId)=>EXPEDITION_ROUTES.filter(r=>!route||r.id===route).reduce((n,r)=>n+CONTRACT_IDS.filter(id=>regionalContractEligible(r.id,id)&&!!h.regionalMedals?.[r.id]?.[id]).length,0);
export const regionalContractTotal=(route?:ExpeditionRouteId)=>EXPEDITION_ROUTES.filter(r=>!route||r.id===route).reduce((n,r)=>n+CONTRACT_IDS.filter(id=>regionalContractEligible(r.id,id)).length,0);
export function readRegionalContractMedals(raw:unknown,global:ContractMedals):RegionalContractMedals{
 const out:RegionalContractMedals={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const {id:route} of EXPEDITION_ROUTES){
  const value=(raw as Record<string,unknown>)[route],medals:ContractMedals={};if(!value||typeof value!=='object'||Array.isArray(value))continue;
  for(const id of CONTRACT_IDS){const tier=(value as Record<string,unknown>)[id];if(regionalContractEligible(route,id)&&(tier===1||tier===2||tier===3||tier===4)&&tier<=(global[id]??0))medals[id]=tier;}
  if(Object.keys(medals).length)out[route]=medals;
 }return out;
}
export const LOADOUT_SLOTS=[0,1,2] as const;
export type LoadoutSlot=typeof LOADOUT_SLOTS[number];
export type HeroLoadout={bonus:ExpeditionBonus;style:EquipmentStyle;at:number};
export type HeroLoadouts=Partial<Record<LoadoutSlot,HeroLoadout>>;
export type ExpeditionHero={xp:number; bonus:ExpeditionBonus; claims:Record<string,number>; medals?:ContractMedals; regionalMedals?:RegionalContractMedals; routes?:RouteRecords; style?:EquipmentStyle;feats?:HeroFeatMedals;trophies?:TitanTrophies;loadouts?:HeroLoadouts};
export type ExpeditionProfile={version:1; heroes:Partial<Record<string,ExpeditionHero>>; codex?:string[]};
export const emptyExpedition=():ExpeditionProfile=>({version:1,heroes:{}});
export const heroBuild=(p:ExpeditionProfile,id:string):ExpeditionHero=>Object.prototype.hasOwnProperty.call(p.heroes,id)?p.heroes[id]!:{xp:0,bonus:emptyBonus(),claims:{}};
export const points=(xp:number)=>ASCENT.filter(n=>n<=xp).length;
export const freePoints=(h:ExpeditionHero)=>points(h.xp)-STAT_KEYS.reduce((n,k)=>n+h.bonus[k],0);

// Global enemy encyclopedia is monotonic, independent of any hero's combat stats.
export function readCodex(raw:unknown):string[]{
 if(!Array.isArray(raw))return [];
 const ids=new Set(raw.slice(0,500).filter(x=>typeof x==='string'&&Object.hasOwn(codexRoster,x)));
 return Object.keys(codexRoster).filter(id=>ids.has(id));
}
export function awardCodex(p:ExpeditionProfile,defeated:readonly string[]):ExpeditionProfile{
 const ids=readCodex([...(p.codex??[]),...defeated]);if(ids.length===(p.codex?.length??0))return p;
 return {...p,codex:ids};
}
/** A slot contains only a legal allocation and purchase style, never XP or inventory. */
export function readHeroLoadouts(raw:unknown,budget:number):HeroLoadouts{
 const result:HeroLoadouts={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return result;
 for(const slot of LOADOUT_SLOTS){
  const r=(raw as Record<number,unknown>)[slot];if(!r||typeof r!=='object')continue;
  const {bonus,style,at}=r as Partial<HeroLoadout>,validStyle=readEquipmentStyle(style);
  if(!validStyle||typeof at!=='number'||!Number.isSafeInteger(at)||at<0||at>253402300799999||!bonus||typeof bonus!=='object'||!STAT_KEYS.every(k=>Number.isInteger(bonus[k])&&bonus[k]>=0&&bonus[k]<=EXPEDITION_STAT_CAP)||STAT_KEYS.reduce((n,k)=>n+bonus[k],0)>budget)continue;
  result[slot]={bonus:readBonus(bonus,budget),style:validStyle,at};
 }
 return result;
}
export function parseExpedition(text:string|null):ExpeditionProfile|null {
  if(!text||text.length>800_000)return null;
  try{
    const x=JSON.parse(text);if(x?.version!==1||!x.heroes||typeof x.heroes!=='object'||Array.isArray(x.heroes))return null;
    const p=emptyExpedition();const discoveries=readCodex(x.codex);if(discoveries.length)p.codex=discoveries;
    for(const id of names) {
      const h=x.heroes[id];if(!h||!Number.isInteger(h.xp)||h.xp<0||h.xp>MAX_XP)continue;
      const claims:Record<string,number>={};
      if(h.claims&&typeof h.claims==='object')for(const [key,v] of Object.entries(h.claims).slice(-MAX_RUNS)) {
        if(/^[a-z0-9]{8,36}$/.test(key)&&typeof v==='number'&&Number.isInteger(v)&&v>0&&v<8)claims[key]=v;
      }
      const medals=readContractMedals(h.medals),routes=readRouteRecords(h.routes),style=readEquipmentStyle(h.style),feats=featMedals(h.feats),trophies=readTitanTrophies(h.trophies),regionalMedals=readRegionalContractMedals(h.regionalMedals,medals),loadouts=readHeroLoadouts(h.loadouts,points(h.xp));
      p.heroes[id]={xp:h.xp,bonus:readBonus(h.bonus,points(h.xp)),claims,...(contractSeals(medals)?{medals}:{}),...(Object.keys(regionalMedals).length?{regionalMedals}:{}),...(Object.keys(routes).length?{routes}:{}),...(style?{style}:{}),...(Object.keys(feats).length?{feats}:{}),...(Object.keys(trophies).length?{trophies}:{}),...(Object.keys(loadouts).length?{loadouts}:{})};
    }
    return p;
  }catch{return null;}
}

function withHero(p:ExpeditionProfile,id:string,h:ExpeditionHero):ExpeditionProfile {
  return {...p,heroes:{...p.heroes,[id]:h}};
}
export function saveHeroLoadout(p:ExpeditionProfile,id:string,slot:LoadoutSlot,at:number){
 if(!names.includes(id)||!LOADOUT_SLOTS.includes(slot)||!Number.isSafeInteger(at)||at<0||at>253402300799999)return p;
 const h=heroBuild(p,id),bonus=readBonus(h.bonus,points(h.xp)),style=h.style??'balanced';
 return withHero(p,id,{...h,loadouts:{...h.loadouts,[slot]:{bonus,style,at}}});
}
export function applyHeroLoadout(p:ExpeditionProfile,id:string,slot:LoadoutSlot){
 if(!names.includes(id)||!LOADOUT_SLOTS.includes(slot))return p;
 const h=heroBuild(p,id),saved=readHeroLoadouts(h.loadouts,points(h.xp))[slot];if(!saved)return p;
 return withHero(p,id,{...h,bonus:{...saved.bonus},style:saved.style});
}
export function changeEquipmentStyle(p:ExpeditionProfile,id:string,style:EquipmentStyle){
 if(!names.includes(id)||!readEquipmentStyle(style))return p;
 const h=heroBuild(p,id);if(h.style===style)return p;return withHero(p,id,{...h,style});
}
export function changeStat(p:ExpeditionProfile,id:string,key:StatKey|null) {
  if(!names.includes(id))return p;
  const h=heroBuild(p,id);
  if(key===null) return withHero(p,id,{...h,bonus:emptyBonus()});
  if(!STAT_KEYS.includes(key)||freePoints(h)<=0||h.bonus[key]>=EXPEDITION_STAT_CAP)return p;
  return withHero(p,id,{...h,bonus:{...h.bonus,[key]:h.bonus[key]+1}});
}

export function awardExpedition(p:ExpeditionProfile,id:string,run:string,cleared:number,won:boolean,hard=false) {
  if(!names.includes(id)||!/^[a-z0-9]{8,36}$/.test(run)||!Number.isInteger(cleared)||cleared<0)return {profile:p,gain:0};
  const h=heroBuild(p,id), before=h.claims[run]??0;
  const flags=(cleared>=5?1:0)|(cleared>=10?2:0)|(won&&cleared>=10?4:0);
  const newFlags=flags&~before;
  const raw=(newFlags&1?20:0)+(newFlags&2?25:0)+(newFlags&4?(hard?70:55):0);
  const gain=Math.min(raw,MAX_XP-h.xp);
  if(!gain)return {profile:p,gain:0};
  const claims={...h.claims};delete claims[run];claims[run]=flags|before;
  return {profile:withHero(p,id,{...h,xp:h.xp+gain,claims:Object.fromEntries(Object.entries(claims).slice(-MAX_RUNS))}),gain};
}

export function mergeExpedition(a:ExpeditionProfile,b:ExpeditionProfile):ExpeditionProfile {
  let out=a;
  for(const id of names) {
    const src=b.heroes[id];if(!src)continue;
    const own=heroBuild(a,id), claims={...src.claims};
    for(const [k,v] of Object.entries(own.claims))claims[k]=(claims[k]??0)|v;
    // Never add exported XP or seals. Restore best recorded tier independently of XP.
    const medals:ContractMedals={};
    for(const key of CONTRACT_IDS){const best=Math.max(src.medals?.[key]??0,own.medals?.[key]??0);if(best)medals[key]=best as 1|2|3|4;}
    const routes:RouteRecords={};for(const {id:key} of EXPEDITION_ROUTES){const best=Math.max(src.routes?.[key]??0,own.routes?.[key]??0);if(best)routes[key]=best as 1|2|3|4;}
    const feats:HeroFeatMedals={};for(const key of ['signature','counter'] as const){const n=Math.max(src.feats?.[key]??0,own.feats?.[key]??0);if(n)feats[key]=n as ContractTier;}
    const trophies=mergeTitanTrophies(own.trophies??{},src.trophies??{});
    const loadouts:HeroLoadouts={...own.loadouts};for(const slot of LOADOUT_SLOTS){const a=own.loadouts?.[slot],b=src.loadouts?.[slot];if(b&&(!a||b.at>a.at))loadouts[slot]=b;}
    const regionalMedals:RegionalContractMedals={};
    for(const {id:route} of EXPEDITION_ROUTES){const row:ContractMedals={};for(const id of CONTRACT_IDS){const n=Math.max(own.regionalMedals?.[route]?.[id]??0,src.regionalMedals?.[route]?.[id]??0);if(n&&regionalContractEligible(route,id)&&n<=(medals[id]??0))row[id]=n as ContractTier;}if(Object.keys(row).length)regionalMedals[route]=row;}

    out=withHero(out,id,{...(src.xp>own.xp?src:own),claims:Object.fromEntries(Object.entries(claims).slice(-MAX_RUNS)),...(contractSeals(medals)?{medals}:{}),...(Object.keys(regionalMedals).length?{regionalMedals}:{}),...(Object.keys(routes).length?{routes}:{}),...((own.style??src.style)?{style:own.style??src.style}:{}),...(Object.keys(feats).length?{feats}:{}),...(Object.keys(trophies).length?{trophies}:{}),...(Object.keys(loadouts).length?{loadouts}:{})});
  }
  return awardCodex(out,b.codex??[]);
}

// A contract earns permanent seals only when beating a hero's existing best tier.
// The monotonic record makes reopening/import/replay idempotent without touching XP.
export function awardContract(p:ExpeditionProfile,hero:string,result:ContractProgress|undefined,route?:ExpeditionRouteId){
 if(!result||!names.includes(hero)||!CONTRACT_IDS.includes(result.id)||![1,2,3,4].includes(result.tier))return {profile:p,gain:0,regionalGain:0};
 const h=heroBuild(p,hero),medals=h.medals??{};
 if(!contractUnlocked(result.id,medals)||!evaluateContract(result.id,result.tier,result).completed)return {profile:p,gain:0,regionalGain:0};
 const gain=Math.max(0,result.tier-(medals[result.id]??0)),eligible=!!route&&EXPEDITION_ROUTES.some(r=>r.id===route)&&regionalContractEligible(route,result.id);
 const regionalGain=eligible?Math.max(0,result.tier-(h.regionalMedals?.[route!]?.[result.id]??0)):0;
 if(!gain&&!regionalGain)return {profile:p,gain:0,regionalGain:0};
 const regionalMedals=regionalGain?{...h.regionalMedals,[route!]:{...h.regionalMedals?.[route!],[result.id]:result.tier}}:h.regionalMedals;
 return {profile:withHero(p,hero,{...h,medals:gain?{...medals,[result.id]:result.tier}:medals,...(regionalMedals?{regionalMedals}:{})}),gain,regionalGain};
}

// Account-wide access: build one favorite hero or combine existing progression, not grind every class again.
export function realmWorldProgress(p:ExpeditionProfile){
 return Object.values(p.heroes).reduce((v,h)=>({seals:Math.max(v.seals,contractSeals(h?.medals??{})),xp:Math.max(v.xp,h?.xp??0),frontier:v.frontier||EXPEDITION_ROUTES.filter(r=>r.chapter<=5).every(r=>!!h?.routes?.[r.id]),cleared:Math.max(v.cleared,EXPEDITION_ROUTES.filter(r=>r.chapter<=5&&!!h?.routes?.[r.id]).length)}),{seals:0,xp:0,frontier:false,cleared:0});
}
export function awardRouteVictory(p:ExpeditionProfile,hero:string,route:ExpeditionRouteId,difficulty:string,won:boolean,viaGroup=false){
 const tier=contractTier(difficulty);
 if(!won||!tier||!names.includes(hero)||!EXPEDITION_ROUTES.some(r=>r.id===route)||(!viaGroup&&!routeUnlocked(route,realmWorldProgress(p))))return {profile:p,improved:false};
 const h=heroBuild(p,hero),routes=h.routes??{};
 if((routes[route]??0)>=tier)return {profile:p,improved:false};
 return {profile:withHero(p,hero,{...h,routes:{...routes,[route]:tier}}),improved:true};
}

/** Achievement mastery is permanent and monotonic, never grants combat stats or seals. */
export function awardHeroFeats(p:ExpeditionProfile,hero:string,difficulty:string,facts:HeroFeatFacts,won:boolean){
 const tier=contractTier(difficulty);if(!tier||!names.includes(hero)||!won)return {profile:p,gain:0,earned:[] as ('signature'|'counter')[]};
 const h=heroBuild(p,hero),before=h.feats??{},feats={...before},result=evaluateHeroFeats(hero,facts,won),earned:('signature'|'counter')[]=[];let gain=0;
 for(const key of ['signature','counter'] as const){if(result[key]&&tier>(before[key]??0)){gain+=20*(tier-(before[key]??0));feats[key]=tier;earned.push(key);}}
 return gain?{profile:withHero(p,hero,{...h,feats}),gain,earned}:{profile:p,gain:0,earned};
}

/** Only a real solo Titan hunt can earn trophies. Higher difficulty replaces a
 * lower trophy; defeating it again never changes the hero's combat build. */
export function awardTitanTrophies(p:ExpeditionProfile,hero:string,difficulty:string,defeated:readonly string[],eligible:boolean){
 const tier=contractTier(difficulty);if(!eligible||!tier||!names.includes(hero))return {profile:p,gain:0};
 const h=heroBuild(p,hero),before=h.trophies??{},trophies=improveTitanTrophies(before,defeated,tier),gain=trophyMastery(trophies)-trophyMastery(before);
 return gain>0?{profile:withHero(p,hero,{...h,trophies}),gain}:{profile:p,gain:0};
}
