import {describe,it,expect} from 'vitest';
import {FifthBattle,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
import {storyControlAction,sameStoryAction} from '../../debug-view/src/storyControl';
const cp=(stage:number):FifthCheckpoint=>({version:1,hero:'warrior',seed:41,stage,smith:false,healer:false,guided:true});
describe('Story control pointer intent',()=>{
 it('rejects an old road command when a wave appears, and changed enemy identity',()=>{
  const b=new FifthBattle(cp(1)),g=b.g;
  const road=storyControlAction(b,'intercept');expect(road?.kind).toBe('road');
  expect(sameStoryAction(road,storyControlAction(b,'intercept'))).toBe(true);
  b.wait=g.dt;b.update();
  const attack=storyControlAction(b,'intercept');expect(attack?.kind).toBe('attack');
  expect(sameStoryAction(road,attack)).toBe(false);
  if(!attack||!('target' in attack))throw Error('missing target');
  expect(sameStoryAction(attack,{kind:'attack',target:{id:attack.target.id,gen:attack.target.gen+1}})).toBe(false);
  g.damage(attack.target.id,100000,g.heroId);
  expect(sameStoryAction(attack,storyControlAction(b,'intercept'))).toBe(false);
 });
 it('rejects approach-to-attack and attack-to-rescue changes even for same healer',()=>{
  const b=new FifthBattle(cp(0)),g=b.g,h=g.heroId;
  const s=b.spots[0];for(const e of s.guards)g.damage(e.id,100000,h);g.w.x[h]=s.x;g.w.y[h]=s.y;b.update();
  const approach=storyControlAction(b,'healer');expect(approach?.kind).toBe('approach');
  const healer=b.spots[1];g.w.x[h]=healer.x+6;g.w.y[h]=healer.y;
  const attack=storyControlAction(b,'healer');expect(attack?.kind).toBe('attack');
  expect(sameStoryAction(approach,attack)).toBe(false);
  for(const e of healer.guards)g.damage(e.id,100000,h);
  const rescue=storyControlAction(b,'healer');expect(rescue?.kind).toBe('rescue');
  expect(sameStoryAction(attack,rescue)).toBe(false);
  expect(sameStoryAction(approach,rescue)).toBe(false);
 });
});
