import {it,expect} from 'vitest';
import {Game} from '../src';
import {AttackTempo,overlappingWarning} from '../../debug-view/src/attackTempo';
const base={enabled:true,playing:true,solo:true,alive:true,danger:true,tick:1,dt:.05,speed:4};
it('reacts once per danger exposure, ignores a flicker or manual acceleration and rearms once clear',()=>{
 const t=new AttackTempo(),g={};
 expect(t.sample(g,base)).toBe(true);expect(t.active).toBe(true);t.dismiss();
 expect(t.sample(g,{...base,tick:2})).toBe(false);expect(t.active).toBe(false);
 expect(t.sample(g,{...base,tick:3,danger:false})).toBe(false);
 expect(t.sample(g,{...base,tick:4})).toBe(false);
 expect(t.sample(g,{...base,tick:5,danger:false})).toBe(false);
 expect(t.sample(g,{...base,tick:15,danger:false})).toBe(false);
 expect(t.sample(g,{...base,tick:16})).toBe(true);
 expect(t.sample(g,{...base,solo:false})).toBe(false);expect(t.active).toBe(false);
 expect(t.sample(g,{...base,speed:1})).toBe(false);expect(t.sample(g,{...base,tick:2})).toBe(false);
});
it('samples a genuine boss warning before damage and a ready stomp inside the attack radius',()=>{
 const g=new Game(4,'warrior'),w=g.w,h=g.heroId;
 w.x[h]=11;w.y[h]=0;w.hp[h]=w.maxHp[h]=10000;g.nextWaveIn=1e6;
 const b=g.spawnEnemyAt('storm_regent',17,0);w.speed[b]=0;w.range[b]=.01;
 const start=w.hp[h],t=new AttackTempo();let slowed=false;
 for(let i=0;i<350&&!slowed;i++){g.step();slowed=t.sample(g,{...base,tick:g.tick,dt:g.dt,danger:overlappingWarning(g.telegraphs(),w.x[h],w.y[h],w.r[h],true)});}
 expect(slowed).toBe(true);expect(w.hp[h]).toBe(start);
 expect(overlappingWarning([{x:0,y:0,r:4,k:1}],4.5,0,.7,true)).toBe(true);
 expect(overlappingWarning([{x:0,y:0,r:4,k:1}],5,0,.7,true)).toBe(false);
 expect(overlappingWarning([{x:0,y:0,r:4,k:1}],0,0,.7)).toBe(false);
});
