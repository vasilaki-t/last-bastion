import {expect,it,afterEach} from 'vitest';
import {content,expeditionHeroesV7,expeditionHeroesV8,expeditionHeroesV5} from '@lb/content';
import {Game,emptyBonus,readExpedition,EXPEDITION_ROUTES} from '../src';
import {clearSave,track,persist,resume} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
const old={id:'v26herobalance',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:3 as const,manaBelt:2 as const};
const next={...old,heroBalance:4 as const},changed=['berserk','assassin','warrior','vera','stoneguard','necromancer','mage','shaman','alchemist'];
afterEach(()=>clearSave(true));
it('eight previously established kits plus the new Alchemist, regional pressure unchanged, previous versions remain exact',()=>{
 expect(readExpedition(next,1)?.heroBalance).toBe(4);expect(readExpedition({...next,manaBelt:1},1)?.heroBalance).toBeUndefined();
 for(const override of [{bossHunt:1 as const},{frontierOrders:1 as const},{friendChallenge:2 as const}])expect(readExpedition({...next,...override},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.heroBalance).toBeUndefined();
 for(const id of Object.keys(content.heroes)){
  const a=new Game(4,id,undefined,{expedition:old}),b=new Game(4,id,undefined,{expedition:next});
  expect(a.hero.def).toEqual(expeditionHeroesV7[id]);expect(b.hero.def).toEqual(expeditionHeroesV8[id]);
  expect(a.hero.def.abilities.map(x=>x.id)).toEqual(b.hero.def.abilities.map(x=>x.id));
  if(changed.includes(id))expect(b.hero.def).not.toEqual(a.hero.def);else expect(b.hero.def).toEqual(a.hero.def);
  expect(new Game(4,id,undefined,{expedition:{...next,bossHunt:1}}).hero.def).toEqual(expeditionHeroesV5[id]);
 }
 for(const route of EXPEDITION_ROUTES.map(r=>r.id))for(const difficulty of ['easy','normal','hard','hell']){
  const rules={...old,route,...(difficulty==='hell'?{hellBalance:1 as const,regionalBalance:undefined}:{})};
  const a=new Game(4,'warrior',undefined,{expedition:rules,difficulty}),b=new Game(4,'warrior',undefined,{expedition:{...rules,heroBalance:4},difficulty});
  for(const wave of [1,4,7,10]){a.wave=b.wave=wave;expect(a.diff.enemyHp).toEqual(b.diff.enemyHp);expect(a.diff.enemyDmg).toEqual(b.diff.enemyDmg);}
 }
});
it('replay saves both kit versions independently without mixing local ranks',async()=>{
 for(const expedition of [old,next]){
  const meta={seed:44,hero:'warrior',difficulty:'normal',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(100);persist(true);const r=await resume(()=>{},true);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expedition?.heroBalance).toBe(expedition.heroBalance);clearSave(true);
 }
 const row:RunEntry={id:'v25run',hero:'warrior',difficulty:'exp25-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:10,won:false,at:1,seconds:100};
 expect(readHistory(JSON.stringify({version:1,runs:[row,{...row,id:'v26run',difficulty:'exp26-normal'}]}))).toHaveLength(2);
});
