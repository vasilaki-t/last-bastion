import {describe,it,expect} from 'vitest';
import {ForgottenFrameClock} from '../../debug-view/src/forgottenFrameClock';
describe('Forgotten Lands fixed tick clock',()=>{
 it('preserves remainder at 144/60/30/15/10 FPS',()=>{
  for(const fps of [144,60,30,15,10]){const c=new ForgottenFrameClock();c.reset(0);let total=0;for(let i=1;i<=fps*10;i++)total+=c.steps(i*1000/fps);expect(total).toBe(74);}
 });
 it('bounds catch-up and drops excess whole ticks, preserving remainder',()=>{
  const c=new ForgottenFrameClock();c.reset(0);expect(c.steps(1000)).toBe(3);expect(c.steps(1001)).toBe(0);expect(c.steps(1080)).toBe(1);
 });
 it('freezes transitions and never accumulates a paused interval',()=>{
  const c=new ForgottenFrameClock();c.reset(0);expect(c.steps(70,true)).toBe(0);expect(c.steps(10000,true)).toBe(1);expect(c.steps(12000,false)).toBe(0);expect(c.steps(12134,false)).toBe(0);expect(c.steps(12135,false)).toBe(1);
 });
});
