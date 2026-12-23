import {afterEach,expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game,emptyBonus,HERO_SIGNATURES,emptyFeatFacts,evaluateHeroFeats} from '../src';
import {awardHeroFeats,emptyExpedition,heroBuild,parseExpedition,mergeExpedition,heroFeatMastery} from '../../debug-view/src/expeditionProfile';
import {freshProfile,journeyProgress} from '../../debug-view/src/mastery';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
const exp={id:'feattest001',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
afterEach(()=>clearSave(true));
it('all heroes have a legal active signature, require a win and real metric, and counterattack needs two distinct bosses',()=>{
 expect(Object.keys(HERO_SIGNATURES).sort()).toEqual(Object.keys(content.heroes).sort());
 for(const [hero,def] of Object.entries(HERO_SIGNATURES)){
  expect(content.heroes[hero].abilities.find(a=>a.key===def.skill)?.effects?.length).toBeGreaterThan(0);
  const f=emptyFeatFacts();f.casts[def.skill]=def.skill==='R'?1:3;f[def.metric]=def.required;f.openingBosses=2;
  expect(evaluateHeroFeats(hero,f,false)).toEqual({signature:false,counter:false});
  expect(evaluateHeroFeats(hero,f,true)).toEqual({signature:true,counter:true});
  f[def.metric]--;f.openingBosses=1;expect(evaluateHeroFeats(hero,f,true)).toEqual({signature:false,counter:false});
 }
});
it('tracks genuine lane kills, active casts and actually absorbed shields, no neutral farm kills or phantom damage',()=>{
 const g=new Game(21,'ravna',undefined,{expedition:exp});g.wave=7;g.nextWaveIn=1e6;const w=g.w,h=g.heroId;
 w.x[h]=25;w.y[h]=25;const enemy=g.spawnEnemyAt('plate',25,26);w.dmg[enemy]=w.speed[enemy]=0;g.hero.skills.W=1;g.mana=g.maxMana();
 g.push({t:'cast',key:'W'});g.step();expect(g.heroFeatFacts().casts.W).toBe(1);
 const before=g.shield;g.damage(h,200,enemy);expect(g.heroFeatFacts().shield).toBeGreaterThan(0);expect(g.heroFeatFacts().shield).toBeCloseTo(before-g.shield,4);
 g.damage(enemy,1e9,h,false,true);const f=g.heroFeatFacts();expect(f.skillKills).toBe(1);expect(f.directKills).toBe(1);expect(f.intercepts).toBe(1);
 const copy=g.heroFeatFacts();copy.casts.W=99;expect(g.heroFeatFacts().casts.W).toBe(1);
});
it('real replay rebuilds same observational counts; new feats merge monotonically without combat XP or seals',async()=>{
 const meta={seed:21,hero:'mirra',difficulty:'normal',endless:false,waves:10,expedition:exp};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
 const replay=await resume(()=>{},true);expect(replay?.heroFeatFacts()).toEqual(g.heroFeatFacts());expect(replay?.stateHash()).toBe(g.stateHash());
 const f=emptyFeatFacts();f.casts.Q=3;f.skillKills=HERO_SIGNATURES.mirra.required;f.openingBosses=2;
 const a=awardHeroFeats(emptyExpedition(),'mirra','normal',f,true);expect(a.gain).toBe(80);
 expect(heroBuild(a.profile,'mirra').xp).toBe(0);expect(heroBuild(a.profile,'mirra').bonus).toEqual(emptyBonus());expect(heroBuild(a.profile,'mirra').medals).toBeUndefined();
 expect(awardHeroFeats(a.profile,'mirra','easy',f,true).gain).toBe(0);expect(awardHeroFeats(a.profile,'mirra','normal',f,false).gain).toBe(0);
 const b=awardHeroFeats(a.profile,'mirra','hard',f,true);expect(b.gain).toBe(40);expect(heroFeatMastery(heroBuild(b.profile,'mirra'))).toBe(120);
 const merged=mergeExpedition(b.profile,parseExpedition(JSON.stringify(a.profile))!);expect(heroBuild(merged,'mirra').feats).toEqual({signature:3,counter:3});
 expect(journeyProgress(freshProfile(),'mirra',{expedition:merged}).expedition).toBe(120);
 expect(parseExpedition(JSON.stringify({version:1,heroes:{mirra:{xp:0,bonus:emptyBonus(),claims:{},feats:{signature:9,counter:2}}}}))?.heroes.mirra?.feats).toEqual({counter:2});
});
