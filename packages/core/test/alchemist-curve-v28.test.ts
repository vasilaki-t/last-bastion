import {describe,it,expect} from 'vitest';
import {Game,emptyBonus,readExpedition,type ExpeditionRun} from '../src/index';
import {alchemistSoloPressure} from '@lb/content';
import {rankDifficultyName,readHistory,type RunEntry} from '../../debug-view/src/history';
import {expeditionInsights} from '../../debug-view/src/journalInsights';
const e:ExpeditionRun={id:'alchemcurve',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
describe('alchemist solo v28',()=>{
 it('preserves earlier in-flight normal games exactly',()=>{
  const g=new Game(927321,'alchemist',undefined,{autoLearn:true,difficulty:'normal',expedition:e});
  g.push({t:'autoRepair',on:true});g.push({t:'autoGear',config:{style:'balanced',reserve:1}});g.push({t:'callWave'});
  for(let i=0;i<1200;i++){g.step();g.events.length=0;}
  expect(g.stateHash()).toBe('b93326bb');
 });
 it('changes only late pressure in new solo alchemist runs',()=>{
  const g=new Game(42,'alchemist',undefined,{difficulty:'normal',expedition:{...e,alchemistCurve:1}});
  const old=new Game(42,'alchemist',undefined,{difficulty:'normal',expedition:e});
  expect(g.expedition?.alchemistCurve).toBe(1);g.wave=3;old.wave=3;expect(g.diff.enemyHp).toBe(old.diff.enemyHp);
  g.wave=10;old.wave=10;expect(g.diff.enemyHp).toBeCloseTo(old.diff.enemyHp*1.06);expect(g.diff.enemyDmg).toBeCloseTo(old.diff.enemyDmg*1.06);
  const other=new Game(42,'warrior',undefined,{difficulty:'normal',expedition:{...e,alchemistCurve:1}});expect(other.expedition?.alchemistCurve).toBeUndefined();
  expect(readExpedition({...e,alchemistCurve:1,hellBalance:1,regionalBalance:undefined},1)?.alchemistCurve).toBeUndefined();
  expect(readExpedition({...e,alchemistCurve:1,bossHunt:1},1)?.alchemistCurve).toBeUndefined();
  expect(alchemistSoloPressure({enemyHp:2,enemyDmg:2},'hard',10).enemyHp).toBeCloseTo(2.05);
 });
 it('keeps previous scores available but separates the new balance view',()=>{
  const base:RunEntry={id:'base',hero:'alchemist',difficulty:'exp26-normal',mode:'expedition',chapter:1,wave:10,level:40,kills:100,won:true,at:1,seconds:60};
  const rows=[base,{...base,id:'new',difficulty:'exp28-normal',won:false,at:2},{...base,id:'warrior',hero:'warrior'},{...base,id:'hell',difficulty:'exp26-hell'}];
  expect(rankDifficultyName('exp28-normal')).toBeTruthy();
  expect(readHistory(JSON.stringify({version:1,runs:rows}))).toHaveLength(4);
  expect(expeditionInsights(rows,'all').played).toBe(4);expect(expeditionInsights(rows,'current').played).toBe(3);
 });
});
