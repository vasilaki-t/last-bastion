import {expect,it} from 'vitest';
import {FifthBattle} from '../../debug-view/src/fifthStrike';

it.each([2,5,15])('offers the nearest distant guard instead of following the stopped wagon in stage %i',stage=>{
 const b=new FifthBattle({version:1,hero:'warrior',seed:42,stage,smith:true,healer:true});
 const g=b.g,w=g.w,h=g.heroId;
 expect(b.escortAmbushPoint).toBeNull();
 for(let n=0;n<150&&!b.remaining();n++)b.update();
 const alive=b.waveGuards.filter(e=>b.alive(e));
 expect(alive.length).toBeGreaterThan(0);
 const origin={...b.wagon},[first,...others]=alive;
 w.x[h]=origin.x;w.y[h]=origin.y;
 for(const e of others){w.x[e.id]=origin.x+24;w.y[e.id]=origin.y;}
 w.x[first.id]=origin.x+16;w.y[first.id]=origin.y;
 expect(b.escortStatus?.distance).toBe(0);
 expect(b.escortAmbushPoint).toEqual({x:origin.x+16,y:origin.y});
 expect(b.markers().map(m=>m.label)).toEqual(['attack','wagon']);
 w.x[h]=origin.x+10;
 expect(b.escortAmbushPoint).toBeNull();
 for(const e of alive)g.damage(e.id,1e6,h);
 expect(b.escortAmbushPoint).toBeNull();
 expect(b.markers().map(m=>m.label)).toEqual(['wagon']);
});
