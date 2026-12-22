import {afterEach,describe,expect,it} from 'vitest';
import {campaignHeroes,campaignHeroesV4,CAMPAIGN_V4_HERO_IDS,CAMPAIGN_V4_PEAK,campaignV4Pressure,content,validateContent} from '@lb/content';
import {Game,type Command} from '../src';
import {clearSave,persist,resume,store,track} from '../../debug-view/src/save';
import {chapterEntry,checkpointMeta,chapterMatches,readChapterCheckpoint,writeChapterCheckpoint} from '../../debug-view/src/campaignCheckpoint';
import {balanceRankId,appendRun,readHistory,localRanking,type RunEntry} from '../../debug-view/src/history';
afterEach(()=>{clearSave();store().removeItem('lb_next_v1');});
describe('Versioned campaign pressure candidate',()=>{
 it('does not mutate legacy, v3, story, custom, endless, or expedition definitions',()=>{
  expect(validateContent({...content,heroes:campaignHeroesV4})).toEqual([]);
  expect(CAMPAIGN_V4_HERO_IDS).toHaveLength(8);
  for(const id of Object.keys(content.heroes)){
   const g=new Game(7,id,undefined,{campaignDifficultyRevision:true});
   expect(g.campaignDifficultyRevision).toBe(true);expect(g.hero.def).toBe(campaignHeroesV4[id]);
   expect(campaignHeroesV4[id]===campaignHeroes[id]).toBe(!CAMPAIGN_V4_HERO_IDS.includes(id));
   expect(new Game(7,id).hero.def).toBe(campaignHeroes[id]);
   expect(new Game(7,id,undefined,{campaignDifficultyRevision:true,campaignHeroTuning:false}).hero.def).toBe(content.heroes[id]);
   for(const cfg of [{waves:5},{endless:true},{storyMap:content.map},{expedition:{id:'testv4xx',bonus:[{str:0,agi:0,int:0}]}}]){
    const old=new Game(7,id,undefined,{...cfg,campaignDifficultyRevision:true});
    expect(old.campaignDifficultyRevision).toBe(false);
   }
  }
 });
 it('keeps opening pressure unchanged, increases deterministically and scales shorter chapters',()=>{
  for(const id of Object.keys(CAMPAIGN_V4_PEAK)){
   const b=content.difficulty[id],g=new Game(1,'roma',undefined,{difficulty:id,waves:50,campaignDifficultyRevision:true});
   g.wave=15;expect(g.diff.enemyHp).toBe(b.enemyHp);expect(g.diff.enemyDmg).toBe(b.enemyDmg);
   g.wave=50;expect(g.diff.enemyHp).toBeCloseTo(CAMPAIGN_V4_PEAK[id][0]);expect(g.diff.enemyDmg).toBeCloseTo(CAMPAIGN_V4_PEAK[id][1]);
   const p=campaignV4Pressure(b,id,20,20);expect(p.enemyHp).toBeGreaterThan(b.enemyHp);expect(p.enemyHp).toBeLessThan(g.diff.enemyHp);
   const old=new Game(1,'roma',undefined,{difficulty:id,waves:50});old.wave=50;expect(old.diff).toBe(b);
   const idNew=g.spawnEnemyAt('raider',8,6),idOld=old.spawnEnemyAt('raider',8,6);
   expect(g.w.maxHp[idNew]/old.w.maxHp[idOld]).toBeCloseTo(g.diff.enemyHp/b.enemyHp,3);
   expect(g.w.dmg[idNew]/old.w.dmg[idOld]).toBeCloseTo(g.diff.enemyDmg/b.enemyDmg,3);
  }
 });
 it('preserves exact command logs across old and new revisions and chapter retry',async()=>{
  for(const rev of [false,true]){
   const m={seed:421,hero:'niva',difficulty:'normal',endless:false,waves:20,campaignHeroTuning:true,campaignDifficultyRevision:rev},g=new Game(m.seed,m.hero,undefined,m);
   track(g,m);
   const cmds:[number,Command[]][]=[[0,[{t:'learn',key:'Q'},{t:'autoGear',config:{style:'balanced',reserve:1}},{t:'autoRepair',on:true}]],[10,[{t:'callWave'}]],[100,[{t:'cast',key:'Q'}]]];
   for(let i=0;i<400;i++){for(const [tick,ops] of cmds)if(g.tick===tick)for(const c of ops)g.push(c);g.step();}
   persist(true);const raw=JSON.parse(store().getItem('lb_run_v1')!);
   expect(raw.campaignDifficultyRevision).toBe(rev);
   if(!rev){delete raw.campaignDifficultyRevision;store().setItem('lb_run_v1',JSON.stringify(raw));}
   const restored=await resume(()=>{});expect(restored?.campaignDifficultyRevision).toBe(rev);expect(restored?.stateHash()).toBe(g.stateHash());
   const cp=chapterEntry(g,m)!;expect(chapterMatches(cp,g)).toBe(true);expect(writeChapterCheckpoint(store(),cp)).toBe(true);
   const retry=checkpointMeta(readChapterCheckpoint(store())!,99);expect(retry.campaignDifficultyRevision).toBe(rev);
   const next=new Game(retry.seed,retry.hero,undefined,retry);expect(next.hero.def).toBe(g.hero.def);
   expect(chapterMatches({...cp,campaignDifficultyRevision:!rev},g)).toBe(false);
   clearSave();store().removeItem('lb_next_v1');
  }
 });
 it('shares the exact new revision in 4-player lockstep while scores are partitioned',()=>{
  const opts={coop:['roma','shaman','ravna','mirra'],difficulty:'normal',waves:20,campaignDifficultyRevision:true};
  const games=[new Game(33,'roma',undefined,opts),new Game(33,'roma',undefined,opts)];
  for(const g of games){for(let p=0;p<4;p++){g.view(p);expect(g.hero.def).toBe(campaignHeroesV4[g.heroClassOf(p)]);g.push({p,t:'learn',key:'Q'});}g.run(100);}
  expect(games[0].stateHash()).toBe(games[1].stateHash());
  const row:RunEntry={id:'old',hero:'roma',difficulty:balanceRankId('normal',false,true),mode:'solo',chapter:1,wave:50,won:true,level:40,kills:100,at:1,seconds:100};
  const key=balanceRankId('normal',false,true,true),rows=readHistory(JSON.stringify({version:1,runs:appendRun([row],{...row,id:'curve',difficulty:key})}));
  expect(key).toBe('v4-normal');expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:key}).map(r=>r.id)).toEqual(['curve']);
  expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:'v3-normal'}).map(r=>r.id)).toEqual(['old']);
 });
});

