import {describe,it,expect} from 'vitest';
import {content} from '@lb/content';
import {FifthBattle,readFifth,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';

const fresh=(hero='warrior'):FifthCheckpoint=>({version:1,guided:true,seed:41,hero,stage:0,smith:false,healer:false});
function rescueSmith(b:FifthBattle){
  const s=b.spots[0],{g}=b,h=g.heroId;
  for(const e of s.guards)g.damage(e.id,100_000,h);
  g.w.x[h]=s.x; g.w.y[h]=s.y; b.update();
}
describe('Fifth Strike playable opening',()=>{
  it('teaches without a timer, then starts the second rescue countdown',()=>{
    const b=new FifthBattle(fresh());
    expect(b.markers().map(m=>m.label)).toEqual(['smith']);
    expect(b.spots[0].guards).toHaveLength(1);
    expect(b.spots[1].guards).toHaveLength(0);
    for(let i=0;i<4100;i++)b.update();
    expect(b.result).toBeNull();
    expect(b.clock).toBe(125);
    rescueSmith(b);
    expect(b.smith).toBe(true);
    expect(b.openingGuided).toBe(false);
    expect(b.openingMoved).toBe(true);
    expect(b.markers().map(m=>m.label)).toEqual(['healer']);
    expect(b.clock).toBeLessThan(125);
    expect(b.spots[1].guards).toHaveLength(2);
  });
  it.each(Object.keys(content.heroes))('%s can use their first ability at the start',hero=>{
    const {g}=new FifthBattle(fresh(hero));
    expect(g.hero.skills.Q).toBe(1);
    expect(g.hero.points).toBe(0);
  });
  it('skip and fail-forward stay possible without any reward for zero rescues',()=>{
    const b=new FifthBattle(fresh());
    b.startOpeningCountdown();b.startOpeningCountdown();
    expect(b.spots[1].guards).toHaveLength(2);
    b.clock=b.g.dt;b.update();
    const p=b.nextCheckpoint()!;
    expect(p).toMatchObject({stage:1,smith:false,healer:false});
    const next=new FifthBattle(p);
    const tampered=new FifthBattle({...p,openingReward:'boots'});
    expect(tampered.g.gold).toBe(next.g.gold);
    expect(tampered.g.hero.items).not.toContain('boots');
  });
  it('grants exactly one chosen item when starting the defense, without mutating the checkpoint',()=>{
    const start=new FifthBattle(fresh());rescueSmith(start);start.evacuate();
    const p=start.nextCheckpoint()!;
    for(const openingReward of ['boots','iron_helm'] as const){
      const cp=readFifth(JSON.stringify({...p,openingReward}))!;
      const a=new FifthBattle(cp), b=new FifthBattle(cp);
      expect(a.g.hero.items).toEqual([openingReward]);
      expect(b.g.gold).toBe(a.g.gold);
      expect(b.g.hero.items).toEqual(a.g.hero.items);
      expect(cp.carry?.[0].hero.items).toHaveLength(0);
    }
    const old=readFifth(JSON.stringify({...p,guided:undefined}))!;
    expect(new FifthBattle(old).g.hero.items).toHaveLength(0);
  });
});

describe('Opening rescue checkpoint',()=>{
 it('saves the blacksmith and exact earned gear, levels and gold before the optional second rescue',()=>{
  const b=new FifthBattle(fresh('archer')),g=b.g;
  expect(b.openingGuard).not.toBeNull();
  expect(b.takePrimaryCheckpoint()).toBeNull();
  rescueSmith(b);
  const saved=b.takePrimaryCheckpoint()!;
  expect(saved).toMatchObject({stage:0,openingSaved:true,openingRecap:{kills:1,falls:0},smith:true,healer:false});
  expect(b.takePrimaryCheckpoint()).toBeNull();
  const read=readFifth(JSON.stringify(saved))!;
  const retry=new FifthBattle(read),r=retry.g;
  expect(retry.openingGuard).toBeNull();expect(retry.openingGuided).toBe(false);
  expect(retry.spots[0].rescued).toBe(true);expect(retry.spots[0].guards).toHaveLength(0);
  expect(retry.spots[1].guards).toHaveLength(2);expect(retry.markers().map(x=>x.label)).toEqual(['healer']);
  expect(retry.clock).toBe(125);expect(r.gold).toBe(saved.carry![0].gold);
  expect(r.hero.level).toBe(saved.carry![0].hero.level);expect(r.hero.items).toEqual(saved.carry![0].hero.items);
  expect(r.hero.skills).toEqual(saved.carry![0].hero.skills);expect(retry.takePrimaryCheckpoint()).toBeNull();
  retry.evacuate();const next=retry.nextCheckpoint()!;
  expect(next.stage).toBe(1);expect(next.openingSaved).toBeUndefined();expect(next.openingRecap).toBeUndefined();expect(next.smith).toBe(true);
  const chosen=new FifthBattle({...next,openingReward:'boots'});
  expect(chosen.g.hero.items).toContain('boots');
  expect(new FifthBattle({...next,openingReward:'boots'}).g.gold).toBe(chosen.g.gold);
  expect(readFifth(JSON.stringify({...saved,carry:undefined}))).toBeNull();
  expect(readFifth(JSON.stringify({...saved,stage:1}))).toBeNull();
 });
});

it.each(['warrior','archer','mage'])('the first %s guard and player wait for actual input',hero=>{
 const b=new FifthBattle(fresh(hero)),g=b.g,h=g.heroId,id=b.openingGuard!.id,w=g.w;
 const before=[w.x[id],w.y[id],w.hp[id],w.x[h],w.y[h],w.hp[h]];
 for(let n=0;n<300;n++){g.step();b.update();}
 expect([w.x[id],w.y[id],w.hp[id],w.x[h],w.y[h],w.hp[h]]).toEqual(before);
 expect(b.clock).toBe(125);expect(g.storyIntroWait?.id).toBe(id);
 g.push({t:'attack',target:id});g.step();b.update();expect(g.storyIntroWait).toBeUndefined();
});

it('guides the optional healer rescue using actual live guards and proximity',()=>{
 const b=new FifthBattle(fresh()),g=b.g,h=g.heroId;
 expect(b.healerRescue).toBeNull();
 rescueSmith(b);const s=b.spots[1];
 expect(b.healerRescue).toMatchObject({remaining:2,target:null});
 g.w.x[h]=s.x+6;g.w.y[h]=s.y;
 const target=b.healerRescue!.target!;
 expect(s.guards.some(e=>e.id===target.id)).toBe(true);
 g.damage(target.id,100000,h);
 expect(b.healerRescue!.remaining).toBe(1);
 expect(b.healerRescue!.target!.id).not.toBe(target.id);
 g.damage(b.healerRescue!.target!.id,100000,h);
 expect(b.healerRescue).toMatchObject({remaining:0,target:null});
 g.w.x[h]=s.x;g.w.y[h]=s.y;b.update();
 expect(b.healerRescue).toBeNull();expect(b.supports()).toBe(2);
});
