import {expect,it} from 'vitest';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
it('reveals the blacksmith shortcut after the guard but never rescues automatically',()=>{
 const b=new FifthBattle({version:1,stage:0,hero:'warrior',seed:42,smith:false,healer:false,guided:true});
 const g=b.g,guard=b.spots[0].guards[0],h=g.heroId;
 expect(b.openingSmith).toBeNull();
 g.damage(guard.id,1e6,h);b.update();
 const smith=b.openingSmith!;
 expect(smith).toEqual({x:b.spots[0].x,y:b.spots[0].y});
 expect(b.smith).toBe(false);
 g.w.x[h]=smith.x;g.w.y[h]=smith.y;b.update();
 expect(b.smith).toBe(true);
 expect(b.openingSmith).toBeNull();
});