it('prices successful manual and automatic repairs together, resets each wave, and preserves historical prices',()=>{
 const g=new Game(7,'roma',undefined,{campaignDifficultyRevision:true,chapter:2,waves:50}),w=g.w,b=g.bastionId,h=g.heroId;
 g.wave=20;const price=g.bastionPrice('repair')!;g.gold=1e6;w.x[h]=6;w.y[h]=0;w.hp[b]=w.maxHp[b]*.4;
 expect(g.upgradeBastion('repair',true)).toBe(true);
 expect(g.repairsThisWave).toBe(1);expect(g.bastionPrice('repair')).toBeCloseTo(price*1.3,0);
 const autoPrice=g.bastionPrice('repair')!,gold=g.gold;g.push({t:'autoRepair',on:true});w.hp[b]=w.maxHp[b]*.4;g.step();
 expect(g.autoRepair).toBe(true);expect(g.repairsThisWave).toBe(2);expect(g.gold).toBe(gold-autoPrice);
 g.wave=21;expect(g.repairsThisWave).toBe(0);expect(g.bastionPrice('repair')).toBeLessThan(autoPrice);
 const old=new Game(7,'roma',undefined,{chapter:2,waves:50});old.wave=20;
 expect(old.bastionPrice('repair')).toBeLessThan(price);expect(old.repairsThisWave).toBe(0);
});
