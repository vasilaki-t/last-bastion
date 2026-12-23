import {it,expect} from 'vitest';
import {HeroTempo,type HeroTempoSample} from '../../debug-view/src/heroTempo';
const base:HeroTempoSample={enabled:true,playing:true,solo:true,alive:true,health:1000,maxHealth:1000,speed:4};
it('slows on fresh critical damage once, respects manual acceleration, and rearms on healing',()=>{
 const t=new HeroTempo(),g={};
 expect(t.sample(g,{...base,health:410})).toBe(false);
 expect(t.sample(g,{...base,health:399})).toBe(true);expect(t.active).toBe(true);
 t.dismiss();expect(t.sample(g,{...base,health:300})).toBe(false);expect(t.active).toBe(false);
 expect(t.sample(g,{...base,health:650})).toBe(false);
 expect(t.sample(g,{...base,health:400,speed:2})).toBe(true);
});
it('ignores stale low health, healing, disabled, network, normal speed, and dead heroes',()=>{
 const t=new HeroTempo(),g={},low={...base,health:390};
 expect(t.sample(g,low)).toBe(false);expect(t.sample(g,{...low,health:400})).toBe(false);
 expect(t.sample(g,{...low,solo:false})).toBe(false);
 expect(t.sample(g,{...low,enabled:false})).toBe(false);
 expect(t.sample(g,{...low,alive:false})).toBe(false);
 expect(t.sample(g,{...base,health:500})).toBe(false);
 expect(t.sample(g,{...low,speed:1})).toBe(false);
 expect(t.sample(g,{...low,health:300})).toBe(false);
 expect(t.sample({},low)).toBe(false);
});
