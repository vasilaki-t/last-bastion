import {expect,it} from 'vitest';
import {Game} from '../src';
import {RepairActivation} from '../../debug-view/src/repairActivation';
it('does not remotely activate authorizations, only arrives at the actual bastion shop',()=>{
 const g=new Game(42,'warrior'),r=new RepairActivation(),h=g.heroId;
 g.w.x[h]=40;g.w.y[h]=30;r.arm(g);
 expect(r.arrive(g,'bastion')).toBe(false);expect(g.autoRepair).toBe(false);
 g.w.x[h]=g.w.x[g.bastionId];g.w.y[h]=g.w.y[g.bastionId];
 expect(r.arrive(g,'bastion')).toBe(true);expect(r.arrive(g,'bastion')).toBe(false);
 g.push({t:'autoRepair',on:true});g.step();expect(g.autoRepair).toBe(true);
});
it('cancels when the route changes, hero dies, or session changes',()=>{
 const g=new Game(42,'warrior'),r=new RepairActivation();r.arm(g);expect(r.pending(g,null)).toBe(false);expect(r.pending(g,'bastion')).toBe(false);
 r.arm(g);g.w.alive[g.heroId]=0;expect(r.pending(g,'bastion')).toBe(false);
 r.arm(g);expect(r.pending(new Game(43,'warrior'),'bastion')).toBe(false);
});
