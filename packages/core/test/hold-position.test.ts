import {expect,it,afterEach} from 'vitest';
import {Game,emptyBonus} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
const expedition={id:'holdpos01',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
afterEach(()=>clearSave(true));
it('holds a ranged hero at the fountain without chasing an out-of-range enemy, attacks in range, manual attack cancels',()=>{
 const g=new Game(33,'archer',undefined,{expedition}),w=g.w,h=g.heroId,f=g.c.map.fountain;g.nextWaveIn=1e6;w.dmg[g.bastionId]=0;
 w.x[h]=f.x;w.y[h]=f.y;g.refreshGrid();
 const far=g.spawnEnemyAt('raider',f.x+w.range[h]+6,f.y);w.speed[far]=0;w.dmg[far]=0;w.hp[far]=w.maxHp[far]=10000;
 const dx=f.x-w.x[g.bastionId],dy=f.y-w.y[g.bastionId],l=Math.hypot(dx,dy),distance=w.range[h]+w.r[h]+w.r[far]+2;
 w.x[far]=f.x+dx/l*distance;w.y[far]=f.y+dy/l*distance;g.refreshGrid();expect(w.gap(h,far)).toBeGreaterThan(w.range[h]);
 g.push({t:'holdPosition',on:true});g.step();expect(g.holdPosition).toBe(true);const x=w.x[h],y=w.y[h];
 g.run(100);expect(Math.hypot(w.x[h]-x,w.y[h]-y)).toBeLessThan(.1);expect(w.validTarget(h)).not.toBe(far);
 const near=g.spawnEnemyAt('raider',f.x+w.range[h]-1,f.y);w.speed[near]=0;w.dmg[near]=0;w.hp[near]=w.maxHp[near]=10000;g.refreshGrid();
 expect(w.gap(h,near)).toBeLessThan(w.range[h]);g.run(140);expect(w.hp[near]).toBeLessThan(10000);expect(Math.hypot(w.x[h]-x,w.y[h]-y)).toBeLessThan(.1);
 g.push({t:'attack',target:far});g.step();expect(g.holdPosition).toBe(false);expect(g.focusedEnemy()).toBe(far);
 g.run(60);expect(Math.hypot(w.x[h]-x,w.y[h]-y)).toBeGreaterThan(.5);
 g.push({t:'holdPosition',on:true});g.step();g.push({t:'move',dx:1,dy:0});g.step();expect(g.holdPosition).toBe(false);
});
it('hold is explicit solo-only and preserves deterministic saved commands',async()=>{
 const meta={seed:33,hero:'archer',difficulty:'normal',endless:false,waves:10,expedition};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'holdPosition',on:true});g.step();g.push({t:'callWave'});g.run(100);persist(true);
 const r=await resume(()=>{},true);expect(r?.holdPosition).toBe(true);expect(r?.stateHash()).toBe(g.stateHash());
 const old=new Game(33,'archer');old.push({t:'holdPosition',on:true});old.step();expect(old.holdPosition).toBe(false);
 const duo=new Game(33,'archer',undefined,{expedition:{...expedition,bonus:[emptyBonus(),emptyBonus()]},coop:['archer','mage']});duo.push({t:'holdPosition',on:true});duo.step();expect(duo.holdPosition).toBe(false);
});
