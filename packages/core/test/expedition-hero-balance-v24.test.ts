import {expect,it,afterEach} from 'vitest';
import {content,expeditionHeroesV6,expeditionHeroesV7,expeditionHeroesV5} from '@lb/content';
import {Game,emptyBonus,readExpedition} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
const old={id:'herobalance24',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:1 as const,manaBelt:2 as const};
const next={...old,heroBalance:2 as const};
const changed=['warrior','vera','niva','stoneguard','ravna','mage','druid','chronist'];
afterEach(()=>clearSave(true));
it('new v7 kits are explicit, only eight adjusted, original roster/old saves/other rules unchanged',()=>{
 expect(readExpedition(next,1)?.heroBalance).toBe(2);expect(readExpedition(next,1)?.manaBelt).toBe(2);
 expect(readExpedition({...next,manaBelt:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,friendChallenge:2},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,bossHunt:1},1)?.heroBalance).toBeUndefined();
 expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.heroBalance).toBeUndefined();
 for(const id of Object.keys(content.heroes)){
  const a=new Game(47,id,undefined,{expedition:old}),b=new Game(47,id,undefined,{expedition:next});
  expect(a.hero.def).toEqual(expeditionHeroesV6[id]);expect(b.hero.def).toEqual(expeditionHeroesV7[id]);
  expect(b.diff).toEqual(a.diff);expect(b.hero.def.abilities.map(x=>x.id)).toEqual(a.hero.def.abilities.map(x=>x.id));
  if(changed.includes(id))expect(b.hero.def).not.toEqual(a.hero.def);else expect(b.hero.def).toEqual(a.hero.def);
  expect(new Game(47,id,undefined,{expedition:{...next,bossHunt:1}}).hero.def).toEqual(expeditionHeroesV5[id]);
 }
});
it('real command logs restore v23 and v24 separately, local history stays distinct',async()=>{
 for(const expedition of [old,next]){
  const meta={seed:44,hero:'vera',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(100);persist(true);
  const r=await resume(()=>{},true);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expedition?.heroBalance).toBe(expedition.heroBalance);clearSave(true);
 }
 const a:RunEntry={id:'testhero23',hero:'vera',difficulty:'exp23-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:50,won:true,at:1,seconds:100};
 expect(readHistory(JSON.stringify({version:1,runs:[a,{...a,id:'testhero24',difficulty:'exp24-normal'}]}))).toHaveLength(2);
});
