import {it,expect} from 'vitest';
import {Game,FLAG} from '../src';
import {defenseThreat} from '../../debug-view/src/emergencyDefense';
it('prioritizes actual attacker and siege at live wall, never neutral, waiting or distant enemies',()=>{
 const g=new Game(42,'warrior'),w=g.w,b=g.bastionId;g.nextWaveIn=1e6;
 const far=g.spawnEnemyAt('raider',60,60);w.setTarget(far,b);expect(defenseThreat(g)).toBeNull();
 const neutral=g.spawnEnemyAt('raider',7,0);w.flags[neutral]|=FLAG.neutral;
 const waiting=g.spawnEnemyAt('guardian',8,0);g.waitingBosses.add(waiting);
 const siege=g.spawnEnemyAt('catapult',16,0);w.setTarget(siege,b);
 const close=g.spawnEnemyAt('hound',8,1);w.setTarget(close,b);
 const a=defenseThreat(g);expect(a?.id).not.toBe(far);expect(a?.id).not.toBe(neutral);expect(a?.id).not.toBe(waiting);expect(a).not.toBeNull();
 const ref={id:siege,gen:w.gen[siege]};expect(defenseThreat(g,ref)).toMatchObject({...ref,reason:'hit',enemy:'catapult'});
 const hash=g.stateHash();defenseThreat(g,ref);expect(g.stateHash()).toBe(hash);
 g.damage(siege,1e9,g.heroId);expect(defenseThreat(g,ref)?.id).toBe(close);
 const recycled=g.spawnEnemyAt('raider',60,60);expect(recycled).toBe(siege);expect(defenseThreat(g,ref)?.id).toBe(close);
});
it('finds approaching threat before wall damage, but does not target anything after the hero falls',()=>{
 const g=new Game(1,'warrior'),w=g.w,b=g.bastionId;const id=g.spawnEnemyAt('catapult',13,0);w.setTarget(id,b);expect(defenseThreat(g)?.id).toBe(id);
 g.damage(g.heroId,1e9,id);expect(defenseThreat(g)).toBeNull();
});
