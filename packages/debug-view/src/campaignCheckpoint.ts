// A campaign chapter entry is distinct from its in-progress command log.
// Defeat/retry restores only the entry equipment, gold and stats, never loot from a failed attempt.
import { chapters, content, legacyDifficulty } from '@lb/content';
import type { Game, Carry } from '@lb/core';
import { legacyContent, type SaveMeta } from './save';

export const CAMPAIGN_CHECKPOINT_KEY='lb_next_v1'; // preserve the existing next-chapter card
export type ChapterCheckpoint={hero:string;difficulty:string;chapter:number;level:number;carry?:Carry[];adaptive?:boolean;waves?:number;legacyBalance:boolean;campaignHeroTuning?:boolean;campaignDifficultyRevision?:boolean;campaignSoloV5?:boolean;campaignSoloV6?:boolean;phase:'ready'|'retry';at:number};
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const validInt=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const stringList=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==='string');
const numRecord=(v:unknown)=>object(v)&&Object.values(v).every(finite);
function validCarry(v:unknown,hero:string):v is Carry[]{
  if(!Array.isArray(v)||v.length!==1)return false;
  const p=v[0];if(!object(p)||p.heroClass!==hero||!finite(p.gold)||p.gold<0||!object(p.hero))return false;
  const h=p.hero;
  return validInt(h.level,1,1000000)&&finite(h.xp)&&finite(h.points)&&numRecord(h.skills)
    &&numRecord(h.statBuys)&&numRecord(h.pointStats)&&stringList(h.items)&&numRecord(h.stacks)
    &&Array.isArray(h.talents)&&h.talents.every(finite)&&numRecord(h.itemLevels)&&stringList(h.backpack)
    &&typeof h.autoLearn==='boolean'&&(p.bastionDamage===undefined||finite(p.bastionDamage))
    &&(p.bastion===undefined||numRecord(p.bastion));
}
export function parseChapterCheckpoint(raw:string|null):ChapterCheckpoint|null{
  try{
    const v:unknown=JSON.parse(raw??'null');
    if(!object(v)||typeof v.hero!=='string'||!Object.hasOwn(content.heroes,v.hero)
      ||typeof v.difficulty!=='string'||!validInt(v.chapter,1,chapters.length)
      ||!chapters.some(ch=>ch.id===v.chapter)||!validInt(v.level,1,1000000))return null;
    const legacy=v.legacyBalance===undefined?true:v.legacyBalance;
    if(typeof legacy!=='boolean'||!Object.hasOwn(legacy?legacyDifficulty:content.difficulty,v.difficulty)
      ||legacy&&!Object.hasOwn(legacyContent.heroes,v.hero))return null;
    if(v.chapter>1&&!validCarry(v.carry,v.hero))return null;
    if(v.carry!==undefined&&!validCarry(v.carry,v.hero))return null;
    if(v.carry!==undefined&&(v.carry as Carry[])[0].hero.level!==v.level)return null;
    if((v.waves!==undefined&&!validInt(v.waves,5,1000))||(v.adaptive!==undefined&&typeof v.adaptive!=='boolean'))return null;
    if(v.campaignHeroTuning!==undefined&&typeof v.campaignHeroTuning!=='boolean')return null;
    if(v.campaignDifficultyRevision!==undefined&&typeof v.campaignDifficultyRevision!=='boolean')return null;
    if(v.campaignDifficultyRevision===true&&(v.campaignHeroTuning!==true||legacy))return null;
    if(v.campaignSoloV5!==undefined&&typeof v.campaignSoloV5!=='boolean'||v.campaignSoloV5===true&&(v.campaignDifficultyRevision!==true||v.adaptive===true))return null;
    if(v.campaignSoloV6!==undefined&&typeof v.campaignSoloV6!=='boolean'||v.campaignSoloV6===true&&(v.campaignSoloV5!==true||v.difficulty==='easy'))return null;
    if(v.phase!==undefined&&v.phase!=='ready'&&v.phase!=='retry')return null;
    return {...v,legacyBalance:legacy,phase:v.phase??'ready',at:finite(v.at)?v.at:0} as ChapterCheckpoint;
  }catch{return null;}
}
export function readChapterCheckpoint(s:StorageLike){try{return parseChapterCheckpoint(s.getItem(CAMPAIGN_CHECKPOINT_KEY));}catch{return null;}}
export function writeChapterCheckpoint(s:StorageLike,cp:ChapterCheckpoint):boolean{
  try{const raw=JSON.stringify(cp);if(!parseChapterCheckpoint(raw))return false;s.setItem(CAMPAIGN_CHECKPOINT_KEY,raw);return true;}catch{return false;}
}
export function clearChapterCheckpoint(s:StorageLike){try{s.removeItem(CAMPAIGN_CHECKPOINT_KEY);}catch{/* storage unavailable */}}
export function chapterEntry(g:Game,meta:SaveMeta):ChapterCheckpoint|null{
  if(g.expedition||g.endless||g.playerCount!==1)return null;
  const value={hero:g.heroClassOf(0),difficulty:g.difficultyId,chapter:g.chapter.id,level:meta.carry?.[0]?.hero.level??1,
    carry:meta.carry,legacyBalance:g.legacyBalance,campaignHeroTuning:g.campaignHeroTuning,campaignDifficultyRevision:g.campaignDifficultyRevision,campaignSoloV5:g.campaignSoloV5,campaignSoloV6:g.campaignSoloV6,adaptive:g.adaptive,waves:g.lastWave-g.chapter.waveOffset,phase:'retry',at:Date.now()};
  return parseChapterCheckpoint(JSON.stringify(value));
}
export function chapterMatches(cp:ChapterCheckpoint,g:Game):boolean{
  return !g.expedition&&!g.endless&&g.playerCount===1&&cp.hero===g.heroClassOf(0)&&cp.chapter===g.chapter.id
    &&cp.difficulty===g.difficultyId&&cp.legacyBalance===g.legacyBalance&&(cp.campaignHeroTuning===true)===g.campaignHeroTuning&&(cp.campaignDifficultyRevision===true)===g.campaignDifficultyRevision&&(cp.campaignSoloV5===true)===g.campaignSoloV5&&(cp.campaignSoloV6===true)===g.campaignSoloV6
    &&(cp.waves===undefined||cp.waves===g.lastWave-g.chapter.waveOffset)
    &&(cp.adaptive===undefined||cp.adaptive===g.adaptive);
}
export function nextChapterCheckpoint(g:Game):ChapterCheckpoint|null{
  if(g.state!=='won'||g.endless||g.expedition||g.playerCount!==1||!chapters.some(ch=>ch.id===g.chapter.id+1))return null;
  const carry=g.carryOut();
  return {hero:g.heroClassOf(0),difficulty:g.difficultyId,chapter:g.chapter.id+1,level:carry[0].hero.level,carry,
    legacyBalance:g.legacyBalance,campaignHeroTuning:g.campaignHeroTuning,campaignDifficultyRevision:g.campaignDifficultyRevision,campaignSoloV5:g.campaignSoloV5,campaignSoloV6:g.campaignSoloV6,adaptive:g.adaptive,waves:g.lastWave-g.chapter.waveOffset,phase:'ready',at:Date.now()};
}
export function checkpointMeta(cp:ChapterCheckpoint,seed:number,defaultAdaptive=false,defaultWaves=50):SaveMeta{
  return {seed,hero:cp.hero,difficulty:cp.difficulty,chapter:cp.chapter,endless:false,legacyBalance:cp.legacyBalance,campaignHeroTuning:cp.campaignHeroTuning===true,campaignDifficultyRevision:cp.campaignDifficultyRevision===true,campaignSoloV5:cp.campaignSoloV5===true,campaignSoloV6:cp.campaignSoloV6===true,
    carry:cp.carry?JSON.parse(JSON.stringify(cp.carry)) as Carry[]:undefined,adaptive:cp.adaptive??defaultAdaptive,waves:cp.waves??defaultWaves};
}
