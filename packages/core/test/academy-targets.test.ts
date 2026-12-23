import {it,expect} from 'vitest';
import {Game} from '../src';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
import {regionalCheckpoint} from '../../debug-view/src/regionalAcademy';
import {academyTargets,liveAcademyTarget} from '../../debug-view/src/academyTargets';
it('selects original live practice boss, prioritizes actual healer, then nearest add, never a recycled target',()=>{
 const b=new FifthBattle(regionalCheckpoint('druid','swarm_queen'),true,true,undefined,'swarm_queen'),g=b.g,w=g.w,ref=b.boss!;
 expect(academyTargets(g,ref)).toEqual({boss:{...ref,kind:'boss'},support:null});
 const add=g.spawnEnemyAt('raider',0,2),healer=g.spawnEnemyAt('healer',4,2);
 const before=g.stateHash(),target=academyTargets(g,ref);expect(target.support).toMatchObject({id:healer,kind:'healer'});expect(g.stateHash()).toBe(before);
 g.damage(healer,1e9,g.heroId);expect(liveAcademyTarget(g,target.support!)).toBe(false);expect(academyTargets(g,ref).support).toMatchObject({id:add,kind:'add'});
 const reused=g.spawnEnemyAt('raider',2,5);expect(reused).toBe(healer);expect(liveAcademyTarget(g,target.support!)).toBe(false);
 g.damage(ref.id,1e9,g.heroId);expect(academyTargets(g,ref)).toEqual({boss:null,support:null});
 const ordinary=new Game(4,'warrior');expect(academyTargets(ordinary,ref)).toEqual({boss:null,support:null});
});
