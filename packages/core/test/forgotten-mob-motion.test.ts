import {describe,it,expect} from 'vitest';
import {ForgottenMobMotion,FL_MOB_MOTION_LIMIT} from '../../debug-view/src/forgottenMobMotion';
describe('Forgotten Lands enemy presentation motion',()=>{
 it('samples only actual adjacent steps, does not modify logical location',()=>{
  const t=new ForgottenMobMotion(),m={id:'wolf',p:{x:4,y:6}};
  t.sync([m],0);m.p={x:5,y:6};t.sync([m],100);
  expect(t.pointFor(m)).toEqual({x:4,y:6});t.sample(155);
  expect(t.pointFor(m)).toEqual({x:4.5,y:6});expect(m.p).toEqual({x:5,y:6});
  t.sample(210);expect(t.pointFor(m)).toEqual(m.p);expect(t.needsFrame(0,0,15,15)).toBe(false);
 });
 it('drops dead/unavailable identities and resets respawns/replaced ids',()=>{
  const t=new ForgottenMobMotion(),m={id:'rare',p:{x:4,y:6}};
  t.sync([m],0);m.p={x:5,y:6};t.sync([m],100);t.sync([],120);
  expect(t.size).toBe(0);m.p={x:6,y:6};t.sync([m],130);expect(t.pointFor(m)).toEqual(m.p);
  const next={id:'rare',p:{x:7,y:6}};t.sync([next],140);expect(t.pointFor(next)).toEqual(next.p);
  expect(t.needsFrame(0,0,15,15)).toBe(false);
 });
 it('snaps by accessibility/catch-up and multi-cell moves; suppresses offscreen redraw',()=>{
  const t=new ForgottenMobMotion(),m={id:'wolf',p:{x:40,y:6}};
  t.sync([m],0);m.p={x:41,y:6};t.sync([m],100);
  expect(t.needsFrame(0,0,12,10)).toBe(false);expect(t.needsFrame(35,0,12,10)).toBe(true);
  m.p={x:42,y:6};t.sync([m],110,true);expect(t.pointFor(m)).toEqual(m.p);
  m.p={x:44,y:6};t.sync([m],120);expect(t.pointFor(m)).toEqual(m.p);
  expect(t.needsFrame(35,0,12,10)).toBe(false);
 });
 it('bounded tracking, untracked mobs use actual position',()=>{
  const t=new ForgottenMobMotion(),m=Array.from({length:FL_MOB_MOTION_LIMIT+9},(_,i)=>({id:String(i),p:{x:i,y:6}}));
  t.sync(m,0);expect(t.size).toBe(FL_MOB_MOTION_LIMIT);expect(t.pointFor(m.at(-1)!)).toBe(m.at(-1)!.p);
  t.clear();expect(t.size).toBe(0);
 });
});
