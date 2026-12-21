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
