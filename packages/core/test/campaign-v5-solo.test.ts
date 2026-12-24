import {afterEach,expect,it} from 'vitest';
import {content,campaignHeroesV4,CAMPAIGN_V4_PEAK,CAMPAIGN_V5_PEAK,campaignV4Pressure,campaignV5Pressure} from '@lb/content';
import {Game} from '../src';
import {clearSave,persist,resume,store,track} from '../../debug-view/src/save';
import {chapterEntry,chapterMatches,checkpointMeta,parseChapterCheckpoint,nextChapterCheckpoint} from '../../debug-view/src/campaignCheckpoint';
import {balanceRankId,rankDifficultyName,appendRun,localRanking,type RunEntry} from '../../debug-view/src/history';
afterEach(()=>clearSave());
const opts={campaignDifficultyRevision:true,waves:50};
it('only new fixed solo revision receives calibrated peak; old co-op/adaptive/endless/expedition stay exactly unchanged',()=>{
 for(const id of Object.keys(content.heroes))for(const difficulty of ['easy','normal','hard','hell']){
  const old=new Game(7,id,undefined,{...opts,difficulty}),fresh=new Game(7,id,undefined,{...opts,difficulty,campaignSoloV5:true});
  expect(fresh.campaignSoloV5).toBe(true);expect(fresh.hero.def).toBe(campaignHeroesV4[id]);
  for(const wave of [0,1,15,16,30,50]){old.wave=fresh.wave=wave;expect(old.diff.enemyHp).toBeCloseTo(campaignV4Pressure(content.difficulty[difficulty],difficulty,wave,50).enemyHp);expect(fresh.diff.enemyHp).toBeCloseTo(campaignV5Pressure(content.difficulty[difficulty],difficulty,wave,50).enemyHp);expect(fresh.diff.enemyDmg).toBeLessThanOrEqual(old.diff.enemyDmg);if(wave<=15)expect(fresh.diff.enemyDmg).toBe(old.diff.enemyDmg);}
  expect(old.diff.enemyHp).toBe(CAMPAIGN_V4_PEAK[difficulty][0]);expect(fresh.diff.enemyHp).toBe(CAMPAIGN_V5_PEAK[difficulty][0]);
 }
 for(const rest of [{coop:['warrior','mage']},{adaptive:true},{endless:true},{legacyBalance:true},{storyMap:content.map},{expedition:{id:'v5test000',bonus:[{str:0,agi:0,int:0}]}}]){
  const a=new Game(9,'warrior',undefined,{...opts,...rest}),b=new Game(9,'warrior',undefined,{...opts,...rest,campaignSoloV5:true});expect(b.campaignSoloV5).toBe(false);
  a.push({t:'callWave'});b.push({t:'callWave'});a.run(200);b.run(200);expect(a.stateHash()).toBe(b.stateHash());
 }
});
it('old V4 absent flag replays exactly; V5 save/retry/next chapter and ranking remain distinct',async()=>{
 for(const fresh of [false,true]){
  const m={seed:33,hero:'mage',difficulty:'normal',endless:false,...opts,campaignHeroTuning:true,campaignSoloV5:fresh},g=new Game(m.seed,m.hero,undefined,m);
  track(g,m);g.push({t:'learn',key:'Q'});g.push({t:'callWave'});g.run(400);persist(true);const raw=JSON.parse(store().getItem('lb_run_v1')!);
  expect(raw.campaignSoloV5).toBe(fresh);if(!fresh){delete raw.campaignSoloV5;store().setItem('lb_run_v1',JSON.stringify(raw));}
  const reconstructed=await resume(()=>{});expect(reconstructed?.campaignSoloV5).toBe(fresh);expect(reconstructed?.stateHash()).toBe(g.stateHash());
  const cp=chapterEntry(g,m)!;expect(chapterMatches(cp,g)).toBe(true);expect(chapterMatches({...cp,campaignSoloV5:!fresh},g)).toBe(false);
  const retry=checkpointMeta(parseChapterCheckpoint(JSON.stringify(cp))!,3);expect(retry.campaignSoloV5).toBe(fresh);
  g.state='won';const next=nextChapterCheckpoint(g)!;expect(next.campaignSoloV5).toBe(fresh);expect(new Game(3,m.hero,undefined,checkpointMeta(next,3)).campaignSoloV5).toBe(fresh);
  clearSave();
 }
 const v4=balanceRankId('normal',false,true,true),v5=balanceRankId('normal',false,true,true,true);expect(v4).toBe('v4-normal');expect(v5).toBe('v5-normal');expect(rankDifficultyName(v5)).toContain('v5');
 const row:RunEntry={id:'old',hero:'mage',difficulty:v4,mode:'solo',chapter:1,wave:50,won:true,level:40,kills:100,at:1,seconds:100};const rows=appendRun([row],{...row,id:'new',difficulty:v5});expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:v4}).map(r=>r.id)).toEqual(['old']);expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:v5}).map(r=>r.id)).toEqual(['new']);
});

import {readPersonalRecords} from '../../debug-view/src/recordData';
import {readHistory} from '../../debug-view/src/history';
it('V5 records and history persist only legitimate solo categories, V4 remains readable',()=>{
 const record={wave:50,level:9,kills:123,won:true,at:1800000000000},keys={'warrior|v4-normal|p1c':record,'warrior|v5-normal|p1c':record,'warrior|v5-normal|p2c':record,'warrior|v5-normal|c':record,'warrior|v5-normal|p1e':record};
 expect(Object.keys(readPersonalRecords(JSON.stringify(keys))).sort()).toEqual(['warrior|v4-normal|p1c','warrior|v5-normal|p1c']);
 const row:RunEntry={id:'good',hero:'warrior',difficulty:'v5-normal',mode:'solo',chapter:1,wave:50,level:9,kills:123,won:true,at:1800000000000,seconds:100};
 const rows=readHistory(JSON.stringify({version:1,runs:[row,{...row,id:'bad',mode:'coop',partySize:2},{...row,id:'old',difficulty:'v4-normal'}]}));
 expect(rows.map(r=>r.id).sort()).toEqual(['good','old']);
});
