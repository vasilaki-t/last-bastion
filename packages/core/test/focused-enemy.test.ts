import { expect,it } from 'vitest';
import { Game } from '../src/index';
it('exposes only an explicitly focused living enemy and clears the display on movement or recycled ids',()=>{
 const g = new Game(21,'archer'),w=g.w,h=g.heroId;
 const first=g.spawnEnemyAt('raider',w.x[h]+20,w.y[h]);
 expect(g.focusedEnemy()).toBe(-1);
 g.push({t:'attack',target:first});g.step();expect(g.focusedEnemy()).toBe(first);
 g.push({t:'moveTo',x:w.x[h],y:w.y[h]+3});g.step();expect(g.focusedEnemy()).toBe(-1);
 g.push({t:'attack',target:first});g.step();expect(g.focusedEnemy()).toBe(first);
 w.remove(first);expect(g.focusedEnemy()).toBe(-1);
 const second=g.spawnEnemyAt('raider',w.x[h]+20,w.y[h]);
 expect(second).toBe(first);expect(g.focusedEnemy()).toBe(-1);
});
