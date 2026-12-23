import {REGIONAL_TIERS,regionalScaling,type RegionalTier} from './regionalChallengeBalance';
import {content,CRYSTAL_WARDEN_IDS,CRYSTAL_WARDEN_NAMES,type CrystalWardenId} from '@lb/content';
import {ACADEMY_HEROES,ACADEMY_LIMIT,academyCheckpoint,type AcademyBoss} from './academy';
export const REGIONAL_ACADEMY_KEY='lb_regional_academy_v1';
export const REGIONAL_BOSSES=['guardian','swarm_queen','rift_lord','frost_titan','void_herald','siege_breaker','bog_matron','storm_regent'] as const;
export const CRYSTAL_TRIAL_BOSSES=CRYSTAL_WARDEN_IDS;
export const ALL_REGIONAL_BOSSES=[...REGIONAL_BOSSES,...CRYSTAL_TRIAL_BOSSES] as const;
export type RegionalBoss=typeof ALL_REGIONAL_BOSSES[number];
export const isCrystalTrial=(id:RegionalBoss):id is CrystalWardenId=>(CRYSTAL_TRIAL_BOSSES as readonly string[]).includes(id);
export type RegionalRecords=Record<string,number>;
export const regionalId=(hero:string,boss:RegionalBoss,tier:RegionalTier='practice')=>hero+':'+boss+(tier==='practice'?'':':'+tier);
export function regionalBoss(id:unknown):RegionalBoss|undefined{return ALL_REGIONAL_BOSSES.find(b=>b===id);}
const en:Record<typeof REGIONAL_BOSSES[number],string>={guardian:'Stone Guardian',swarm_queen:'Swarm Queen',rift_lord:'Rift Lord',frost_titan:'Ice Titan',void_herald:'Void Herald',siege_breaker:'Iron Breacher',bog_matron:'Bog Matron',storm_regent:'Sandstorm Regent'};
export const regionalName=(boss:RegionalBoss)=>isCrystalTrial(boss)?CRYSTAL_WARDEN_NAMES[boss]:({ru:content.enemies[boss].name,en:en[boss]});
export const REGIONAL_TRIAL_STATS:Record<RegionalBoss,{hp:number;dmg:number;armor:number;stage:AcademyBoss}>={
 guardian:{hp:2400,dmg:65,armor:14,stage:3},swarm_queen:{hp:2100,dmg:50,armor:10,stage:6},
 rift_lord:{hp:2300,dmg:55,armor:12,stage:6},frost_titan:{hp:2300,dmg:65,armor:12,stage:3},
 void_herald:{hp:2400,dmg:65,armor:12,stage:9},siege_breaker:{hp:2600,dmg:75,armor:16,stage:9},
 bog_matron:{hp:2200,dmg:55,armor:12,stage:6},storm_regent:{hp:2400,dmg:65,armor:12,stage:3},
 prism_sentinel:{hp:2200,dmg:65,armor:10,stage:9},mirror_weaver:{hp:2150,dmg:55,armor:11,stage:6},glacier_lancer:{hp:2350,dmg:65,armor:12,stage:3},amethyst_oracle:{hp:2300,dmg:60,armor:12,stage:6}
};
/** Warden-only fixed scaling retains the original eight trials' exact challenge levels. */
export function regionalTrialScaling(hero:string,boss:RegionalBoss,tier:RegionalTier){
 const base=regionalScaling(hero,tier);if(!isCrystalTrial(boss)||tier==='practice')return base;
 const factors:Record<CrystalWardenId,readonly number[]>={prism_sentinel:[1.06,1.065,1.07,1.08],mirror_weaver:[1.30,1.47,1.5,1.75],glacier_lancer:[1.26,1.38,1.48,1.7],amethyst_oracle:[1.08,1.14,1.20,1.38]};
 const k=factors[boss][REGIONAL_TIERS.indexOf(tier)-1]*(hero==='assassin'?({easy:.57,normal:.72,hard:.85,hell:1}[tier]??1):1);return {hp:base.hp*k,damage:base.damage*k};
}
export const regionalCheckpoint=(hero:string,boss:RegionalBoss)=>academyCheckpoint(hero,REGIONAL_TRIAL_STATS[boss].stage);
const good=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>0&&Number(v)<=ACADEMY_LIMIT*1000;
export function regionalRecords(raw:string|null):RegionalRecords{
 try{const v=JSON.parse(raw??'null');if(v?.version!==1||!v.best||typeof v.best!=='object')return {};
 const out:RegionalRecords={};for(const h of ACADEMY_HEROES)for(const b of ALL_REGIONAL_BOSSES)for(const tier of REGIONAL_TIERS){const id=regionalId(h,b,tier);if(good(v.best[id]))out[id]=v.best[id];}return out;}catch{return {};}
}
export function regionalWin(records:RegionalRecords,hero:string,boss:RegionalBoss,ms:number,tier:RegionalTier='practice'):RegionalRecords|null{
 if(!ACADEMY_HEROES.includes(hero)||!regionalBoss(boss)||!REGIONAL_TIERS.includes(tier)||!good(ms))return null;
 const id=regionalId(hero,boss,tier);return records[id]!==undefined&&records[id]<=ms?null:{...records,[id]:ms};
}
/** Medals are cumulative difficulty coverage, not fabricated lower-tier records. */
function collectBosses(records:RegionalRecords,hero:string,bosses:readonly RegionalBoss[]){
 const medals:Record<string,number>={};let stars=0,completed=0,practice=0;
 const valid=ACADEMY_HEROES.includes(hero);
 for(const boss of bosses){
  let highest=0;
  if(valid&&good(records[regionalId(hero,boss)]))practice++;
  if(valid)for(let i=1;i<REGIONAL_TIERS.length;i++)if(good(records[regionalId(hero,boss,REGIONAL_TIERS[i])])){highest=i;completed++;}
  medals[boss]=highest;stars+=highest;
 }
 const rank=Math.min(...bosses.map(b=>medals[b]));
 const target=valid&&rank<4?bosses.find(b=>medals[b]===rank):undefined;
 const next=target?{boss:target,tier:(rank===0&&!good(records[regionalId(hero,target)])?'practice':REGIONAL_TIERS[rank+1]) as RegionalTier}:null;
 return {medals,stars,completed,practice,rank,next};
}
export const regionalCollection=(records:RegionalRecords,hero:string)=>collectBosses(records,hero,REGIONAL_BOSSES);
export const crystalRegionalCollection=(records:RegionalRecords,hero:string)=>collectBosses(records,hero,CRYSTAL_TRIAL_BOSSES);
export function regionalRoster(records:RegionalRecords){
 const rows=ACADEMY_HEROES.map(hero=>({hero,...regionalCollection(records,hero)}));
 return {stars:rows.reduce((n,r)=>n+r.stars,0),completed:rows.reduce((n,r)=>n+r.completed,0),legends:rows.filter(r=>r.rank===4).length};
}
/** Next unearned medal on this exact boss, independent of other regional goals. */
export function nextRegionalMedal(records:RegionalRecords,hero:string,boss:RegionalBoss):RegionalTier|null{
 if(!ACADEMY_HEROES.includes(hero)||!regionalBoss(boss))return null;
 const highest=(isCrystalTrial(boss)?crystalRegionalCollection(records,hero):regionalCollection(records,hero)).medals[boss]??0;
 return highest>=4?null:REGIONAL_TIERS[highest+1];
}
