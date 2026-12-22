import {afterEach,expect,it} from 'vitest';
import {content,expeditionHeroes,expeditionHeroesV2,validateContent} from '../../content/src/index';
import {Game,readExpedition,heroStats,newHero} from '../src';
import {persist,track,resume,clearSave,store} from '../../debug-view/src/save';
import {describeAbility} from '../../debug-view/src/abilityText';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const empty={str:0,agi:0,int:0};
const old={id:'expbalance2',bonus:[empty],tactics:1 as const,route:'meadow' as const};
const revised={...old,balance:2 as const};
afterEach(()=>clearSave(true));
it('new roster only changes Sokol and Niva; legacy, base and campaign data are untouched',()=>{
 expect(validateContent({...content,heroes:expeditionHeroesV2})).toEqual([]);
 for(const id of Object.keys(content.heroes)){
  const previous=new Game(21,id,undefined,{expedition:old});
  const latest=new Game(21,id,undefined,{expedition:revised});
  expect(previous.hero.def).toBe(expeditionHeroes[id]);
  expect(latest.hero.def).toBe(expeditionHeroesV2[id]);
  if(id!=='sokol'&&id!=='niva')expect(latest.hero.def).toBe(previous.hero.def);
 }
 expect(expeditionHeroes.sokol.abilities.find(a=>a.key==='W')?.effects?.map(e=>e.type)).toEqual(['blink']);
 expect(content.heroes.sokol.baseHp).toBe(178);expect(expeditionHeroesV2.sokol.baseHp).toBe(248);
 expect(expeditionHeroes.niva.abilities.find(a=>a.key==='W')?.effects?.[0].radius).toBe(4.6);
 expect(expeditionHeroesV2.niva.abilities.find(a=>a.key==='W')?.effects?.[0].radius).toBe(5.5);
});
it('Sokol escape restores health and grants an actual shield while old roll does neither',()=>{
 for(const expedition of [old,revised]){
  const g=new Game(3,'sokol',undefined,{expedition}),h=g.heroId,w=g.w;
  g.hero.skills.W=1;g.mana=g.maxMana();w.hp[h]-=180;const before=w.hp[h];g.nextWaveIn=1e6;
  g.push({t:'cast',key:'W'});g.step();
  expect(g.events.some(e=>e.t==='cast'&&e.key==='W')).toBe(true);
  const shield=(g as unknown as {shield:number}).shield;
  if(expedition===revised){expect(w.hp[h]-before).toBeGreaterThan(60);expect(shield).toBeGreaterThan(90);}
  else{expect(shield).toBe(0);expect(w.hp[h]-before).toBeLessThan(2);}
 }
});
it('passive regeneration, life steal and spell vamp are active and described in skill metadata',()=>{
 for(const id of ['sokol','niva']){
  const a=newHero(expeditionHeroes[id],content,false),b=newHero(expeditionHeroesV2[id],content,false);a.skills.E=b.skills.E=10;
  const before=heroStats(a,content),after=heroStats(b,content);
  expect(after.hpRegen).toBeGreaterThan(before.hpRegen);
  if(id==='sokol')expect(after.lifesteal-before.lifesteal).toBeCloseTo(.08);
  else expect(after.spellVamp-before.spellVamp).toBeCloseTo(.10);
  expect(describeAbility(expeditionHeroesV2[id].abilities.find(a=>a.key==='E')!,10)).toContain('вампиризм');
 }
});
it('Niva healing grove actually reaches allies 5 metres away only in the new expedition',()=>{
 for(const expedition of [old,revised]){
  const g=new Game(81,'niva',undefined,{expedition:{...expedition,bonus:[empty,empty]},coop:['niva','sokol']}),w=g.w,[niva,ally]=g.heroIds();
  w.x[niva]=10;w.y[niva]=0;w.x[ally]=15.1;w.y[ally]=0;w.hp[ally]-=150;g.hero.skills.W=1;g.mana=g.maxMana();g.nextWaveIn=1e8;g.refreshGrid();
  const hp=w.hp[ally];g.push({t:'cast',key:'W',p:0});g.run(70);
  if(expedition===revised)expect(w.hp[ally]-hp).toBeGreaterThan(40);else expect(w.hp[ally]-hp).toBeLessThan(10);
 }
});
it('old and new expedition command logs each retain metadata and exact replay hash',async()=>{
 expect(readExpedition({...old,balance:17},1)?.balance).toBeUndefined();
 for(const expedition of [old,revised])for(const hero of ['sokol','niva']){
  const meta={seed:23,hero,difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
  const raw=JSON.parse(store().getItem('lb_expedition_run_v1')!);expect(raw.expedition.balance).toBe(expedition===revised?2:undefined);
  const r=await resume(()=>{},true);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.hero.def).toBe(expedition===revised?expeditionHeroesV2[hero]:expeditionHeroes[hero]);clearSave(true);
 }
});
it('new revision uses separate local rankings without discarding old records',()=>{
 const previous:RunEntry={id:'old',hero:'sokol',difficulty:'v2-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const key=expeditionBalanceRankId('normal');
 const rows=readHistory(JSON.stringify({version:1,runs:appendRun([previous],{...previous,id:'new',difficulty:key,at:2,kills:90})}));
 expect(rows.length).toBe(2);expect(localRanking(rows,{difficulty:key,mode:'expedition',chapter:1})[0].id).toBe('new');expect(localRanking(rows,{difficulty:'v2-normal',mode:'expedition',chapter:1})[0].id).toBe('old');
 expect(appendRun([],{...previous,mode:'solo',difficulty:key})).toEqual([]);
});
it('new mixed party is deterministic across all 4 views',()=>{
 const heroes=['sokol','niva','archer','druid'];const opts={expedition:{...revised,bonus:heroes.map(()=>empty)},coop:heroes};
 const a=new Game(86,'sokol',undefined,opts),b=new Game(86,'sokol',undefined,opts);
 for(let i=0;i<180;i++){if(i===5)for(const g of [a,b])g.push({t:'callWave',p:0});a.step();b.step();a.view(i%4);b.view((i+1)%4);if(i%20===0)expect(a.stateHash()).toBe(b.stateHash());}
});
