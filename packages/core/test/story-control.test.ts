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

it.each([2,5,15])('keeps an actionable escort control for nearby guards and rejects stale actions in stage %i',stage=>{
 const b=new FifthBattle({...cp(stage),smith:true,healer:true}),g=b.g,h=g.heroId,w=g.w;
 for(let n=0;n<150&&!b.remaining();n++)b.update();
 const guards=b.waveGuards.filter(e=>b.alive(e));expect(guards.length).toBeGreaterThan(0);
 const [target,...others]=guards;w.x[h]=b.wagon.x;w.y[h]=b.wagon.y;
 for(const e of others){w.x[e.id]=b.wagon.x+24;w.y[e.id]=b.wagon.y;}
 w.x[target.id]=b.wagon.x+16;w.y[target.id]=b.wagon.y;
 const distant=storyControlAction(b,'escort');
 expect(distant).toMatchObject({kind:'ambush',target:{id:target.id}});
 w.x[target.id]+=1;expect(sameStoryAction(distant,storyControlAction(b,'escort'))).toBe(true);
 w.x[h]=b.wagon.x+10;
 const nearby=storyControlAction(b,'escort');
 expect(nearby).toMatchObject({kind:'attack',target:{id:target.id}});
 expect(sameStoryAction(distant,nearby)).toBe(false);
 for(const e of guards)g.damage(e.id,100000,h);
 const wagon=storyControlAction(b,'escort');
 expect(wagon?.kind).toBe('wagon');expect(sameStoryAction(nearby,wagon)).toBe(false);
 if(!wagon||wagon.kind!=='wagon')throw Error('missing wagon');
 expect(sameStoryAction(wagon,{...wagon,point:{x:wagon.point.x+1,y:wagon.point.y}})).toBe(true);
 expect(sameStoryAction(wagon,{...wagon,leg:wagon.leg+1})).toBe(false);
});

it('shows actual pass wave locations, then selects live guards and the first Titan',()=>{
 const b=new FifthBattle(cp(3)),g=b.g,h=g.heroId;
 expect(storyControlAction(b,'intercept')).toMatchObject({kind:'road',point:{x:-16,y:0}});
 for(let i=0;i<2;i++){
  b.wait=g.dt;b.update();
  expect(storyControlAction(b,'intercept')?.kind).toBe('attack');
  for(const ref of b.waveGuards)if(b.alive(ref))g.damage(ref.id,100000,h);
  b.update();
 }
 expect(storyControlAction(b,'intercept')).toMatchObject({kind:'road',point:{x:12,y:9}});
 expect(b.markers()[0]).toMatchObject({label:'attack',x:12,y:9});
 b.wait=g.dt;b.update();
 const guard=storyControlAction(b,'intercept');
 expect(guard?.kind).toBe('support');
 for(const ref of b.waveGuards)if(ref.id!==b.boss?.id&&b.alive(ref))g.damage(ref.id,100000,h);
 const boss=storyControlAction(b,'intercept');
 expect(boss).toMatchObject({kind:'boss',target:{id:b.boss!.id,gen:b.boss!.gen}});
 expect(sameStoryAction(guard,boss)).toBe(false);
 g.damage(b.boss!.id,100000,h);b.update();
 expect(storyControlAction(b,'intercept')).toBeNull();
});

it('gives the guided first Titan a bounded preparation window and an immediate start option',()=>{
 const b=new FifthBattle(cp(3));
 expect(b.passPreparing).toBe(true);expect(b.wait).toBe(20);
 expect(b.startPassAttack()).toBe(true);b.update();
 expect(b.passPreparing).toBe(false);expect(b.wave).toBe(1);expect(b.startPassAttack()).toBe(false);
 const legacy=new FifthBattle({...cp(3),guided:undefined});expect(legacy.wait).toBe(7);
});
