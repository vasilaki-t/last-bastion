import {expect,it} from 'vitest';
import {OpeningTempo} from '../../debug-view/src/openingTempo';
const base={enabled:true,playing:true,solo:true,alive:true,opening:true,danger:false,speed:4};
it('temporarily gives time for a real opening and resumes prior speed, once per window',()=>{
 const g={},t=new OpeningTempo();expect(t.sample(g,base)).toEqual({speed:1,kind:'slow'});expect(t.active).toBe(true);
 expect(t.sample(g,{...base,speed:1})).toBeNull();expect(t.sample(g,{...base,speed:1,opening:false})).toEqual({speed:4,kind:'resume'});expect(t.active).toBe(false);
 expect(t.sample(g,{...base,speed:2})).toEqual({speed:1,kind:'slow'});
});
it('never resumes after manual override, danger, group matches or a different game',()=>{
 const g={},t=new OpeningTempo();t.sample(g,base);t.dismiss();expect(t.sample(g,base)).toBeNull();expect(t.sample(g,{...base,speed:1,opening:false})).toBeNull();
 t.sample(g,base);expect(t.sample(g,{...base,speed:1,danger:true})).toBeNull();expect(t.sample(g,{...base,speed:1,opening:false})).toBeNull();
 t.sample(g,base);expect(t.sample({}, {...base,speed:1,opening:false})).toBeNull();expect(t.sample({}, {...base,solo:false})).toBeNull();expect(t.sample({}, {...base,enabled:false})).toBeNull();
});
