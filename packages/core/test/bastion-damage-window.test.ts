import {expect,it} from 'vitest';
import {BastionDamageWindow} from '../../debug-view/src/bastionDamage';
it('reports actual damage received during five engine seconds, not wall time or healing',()=>{
 const g={},other={},window=new BastionDamageWindow(),dt=.05;
 window.add(g,20,dt,12.5);window.add(g,20,dt,2.5);window.add(g,60,dt,10);
 expect(window.total(g,119,dt)).toBe(25);
 expect(window.total(g,120,dt)).toBe(10);
 expect(window.total(g,160,dt)).toBe(0);
 window.add(g,170,dt,20);
 expect(window.total(other,170,dt)).toBe(0);
});
