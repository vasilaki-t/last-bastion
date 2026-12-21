import {expect,it} from 'vitest';
import {Game} from '../src';

function ring(story:boolean,leave:boolean){
 const g=new Game(18,'warrior'),w=g.w,h=g.heroId,id=g.spawnEnemyAt('rift_lord',21,1);
 if(story)g.storyRift={id,gen:w.gen[id],windup:1.35};
 w.x[h]=w.x[id]+5;w.y[h]=w.y[id];w.speed[id]=0;w.atkCd[id]=999;
 let delay=0,announced=false,hit=false;
 for(let n=0;n<Math.ceil(14/g.dt);n++){
  const old=w.hp[h];g.events=[];g.step();
  const mark=g.storyRiftMark();
  if(mark&&!announced){
   announced=true;
   expect(g.telegraphs()).toContainEqual(expect.objectContaining(mark));
   expect(g.events.some(e=>e.t==='enemyAbility'&&e.ability==='fire_ring')).toBe(false);
   if(leave)g.push({t:'move',dx:0,dy:-1});
  }
  if(announced)delay+=g.dt;
  if(g.events.some(e=>e.t==='enemyAbility'&&e.id===id&&e.ability==='fire_ring')){
   hit=w.hp[h]<old;
   expect(mark).toBeNull();
   return {delay,announced,hit};
  }
 }
 throw Error('No ring resolved');
}
it('keeps a fixed, visible warning before the story ring and lets the hero leave it',()=>{
 const stay=ring(true,false),leave=ring(true,true);
 expect(stay).toMatchObject({announced:true,hit:true});
 expect(leave).toMatchObject({announced:true,hit:false});
 expect(stay.delay).toBeGreaterThan(1.25);
 expect(stay.delay).toBeLessThan(1.5);
 expect(leave.delay).toBe(stay.delay);
});
it('leaves the ordinary ring immediate when the existing trigger fires',()=>{
 expect(ring(false,false)).toEqual({delay:0,announced:false,hit:true});
});
