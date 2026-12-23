import {expect,it} from 'vitest';
import {Game} from '../src';
import {heroDangerCue} from '../../debug-view/src/heroDangerCue';
it('matches the local hero to the actual fixed mark, not selected or distant bosses',()=>{
 const g=new Game(71,'warrior',undefined,{expedition:{id:'dangercue123',bonus:[{str:0,agi:0,int:0}],tactics:1}});const w=g.w,h=g.heroId;
 g.nextWaveIn=1e8;g.wave=10;w.x[h]=20;w.y[h]=22;w.dmg[h]=0;w.range[h]=0;w.hp[h]=w.maxHp[h]=1e6;
 const b=g.spawnEnemyAt('guardian',24,22);w.speed[b]=0;w.dmg[b]=0;w.hp[b]=w.maxHp[b]=1e5;g.refreshGrid();
 for(let n=0;n<800&&!g.raidBossStatus(b)?.warnings.length;n++)g.step();
 const m=g.raidBossStatus(b)!.warnings[0];expect(m).toBeDefined();
 w.x[h]=m.x;w.y[h]=m.y;g.refreshGrid();expect(heroDangerCue(g)).toEqual({type:m.type,seconds:m.seconds,enemy:'guardian'});
 w.x[h]=m.x+m.r+w.r[h]+1;expect(heroDangerCue(g)).toBeNull();
});
it('does not fabricate an exact timer for legacy mode',()=>expect(heroDangerCue(new Game(1,'warrior'))).toBeNull());
