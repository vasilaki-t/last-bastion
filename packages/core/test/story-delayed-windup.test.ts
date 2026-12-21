import {expect,it} from 'vitest';
import {Game} from '../src';
it('reports Mirra’s real blast radius and progress up to the same tick enemies take damage',()=>{
 const g=new Game(1,'mirra'),w=g.w,h=g.heroId;
 w.x[h]=30;w.y[h]=20;g.hero.skills.R=1;g.mana=1e3;
 const inner=g.spawnEnemyAt('raider',34,20),outer=g.spawnEnemyAt('raider',40,25);
 for(const id of [inner,outer]){w.speed[id]=0;w.dmg[id]=0;w.hp[id]=w.maxHp[id]=1e4;}
 g.refreshGrid();
 expect(g.cast('R',34,20)).toBe(true);
 const time=g.ability('R')!.effects![0].delay!;
 expect(g.debugShapes().delayed[0]).toMatchObject({x:34,y:20,radius:5.2,progress:0});
 const events=g.run(Math.floor(time/g.dt/2));
 expect(events.some(e=>e.t==='damage'&&e.amount>300)).toBe(false);
 const before=g.debugShapes().delayed[0];
 expect(before.progress).toBeGreaterThan(.4);
 expect(before.progress).toBeLessThan(.6);
 const after=g.run(Math.ceil(time/g.dt));
 expect(after.some(e=>e.t==='damage'&&e.target===inner&&e.source===h)).toBe(true);
 expect(after.some(e=>e.t==='damage'&&e.target===outer&&e.source===h)).toBe(false);
 expect(g.debugShapes().delayed).toEqual([]);
});
