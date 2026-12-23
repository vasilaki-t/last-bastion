import {expect,it} from 'vitest';
import {SafeTempoResume} from '../../debug-view/src/safeTempoResume';
const sample={enabled:true,playing:true,solo:true,alive:true,safe:true,speed:1,tick:0,dt:.1};
it('resumes exactly the chosen ×4 speed only after three safe simulation seconds',()=>{
 const g={},r=new SafeTempoResume();r.slow(g,true,4);
 expect(r.sample(g,sample)).toBeNull();expect(r.sample(g,{...sample,tick:29})).toBeNull();
 expect(r.sample(g,{...sample,tick:30})).toBe(4);expect(r.sample(g,{...sample,tick:100})).toBeNull();
});
it('danger resets timer; manual changes, game transitions, disabled or network cancel',()=>{
 const g={},r=new SafeTempoResume();r.slow(g,true,2);
 r.sample(g,sample);r.sample(g,{...sample,safe:false,tick:25});r.sample(g,{...sample,tick:26});
 expect(r.sample(g,{...sample,tick:55})).toBeNull();expect(r.sample(g,{...sample,tick:56})).toBe(2);
 for(const data of [{enabled:false},{playing:false},{solo:false},{alive:false},{speed:2}]){r.slow(g,true,4);r.sample(g,sample);r.sample(g,{...sample,...data,tick:30});expect(r.sample(g,{...sample,tick:100})).toBeNull();}
 r.slow(g,true,4);r.dismiss();expect(r.sample(g,{...sample,tick:500})).toBeNull();
 r.slow(g,true,4);expect(r.sample({},sample)).toBeNull();
});
