import {afterEach,expect,it} from 'vitest';
import {content,CAMPAIGN_V5_PEAK,CAMPAIGN_V6_PEAK,campaignV5Pressure,campaignV6Pressure} from '@lb/content';
import {Game} from '../src';
import {clearSave,persist,resume,store,track} from '../../debug-view/src/save';
import {chapterEntry,chapterMatches,checkpointMeta,parseChapterCheckpoint,nextChapterCheckpoint} from '../../debug-view/src/campaignCheckpoint';
import {balanceRankId,rankDifficultyName,appendRun,localRanking,type RunEntry,readHistory} from '../../debug-view/src/history';
import {readPersonalRecords} from '../../debug-view/src/recordData';
afterEach(()=>clearSave());
const opts={campaignDifficultyRevision:true,campaignSoloV5:true,waves:50};
it('V6 changes only late fixed solo Normal/Hard/Hell, all hero definitions and Easy hashes unchanged',()=>{
 for(const id of Object.keys(content.heroes))for(const difficulty of ['easy','normal','hard','hell']){
  const old=new Game(7,id,undefined,{...opts,difficulty}),fresh=new Game(7,id,undefined,{...opts,difficulty,campaignSoloV6:true});
  expect(fresh.campaignSoloV6).toBe(difficulty!=='easy');expect(fresh.hero.def).toBe(old.hero.def);
  for(const wave of [0,1,15,16,30,50]){
   old.wave=fresh.wave=wave;
   expect(old.diff.enemyHp).toBeCloseTo(campaignV5Pressure(content.difficulty[difficulty],difficulty,wave,50).enemyHp);
   expect(fresh.diff.enemyHp).toBeCloseTo(campaignV6Pressure(content.difficulty[difficulty],difficulty,wave,50).enemyHp);
   if(wave<=15||difficulty==='easy')expect(fresh.diff.enemyDmg).toBe(old.diff.enemyDmg);
   else expect(fresh.diff.enemyDmg).toBeGreaterThan(old.diff.enemyDmg);
  }
  expect(old.diff.enemyHp).toBeCloseTo(CAMPAIGN_V5_PEAK[difficulty][0]);
  expect(fresh.diff.enemyHp).toBeCloseTo(CAMPAIGN_V6_PEAK[difficulty][0]);
  if(difficulty==='easy')expect(old.stateHash()).toBe(fresh.stateHash());
 }
 for(const rest of [{coop:['warrior','mage']},{adaptive:true},{endless:true},{legacyBalance:true},{storyMap:content.map},{expedition:{id:'v6test000',bonus:[{str:0,agi:0,int:0}]}},{campaignSoloV5:false}]){
  const a=new Game(9,'warrior',undefined,{...opts,...rest}),b=new Game(9,'warrior',undefined,{...opts,...rest,campaignSoloV6:true});expect(b.campaignSoloV6).toBe(false);a.push({t:'callWave'});b.push({t:'callWave'});a.run(200);b.run(200);expect(a.stateHash()).toBe(b.stateHash());
 }
});
it('V5 old save absent V6 replays exactly; V6 persists across retry and next chapter',async()=>{
 for(const current of [false,true]){
  const m={seed:33,hero:'mage',difficulty:'normal',endless:false,...opts,campaignHeroTuning:true,campaignSoloV6:current},g=new Game(m.seed,m.hero,undefined,m);
  track(g,m);g.push({t:'learn',key:'Q'});g.push({t:'callWave'});g.run(400);persist(true);const raw=JSON.parse(store().getItem('lb_run_v1')!);
  expect(raw.campaignSoloV6).toBe(current);if(!current){delete raw.campaignSoloV6;store().setItem('lb_run_v1',JSON.stringify(raw));}
  const reconstructed=await resume(()=>{});expect(reconstructed?.campaignSoloV6).toBe(current);expect(reconstructed?.stateHash()).toBe(g.stateHash());
  const cp=chapterEntry(g,m)!;expect(chapterMatches(cp,g)).toBe(true);expect(chapterMatches({...cp,campaignSoloV6:!current},g)).toBe(false);
  expect(checkpointMeta(parseChapterCheckpoint(JSON.stringify(cp))!,3).campaignSoloV6).toBe(current);
  g.state='won';const next=nextChapterCheckpoint(g)!;expect(next.campaignSoloV6).toBe(current);expect(new Game(3,m.hero,undefined,checkpointMeta(next,3)).campaignSoloV6).toBe(current);clearSave();
 }
});
it('V6 only fixed classic solo normal/hard/hell record namespace, V5 and Easy retained',()=>{
 const v5=balanceRankId('normal',false,true,true,true),v6=balanceRankId('normal',false,true,true,true,true);
 expect(v5).toBe('v5-normal');expect(v6).toBe('v6-normal');expect(balanceRankId('easy',false,true,true,true,true)).toBe('v5-easy');expect(rankDifficultyName('v6-easy')).toBe('');
 const rec={wave:50,level:9,kills:123,won:true,at:1800000000000},keys={'mage|v5-normal|p1c':rec,'mage|v6-normal|p1c':rec,'mage|v6-normal|p2c':rec,'mage|v6-easy|p1c':rec};
 expect(Object.keys(readPersonalRecords(JSON.stringify(keys))).sort()).toEqual(['mage|v5-normal|p1c','mage|v6-normal|p1c']);
 const row:RunEntry={id:'old',hero:'mage',difficulty:v5,mode:'solo',chapter:1,wave:50,won:true,level:40,kills:100,at:1,seconds:100};const rows=appendRun([row],{...row,id:'new',difficulty:v6});expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:v5}).map(r=>r.id)).toEqual(['old']);expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:v6}).map(r=>r.id)).toEqual(['new']);
 expect(readHistory(JSON.stringify({version:1,runs:[{...row,id:'bad',difficulty:v6,mode:'coop',partySize:2},{...row,id:'bad2',difficulty:'v6-easy'}]}))).toEqual([]);
});
