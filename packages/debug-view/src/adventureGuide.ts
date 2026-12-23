import {content,HUNT_BOSS_IDS} from '@lb/content';
import {EXPEDITION_ROUTES,routeUnlocked,type ExpeditionRouteId} from '@lb/core';
import {ACADEMY_BOSSES,ACADEMY_LIMIT,academyId,type AcademyRecords} from './academy';
import {titanTrialId,type TitanRecords} from './titanAcademy';
import {CRYSTAL_TRIAL_BOSSES,crystalRegionalCollection,regionalId,type RegionalRecords} from './regionalAcademy';
import {type GauntletRun,type GauntletRecords,gauntletUnlocked} from './titanGauntlet';
import {type GrandTrail,GRAND_LEGS} from './grandJourney';
import {heroBuild,realmWorldProgress,type ExpeditionProfile} from './expeditionProfile';

export type AdventureAction='resume-defense'|'resume-expedition'|'chapter-checkpoint'|'story'|'grand'|'gauntlet'|'expedition'|'academy'|'titans'|'crystal'|'new-story';
export type AdventureGoal={action:AdventureAction;hero:string;progress?:number;route?:ExpeditionRouteId};
type Battle={hero:string;compatible:boolean;savedAt?:number;wave:number};
type GuideInput={defense?:Battle|null;expedition?:Battle|null;chapter?:{hero:string;chapter:number}|null;story?:{hero:string;stage:number}|null;storyTotal:number;grand?:{hero:string;trail:GrandTrail}|null;gauntlet?:GauntletRun|null;preferred:string;fresh:boolean;profile:ExpeditionProfile;academy:AcademyRecords;titans:TitanRecords;regional?:RegionalRecords;gauntletBest:GauntletRecords};
const heroOk=(id:unknown):id is string=>typeof id==='string'&&Object.hasOwn(content.heroes,id);
export function adventureGuide(i:GuideInput):{active:AdventureGoal[];goal?:AdventureGoal}{
 const active:AdventureGoal[]=[];
 const live:[AdventureAction,Battle|undefined|null][]=[['resume-defense',i.defense],['resume-expedition',i.expedition]];
 for(const [action,s] of live.sort((a,b)=>(b[1]?.savedAt??0)-(a[1]?.savedAt??0)))if(s?.compatible&&heroOk(s.hero))active.push({action,hero:s.hero,progress:s.wave});
 if(!(i.defense?.compatible&&heroOk(i.defense.hero))&&i.chapter&&heroOk(i.chapter.hero))active.push({action:'chapter-checkpoint',hero:i.chapter.hero,progress:i.chapter.chapter});
 if(i.story&&heroOk(i.story.hero)&&i.story.stage<i.storyTotal)active.push({action:'story',hero:i.story.hero,progress:i.story.stage});
 if(i.gauntlet&&heroOk(i.gauntlet.hero))active.push({action:'gauntlet',hero:i.gauntlet.hero,progress:i.gauntlet.cleared});
 if(!i.expedition&&i.grand&&heroOk(i.grand.hero)&&i.grand.trail.legs.length<GRAND_LEGS)active.push({action:'grand',hero:i.grand.hero,progress:i.grand.trail.legs.length});
 if(active.length||i.fresh)return {active};
 const hero=heroOk(i.preferred)?i.preferred:'warrior',h=heroBuild(i.profile,hero),world=realmWorldProgress(i.profile);
 // A real next route, never a locked one or a claim about a timed reward.
 const route=EXPEDITION_ROUTES.find(r=>routeUnlocked(r.id,world)&&!h.routes?.[r.id]);
 const classic=ACADEMY_BOSSES.filter(s=>i.academy[academyId(hero,s)]).length,titans=HUNT_BOSS_IDS.filter(b=>i.titans[titanTrialId(hero,b)]).length;
 const crystal=crystalRegionalCollection(i.regional??{},hero),crystalDone=CRYSTAL_TRIAL_BOSSES.filter(b=>{const ms=i.regional?.[regionalId(hero,b)];return crystal.medals[b]>0||typeof ms==='number'&&Number.isSafeInteger(ms)&&ms>0&&ms<=ACADEMY_LIMIT*1000;}).length;
 let goal:AdventureGoal;
 if(!i.story&&!h.xp&&!classic&&!titans)goal={action:'new-story',hero};
 else if(!i.expedition&&!h.routes?.meadow)goal={action:'expedition',hero,route:'meadow'};
 else if(classic<3)goal={action:'academy',hero,progress:classic};
 else if(i.regional&&world.frontier&&crystalDone<4)goal={action:'crystal',hero,progress:crystalDone};
 else if(titans<3)goal={action:'titans',hero,progress:titans};
 else if(gauntletUnlocked(hero,i.titans)&&(i.gauntletBest[hero]?.cleared??0)<5)goal={action:'gauntlet',hero,progress:i.gauntletBest[hero]?.cleared??0};
 else if(titans<5)goal={action:'titans',hero,progress:titans};
 else if(!i.expedition&&route)goal={action:'expedition',hero,route:route.id};
 else if(!i.expedition)goal={action:'grand',hero,progress:0};
 else goal={action:'academy',hero,progress:classic};
 return {active,goal};
}
