import {expect,it} from 'vitest';
import {content,expeditionHeroesV5,expeditionHeroesV6,validateContent} from '@lb/content';
import {Game,emptyBonus,readExpedition,type ExpeditionRun} from '../src';
const old:ExpeditionRun={id:'herobalance01',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1};
it('uses new hero roster only for an explicitly versioned ordinary solo run',()=>{
 expect(validateContent({...content,heroes:expeditionHeroesV6})).toEqual([]);
 expect(readExpedition({...old,heroBalance:1},1)?.heroBalance).toBe(1);
 expect(readExpedition({...old,heroBalance:1,bossHunt:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...old,heroBalance:1,frontierOrders:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...old,id:'ch1herobala01',heroBalance:1,friendChallenge:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...old,heroBalance:1,bonus:[emptyBonus(),emptyBonus()]},2)?.heroBalance).toBeUndefined();
 expect(readExpedition({...old,heroBalance:1,regionalBalance:undefined},1)?.heroBalance).toBeUndefined();
 for(const id of Object.keys(content.heroes)){
  const a=new Game(54,id,undefined,{difficulty:'normal',expedition:old}),b=new Game(54,id,undefined,{difficulty:'normal',expedition:{...old,heroBalance:1}});
  expect(a.hero.def).toEqual(expeditionHeroesV5[id]);expect(b.hero.def).toEqual(expeditionHeroesV6[id]);expect(a.stateHash()).not.toBe(b.stateHash());
  const c=new Game(54,id,undefined,{difficulty:'normal',expedition:{...old,bossHunt:1,heroBalance:1}});expect(c.hero.def).toEqual(expeditionHeroesV5[id]);
 }
});
import {expeditionBalanceRankId,rankDifficultyName} from '../../debug-view/src/history';
import {heroBalanceSoloFactor,expeditionCurvePressure,expeditionDifficulty,regionalSoloFactor} from '@lb/content';
it('isolates late pressure and versioned records from older runs',()=>{
 const factors=['easy','normal','hard','hell'] as const;
 for(const d of factors){
  const before=expeditionCurvePressure(expeditionDifficulty[d],d,3,'meadow',true,true,true,regionalSoloFactor('meadow',d));
  const after=expeditionCurvePressure(expeditionDifficulty[d],d,3,'meadow',true,true,true,heroBalanceSoloFactor('meadow',d));expect(after).toEqual(before);
  const rank=expeditionBalanceRankId(d,true,true,true,true,true,false,false,false,true,true,true,false,false,false,d!=='hell',d==='hell',false,true);
  expect(rank).toBe('exp21-'+d);expect(rankDifficultyName(rank)).toContain('v21');
 }
 expect(expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true,false,false,false,true,false,false,false)).toBe('exp18-normal');
});
