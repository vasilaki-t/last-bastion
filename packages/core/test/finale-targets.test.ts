import {expect,it} from 'vitest';
import {Game} from '../src/index';
import {finaleTargets} from '../../debug-view/src/finaleTargets';
import {content} from '../../content/src/index';
import {newBot,botCommands} from '../../sim/src/bot';
function finale(){
 const g=new Game(81,'warrior',undefined,{waves:5});
 (g as any).startFinal();g.refreshGrid();
 return g;
}
it('prioritizes an awakened portal then preserves an explicitly selected sleeping boss',()=>{
 const g=finale(),w=g.w,h=g.heroId,rows=finaleTargets(g).rows;
 expect(rows.length).toBe(4);expect(rows.every(r=>r.waiting)).toBe(true);
 const near=rows[0],far=rows[2];
 w.x[h]=w.x[near.id]+3;w.y[h]=w.y[near.id];expect(finaleTargets(g).preferred?.id).toBe(near.id);
 g.waitingBosses.delete(far.id);expect(finaleTargets(g).preferred?.id).toBe(far.id);
 g.push({t:'attack',target:near.id});g.step();expect(finaleTargets(g).preferred?.id).toBe(near.id);
});
it('does not target a defeated portal after its entity slot is reused',()=>{
 const g=finale(),first=finaleTargets(g).rows[0];
 g.waitingBosses.delete(first.id);g.damage(first.id,1e10,g.heroId);
 const newId=g.spawnEnemyAt('raider',56,1);expect(newId).toBe(first.id);
 const targets=finaleTargets(g);expect(targets.remaining).toBe(3);
 expect(targets.rows[0]).toMatchObject({alive:false,gen:-1});expect(targets.preferred?.id).not.toBe(first.id);
});
it('optional final-target reference policy uses the same explicit attack as the UI and drops distant shopping',()=>{
 const g=finale(),w=g.w,h=g.heroId,first=finaleTargets(g).rows[0];
 w.x[h]=w.x[first.id]+24;w.y[h]=w.y[first.id];g.refreshGrid();
 const bot=newBot(content.strategies.find(s=>s.id==='balanced')!,1,true,true);
 bot.plan={cat:'xp',shop:'xp_altar',cmd:{t:'buyTome'},price:1};g.gold=10000;
 const commands=botCommands(g,bot);
 expect(commands).toContainEqual({t:'attack',target:finaleTargets(g).preferred!.id});
 expect(commands.some(c=>c.t==='moveTo'||c.t==='buyTome')).toBe(false);expect(bot.plan).toBeNull();
 for(const c of commands)g.push(c);g.step();expect(g.focusedEnemy()).toBe(first.id);
});
it('exposes remaining non-neutral enemies after four defeated bosses, and ignores the farm',()=>{
 const g=finale(),w=g.w,h=g.heroId;
 for(const m of g.finalBossMarkers()){g.waitingBosses.delete(m.id);g.damage(m.id,1e10,h);}
 const foe=g.spawnEnemyAt('raider',56,1);g.refreshGrid();
 const target=finaleTargets(g);
 expect(target.remaining).toBe(0);expect(target.cleanupCount).toBe(1);expect(target.cleanup).toBe(foe);
});
