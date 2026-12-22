import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game} from '@lb/core';
import {botCommands,newBot} from '../src/bot';
const strat=content.strategies.find(s=>s.id==='balanced')!;
it('a reference player buys at a distance using the same authorized plaza trade as the game UI',()=>{
 const g=new Game(29,'roma',undefined,{campaignDifficultyRevision:true}),h=g.heroId;
 g.w.x[h]=8;g.w.y[h]=6;g.gold=10000;
 expect(g.nearShop()).not.toBe('xp_altar');expect(g.atShop('xp_altar',true)).toBe(true);
 const b=newBot(strat,1,true);b.plan={cat:'xp',shop:'xp_altar',cmd:{t:'buyTome'},price:g.tomePrice()};
 const commands=botCommands(g,b);
 expect(commands).toContainEqual({t:'buyTome',plaza:true});
 const gold=g.gold;for(const cmd of commands)g.push(cmd);g.step();expect(g.gold).toBeLessThan(gold);expect(g.tomesThisWave).toBe(1);
});
it('abandons an unreachable purchase when the Bastion needs its defender',()=>{
 const g=new Game(29,'roma'),h=g.heroId;g.w.x[h]=40;g.w.y[h]=0;g.gold=10000;
 g.spawnEnemyAt('raider',7,0);
 const b=newBot(strat,1,true);b.plan={cat:'xp',shop:'xp_altar',cmd:{t:'buyTome'},price:g.tomePrice()};
 const commands=botCommands(g,b);
 expect(b.plan).toBeNull();expect(commands.some(c=>c.t==='buyTome')).toBe(false);
 expect(commands).toContainEqual({t:'moveTo',x:7,y:0});
});
