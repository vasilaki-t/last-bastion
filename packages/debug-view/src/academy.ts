import { campaignHeroesV4, CAMPAIGN_V4_HERO_IDS, content } from '@lb/content';
import { newHero, spendSkillPoints } from '@lb/core';
import type { FifthCheckpoint } from './fifthStrike';

export const ACADEMY_KEY='lb_academy_v3';
export const ACADEMY_V2_KEY='lb_academy_v2';
export const ACADEMY_OLD_KEY='lb_academy_v1';
export const ACADEMY_VERSION_CHANGED=new Set(CAMPAIGN_V4_HERO_IDS);
export const ACADEMY_LIMIT=180;
export const ACADEMY_BOSSES=[3,6,9] as const;
export type AcademyBoss=typeof ACADEMY_BOSSES[number];
export type AcademyRecords=Record<string,number>;
export const ACADEMY_HEROES=Object.keys(campaignHeroesV4);
export function academyStage(v:unknown):AcademyBoss|undefined{
  return ACADEMY_BOSSES.find(s=>s===v);
}
export const academyId=(hero:string,stage:AcademyBoss)=>hero+':'+stage;
const valid=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>0&&Number(v)<=ACADEMY_LIMIT*1000;
export function readAcademy(raw:string|null):AcademyRecords{
  try{
    const p=JSON.parse(raw??'null');
    if((p?.version!==1&&p?.version!==2&&p?.version!==3)||!p.best||typeof p.best!=='object')return {};
    const result:AcademyRecords={};
    for(const h of ACADEMY_HEROES)for(const stage of ACADEMY_BOSSES){
      const id=academyId(h,stage);if(valid(p.best[id]))result[id]=p.best[id];
    }
    return result;
  }catch{return {};}
}
/** Only unchanged trial fixtures can share best times with the old balance.
 * The eight adjusted roles keep a visible historical record, never overwrite it. */
export function academyMerge(old:AcademyRecords,current:AcademyRecords):AcademyRecords {
  const result={...current};
  for(const h of ACADEMY_HEROES)if(!ACADEMY_VERSION_CHANGED.has(h))for(const stage of ACADEMY_BOSSES){
    const id=academyId(h,stage);if(old[id]!==undefined)result[id]=Math.min(old[id],result[id]??Infinity);
  }
  return result;
}
/** Historical wins still count toward mastery, but times on the old map
 * are not compared with a new, obstacle-free court record. */
export function academyHistory(v1:AcademyRecords,v2:AcademyRecords):AcademyRecords{
  return {...v1,...academyMerge(v1,v2)};
}
export function academyWin(records:AcademyRecords,hero:string,stage:AcademyBoss,ms:number):AcademyRecords|null{
  if(!Object.hasOwn(campaignHeroesV4,hero)||!academyStage(stage)||!valid(ms))return null;
  const id=academyId(hero,stage);if(records[id]!==undefined&&records[id]<=ms)return null;
  return {...records,[id]:ms};
}
export function academyCheckpoint(hero:string,stage:AcademyBoss):FifthCheckpoint{
  const def=campaignHeroesV4[hero];if(!def||!Object.hasOwn(campaignHeroesV4,hero)||!academyStage(stage))throw new Error('Invalid academy trial');
  const h=newHero(def,content,false);h.level=12;h.points=12;spendSkillPoints(h,content);
  // Same level, five real entry-tier items; each hero gets equipment for the primary attribute.
  h.items=['boots','amulet_vigor','chainmail',...({
    str:['belt_strength','battle_axe'],agi:['gloves_agility','predator_claws'],int:['robe_wisdom','spell_tome']
  }[def.primary])];
  for(const id of h.items)h.itemLevels[id]=1;
  const {def:_def,...build}=h;
  return {version:1,hero,seed:170031,stage,smith:false,healer:false,carry:[{heroClass:hero,hero:build,gold:0}]};
}
