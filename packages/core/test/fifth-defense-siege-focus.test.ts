import {expect,it} from 'vitest';
import {FifthBattle,FIFTH_TOTAL,SIEGE_RESERVE_STAGE,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const base:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:17,smith:false,healer:false};
function reach(b:FifthBattle,goal:number){
 const g=b.g,h=g.heroId;
 while(b.wave<goal){
  // Complete earlier waves without waiting for the boss phase in this focused selection test.
  g.storyWard=undefined;
  for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
  if(!b.callIncomingAttack())throw new Error('Cannot start next authored attack');
 }
}
it('highlights and advances to the catapult closest to the Bastion, not the closest to the hero',()=>{
 const b=new FifthBattle(base),g=b.g,w=g.w;
 reach(b,4);
 const xs=b.waveGuards.filter(e=>g.enemyTypes[w.type[e.id]]==='catapult');
 expect(xs).toHaveLength(2);
 const [near,far]=xs.map(e=>e.id);
 w.x[near]=w.x[g.bastionId]+4;w.y[near]=w.y[g.bastionId];
 w.x[far]=w.x[g.bastionId]+18;w.y[far]=w.y[g.bastionId];
 w.x[g.heroId]=w.x[far];w.y[g.heroId]=w.y[far];
 expect(b.defenseSiege?.id).toBe(near);
 expect(b.markers().find(m=>m.label==='siege')).toMatchObject({x:w.x[near],y:w.y[near]});
 g.damage(near,1e6,g.heroId);
 expect(b.defenseSiege?.id).toBe(far);
 g.damage(far,1e6,g.heroId);
 expect(b.defenseSiege).toBeNull();
 const suppressed=new FifthBattle({...base,stage:FIFTH_TOTAL-1,stars:[SIEGE_RESERVE_STAGE]});
 reach(suppressed,2);
 expect(suppressed.defenseSiege).toBeNull();
});
