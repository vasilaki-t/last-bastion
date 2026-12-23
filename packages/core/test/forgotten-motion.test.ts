import {describe,it,expect} from 'vitest';
import {ForgottenStepMotion} from '../../debug-view/src/forgottenMotion';
describe('Forgotten Lands render-only hero motion',()=>{
 it('interpolates one cardinal step and lands exactly by one tick',()=>{
  const v=new ForgottenStepMotion();const p={x:6,y:8};v.reset(p);v.sync({x:7,y:8},100);
  expect(v.point).toEqual(p);expect(v.needsFrame).toBe(true);
  v.sample(155);expect(v.point).toEqual({x:6.5,y:8});
  v.sample(210);expect(v.point).toEqual({x:7,y:8});expect(v.needsFrame).toBe(false);
  expect(p).toEqual({x:6,y:8});
 });
 it('snaps relocation and explicit reduced-motion/death/dash signals',()=>{
  const v=new ForgottenStepMotion();v.reset({x:4,y:5});
  v.sync({x:10,y:10},100);expect(v.point).toEqual({x:10,y:10});expect(v.needsFrame).toBe(false);
  v.sync({x:11,y:10},120,true);expect(v.point).toEqual({x:11,y:10});expect(v.needsFrame).toBe(false);
 });
 it('sequential turns never curve across blocked diagonal tiles',()=>{
  const v=new ForgottenStepMotion();v.reset({x:6,y:8});v.sync({x:7,y:8},100);v.sample(155);
  v.sync({x:7,y:9},165);expect(v.point).toEqual({x:7,y:8});
  v.sample(220);expect(v.point).toEqual({x:7,y:8.5});
  v.sample(275);expect(v.point).toEqual({x:7,y:9});
 });
 it('no new point allocation or clock overshoot',()=>{
  const v=new ForgottenStepMotion();const stable=v.point;v.reset({x:1,y:1});v.sync({x:2,y:1},100);
  v.sample(95);expect(v.point).toEqual({x:1,y:1});v.sample(10000);expect(v.point).toEqual({x:2,y:1});expect(v.point).toBe(stable);
 });
});
