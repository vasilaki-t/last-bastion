import { chapters, content,HUNT_BOSS_IDS } from '@lb/content';
import { ARENA_HEROES, arenaTotalXp, type ArenaSave } from './arena';
import { chronicle } from './fifthChronicle';
import { ACADEMY_BOSSES,ACADEMY_LIMIT,academyId,type AcademyRecords } from './academy';
import {trophyMastery} from './titanTrophies';
import {titanTrialId,type TitanRecords} from './titanAcademy';
import {CRYSTAL_TRIAL_BOSSES,crystalRegionalCollection,regionalId,type RegionalRecords} from './regionalAcademy';
import { type ExpeditionProfile,heroBuild,emptyExpedition,heroFeatMastery } from './expeditionProfile';
import { EXPEDITION_ROUTES,CONTRACT_IDS } from '@lb/core';

export const PROFILE_KEY = 'lb_profile_v1';
export const MILESTONES = [[5,30],[10,35],[20,40],[30,45],[50,60]] as const;
export const CHAPTER_XP = 90;
export const RANKS = [[0,'Новобранец'],[100,'Дозорный'],[260,'Защитник'],[480,'Ветеран'],[780,'Хранитель'],[1160,'Легенда']] as const;
type ChapterMark = { wave: number; won: boolean };
type HeroMarks = Partial<Record<number,ChapterMark>>;
export type Profile = { version:1; campaign: Partial<Record<string,HeroMarks>>; story?:Partial<Record<string,number>> };
const heroIds = Object.keys(content.heroes);
// Story stages 0–3 form the first two chapters; the authored chronicle defines the remaining boundaries.
export const STORY_CHAPTER_ENDS=[2,4,...chronicle.flatMap((m,i)=>chronicle[i+1]?.chapter!==m.chapter?[i+5]:[])];
export const STORY_CHAPTER_XP=35,STORY_FINISH_XP=55,ACADEMY_BOSS_XP=25,ACADEMY_SEAL_XP=25,TITAN_TRIAL_XP=20,TITAN_SEAL_XP=40;
export const CRYSTAL_TRIAL_XP=10,CRYSTAL_STAR_XP=5,CRYSTAL_SEAL_XP=30;
export type JourneySources={regional?:RegionalRecords;academy?:AcademyRecords;previousAcademy?:AcademyRecords;titans?:TitanRecords;expedition?:ExpeditionProfile};
export function storyChapterCount(stage:number){
  return Number.isInteger(stage)&&stage>=0&&stage<=STORY_CHAPTER_ENDS.at(-1)!?STORY_CHAPTER_ENDS.filter(n=>n<=stage).length:0;
}
export function awardStory(profile:Profile,id:string,stage:number){
  if(!heroIds.includes(id))return {profile,earned:0};
  const old=profile.story?.[id]??0,completed=storyChapterCount(stage);
  if(completed<=old)return {profile,earned:0};
  const earned=(completed-old)*STORY_CHAPTER_XP+(completed===STORY_CHAPTER_ENDS.length?STORY_FINISH_XP:0);
  return {profile:{...profile,story:{...profile.story,[id]:completed}},earned};
}
export const freshProfile = (): Profile => ({version:1,campaign:{}});
export function readProfile(raw:string|null):Profile {
  const out=freshProfile();
  try {
    const v=JSON.parse(raw??'null');
    if(v?.version!==1 || typeof v.campaign!=='object' || !v.campaign) return out;
    for(const id of heroIds) {
      const marks:HeroMarks={};
      for(const c of chapters) {
        const m=v.campaign[id]?.[c.id];
        if(m && Number.isInteger(m.wave) && m.wave>=0 && m.wave<=50 && (m.wave || m.won===true)) marks[c.id]={wave:m.wave,won:m.won===true};
      }
      if(Object.keys(marks).length) out.campaign[id]=marks;
      const story=v.story?.[id];if(Number.isInteger(story)&&story>0&&story<=STORY_CHAPTER_ENDS.length){(out.story??={})[id]=story;}
    }
  } catch { /* leave unrelated saves untouched */ }
  return out;
}
export function awardCampaign(profile:Profile,id:string,chapter:number,cleared:number,won=false) {
  if(!heroIds.includes(id)||!chapters.some(c=>c.id===chapter)||!Number.isInteger(cleared)||cleared<0) return {profile,earned:0};
  const map=profile.campaign[id]??{}, old=map[chapter]??{wave:0,won:false};
  const best=MILESTONES.reduce((v,[w])=>w<=cleared?w:v,0 as number), wave=Math.max(old.wave,best);
  const earned=MILESTONES.reduce((xp,[w,value])=>xp+(w>old.wave&&w<=wave?value:0),0)+(won&&!old.won?CHAPTER_XP:0);
  if(!earned) return {profile,earned};
  return {profile:{...profile,campaign:{...profile.campaign,[id]:{...map,[chapter]:{wave,won:old.won||won}}}},earned};
}
export function campaignXp(profile:Profile,id:string) {
  return Object.values(profile.campaign[id]??{}).reduce((xp,m)=>xp+(m?.won?CHAPTER_XP:0)+MILESTONES.reduce((s,[w,n])=>s+(w<=(m?.wave??0)?n:0),0),0);
}
export function journeyProgress(profile:Profile,id:string,sources:JourneySources={}){
  if(!heroIds.includes(id))return {campaign:0,story:0,academy:0,titans:0,titansCleared:0,crystal:0,crystalCleared:0,crystalStars:0,trophyPoints:0,trophyCount:0,expedition:0,storyChapters:0,academyCleared:0,routeCount:0,seals:0,shared:0};
  const storyChapters=profile.story?.[id]??0;
  const story=storyChapters*STORY_CHAPTER_XP+(storyChapters===STORY_CHAPTER_ENDS.length?STORY_FINISH_XP:0);
  // Both versions are legitimate feats, but a victory against the same boss only counts once.
  const academyCleared=ACADEMY_BOSSES.filter(stage=>!!(sources.academy?.[academyId(id,stage)]||sources.previousAcademy?.[academyId(id,stage)])).length;
  const academy=academyCleared*ACADEMY_BOSS_XP+(academyCleared===ACADEMY_BOSSES.length?ACADEMY_SEAL_XP:0);
  const titansCleared=HUNT_BOSS_IDS.filter(b=>{const time=sources.titans?.[titanTrialId(id,b)];return typeof time==='number'&&Number.isSafeInteger(time)&&time>0&&time<=ACADEMY_LIMIT*1000;}).length;
  const titans=titansCleared*TITAN_TRIAL_XP+(titansCleared===HUNT_BOSS_IDS.length?TITAN_SEAL_XP:0);
  const crystalMedals=crystalRegionalCollection(sources.regional??{},id),crystalStars=crystalMedals.stars;
  const crystalCleared=CRYSTAL_TRIAL_BOSSES.filter(b=>crystalMedals.medals[b]>0||((sources.regional?.[regionalId(id,b)]??0)>0&&(sources.regional?.[regionalId(id,b)]??Infinity)<=ACADEMY_LIMIT*1000&&Number.isSafeInteger(sources.regional?.[regionalId(id,b)]))).length;
  const crystal=crystalCleared*CRYSTAL_TRIAL_XP+crystalStars*CRYSTAL_STAR_XP+(crystalStars===CRYSTAL_TRIAL_BOSSES.length*4?CRYSTAL_SEAL_XP:0);
  const h=heroBuild(sources.expedition??emptyExpedition(),id);
  const trophyPoints=trophyMastery(h.trophies),trophyCount=HUNT_BOSS_IDS.filter(id=>!!h.trophies?.[id]).length;
  const routeCount=EXPEDITION_ROUTES.filter(r=>!!h.routes?.[r.id]).length;
  const expedition=EXPEDITION_ROUTES.reduce((n,r)=>n+(h.routes?.[r.id]?25+10*(h.routes[r.id]!-1):0),0)
    +CONTRACT_IDS.reduce((n,k)=>n+10*(h.medals?.[k]??0),0)+heroFeatMastery(h)+trophyPoints;
  const seals=CONTRACT_IDS.reduce((n,k)=>n+(h.medals?.[k]??0),0);
  const campaign=campaignXp(profile,id);
  return {campaign,story,academy,titans,titansCleared,crystal,crystalCleared,crystalStars,trophyPoints,trophyCount,expedition,storyChapters,academyCleared,routeCount,seals,shared:campaign+story+academy+titans+crystal+expedition};
}
export function mastery(profile:Profile, arena:ArenaSave,id:string,sources:JourneySources={}) {
  const journey=journeyProgress(profile,id,sources), ar=Object.prototype.hasOwnProperty.call(ARENA_HEROES,id)?arena.heroes[id as keyof ArenaSave['heroes']]:null,duel=ar?arenaTotalXp(ar):0;
  const xp=journey.shared+duel, level=RANKS.reduce((n,[at],i)=>xp>=at?i+1:n,1);
  return {...journey,duel,xp,level,rank:RANKS[level-1][1],floor:RANKS[level-1][0],next:RANKS[level]??null};
}
