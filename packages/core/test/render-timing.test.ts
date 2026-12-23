import {expect,it} from 'vitest';
import {RenderTiming} from '../../debug-view/src/renderTiming';
it('measures actual slow rendering, not clamped simulation time',()=>{
 const t=new RenderTiming();let avg;
 for(let i=0;i<8;i++)avg=t.sample(.2)??avg;
 expect(t.fps).toBe(5);expect(avg).toBeCloseTo(.2);
});
it('discards tab suspension and resets when switching renderers',()=>{
 const t=new RenderTiming();for(let i=0;i<25;i++)t.sample(.02);
 t.sample(6);for(let i=0;i<50;i++)t.sample(.02);
 expect(t.fps).toBe(50);t.reset();expect(t.fps).toBe(0);
 for(let i=0;i<4;i++)t.sample(.25);expect(t.fps).toBe(4);
});
