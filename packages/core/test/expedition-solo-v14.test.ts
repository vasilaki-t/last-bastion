import {afterEach,expect,it} from 'vitest';
import {content,expeditionHeroesV3,expeditionHeroesV4,expeditionHeroesV5,validateContent} from '@lb/content';
import {Game,emptyBonus,readExpedition} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const old={id:'solov14test',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:1 as const,scrollBelt:1 as const};
const next={...old,soloBalance:2 as const};
afterEach(()=>clearSave(true));
it('new solo roster covers all 22 heroes without altering prior solo and group versions',()=>{
 expect(validateContent({...content,heroes:expeditionHeroesV5})).toEqual([]);
 for(const hero of Object.keys(content.heroes)){
  const a=new Game(21,hero,undefined,{expedition:old}),b=new Game(21,hero,undefined,{expedition:next});
  expect(a.hero.def).toBe(expeditionHeroesV4[hero]);expect(b.hero.def).toBe(expeditionHeroesV5[hero]);
  expect(b.hero.def===a.hero.def).toBe(!['sokol','mirra','lera','frostwitch','shaman','huntress'].includes(hero));
  expect(a.scrollBelt&&b.scrollBelt).toBe(true);expect(a.stateHash()).not.toBe(b.stateHash());
 }
 expect(readExpedition({...next,scrollBelt:undefined},1)?.soloBalance).toBeUndefined();
 expect(readExpedition({...next,aim:undefined},1)?.soloBalance).toBeUndefined();
 const group=new Game(21,'sokol',undefined,{coop:['sokol','mirra'],expedition:{...next,bonus:[emptyBonus(),emptyBonus()],party:1,bond:1,groupCurve:1}});
 expect(group.expedition?.soloBalance).toBeUndefined();expect(group.hero.def).toBe(expeditionHeroesV3.sokol);expect(group.scrollBelt).toBe(true);
});
it('Sokol launches extra actual projectiles and Shaman totem damages enemies while healing',()=>{
 for(const expedition of [old,next]){
  const g=new Game(21,'sokol',undefined,{expedition});g.nextWaveIn=1e6;g.hero.skills.Q=1;g.mana=g.maxMana();
  g.push({t:'cast',key:'Q',x:12,y:0});g.step();
  expect((g as any).missiles.length).toBe(expedition===next?2:1);
  const s=new Game(21,'shaman',undefined,{expedition});s.nextWaveIn=1e6;
  s.w.x[s.heroId]=15;s.w.y[s.heroId]=15;s.w.dmg[s.heroId]=0;s.w.hp[s.heroId]-=100;s.hero.skills.W=1;s.mana=s.maxMana();
  const enemy=s.spawnEnemyAt('plate',17,15);s.w.maxHp[enemy]=s.w.hp[enemy]=1e5;s.w.speed[enemy]=s.w.dmg[enemy]=0;s.refreshGrid();
  const hp=s.w.hp[s.heroId];s.push({t:'cast',key:'W'});s.run(20);
  expect(s.w.hp[s.heroId]).toBeGreaterThan(hp);if(expedition===next)expect(s.w.hp[enemy]).toBeLessThan(1e5);
  else expect(s.w.hp[enemy]).toBe(1e5);
 }
});
it('old and new recorded commands resume exactly, and scored ranks remain separate',async()=>{
 for(const expedition of [old,next]){
  const meta={seed:21,hero:'sokol',difficulty:'normal',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);
  track(g,meta);g.push({t:'buy',item:'return_scroll',plaza:true});g.push({t:'callWave'});g.run(180);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.soloBalance).toBe(expedition.soloBalance);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 }
 const a=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true);
 const b=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true);
 expect(a).toBe('exp12-normal');expect(b).toBe('exp14-normal');
 const row:RunEntry={id:'old',hero:'sokol',difficulty:a,mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const rows=readHistory(JSON.stringify({version:1,runs:appendRun([row],{...row,id:'new',difficulty:b,at:2})}));
 expect(rows).toHaveLength(2);expect(localRanking(rows,{difficulty:b,mode:'expedition',chapter:1}).map(x=>x.id)).toEqual(['new']);expect(appendRun(rows,{...row,id:'bad',mode:'expedition-coop',difficulty:b})).toEqual(rows);
});
