import {expect,it,afterEach} from 'vitest';
import {expeditionHeroesV8,expeditionHeroesArcherHard,expeditionHeroesArcherHell,content} from '@lb/content';
import {Game,emptyBonus,readExpedition,type ExpeditionRun} from '../src';
import {track,persist,resume,clearSave} from '../../debug-view/src/save';
import {readHistory,rankDifficultyName,type RunEntry} from '../../debug-view/src/history';
import {expeditionInsights} from '../../debug-view/src/journalInsights';
const hard:ExpeditionRun={id:'archerkit123',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:5,manaBelt:2};
const hell:ExpeditionRun={...hard,regionalBalance:undefined,hellBalance:1,heroBalance:4};
afterEach(()=>clearSave(true));
it('archer v33 is restricted to new ordinary solo hard/hell; old kits, other heroes, co-op and challenges unchanged',()=>{
 expect(readExpedition({...hard,archerKit:1},1)?.archerKit).toBe(1);
 expect(readExpedition({...hell,archerKit:1},1)?.archerKit).toBe(1);
 for(const x of [{heroBalance:4 as const},{bossHunt:1 as const},{frontierOrders:1 as const},{friendChallenge:2 as const},{manaBelt:1 as const}])expect(readExpedition({...hard,...x,archerKit:1},1)?.archerKit).toBeUndefined();
 expect(readExpedition({...hard,bonus:[emptyBonus(),emptyBonus()],archerKit:1},2)?.archerKit).toBeUndefined();
 const mage=new Game(47,'mage',undefined,{difficulty:'hard',expedition:{...hard,archerKit:1}});expect(mage.expedition?.archerKit).toBeUndefined();
 for(const id of Object.keys(content.heroes).filter(id=>id!=='archer')){
  expect(expeditionHeroesArcherHard[id]).toBe(expeditionHeroesV8[id]);
  expect(expeditionHeroesArcherHell[id]).toBe(expeditionHeroesV8[id]);
 }
 for(const difficulty of ['normal','easy','hell'])expect(new Game(47,'archer',undefined,{difficulty,expedition:{...hard,archerKit:1}}).expedition?.archerKit).toBeUndefined();
 for(const [difficulty,expedition,roster] of [['hard',hard,expeditionHeroesArcherHard],['hell',hell,expeditionHeroesArcherHell]] as const){
  const a=new Game(47,'archer',undefined,{difficulty,expedition}),b=new Game(47,'archer',undefined,{difficulty,expedition:{...expedition,archerKit:1}});
  expect(a.hero.def).toEqual(expeditionHeroesV8.archer);expect(b.hero.def).toEqual(roster.archer);
  expect(a.ability('E')!.effects!.some(e=>e.type==='shield')).toBe(false);
  expect(b.ability('E')!.effects!.find(e=>e.type==='shield')!.duration).toBe(difficulty==='hell'?3:2.5);
  expect(b.ability('Q')!.damage![0]).toBe(Math.round(a.ability('Q')!.damage![0]*(difficulty==='hell'?1.05:1.03)*100)/100);
  expect(b.ability('Q')!.effects!.find(e=>e.type==='projectiles')!.hitRadius).toBe(difficulty==='hell'?.65:.63);
  const g=b;g.hero.skills.E=1;g.hero.level=18;g.syncHero(true);g.mana=10000;g.w.x[g.heroId]=40;g.w.y[g.heroId]=40;g.facing={x:1,y:0};
  expect(g.cast('E')).toBe(true);expect(g.shield).toBeGreaterThan(0);expect(g.shieldT).toBe(difficulty==='hell'?3:2.5);
 }
});
it('old and new Archer command logs resume exactly, current ranks separate only hard/hell',async()=>{
 for(const difficulty of ['hard','hell'] as const)for(const marker of [undefined,1] as const){
  const expedition={...(difficulty==='hard'?hard:hell),archerKit:marker};const meta={seed:44,hero:'archer',difficulty,endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'learn',key:'W'});g.push({t:'callWave'});g.run(100);persist(true);const r=await resume(()=>{},true);
  expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expedition?.archerKit).toBe(marker);clearSave(true);
 }
 const row:RunEntry={id:'oldarcher',hero:'archer',difficulty:'exp27-hard',mode:'expedition',chapter:1,wave:9,level:30,kills:100,won:false,at:1,seconds:100};
 const rows=readHistory(JSON.stringify({version:1,runs:[row,{...row,id:'newarcher',difficulty:'exp33-hard'},{...row,id:'normal',difficulty:'exp26-normal'},{...row,id:'wronghero',difficulty:'exp33-hard',hero:'mage'},{...row,id:'wrongmode',difficulty:'exp33-hard',mode:'expedition-coop'},{...row,id:'wrongeasy',difficulty:'exp33-easy'}]}));
 expect(rankDifficultyName('exp33-easy')).toBe('');expect(rows).toHaveLength(3);expect(expeditionInsights(rows).played).toBe(2);expect(expeditionInsights(rows,'all').played).toBe(3);
});

it('skill book shows actual versioned shield and mana, old kit remains unchanged',async()=>{
 const {describeAbility,localizedAbility}=await import('../../debug-view/src/abilityText');
 for(const [roster,shield,duration,mana] of [[expeditionHeroesArcherHard,65,2.5,36],[expeditionHeroesArcherHell,80,3,38]] as const){
  const leap=roster.archer.abilities.find(a=>a.key==='E')!;
  expect(describeAbility(leap,1)).toContain(`щит ${shield} на ${duration} с`);
  expect(describeAbility(leap,10)).toContain(`щит ${shield+9*16} на ${duration} с`);
  expect(describeAbility(leap,1)).toContain(`мана ${mana}`);
  const english=localizedAbility(leap,1);
  expect(english).toContain(`shield ${shield} for ${duration} sec`);
  expect(english).toContain(`mana ${mana}`);
  expect(english).not.toMatch(/[А-Яа-яЁё]/);
 }
 const old=expeditionHeroesV8.archer.abilities.find(a=>a.key==='E')!;
 expect(describeAbility(old,1)).not.toContain('щит');
 expect(describeAbility(old,1)).toContain('мана 40');
 const rain=(r:typeof expeditionHeroesV8)=>r.archer.abilities.find(a=>a.key==='R')!;
 expect(describeAbility(rain(expeditionHeroesArcherHard),1)).toContain('урон 70/с');
 expect(describeAbility(rain(expeditionHeroesArcherHell),1)).toContain('урон 74/с');
});
