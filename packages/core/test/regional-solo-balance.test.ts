import {expect,it} from 'vitest';
import {regionalSoloFactor,expeditionCurvePressure,expeditionDifficulty,DIFFICULTY_IDS} from '@lb/content';
import {Game,emptyBonus,EXPEDITION_ROUTES,readExpedition} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {expeditionBalanceRankId,localRanking,appendRun} from '../../debug-view/src/history';
const base={id:'regional001',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
const next={...base,regionalBalance:1 as const};
it('opening waves unchanged, all six route peaks use fixed tested multipliers, no dynamic adjustment',()=>{
 for(const {id:route} of EXPEDITION_ROUTES)for(const difficulty of DIFFICULTY_IDS){
  const a=new Game(42,'warrior',undefined,{difficulty,expedition:{...base,route}}),b=new Game(42,'warrior',undefined,{difficulty,expedition:{...next,route}});
  for(const wave of [0,1,2,3,4,7,10]){
   a.wave=b.wave=wave;
   const p=expeditionCurvePressure(expeditionDifficulty[difficulty],difficulty,wave,route,true,true,true,regionalSoloFactor(route,difficulty));
   expect(b.diff.enemyHp).toBeCloseTo(p.enemyHp,8);expect(b.diff.enemyDmg).toBeCloseTo(p.enemyDmg,8);
   if(wave<=3||difficulty==='hell'||regionalSoloFactor(route,difficulty)===undefined){expect(a.diff.enemyHp).toBeCloseTo(b.diff.enemyHp,8);expect(a.diff.enemyDmg).toBeCloseTo(b.diff.enemyDmg,8);}
  }
 }
});
it('old, friend challenge, tactical, field, group and existing regional Hell remain separate',()=>{
 expect(readExpedition(base,1)?.regionalBalance).toBeUndefined();
 expect(readExpedition({...next,frontierOrders:1,fieldWorks:1},1)?.regionalBalance).toBeUndefined();
 expect(readExpedition({...next,hellCurve:1,route:'meadow'},1)?.regionalBalance).toBeUndefined();
 expect(readExpedition({...next,friendChallenge:1,id:'ch1warriornormalmeadow42',route:'meadow'},1)?.regionalBalance).toBeUndefined();
 expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.regionalBalance).toBeUndefined();
 const a=new Game(42,'warrior',undefined,{difficulty:'hell',expedition:base}),b=new Game(42,'warrior',undefined,{difficulty:'hell',expedition:next});expect(b.regionalBalance).toBe(false);expect(a.stateHash()).toBe(b.stateHash());
});
it('production version retains a deterministic actual command replay and separate rank',async()=>{
 const meta={seed:42,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition:{...next,route:'swamp' as const}};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
 const replay=await resume(()=>{},true);expect(replay?.regionalBalance).toBe(true);expect(replay?.stateHash()).toBe(g.stateHash());clearSave(true);
 const old=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true),fresh=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true,false,false,false,true);
 expect(old).toBe('exp14-normal');expect(fresh).toBe('exp18-normal');
 const row={id:'old',hero:'mage',difficulty:old,mode:'expedition' as const,chapter:4,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const rows=appendRun([row],{...row,id:'fresh',difficulty:fresh});expect(localRanking(rows,{difficulty:fresh,mode:'expedition',chapter:4}).map(x=>x.id)).toEqual(['fresh']);
 expect(appendRun(rows,{...row,id:'bad',difficulty:'exp18-hell'})).toEqual(rows);
 expect(appendRun(rows,{...row,id:'bad2',mode:'expedition-coop',difficulty:fresh})).toEqual(rows);
});
