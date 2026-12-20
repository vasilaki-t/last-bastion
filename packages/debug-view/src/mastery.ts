import { chapters, content } from '@lb/content';
import { ARENA_HEROES, type ArenaSave } from './arena';

export const PROFILE_KEY = 'lb_profile_v1';
export const MILESTONES = [[5,30],[10,35],[20,40],[30,45],[50,60]] as const;
export const CHAPTER_XP = 90;
export const RANKS = [[0,'Новобранец'],[100,'Дозорный'],[260,'Защитник'],[480,'Ветеран'],[780,'Хранитель'],[1160,'Легенда']] as const;
type ChapterMark = { wave: number; won: boolean };
type HeroMarks = Partial<Record<number,ChapterMark>>;
type Profile = { version:1; campaign: Partial<Record<string,HeroMarks>> };
const heroIds = Object.keys(content.heroes);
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
export function mastery(profile:Profile, arena:ArenaSave,id:string) {
  const campaign=campaignXp(profile,id), duel=Object.prototype.hasOwnProperty.call(ARENA_HEROES,id)?arena.heroes[id as keyof ArenaSave['heroes']].xp:0;
  const xp=campaign+duel, level=RANKS.reduce((n,[at],i)=>xp>=at?i+1:n,1);
  return {campaign,duel,xp,level,rank:RANKS[level-1][1],floor:RANKS[level-1][0],next:RANKS[level]??null};
}
