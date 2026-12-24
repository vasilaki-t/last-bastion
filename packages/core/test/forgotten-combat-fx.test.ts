import {describe,it,expect} from 'vitest';
import {ForgottenCombatFx,sampleCombatHit,COMBAT_FX_LIMIT,type HitMotion} from '../../debug-view/src/forgottenCombatFx';
describe('Forgotten combat feedback presentation',()=>{
 const out:HitMotion={rise:0,drift:0,alpha:0,impact:0};
 it('uses only positive observed damage, copies position, rounds up',()=>{
  const fx=new ForgottenCombatFx(),p={x:2,y:4};fx.add(p,-3,false,0);fx.add(p,NaN,false,0);
  expect(fx.hits).toHaveLength(0);fx.add(p,2.1,true,100);p.x=9;
  expect(fx.hits[0]).toMatchObject({x:2,y:4,amount:3,hero:true,at:100});
 });
 it('bounds simultaneous hits and prunes after 900ms',()=>{
  const fx=new ForgottenCombatFx();for(let n=0;n<100;n++)fx.add({x:0,y:0},1,false,n);
  expect(fx.hits).toHaveLength(COMBAT_FX_LIMIT);expect(fx.hits[0].at).toBe(60);
  fx.prune(960);expect(fx.hits).toHaveLength(39);fx.prune(999);expect(fx.hits).toHaveLength(0);
 });
 it('rises smoothly then fades, impact ends earlier, no motion for accessibility',()=>{
  const fx=new ForgottenCombatFx();fx.add({x:0,y:0},4,false,0);const f=fx.hits[0];
  sampleCombatHit(f,0,false,out);expect(out).toMatchObject({rise:0,alpha:1,impact:1});
  sampleCombatHit(f,200,false,out);const r=out.rise;expect(r).toBeGreaterThan(0);expect(out.impact).toBeGreaterThan(0);
  sampleCombatHit(f,700,false,out);expect(out.rise).toBeGreaterThan(r);expect(out.impact).toBe(0);expect(out.alpha).toBeLessThan(1);
  sampleCombatHit(f,700,true,out);expect(out).toMatchObject({rise:0,alpha:1,impact:0});
  sampleCombatHit(f,900,true,out);expect(out.alpha).toBe(0);
 });
});
