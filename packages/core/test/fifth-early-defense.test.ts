import {expect,it} from 'vitest';
import {FifthBattle,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:17,smith:false,healer:false};
it('forecasts the exact spawn and only starts the next attack during the late defense break',()=>{
  const b=new FifthBattle(p),g=b.g;
  const next=b.incomingAttack!;
  expect(next.label.en).toBe('First Charge');
  expect(b.markers()[0]).toMatchObject({x:next.x,y:next.y,label:'attack'});
  expect(b.callIncomingAttack()).toBe(true);
  expect(b.site).toEqual({x:next.x,y:next.y});
  expect(b.wave).toBe(1);
  expect(b.callIncomingAttack()).toBe(false);
  expect(b.wave).toBe(1);
  for(const e of b.waveGuards)g.damage(e.id,1e6,g.heroId);
  expect(b.incomingAttack).toMatchObject({label:{en:'Siege Scouts'},siege:1});
  expect(b.callIncomingAttack()).toBe(true);
  expect(b.wave).toBe(2);
  expect(b.waveGuards.filter(e=>g.enemyTypes[g.w.type[e.id]]==='catapult')).toHaveLength(1);
});
it('keeps the original timers when not called, including non-defenses and first tutorial defense',()=>{
  const b=new FifthBattle(p);
  for(let i=0;i<Math.floor(5/b.g.dt);i++)b.update();
  expect(b.wave).toBe(0);
  for(let i=0;i<Math.ceil(2/b.g.dt);i++)b.update();
  expect(b.wave).toBe(1);
  for(const stage of [1,2,18,19])expect(new FifthBattle({...p,stage}).callIncomingAttack()).toBe(false);
});
