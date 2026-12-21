import {expect,it} from 'vitest';
import {FifthBattle,lastConvoyAid,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,hero:'warrior',stage:19,seed:31,smith:true,healer:true};
const newRoute=(x:Partial<FifthCheckpoint>)=>new FifthBattle({...p,...x});
function measure(b:FifthBattle){
  const g=b.g,w=g.w,h=g.heroId;
  const original={...b.wagon};
  b.update();
  expect(b.remaining()).toBeGreaterThan(0);
  w.hp[h]=w.maxHp[h]*.6;
  const hp=w.hp[h];
  b.update();const healing=w.hp[h]-hp;
  expect(b.wagon).toEqual(original);
  for(const e of b.waveGuards)g.damage(e.id,1e6,h);
  b.update();
  return {healing,move:Math.hypot(b.wagon.x-original.x,b.wagon.y-original.y)};
}
it('pays off the earlier route choice in the final escort without bypassing ambushes',()=>{
  const wheels=newRoute({path:'short'}),healer=newRoute({path:'sheltered'}),none=newRoute({smith:false,healer:false});
  const a=measure(wheels),b=measure(healer),c=measure(none);
  expect(a.move/c.move).toBeCloseTo(1.2);
  expect(b.move/c.move).toBeCloseTo(1);
  expect(b.healing/a.healing).toBeCloseTo(2);
  expect(c.healing).toBe(0);
  expect(none.escortStatus?.finaleAid).toBeNull();
  expect(lastConvoyAid({...p,stage:15})).toBeNull();
  expect(lastConvoyAid({...p,smith:false})).toBe('healer');
  expect(lastConvoyAid(p)).toBe('smith');
});
