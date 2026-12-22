import {afterEach,describe,expect,it} from 'vitest';
import {campaignHeroes,CAMPAIGN_TUNED_IDS,content,expeditionHeroes,validateContent} from '@lb/content';
import {Game,type Command} from '../src';
import {clearSave,persist,resume,store,track} from '../../debug-view/src/save';
import {chapterEntry,checkpointMeta,readChapterCheckpoint,writeChapterCheckpoint} from '../../debug-view/src/campaignCheckpoint';
import {describeAbility} from '../../debug-view/src/abilityText';
import {balanceRankId,appendRun,readHistory,localRanking,type RunEntry} from '../../debug-view/src/history';
afterEach(()=>{clearSave();store().removeItem('lb_next_v1');});
describe('campaign hero role revision',()=>{
 it('changes the five intended heroes without changing expedition, story or historical definitions',()=>{
  expect(CAMPAIGN_TUNED_IDS).toEqual(['ravna','mirra','vera','sokol','niva']);
  expect(validateContent({...content,heroes:campaignHeroes})).toEqual([]);
  for(const hero of Object.keys(content.heroes)){
   const changed=CAMPAIGN_TUNED_IDS.includes(hero);
   expect(campaignHeroes[hero]===content.heroes[hero]).toBe(!changed);
   const g=new Game(71,hero);expect(g.hero.def).toBe(campaignHeroes[hero]);expect(g.campaignHeroTuning).toBe(true);
   const old=new Game(71,hero,undefined,{campaignHeroTuning:false});
   expect(old.hero.def).toBe(content.heroes[hero]);expect(old.campaignHeroTuning).toBe(false);
   expect(new Game(71,hero,undefined,{waves:5}).hero.def).toBe(content.heroes[hero]);
   expect(new Game(71,hero,undefined,{endless:true}).hero.def).toBe(content.heroes[hero]);
   const exp=new Game(71,hero,undefined,{expedition:{id:'rolecheck71',bonus:[{str:0,agi:0,int:0}]}});
   expect(exp.hero.def).toBe(expeditionHeroes[hero]);expect(exp.campaignHeroTuning).toBe(false);
  }
 });
 it('Ravna heals Bastion and hits nearby enemies with her new shield without affecting the old move',()=>{
  for(const tuned of [true,false]){
   const g=new Game(11,'ravna',undefined,{campaignHeroTuning:tuned}),w=g.w,h=g.heroId,b=g.bastionId;
   w.x[h]=20;w.y[h]=18;const e=g.spawnEnemyAt('raider',22,18);w.hp[e]=w.maxHp[e]=10000;w.hp[b]=w.maxHp[b]-500;
   g.hero.skills.W=1;g.mana=10000;g.refreshGrid();const hp=w.hp[b];
   expect(g.cast('W')).toBe(true);expect(g.shield).toBeGreaterThan(0);
   expect(w.hp[b]>hp).toBe(tuned);expect(w.hp[e]<10000).toBe(tuned);
  }
 });
 it('Vera’s shield strikes and empowers, Niva’s grove heals while dealing damage, Mirra’s zone really grows, Sokol bounces more',()=>{
  const v=new Game(11,'vera'),w=v.w,h=v.heroId;w.x[h]=20;w.y[h]=18;
  const e=v.spawnEnemyAt('raider',22,18);w.hp[e]=w.maxHp[e]=1e5;v.hero.skills.W=1;v.mana=10000;v.refreshGrid();
  expect(v.cast('W')).toBe(true);expect(v.shield).toBeGreaterThan(0);expect(v.buff.damage).toBeGreaterThan(.15);expect(w.hp[e]).toBeLessThan(1e5);
  expect(describeAbility(v.ability('W')!,1)).toContain('усиление');
  const n=new Game(11,'niva'),nw=n.w,nh=n.heroId;nw.x[nh]=20;nw.y[nh]=18;const target=n.spawnEnemyAt('raider',22,18);nw.hp[target]=nw.maxHp[target]=1e5;n.hero.skills.W=1;n.mana=10000;nw.hp[nh]=nw.maxHp[nh]*.4;n.refreshGrid();const hp=nw.hp[nh];expect(n.cast('W')).toBe(true);n.run(12);expect(nw.hp[nh]).toBeGreaterThan(hp);expect(nw.hp[target]).toBeLessThan(1e5);expect(describeAbility(n.ability('W')!,1)).toContain('урон 38/с');
  const m=new Game(11,'mirra');m.hero.skills.W=1;m.mana=10000;expect(m.cast('W',3,2)).toBe(true);expect(m.debugShapes().zones[0].r).toBe(5.5);
  const s=new Game(11,'sokol');expect(s.ability('E')?.ricochetBounces?.[0]).toBe(2);expect(content.heroes.sokol.abilities.find(a=>a.key==='E')?.ricochetBounces?.[0]).toBe(1);
 });
 it('exactly preserves older saves, new logs, chapter-entry retries and co-op role revision',async()=>{
  for(const tuning of [false,true]){
   const meta={seed:42,hero:'mirra',difficulty:'normal',endless:false,waves:20,campaignHeroTuning:tuning},g=new Game(meta.seed,meta.hero,undefined,meta);
   const commands:[number,Command][]=[[0,{t:'learn',key:'Q'}],[10,{t:'callWave'}],[100,{t:'cast',key:'Q'}]];
   track(g,meta);for(let i=0;i<400;i++){for(const [at,c] of commands)if(g.tick===at)g.push(c);g.step();}
   persist(true);const d=JSON.parse(store().getItem('lb_run_v1')!);expect(d.campaignHeroTuning).toBe(tuning);
   if(!tuning){delete d.campaignHeroTuning;store().setItem('lb_run_v1',JSON.stringify(d));}
   const restored=await resume(()=>{});
   expect(restored?.campaignHeroTuning).toBe(tuning);expect(restored?.stateHash()).toBe(g.stateHash());
   const cp=chapterEntry(g,meta)!;expect(writeChapterCheckpoint(store(),cp)).toBe(true);
   const retry=checkpointMeta(readChapterCheckpoint(store())!,44);expect(retry.campaignHeroTuning).toBe(tuning);
   expect(new Game(retry.seed,retry.hero,undefined,retry).hero.def).toBe(g.hero.def);
  }
  const a=new Game(1,'mirra',undefined,{coop:['mirra','ravna','vera']}),b=new Game(1,'mirra',undefined,{coop:['mirra','ravna','vera']});
  for(const g of [a,b]){for(let p=0;p<3;p++){g.view(p);expect(g.hero.def).toBe(campaignHeroes[g.heroClassOf(p)]);g.push({p,t:'learn',key:'Q'});}g.run(60);}
  expect(a.stateHash()).toBe(b.stateHash());
 });
 it('keeps newer and previous records apart instead of rewriting history',()=>{
  const base:RunEntry={id:'old',hero:'mirra',difficulty:balanceRankId('normal',false),mode:'solo',chapter:1,wave:50,won:true,level:30,kills:100,at:1,seconds:100};
  const key=balanceRankId('normal',false,true),rows=readHistory(JSON.stringify({version:1,runs:appendRun([base],{...base,id:'new',difficulty:key,wave:30,won:false,at:2})}));
  expect(rows).toHaveLength(2);expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:key}).map(r=>r.id)).toEqual(['new']);
  expect(localRanking(rows,{mode:'solo',chapter:1,difficulty:'v2-normal'}).map(r=>r.id)).toEqual(['old']);
 });
});
