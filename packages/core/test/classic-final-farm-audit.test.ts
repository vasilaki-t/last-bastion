import {expect,it} from 'vitest';
import {Game,RETURN_SCROLL,RETURN_CHANNEL} from '../src';
import {FarmWatchIntent,farmWatchEligible} from '../../debug-view/src/farmWatch';
import {LaneReturnIntent,canReturnToLane} from '../../debug-view/src/laneDispatch';
function setup(n:number){const heroes=['warrior','mage','saira','niva'].slice(0,n),g=new Game(1491,heroes[0],undefined,{waves:50,difficulty:'normal',campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:n===1,campaignSoloV6:n===1,...(n>1?{coop:heroes}:{})});g.nextWaveIn=1e6;return g;}
it.each([1,2,3,4])('actual final transition evacuates %i player slots and expires farm without any gold/reward; TP channel canceled',n=>{
 const g=setup(n),w=g.w,ids=g.heroIds();
 for(const h of ids){w.x[h]=g.farm.x;w.y[h]=g.farm.y;}g.step();
 // Buy actual scrolls from plaza first, then return all players to fixture farm point.
 for(let p=0;p<n;p++){g.view(p);g.gold=1000;w.x[g.heroId]=g.c.map.heroSpawn.x;w.y[g.heroId]=g.c.map.heroSpawn.y;expect(g.buy(RETURN_SCROLL,true)).toBe(true);w.x[g.heroId]=g.farm.x;w.y[g.heroId]=g.farm.y;expect(g.canReturnScroll()).toBe(true);g.push({t:'returnScroll',p});}g.view(0);
 const beforeIds=[...g.farmHome.keys()];expect(beforeIds.length).toBeGreaterThan(0);const clears=g.farmClears,kills=g.kills,amounts=ids.map((_,p)=>{g.view(p);return g.gold;});g.view(0);
 g.wave=g.lastWave;g.events.length=0;g.step();expect(g.finalBossTotal).toBe(4);expect(g.finalBossMarkers().every(x=>x.alive)).toBe(true);expect(g.waitingBosses.size).toBe(4);expect(g.farmLocked).toBe(true);expect(g.farmHome.size).toBe(0);expect(beforeIds.every(id=>!w.alive[id])).toBe(true);expect(g.farmClears).toBe(clears);expect(g.kills).toBe(kills);expect(g.events.filter(e=>e.t==='returnCancelled')).toHaveLength(n);
 for(let p=0;p<n;p++){g.view(p);expect(g.gold).toBe(amounts[p]);expect(g.returnScrolls()).toBe(1);expect(g.returnAt).toBe(0);expect(g.onFarm()).toBe(false);}g.view(0);
 // A raw ground order can walk through the empty field; no farming can resume.
 for(let p=0;p<n;p++)g.push({t:'moveTo',x:g.farm.x,y:g.farm.y,p});g.run(240);expect(g.farmHome.size).toBe(0);expect(g.farmClears).toBe(clears);expect(g.farmLocked).toBe(true);
 // General TP remains useful, but not the farm-return automation or lane intent.
 const farm=new FarmWatchIntent(),lane=new LaneReturnIntent();expect(farmWatchEligible(g)).toBe(false);expect(farm.arm(g,true)).toBe(false);expect(canReturnToLane(g,0)).toBe(false);expect(lane.begin(g,0)).toBe(false);
 g.view(0);if(!g.onFarm()){w.x[g.heroId]=g.farm.x;w.y[g.heroId]=g.farm.y;}expect(g.canReturnScroll()).toBe(true);g.push({t:'returnScroll',p:0});g.run(Math.ceil(RETURN_CHANNEL/g.dt)+2);expect(g.returnScrolls()).toBe(0);expect(g.onFarm()).toBe(false);expect(g.farmHome.size).toBe(0);
});
it('all four portal bosses actually awakened still prohibit farming; killing one never reopens it',()=>{
 const g=setup(4),w=g.w,ids=g.heroIds();w.x[ids[0]]=g.farm.x;w.y[ids[0]]=g.farm.y;g.step();expect(g.farmHome.size).toBeGreaterThan(0);g.wave=g.lastWave;g.step();const bosses=g.finalBossMarkers();expect(bosses.length).toBe(4);
 for(let i=0;i<4;i++){const h=ids[i],target=bosses[i].id;w.x[h]=w.x[target]+w.r[target]+w.r[h]+1;w.y[h]=w.y[target];}g.step();expect(g.waitingBosses.size).toBe(0);expect(g.finalBossMarkers().every(x=>x.alive)).toBe(true);expect(g.farmLocked).toBe(true);
 g.push({t:'moveTo',x:g.farm.x,y:g.farm.y,p:0});g.run(200);expect(g.farmHome.size).toBe(0);expect(g.farmLocked).toBe(true);
 const alive=g.finalBossMarkers().filter(x=>x.alive);expect(alive.length).toBeGreaterThan(1);g.view(0);g.damage(alive[0].id,1e10,g.heroId);expect(g.finalBossMarkers().filter(x=>x.alive).length).toBeLessThan(alive.length);expect(g.farmLocked).toBe(true);g.step();expect(g.farmHome.size).toBe(0);
});
it('an already paid ordinary lane-return channel finishes at base across final transition but dispatches no stale lane order',()=>{
 const g=setup(1),w=g.w,h=g.heroId;g.gold=1000;expect(g.buy(RETURN_SCROLL,true)).toBe(true);w.x[h]=40;w.y[h]=12;
 const foe=g.spawnEnemyAt('raider',-20,20);w.gate[foe]=1;w.dmg[foe]=w.speed[foe]=0;
 const lane=new LaneReturnIntent();expect(lane.begin(g,1)).toBe(true);g.push({t:'returnScroll'});g.step();lane.onEvents(g,g.events);g.events.length=0;expect(g.returnAt).toBeGreaterThan(0);
 g.wave=g.lastWave;g.damage(foe,1e10,h);g.step();lane.onEvents(g,g.events);g.events.length=0;expect(g.finalBossTotal).toBe(4);expect(g.farmLocked).toBe(true);
 let result:ReturnType<LaneReturnIntent['onEvents']>=null;for(let k=0;k<100&&!result;k++){g.step();result=lane.onEvents(g,g.events);g.events.length=0;}
 expect(result?.target).toBeUndefined();expect(result?.intercept).toBeUndefined();expect(result?.lane).toBe(g.c.map.gates[1].id);expect(g.returnScrolls()).toBe(0);expect(Math.hypot(w.x[h]-g.c.map.heroSpawn.x,w.y[h]-g.c.map.heroSpawn.y)).toBeLessThan(3);expect(g.farmHome.size).toBe(0);
});
