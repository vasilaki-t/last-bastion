import {expect,it} from 'vitest';
import {BossProgressTracker} from '../../debug-view/src/bossProgress';
const sample=(seconds:number,hp:number,healReserve=180)=>({id:1,gen:2,seconds,hp,maxHp:1000,healReserve});
it('reports real net health change and actual healing reserve consumed over a bounded simulation window',()=>{
 const t=new BossProgressTracker();for(let s=0;s<10;s++)expect(t.update(sample(s,1000-s*20,180-s*5))).toBeNull();
 expect(t.update(sample(10,800,130))).toEqual({seconds:10,net:200,percent:20,supportHeal:50});
 expect(t.update(sample(11,850,120))).toEqual({seconds:10,net:130,percent:13,supportHeal:55});
 for(let s=12;s<200;s++)t.update(sample(s,850,120));expect(t.update(sample(200,850,120))).toEqual({seconds:10,net:0,percent:0,supportHeal:0});
});
it('never compares different spawn generations, changing max health, a missing target or a skipped time window',()=>{
 const t=new BossProgressTracker();for(let s=0;s<=10;s++)t.update(sample(s,1000-s*20));
 expect(t.update({...sample(11,300),gen:3})).toBeNull();
 expect(t.update({...sample(12,300),gen:3,maxHp:2000})).toBeNull();
 expect(t.update(null)).toBeNull();expect(t.update(sample(30,500))).toBeNull();expect(t.update(sample(40,100))).toBeNull();
});
