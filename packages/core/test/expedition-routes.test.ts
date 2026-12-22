import {expect,it} from 'vitest';
import {content,maps,chapters} from '@lb/content';
import {Game,EXPEDITION_ROUTES,expeditionRouteChapter,readExpedition,emptyBonus,routeUnlocked} from '../src';
import {emptyExpedition,awardExpedition,awardRouteVictory,realmWorldProgress,heroBuild,parseExpedition,mergeExpedition} from '../../debug-view/src/expeditionProfile';
const id='worldroute1';
it('all routes use authentic campaign map data and tactical differences without late chapter economy scaling',()=>{
 const baseline=new Game(18,'warrior',undefined,{expedition:{id,bonus:[emptyBonus()]}});
 for(const r of EXPEDITION_ROUTES){
  const g=new Game(18,'warrior',undefined,{expedition:{id,bonus:[emptyBonus()],route:r.id}});
  const original=r.id==='sunken'?expeditionRouteChapter('sunken'):chapters[r.chapter-1];
  expect(g.c.map).toBe(maps[original.map]);
  expect(g.chapter.map).toBe(original.map);expect(g.chapter.theme).toBe(original.theme);
  expect(g.chapter.mainBoss).toBe(original.mainBoss);
  expect(g.chapter.onHit).toEqual(original.onHit);expect(g.chapter.storm).toEqual(original.storm);
  expect(g.chapter.id).toBe(1);expect(g.shopChapter).toBe(1);expect(g.lastWave).toBe(10);
  expect(g.gold).toBe(baseline.gold);expect(g.stats).toEqual(baseline.stats);expect(g.w.maxHp[g.bastionId]).toBe(baseline.w.maxHp[baseline.bastionId]);
  const recovered=new Game(18,'warrior',undefined,{expedition:g.expedition});
  expect(recovered.c.map).toBe(g.c.map);
  g.push({t:'callWave'});recovered.push({t:'callWave'});g.run(60);recovered.run(60);expect(g.stateHash()).toBe(recovered.stateHash());
 }
 expect(readExpedition({id,bonus:[emptyBonus()],route:'bogus'},1)?.route).toBeUndefined();
 expect(readExpedition({id,bonus:[emptyBonus(),emptyBonus()],route:'desert'},2)?.route).toBe('desert');
});
it('unlocks territory through existing hero XP or contract seals and remembers only best route tier',()=>{
 let p=emptyExpedition();expect(routeUnlocked('winter',realmWorldProgress(p))).toBe(false);
 p=awardExpedition(p,'mage',id,5,false).profile;expect(routeUnlocked('winter',realmWorldProgress(p))).toBe(true);
 expect(routeUnlocked('ash',realmWorldProgress(p))).toBe(false);
 // Route unlocked for account: use another hero without re-grinding.
 const a=awardRouteVictory(p,'warrior','winter','normal',true);expect(a.improved).toBe(true);p=a.profile;
 expect(awardRouteVictory(p,'warrior','winter','easy',true).improved).toBe(false);
 expect(awardRouteVictory(p,'warrior','desert','hell',true).improved).toBe(false);
 expect(awardRouteVictory(p,'warrior','winter','hard',false).improved).toBe(false);
 expect(heroBuild(p,'warrior').xp).toBe(0);
 const imported=parseExpedition(JSON.stringify(p))!;
 expect(heroBuild(mergeExpedition(p,imported),'warrior').routes).toEqual({winter:2});
});
it('new volcanic routes get heroes around real tree blockers on move and attack orders',()=>{
 const make=(hero:string)=>new Game(18,hero,undefined,{expedition:{id,bonus:[emptyBonus()],route:'ash'}});
 const g=make('paladin'),h=g.heroId,w=g.w;
 w.x[h]=39.44266;w.y[h]=-2.32206;g.nextWaveIn=10000;
 g.push({t:'moveTo',x:6.28886,y:-.3744});g.run(400);
 expect(Math.hypot(w.x[h]-6.28886,w.y[h]+.3744)).toBeLessThan(2);
 const f=make('chronist'),u=f.heroId,v=f.w;
 v.x[u]=-24.53967;v.y[u]=6.69343;f.nextWaveIn=10000;
 const e=f.spawnEnemyAt('raider',-76.76,10.346);v.speed[e]=0;v.hp[e]=v.maxHp[e]=1e6;v.dmg[e]=0;
 f.refreshGrid();f.push({t:'attack',target:e});f.run(600);
 expect(v.gap(u,e)).toBeLessThanOrEqual(v.range[u]+.3);
});
it('obstacle detour is deterministic and joystick cancels an ordered route',()=>{
 const pair=[0,1].map(()=>new Game(18,'paladin',undefined,{expedition:{id,bonus:[emptyBonus()],route:'ash'}}));
 for(const g of pair){const h=g.heroId;g.w.x[h]=39.44266;g.w.y[h]=-2.32206;g.nextWaveIn=10000;g.push({t:'moveTo',x:6.28886,y:-.3744});g.run(30);expect(g.displayedHeroRoute().length).toBeGreaterThan(0);g.push({t:'move',dx:1,dy:0});g.step();expect(g.displayedHeroRoute()).toEqual([]);}
 expect(pair[0].stateHash()).toBe(pair[1].stateHash());
});
it('blocked Bastion destination snaps to a legal shop rim, including repeated orders',()=>{
 for(const route of ['winter','ash','swamp','desert'] as const){
  const g=new Game(18,'mage',undefined,{expedition:{id,bonus:[emptyBonus()],route}}),h=g.heroId;
  g.w.x[h]=-2;g.w.y[h]=8;g.nextWaveIn=10000;g.gold=1000;
  for(let i=0;i<30;i++){g.push({t:'moveTo',x:0,y:g.c.map.bastion.radius+1.5});g.run(10);}
  expect(g.nearShop()).toBe('bastion');const before=g.gold;g.push({t:'bastion',upgrade:'dps'});g.step();expect(g.gold).toBeLessThan(before);
 }
});
it('a route recovers when collision pushes a hero off its initial line',()=>{
 const g=new Game(701,'necromancer',undefined,{expedition:{id,bonus:[emptyBonus()],route:'meadow'}}),h=g.heroId;
 g.nextWaveIn=10000;
 g.w.x[h]=-72;g.w.y[h]=-20;
 g.push({t:'moveTo',x:-72.075386,y:-26.377119});g.step();
 // Simulate another unit pushing the hero into the same terrain boundary as a stalled bot.
 g.w.x[h]=-61.134178;g.w.y[h]=-16.387918;
 g.run(400);
 expect(Math.hypot(g.w.x[h]+72.075386,g.w.y[h]+26.377119)).toBeLessThan(2);
});

it('a guest can record a won region with friends without unlocking it for solo',()=>{
 const p=emptyExpedition(),r=awardRouteVictory(p,'mage','desert','hard',true,true);
 expect(r.improved).toBe(true);expect(heroBuild(r.profile,'mage').routes).toEqual({desert:3});
 expect(routeUnlocked('desert',realmWorldProgress(r.profile))).toBe(false);
 expect(awardRouteVictory(r.profile,'mage','desert','normal',true,true).improved).toBe(false);
 expect(awardRouteVictory(p,'mage','desert','hard',false,true).improved).toBe(false);
 expect(heroBuild(parseExpedition(JSON.stringify(r.profile))!,'mage').routes).toEqual({desert:3});
});
