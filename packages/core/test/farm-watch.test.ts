import {expect,it} from 'vitest';
import {Game,emptyBonus,RETURN_SCROLL,type ExpeditionRun} from '../src';
import {FarmWatchIntent,farmWatchEligible,farmWalkLead} from '../../debug-view/src/farmWatch';
const expedition:ExpeditionRun={id:'farmwatch',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1};
function setup(){const g=new Game(47,'warrior',undefined,{expedition}),w=g.w,h=g.heroId;w.x[h]=g.farm.x;w.y[h]=g.farm.y;g.nextWaveIn=1000;g.farmCooldown=1e5;g.hero.stacks[RETURN_SCROLL]=2;g.refreshGrid();g.step();for(const id of g.farmHome.keys()){w.dmg[id]=0;w.speed[id]=0;w.range[id]=.01;}g.events.length=0;return {g,w,h};}
it('a one-shot farm watch lets skills farm, waits until near the wave and uses one ordinary channel only',()=>{
 const {g,w,h}=setup(),i=new FarmWatchIntent();expect(farmWatchEligible(g)).toBe(true);expect(i.arm(g,true)).toBe(true);i.onCommand({t:'cast',key:'Q'});expect(i.active(g)).toBe(true);
 expect(i.poll(g,false)).toBeNull();g.nextWaveIn=4;const p=i.poll(g,false);expect(p?.method).toBe('scroll');expect(i.active(g)).toBe(false);
 g.push({t:'returnScroll'});i.beginChannel(g);for(let n=0;n<80&&i.active(g);n++){g.step();i.onEvents(g,g.events);g.events.length=0;}
 expect(g.returnScrolls()).toBe(1);expect(i.active(g)).toBe(false);expect(g.onFarm()).toBe(false);expect(i.poll(g,true)).toBeNull();
});
it('uses walking if selected, responds immediately to Bastion threat and cancels on manual movement',()=>{
 const {g}=setup(),i=new FarmWatchIntent();expect(farmWalkLead(g)).toBeGreaterThan(4);
 i.arm(g,false);expect(i.poll(g,true)?.method).toBe('walk');expect(g.returnScrolls()).toBe(2);
 i.arm(g,true);i.onCommand({t:'move',dx:1,dy:0});expect(i.active(g)).toBe(false);expect(i.poll(g,true)).toBeNull();
 i.arm(g,false);g.nextWaveIn=farmWalkLead(g)-1;expect(i.poll(g,false)?.method).toBe('walk');
});
it('interruption walks back without consuming scroll; final battle and ranked friend runs cannot arm',()=>{
 const {g,w,h}=setup(),i=new FarmWatchIntent();i.arm(g,true);expect(i.poll(g,true)?.method).toBe('scroll');
 g.push({t:'returnScroll'});i.beginChannel(g);g.step();i.onEvents(g,g.events);g.events.length=0;
 const foe=g.spawnEnemyAt('raider',g.farm.x+5,g.farm.y);g.damage(h,5,foe);
 expect(i.onEvents(g,g.events)?.method).toBe('walk');expect(g.returnScrolls()).toBe(2);
 (g as any).startFinal();expect(i.arm(g,true)).toBe(false);
});
