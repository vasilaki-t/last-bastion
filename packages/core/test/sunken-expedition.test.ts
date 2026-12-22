import {expect,it,afterEach} from 'vitest';
import {maps,chapters,content} from '@lb/content';
import {terrainPath} from '../src/terrainPath';
import {Game,emptyBonus,EXPEDITION_ROUTES,routeUnlocked,expeditionRouteChapter,readExpedition,landAt} from '../src';
import {emptyExpedition,awardRouteVictory,realmWorldProgress,heroBuild,parseExpedition,mergeExpedition} from '../../debug-view/src/expeditionProfile';
import {expeditionMapArt} from '../../debug-view/src/expeditionMap';
import {readHistory,localRanking,appendRun,type RunEntry} from '../../debug-view/src/history';
import {track,persist,resume,clearSave} from '../../debug-view/src/save';
const id='sunkenfrontier1';
const meta={id,bonus:[emptyBonus()],route:'sunken' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const};
const baseRoutes=EXPEDITION_ROUTES.filter(r=>r.id!=='sunken');
const make=(hero='warrior')=>new Game(913,hero,undefined,{difficulty:'normal',expedition:meta});
afterEach(()=>clearSave(true));
it('fifth cleared land with one hero unlocks the sixth account-wide; no XP-only or spread-hero bypass, guest rewards persist',()=>{
 let p=emptyExpedition();
 expect(routeUnlocked('sunken',{xp:980,seals:32})).toBe(false);
 for(const r of baseRoutes.slice(0,4))p=awardRouteVictory(p,'warrior',r.id,'normal',true,true).profile;
 p=awardRouteVictory(p,'mage',baseRoutes[4].id,'easy',true,true).profile;
 expect(realmWorldProgress(p).cleared).toBe(4);expect(routeUnlocked('sunken',realmWorldProgress(p))).toBe(false);
 expect(awardRouteVictory(p,'warrior','sunken','easy',true).improved).toBe(false);
 const guest=awardRouteVictory(p,'mage','sunken','hard',true,true);expect(guest.improved).toBe(true);
 expect(routeUnlocked('sunken',realmWorldProgress(guest.profile))).toBe(false);
 p=awardRouteVictory(guest.profile,'warrior',baseRoutes[4].id,'easy',true,true).profile;
 expect(realmWorldProgress(p).cleared).toBe(5);expect(realmWorldProgress(p).frontier).toBe(true);
 expect(routeUnlocked('sunken',realmWorldProgress(p))).toBe(true);p=awardRouteVictory(p,'niva','sunken','normal',true).profile;
 const parsed=parseExpedition(JSON.stringify(p))!;const merged=mergeExpedition(emptyExpedition(),parsed);
 expect(heroBuild(merged,'niva').routes).toEqual({sunken:2});expect(heroBuild(merged,'mage').routes?.sunken).toBe(3);expect(routeUnlocked('sunken',realmWorldProgress(merged))).toBe(true);
 expect(awardRouteVictory(merged,'niva','sunken','easy',true).improved).toBe(false);
});
it('region uses authored bridges with ordinary expedition economy, no farm or false marker, distinct history category',()=>{
 const g=make();const chapter=expeditionRouteChapter('sunken');
 expect(g.c.map).toBe(maps.map6);expect(chapter.id).toBe(1);expect(g.lastWave).toBe(10);expect(g.farmLocked).toBe(true);
 expect(g.gold).toBe(new Game(913,'warrior',undefined,{difficulty:'normal',expedition:{...meta,route:'meadow'}}).gold);
 g.run(120);expect(g.farmHome.size).toBe(0);expect(g.onFarm()).toBe(false);
 const art=expeditionMapArt('sunken',false);expect(art.match(/data-island=/g)).toHaveLength(6);expect(art.match(/data-bridge=/g)).toHaveLength(6);
 expect(art.match(/data-expedition-road=/g)).toHaveLength(4);expect(art).not.toContain('data-farm');expect(expeditionMapArt('meadow',true)).toContain('data-farm');
 const row:RunEntry={id:'sunkenrank',hero:'warrior',mode:'expedition',difficulty:'exp7-normal',chapter:6,wave:10,level:10,kills:100,won:true,at:1,seconds:300};
 const bad:RunEntry={...row,id:'bad',mode:'solo',difficulty:'v4-normal'};
 const prev:RunEntry={...row,id:'swamp',chapter:4};
 const rows=readHistory(JSON.stringify({version:1,runs:[row,bad,prev]}));expect(rows).toHaveLength(2);
 expect(localRanking(rows,{mode:'expedition',chapter:6,difficulty:'exp7-normal'})).toEqual([row]);expect(appendRun(rows,bad)).toEqual(rows);
});
it('new precise obstacle detour from actual stalled shop and narrow eastern water seam to far boss, dry every tick',()=>{
 const cases=[{hero:'frostwitch',from:{x:-10.85326385498,y:12.31551170349},to:{x:-66.39347839355,y:13.73269462585}},{hero:'paladin',from:{x:25.33460998535,y:-1.33269631863},to:{x:-11.96302986145,y:-64.60756683349}}];
 for(const test of cases){const g=make(test.hero),w=g.w,h=g.heroId;g.nextWaveIn=1e8;w.x[h]=test.from.x;w.y[h]=test.from.y;
  const route=terrainPath(maps.map6,test.from,test.to,w.r[h],true);expect(route.length,test.hero).toBeGreaterThan(1);
  const e=g.spawnEnemyAt('raider',test.to.x,test.to.y);w.speed[e]=0;w.maxHp[e]=w.hp[e]=1e9;w.dmg[e]=0;g.refreshGrid();g.push({t:'attack',target:e});
  for(let i=0;i<1000;i++){g.step();expect(landAt(maps.map6,w.x[h],w.y[h]),test.hero).toBe(true);if(w.gap(h,e)<=w.range[h]+.25)break;}
  expect(w.gap(h,e),test.hero).toBeLessThanOrEqual(w.range[h]+.5);
 }
 expect(terrainPath(maps.map6,{x:6,y:7},{x:-60,y:-60},.7)).toEqual([]); // old island story path is unchanged
});
it('region resumes a real command log with identical route and state; legacy story is not upgraded',async()=>{
 const m={seed:913,hero:'warrior',difficulty:'easy',endless:false,waves:10,expedition:meta};
 const g=new Game(m.seed,m.hero,undefined,m);track(g,m);g.push({t:'callWave'});g.push({t:'moveTo',x:-53,y:12});g.run(150);persist(true);const r=await resume(()=>{},true);
 expect(r?.c.map).toBe(maps.map6);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.displayedHeroRoute()).toEqual(g.displayedHeroRoute());
 const story=new Game(913,'warrior',undefined,{storyMap:maps.map6});expect(story.sunkenRouted).toBe(false);expect(story.terrainRouted).toBe(false);
});
