import {describe,it,expect} from 'vitest';
import {content} from '@lb/content';
import {Game} from '../src';
import {terrainPath} from '../src/terrainPath';
import {obstacles} from '../src/props';
type Point={x:number;y:number};
function fixture(chapter:number):{from:Point;to:Point}{
 const g=new Game(11,'warrior',undefined,{chapter});
 const m=g.c.map;
 for(const o of obstacles(m)){
  if(Math.hypot(o.x,o.y)<22||Math.max(Math.abs(o.x),Math.abs(o.y))>m.size/2-12)continue;
  if(g.camp&&Math.hypot(o.x-g.camp.x,o.y-g.camp.y)<14)continue;
  if(Math.hypot(o.x-g.farm.x,o.y-g.farm.y)<14)continue;
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,d=o.r+4,from={x:o.x+d*Math.cos(a),y:o.y+d*Math.sin(a)},to={x:o.x-d*Math.cos(a),y:o.y-d*Math.sin(a)};
   const path=terrainPath(m,from,to,g.w.r[g.heroId]);
   if(path.length>1&&Math.hypot(path.at(-1)!.x-to.x,path.at(-1)!.y-to.y)<.05)return {from,to};
  }
 }
 throw Error('no detour fixture for '+chapter);
}
const routes=Array.from({length:5},(_,i)=>fixture(i+1));
describe('campaign terrain navigation',()=>{
 for(const hero of Object.keys(content.heroes))it(hero+' crosses a real obstacle on each of five campaign maps',()=>{
  for(const [i,{from,to}] of routes.entries()){
   const g=new Game(71,hero,undefined,{chapter:i+1});const h=g.heroId;
   g.nextWaveIn=100000;g.w.x[h]=from.x;g.w.y[h]=from.y;
   expect(g.terrainRouted).toBe(true);
   g.push({t:'moveTo',...to});g.step();
   expect(g.displayedHeroRoute().length,hero+' map '+(i+1)).toBeGreaterThan(1);
   for(let k=0;k<400&&Math.hypot(g.w.x[h]-to.x,g.w.y[h]-to.y)>.7;k++)g.step();
   expect(Math.hypot(g.w.x[h]-to.x,g.w.y[h]-to.y),hero+' map '+(i+1)).toBeLessThan(.8);
   // An explicit joystick command cancels all waypoints.
   g.push({t:'moveTo',...from});g.step();g.push({t:'move',dx:1,dy:0});g.step();
   expect(g.displayedHeroRoute()).toEqual([]);
  }
 });
 it('approaches the exact stuck south-gate siege breaker from the real diagnostic positions',()=>{
  for(const [hero,from,to] of [
   ['warrior',{x:16.287046,y:61.742794},{x:.992329,y:75.050735}],
   ['mage',{x:57.924328,y:17.612932},{x:.554522,y:75.019989}]
  ] as const){
   const g=new Game(1071,hero);const h=g.heroId;g.nextWaveIn=100000;
   g.w.x[h]=from.x;g.w.y[h]=from.y;
   const e=g.spawnEnemyAt('siege_breaker',to.x,to.y);
   g.w.hp[e]=g.w.maxHp[e]=1e7;g.w.speed[e]=0;g.w.dmg[e]=0;g.waitingBosses.add(e);g.refreshGrid();
   g.push({t:'attack',target:e});
   for(let k=0;k<800&&g.waitingBosses.has(e);k++)g.step();
   expect(g.waitingBosses.has(e),hero).toBe(false);
   for(let k=0;k<200&&g.w.gap(h,e)>g.w.range[h]+.3;k++)g.step();
   expect(g.w.gap(h,e),hero).toBeLessThanOrEqual(g.w.range[h]+.3);
   expect(g.focusedEnemy()).toBe(e);
  }
 });
 it('each co-op hero keeps an independent route even when the other receives a movement order',()=>{
  for(const route of ['meadow','winter','ash','swamp','desert'] as const){
   const idx=['meadow','winter','ash','swamp','desert'].indexOf(route),{from,to}=routes[idx];
   const opts={coop:['warrior','mage'],expedition:{id:'routingtest1',bonus:[{str:0,agi:0,int:0},{str:0,agi:0,int:0}],route}};
   const g=new Game(17,'warrior',undefined,opts),h=g.heroIds();g.nextWaveIn=100000;
   g.w.x[h[0]]=from.x;g.w.y[h[0]]=from.y;
   g.w.x[h[1]]=to.x;g.w.y[h[1]]=to.y;
   g.push({t:'moveTo',...to,p:0});g.push({t:'moveTo',...from,p:1});g.step();
   g.view(0);const a=g.displayedHeroRoute();g.view(1);const b=g.displayedHeroRoute();
   expect(a.length).toBeGreaterThan(1);expect(b.length).toBeGreaterThan(1);
   expect(a.at(-1)).toEqual(to);expect(b.at(-1)).toEqual(from);
   g.push({t:'move',dx:1,dy:0,p:1});g.step();
   g.view(1);expect(g.displayedHeroRoute()).toEqual([]);
   g.view(0);expect(g.displayedHeroRoute().at(-1)).toEqual(to);
  }
 });
 it('short authored story missions and legacy route-less expeditions keep their movement rules',()=>{
  expect(new Game(1,'mage',undefined,{waves:5}).terrainRouted).toBe(false);
  expect(new Game(1,'mage',undefined,{expedition:{id:'legacyexp1',bonus:[{str:0,agi:0,int:0}]}}).terrainRouted).toBe(false);
  const g=new Game(1,'mage');g.campaignTerrainThroughTick=20;expect(g.terrainRouted).toBe(false);g.run(21);expect(g.terrainRouted).toBe(true);
 });
});
