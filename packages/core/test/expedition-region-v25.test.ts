import {expect,it,afterEach} from 'vitest';
import {content,expeditionHeroesV7,regionalV25Factor,heroBalanceSoloFactor,EXPEDITION_REGION_V25,DIFFICULTY_IDS} from '@lb/content';
import {Game,emptyBonus,readExpedition,EXPEDITION_ROUTES} from '../src';
import {clearSave,track,persist,resume} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
const old={id:'regionaltest25',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:2 as const,manaBelt:2 as const};
const next={...old,heroBalance:3 as const};
afterEach(()=>clearSave(true));
it('uses fixed per-region difficulty for new ordinary solo only; opening and hero kits unchanged',()=>{
 expect(readExpedition(next,1)?.heroBalance).toBe(3);
 expect(readExpedition({...next,manaBelt:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,bossHunt:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,friendChallenge:2},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,frontierOrders:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.heroBalance).toBeUndefined();
 for(const route of EXPEDITION_ROUTES.map(r=>r.id))for(const difficulty of DIFFICULTY_IDS){
  const rule={...old,route,...(difficulty==='hell'?{hellBalance:1 as const,regionalBalance:undefined}:{})};
  const a=new Game(4,'vera',undefined,{difficulty,expedition:rule}),b=new Game(4,'vera',undefined,{difficulty,expedition:{...rule,heroBalance:3}});
  expect(b.hero.def).toEqual(expeditionHeroesV7.vera);expect(b.hero.def).toEqual(a.hero.def);
  for(const wave of [1,2,3]){a.wave=b.wave=wave;expect(b.diff.enemyHp).toEqual(a.diff.enemyHp);expect(b.diff.enemyDmg).toEqual(a.diff.enemyDmg);}
  a.wave=b.wave=10;const m=EXPEDITION_REGION_V25[difficulty][route];
  expect(regionalV25Factor(route,difficulty)).toBeCloseTo(heroBalanceSoloFactor(route,difficulty)!*m);
  if(m>1)expect(b.diff.enemyHp).toBeGreaterThanOrEqual(a.diff.enemyHp);else expect(b.diff.enemyHp).toBeLessThanOrEqual(a.diff.enemyHp);
 }
});
it('preserves older v24 command logs; new v25 replays and stays separate in journal',async()=>{
 for(const expedition of [old,next]){
  const meta={seed:44,hero:'vera',difficulty:'normal',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);
  track(g,meta);g.push({t:'callWave'});g.run(100);persist(true);const r=await resume(()=>{},true);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expedition?.heroBalance).toBe(expedition.heroBalance);clearSave(true);
 }
 const row:RunEntry={id:'v24run',hero:'vera',difficulty:'exp24-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:10,won:false,at:1,seconds:100};
 expect(readHistory(JSON.stringify({version:1,runs:[row,{...row,id:'v25run',difficulty:'exp25-normal'}]}))).toHaveLength(2);
});
