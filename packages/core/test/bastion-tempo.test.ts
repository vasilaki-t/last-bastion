import {it,expect} from 'vitest';
import {BastionTempo,type TempoSample} from '../../debug-view/src/bastionTempo';
const base:TempoSample={enabled:true,playing:true,solo:true,health:1000,maxHealth:1000,damage:0,speed:4};
it('slows accelerated play on critical HP or rapid damage, never on old low HP alone',()=>{
 const t=new BastionTempo(),g={};
 expect(t.sample(g,{...base,health:220})).toBe(false);
 expect(t.sample(g,{...base,health:220,damage:15})).toBe(true);expect(t.active).toBe(true);
 expect(t.sample(g,{...base,health:210,damage:25})).toBe(false);
 t.dismiss();expect(t.active).toBe(false);expect(t.sample(g,{...base,health:170,damage:100})).toBe(false);
 expect(t.sample(g,{...base,health:600,damage:0})).toBe(false);
 expect(t.sample(g,{...base,health:470,damage:230,speed:2})).toBe(true);
});
it('no slowdown on normal speed, multiplayer, disabled setting or completed battle; new game resets',()=>{
 const t=new BastionTempo(),g={};const danger={...base,health:200,damage:10};
 expect(t.sample(g,{...danger,solo:false})).toBe(false);
 expect(t.sample(g,{...danger,enabled:false})).toBe(false);
 expect(t.sample(g,{...danger,playing:false})).toBe(false);
 expect(t.sample(g,{...danger,speed:1})).toBe(false);
 expect(t.sample(g,danger)).toBe(false);
 expect(t.sample({},danger)).toBe(true);
 expect(t.sample({}, {...danger,health:0})).toBe(false);expect(t.active).toBe(false);
});
