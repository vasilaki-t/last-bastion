import {expect,it} from 'vitest';
import {content,maps,crystalPass,farm} from '@lb/content';
import {Game,emptyBonus,expeditionRouteChapter,routeUnlocked,EXPEDITION_ROUTES} from '../src';
import {obstacles,roadDist} from '../src/props';
import {terrainPath} from '../src/terrainPath';
import {expeditionMapArt} from '../../debug-view/src/expeditionMap';
import {awardRouteVictory,emptyExpedition,realmWorldProgress} from '../../debug-view/src/expeditionProfile';
import {parseChallenge,challengeRun} from '../../debug-view/src/friendChallenge';
it('every authored crystal collides exactly where it is drawn, while the roads and landmarks remain usable',()=>{
 const m=crystalPass;expect(maps.map7).toBe(m);expect(m.crystals?.length).toBe(42);
 const obs=obstacles(m);for(const p of m.crystals!){expect(obs).toContainEqual(p);expect(roadDist(m,p.x,p.y)).toBeGreaterThan(p.r+4.99);}
 const goals=[...m.shops,m.fountain,m.camp,m.farmPosition!,...m.gates.map(g=>({x:g.road[0][0],y:g.road[0][1]}))];
 for(const p of goals){const path=terrainPath(m,m.heroSpawn,p,.7);expect(path.length,JSON.stringify(p)).toBeGreaterThan(0);expect(Math.hypot(path.at(-1)!.x-p.x,path.at(-1)!.y-p.y)).toBeLessThanOrEqual(6.1);}
 const art=expeditionMapArt('crystal',false);expect((art.match(/data-crystal/g)??[]).length).toBe(42);expect(art).toContain('data-farm="true"');expect(roadDist(m,m.farmPosition!.x,m.farmPosition!.y)).toBeGreaterThan(8);for(const gate of m.gates)expect(art).toContain(gate.road.map(p=>p.join(',')).join(' '));
});
it('seventh region unlocks alongside Sunken Keep after five established regions, without changing old progression',()=>{
 let p=emptyExpedition();expect(routeUnlocked('crystal',realmWorldProgress(p))).toBe(false);
 for(const r of EXPEDITION_ROUTES.filter(r=>r.chapter<=5))p=awardRouteVictory(p,'warrior',r.id,'easy',true,true).profile;
 expect(realmWorldProgress(p).cleared).toBe(5);expect(routeUnlocked('sunken',realmWorldProgress(p))).toBe(true);expect(routeUnlocked('crystal',realmWorldProgress(p))).toBe(true);
 p=awardRouteVictory(p,'warrior','crystal','normal',true).profile;expect(realmWorldProgress(p).cleared).toBe(5);
 expect(expeditionRouteChapter('crystal').map).toBe('map7');expect(parseChallenge('v2.warrior.normal.crystal.927800')?.route).toBe('crystal');
});
it('all 24 heroes can route to the real camp, and the map supports farm and normal finale',()=>{
 for(const id of Object.keys(content.heroes)){
  const g=new Game(927800,id,undefined,{expedition:{id:'crystaltest',bonus:[emptyBonus()],route:'crystal',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1}});
  expect(g.c.map).toBe(crystalPass);expect(g.farmLocked).toBe(false);expect(g.farm).toEqual(crystalPass.farmPosition);g.nextWaveIn=1e6;const h=g.heroId,w=g.w;
  g.push({t:'moveTo',x:crystalPass.camp.x,y:crystalPass.camp.y});
  for(let i=0;i<900;i++){g.step();if(Math.hypot(w.x[h]-crystalPass.camp.x,w.y[h]-crystalPass.camp.y)<5)break;}
  expect(Math.hypot(w.x[h]-crystalPass.camp.x,w.y[h]-crystalPass.camp.y),id).toBeLessThan(8);
 }
});
import {track,persist,resume,clearSave} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
import {crystalHeroPressure} from '@lb/content';
it('retains the exact crystal run on resume and keeps region seven in history',async()=>{
 const expedition={id:'crystalsave',bonus:[emptyBonus()],route:'crystal' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:4 as const,manaBelt:2 as const};
 const meta={seed:42,hero:'niva',difficulty:'normal',endless:false,expedition};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(500);persist(true);
 const r=await resume(()=>{},true);expect(r?.c.map).toBe(crystalPass);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 const row:RunEntry={id:'crystal-result',hero:'niva',difficulty:'exp26-normal',mode:'expedition',chapter:7,wave:10,level:40,kills:100,won:true,at:1,seconds:600};
 expect(readHistory(JSON.stringify({version:1,runs:[row]}))).toEqual([row]);
 expect(crystalHeroPressure({enemyHp:2,enemyDmg:2},'niva',3)).toEqual({enemyHp:2,enemyDmg:2});expect(crystalHeroPressure({enemyHp:2,enemyDmg:2},'niva',10).enemyHp).toBeCloseTo(1.8);
});
