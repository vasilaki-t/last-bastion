import {afterEach,it,expect} from 'vitest';
import {content,expeditionHeroesV3,expeditionHeroesV4,validateContent} from '../../content/src/index';
import {Game,emptyBonus,readExpedition,heroStats} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const old={id:'solov11test',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const};
const newer={...old,soloBalance:1 as const};
afterEach(()=>clearSave(true));
it('solo revision changes only the two weak melee roles and keeps existing solo, campaign and group roster',()=>{
 expect(validateContent({...content,heroes:expeditionHeroesV4})).toEqual([]);
 for(const id of Object.keys(content.heroes)){
  const a=new Game(21,id,undefined,{expedition:old}),b=new Game(21,id,undefined,{expedition:newer});
  expect(a.hero.def).toBe(expeditionHeroesV3[id]);expect(b.hero.def).toBe(expeditionHeroesV4[id]);
  if(!['warrior','assassin'].includes(id))expect(expeditionHeroesV4[id]).toBe(expeditionHeroesV3[id]);
 }
 const coop=new Game(21,'warrior',undefined,{coop:['warrior','assassin'],expedition:{...newer,bonus:[emptyBonus(),emptyBonus()]}});
 expect(coop.expedition?.soloBalance).toBeUndefined();expect(coop.hero.def).toBe(expeditionHeroesV3.warrior);
 expect(readExpedition({...newer,aim:undefined},1)?.soloBalance).toBeUndefined();
});
it('warrior Counterattack grants real passive sustain and nearby Bastion armor aura, charge shields; assassin empowered strikes and escape heal',()=>{
 const a=new Game(21,'warrior',undefined,{expedition:old}),b=new Game(21,'warrior',undefined,{expedition:newer});
 for(const g of [a,b]){g.nextWaveIn=1e6;g.hero.skills.W=5;g.hero.skills.E=1;g.mana=g.maxMana();}
 const x=heroStats(a.hero,a.c),y=heroStats(b.hero,b.c);expect(y.lifesteal).toBeGreaterThan(x.lifesteal);expect(y.armor).toBeGreaterThan(x.armor);expect(y.bastionArmorAura).toBeGreaterThan(x.bastionArmorAura);
 b.push({t:'cast',key:'E',x:7,y:4});b.step();expect(b.shield).toBeGreaterThan(0);
 const rogue=new Game(21,'assassin',undefined,{expedition:newer});rogue.nextWaveIn=1e6;rogue.hero.skills.Q=1;rogue.hero.skills.E=1;rogue.mana=rogue.maxMana();const h=rogue.heroId;rogue.w.hp[h]-=200;const before=rogue.w.hp[h];
 rogue.push({t:'cast',key:'Q'});rogue.step();expect(rogue.w.hp[h]-before).toBeGreaterThan(50);const mid=rogue.w.hp[h];rogue.mana=rogue.maxMana();rogue.push({t:'cast',key:'E',x:5,y:4});rogue.step();expect(rogue.w.hp[h]-mid).toBeGreaterThan(30);
});
it('explicit revision persists command replay without changing old version or conflating rankings',async()=>{
 for(const expedition of [old,newer]){
  const meta={seed:21,hero:'warrior',difficulty:'easy',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(160);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.soloBalance).toBe(expedition===newer?1:undefined);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 }
 const oldRecord:RunEntry={id:'old',hero:'warrior',difficulty:'exp7-easy',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const key=expeditionBalanceRankId('easy',true,true,true,true,true,false,false,false,true);expect(key).toBe('exp11-easy');
 const rows=appendRun([oldRecord],{...oldRecord,id:'new',difficulty:key,at:2});
 expect(localRanking(rows,{difficulty:key,mode:'expedition',chapter:1})[0].id).toBe('new');
 expect(appendRun(rows,{...oldRecord,id:'invalid',mode:'expedition-coop',difficulty:key})).toEqual(rows);
});
