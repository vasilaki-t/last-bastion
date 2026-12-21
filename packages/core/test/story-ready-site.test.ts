import {expect,it} from 'vitest';
import {KIND} from '../src';
import {FifthBattle} from '../../debug-view/src/fifthStrike';

it.each([[4,false],[7,false],[11,false],[9,true]] as const)('offers a route only to a cleared, unreached story site (stage %i, island %s)',(stage,sunken)=>{
 const b=new FifthBattle({version:1,stage,hero:'warrior',seed:42,smith:false,healer:false,...(sunken?{sunken:true,bonusRequested:true}:{})});
 const g=b.g,w=g.w,h=g.heroId;
 expect(b.readySite).toBeNull();
 expect(b.site).not.toBeNull();
 const site=b.site!;
 for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy)g.damage(i,1e6,h);
 w.x[h]=site.x+6;w.y[h]=site.y;
 expect(b.readySite).toEqual(site);
 expect(b.result).toBeNull();
 w.x[h]=site.x;w.y[h]=site.y;
 expect(b.readySite).toBeNull();
});
it('does not add a waypoint to a defense wave after it is cleared',()=>{
 const b=new FifthBattle({version:1,stage:17,hero:'warrior',seed:42,smith:false,healer:false});
 expect(b.callIncomingAttack()).toBe(true);
 expect(b.site).not.toBeNull();
 const g=b.g,w=g.w;
 for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy)g.damage(i,1e6,g.heroId);
 expect(b.readySite).toBeNull();
});
