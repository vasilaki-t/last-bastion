import {expect,it,afterEach} from 'vitest';
import {regionalV25Factor,regionalV27Factor,EXPEDITION_HARD_V27,expeditionHeroesV8} from '@lb/content';
import {Game,emptyBonus,readExpedition,EXPEDITION_ROUTES} from '../src';
import {clearSave,track,persist,resume} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
import {expeditionInsights} from '../../debug-view/src/journalInsights';
const old={id:'hardregional27',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:4 as const,manaBelt:2 as const};
const next={...old,heroBalance:5 as const};
afterEach(()=>clearSave(true));
it('changes only the hard late-wave pressure in new solo, same heroes and first three waves',()=>{
 expect(readExpedition(next,1)?.heroBalance).toBe(5);expect(readExpedition({...next,bossHunt:1},1)?.heroBalance).toBeUndefined();expect(readExpedition({...next,manaBelt:1},1)?.heroBalance).toBeUndefined();
 for(const route of EXPEDITION_ROUTES.map(r=>r.id))for(const difficulty of ['easy','normal','hard','hell']){
  const rules={...old,route,...(difficulty==='hell'?{hellBalance:1 as const,regionalBalance:undefined}:{})};
  const a=new Game(4,'warrior',undefined,{expedition:rules,difficulty}),b=new Game(4,'warrior',undefined,{expedition:{...rules,heroBalance:5},difficulty});
  expect(a.hero.def).toEqual(expeditionHeroesV8.warrior);expect(b.hero.def).toEqual(a.hero.def);
  for(const wave of [1,2,3,4,10]){a.wave=b.wave=wave;if(difficulty!=='hard'||wave<=3){expect(a.diff.enemyHp).toBe(b.diff.enemyHp);expect(a.diff.enemyDmg).toBe(b.diff.enemyDmg);}}
  expect(regionalV27Factor(route,difficulty)).toBeCloseTo(regionalV25Factor(route,difficulty)!*(difficulty==='hard'?EXPEDITION_HARD_V27[route]:1));
 }
});
it('hard v27 records separate, unchanged v26 tiers remain current, both replay intact',async()=>{
 for(const expedition of [old,next]){
  const meta={seed:44,hero:'warrior',difficulty:'hard',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(100);persist(true);const r=await resume(()=>{},true);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expedition?.heroBalance).toBe(expedition.heroBalance);clearSave(true);
 }
 const row:RunEntry={id:'v26run',hero:'warrior',difficulty:'exp26-hard',mode:'expedition',chapter:1,wave:10,level:30,kills:10,won:false,at:1,seconds:100};
 const rows=readHistory(JSON.stringify({version:1,runs:[row,{...row,id:'v27run',difficulty:'exp27-hard'},{...row,id:'normal',difficulty:'exp26-normal'},{...row,id:'bad',difficulty:'exp27-normal'}]}));
 expect(rows).toHaveLength(3);expect(expeditionInsights(rows).played).toBe(2);expect(expeditionInsights(rows,'all').played).toBe(3);
});
