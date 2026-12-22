import {expect,it,describe} from 'vitest';
import {CONTRACT_IDS} from '../src';
import {academyId,readAcademy} from '../../debug-view/src/academy';
import {freshArena,readArena,combatStats,MASTERY_UNLOCK} from '../../debug-view/src/arena';
import {emptyExpedition} from '../../debug-view/src/expeditionProfile';
import {STORY_CHAPTER_ENDS,awardStory,storyChapterCount,awardCampaign,freshProfile,readProfile,journeyProgress,mastery} from '../../debug-view/src/mastery';

describe('Persistent journey across five modes',()=>{
 it('recognizes each seven-chapter story boundary and awards only new milestones',()=>{
  expect(STORY_CHAPTER_ENDS).toEqual([2,4,7,10,13,17,21]);
  expect(storyChapterCount(1)).toBe(0);expect(storyChapterCount(2)).toBe(1);
  let p=freshProfile();
  const a=awardStory(p,'warrior',4);expect(a.earned).toBe(70);p=a.profile;
  expect(awardStory(p,'warrior',2).earned).toBe(0);
  const b=awardStory(p,'warrior',21);expect(b.earned).toBe(230);
  expect(awardStory(b.profile,'warrior',21).earned).toBe(0);
  expect(awardStory(b.profile,'warrior',999).earned).toBe(0);
  expect(awardStory(b.profile,'__proto__',21).earned).toBe(0);
  expect(journeyProgress(readProfile(JSON.stringify(b.profile)),'warrior').story).toBe(300);
  expect(journeyProgress(b.profile,'mage').story).toBe(0);
  const campaign=awardCampaign(b.profile,'warrior',1,5).profile;expect(campaign.story?.warrior).toBe(7);
 });
 it('counts an Academy boss once across versions and expedition best tiers rather than repeated XP',()=>{
  const previousAcademy=readAcademy(JSON.stringify({version:1,best:{[academyId('warrior',3)]:18000,[academyId('warrior',6)]:16000}}));
  const academy=readAcademy(JSON.stringify({version:2,best:{[academyId('warrior',3)]:12000,[academyId('warrior',9)]:17000}}));
  const expedition=emptyExpedition();const id=CONTRACT_IDS[0];
  expedition.heroes.warrior={xp:980,bonus:{str:3,agi:3,int:3},claims:{},routes:{meadow:2,winter:1},medals:{[id]:3}};
  const p=awardStory(awardCampaign(freshProfile(),'warrior',1,5).profile,'warrior',7).profile;
  const s={previousAcademy,academy,expedition},j=journeyProgress(p,'warrior',s);
  expect(j).toMatchObject({campaign:30,story:105,storyChapters:3,academy:100,academyCleared:3,routeCount:2,seals:3,expedition:90,shared:325});
  expedition.heroes.warrior.xp=1;expect(journeyProgress(p,'warrior',s)).toEqual(j);
  expect(journeyProgress(p,'mage',s).shared).toBe(0);
  expect(journeyProgress(p,'__proto__',s).shared).toBe(0);
 });
 it('opens alternate Arena style with earned achievements without changing combat power or resetting duel',()=>{
  const p=awardStory(freshProfile(),'warrior',7).profile;
  const s={academy:{'warrior:3':12000}};
  const xp=(id:string)=>journeyProgress(p,id,s).shared;
  expect(xp('warrior')).toBeGreaterThanOrEqual(MASTERY_UNLOCK);
  const arena=freshArena();arena.heroes.warrior.alt=true;
  const loaded=readArena(JSON.stringify(arena),xp);
  expect(loaded.heroes.warrior.alt).toBe(true);
  expect(combatStats('warrior',loaded.heroes.warrior)).toEqual(combatStats('warrior',arena.heroes.warrior));
  expect(mastery(p,loaded,'warrior',s)).toMatchObject({story:105,academy:25,campaign:0,expedition:0,xp:130});
  expect(readArena(JSON.stringify(arena),()=>0).heroes.warrior.alt).toBe(false);
 });
});

it('cup achievements contribute bounded mastery independently of arena currency and ladder rewards',()=>{
 const a=freshArena(),h=a.heroes.warrior;
 h.wins=12;h.coins=400;h.cups={discipline:{rounds:8,hp:80},tempo:{rounds:9,hp:60},legend:{rounds:12,hp:55}};
 const loaded=readArena(JSON.stringify(a)),journey=mastery(freshProfile(),loaded,'warrior');
 expect(journey.duel).toBe(loaded.heroes.warrior.xp+130);
 expect(journey.xp).toBe(journey.duel);expect(loaded.heroes.warrior.coins).toBe(400);
});
