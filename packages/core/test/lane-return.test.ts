import {expect,it} from 'vitest';
import {Game,emptyBonus,RETURN_SCROLL,type ExpeditionRun} from '../src';
import {LaneReturnIntent,canReturnToLane,laneSnapshot} from '../../debug-view/src/laneDispatch';
const expedition:ExpeditionRun={id:'lanereturn',bonus:[emptyBonus()],tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,route:'crystal'};
function setup(){const g=new Game(1024,'warrior',undefined,{difficulty:'normal',expedition}),w=g.w,h=g.heroId;
 g.nextWaveIn=1e6;w.x[h]=40;w.y[h]=12;g.hero.stacks[RETURN_SCROLL]=2;g.refreshGrid();return {g,w,h};}
function tick(g:Game,intent:LaneReturnIntent){g.step();const result=intent.onEvents(g,g.events);g.events.length=0;return result;}
it('spends exactly one existing return scroll and follows the fresh target on the picked lane, not another lane',()=>{
 const {g,w,h}=setup(),intent=new LaneReturnIntent();
 const old=g.spawnEnemyAt('raider',-45,12),other=g.spawnEnemyAt('healer',0,35);w.gate[old]=2;w.gate[other]=0;
 for(const id of [old,other]){w.speed[id]=0;w.dmg[id]=0;}
 expect(canReturnToLane(g,2)).toBe(true);expect(intent.begin(g,2)).toBe(true);g.push({t:'returnScroll'});tick(g,intent);expect(g.returnAt).toBeGreaterThan(0);expect(g.returnScrolls()).toBe(2);
 w.remove(old);const fresh=g.spawnEnemyAt('catapult',-44,12);w.gate[fresh]=2;w.speed[fresh]=w.dmg[fresh]=0;
 let result;for(let i=0;i<100&&!result;i++)result=tick(g,intent);
 expect(result?.target?.id).toBe(fresh);expect(result?.target?.gen).toBe(w.gen[fresh]);expect(result?.target?.id).not.toBe(other);expect(g.returnScrolls()).toBe(1);
 expect(Math.hypot(w.x[h]-g.c.map.heroSpawn.x,w.y[h]-g.c.map.heroSpawn.y)).toBeLessThan(2);expect(intent.active(g)).toBe(false);
});
it('damage cancels the normal return without spending a scroll or issuing a lane order',()=>{
 const {g,w,h}=setup(),intent=new LaneReturnIntent(),e=g.spawnEnemyAt('raider',-20,20);w.gate[e]=1;w.dmg[e]=0;w.speed[e]=0;
 expect(intent.begin(g,1)).toBe(true);g.push({t:'returnScroll'});tick(g,intent);g.damage(h,5,e);expect(intent.onEvents(g,g.events)).toBeNull();expect(intent.active(g)).toBe(false);expect(g.returnAt).toBe(0);expect(g.returnScrolls()).toBe(2);
});
it('manual movement cancels the queued intent and no team or final boss shortcut is allowed',()=>{
 const {g,w}=setup(),intent=new LaneReturnIntent(),e=g.spawnEnemyAt('raider',-20,20);w.gate[e]=1;w.speed[e]=w.dmg[e]=0;
 expect(intent.begin(g,1)).toBe(true);g.push({t:'returnScroll'});tick(g,intent);intent.onCommand({t:'move',dx:1,dy:0});g.push({t:'move',dx:1,dy:0});tick(g,intent);expect(intent.active(g)).toBe(false);expect(g.returnScrolls()).toBe(2);
 const party=new Game(10,'warrior',undefined,{difficulty:'normal',coop:['warrior','mage']});expect(canReturnToLane(party,0)).toBe(false);expect(canReturnToLane(g,99)).toBe(false);
 (g as any).startFinal();expect(canReturnToLane(g,1)).toBe(false);
});
