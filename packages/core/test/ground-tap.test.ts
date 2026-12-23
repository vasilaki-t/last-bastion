import {expect,it} from 'vitest';
import {content,maps} from '@lb/content';
import {obstacles,landAt} from '../src/props';
import {Game} from '../src';
import {groundTapGoal,fieldTapAt,fieldTapTargetLive} from '../../debug-view/src/groundTap';

it('snaps obstacle centers to real open terrain without changing free targets',()=>{
  for(const map of Object.values(maps)){
    const half=map.size/2;
    const props=obstacles(map).filter(o=>Math.abs(o.x)<half-6&&Math.abs(o.y)<half-6&&landAt(map,o.x,o.y));
    const free=(p:{x:number;y:number})=>landAt(map,p.x,p.y)&&obstacles(map).every(o=>Math.hypot(p.x-o.x,p.y-o.y)>=o.r+.7);
    let snapped=0;
    for(const o of props.slice(0,40)){
      const goal=groundTapGoal(map,{x:o.x-5,y:o.y},o,.7);
      if(goal){snapped++;expect(free(goal)).toBe(true);expect(Math.hypot(goal.x-o.x,goal.y-o.y)).toBeLessThanOrEqual(6.001);}
    }
    expect(snapped).toBeGreaterThan(0);
    const p={x:map.heroSpawn.x,y:map.heroSpawn.y};
    if(free(p)&&obstacles(map).every(o=>Math.hypot(p.x-o.x,p.y-o.y)>=o.r+.85))expect(groundTapGoal(map,p,p,.7)).toEqual(p);
  }
  const map=maps.map6;let water:{x:number;y:number}|undefined;
  for(let x=-map.size/2+2;x<map.size/2-2&&!water;x+=4)for(let y=-map.size/2+2;y<map.size/2-2;y+=4)if(!landAt(map,x,y)){water={x,y};break;}
  expect(water).toBeDefined();expect(groundTapGoal(map,content.map.heroSpawn,water!,.7)).toBeNull();
});

it('keeps a blocked shop approach inside its live trading radius',()=>{
  for(const map of Object.values(maps)){
    for(const s of map.shops){
      const len=Math.hypot(s.x,s.y)||1,from={x:s.x+s.x/len*12,y:s.y+s.y/len*12};
      const desired={x:s.x+s.x/len*(s.radius-1.2),y:s.y+s.y/len*(s.radius-1.2)};
      const accept=(p:{x:number;y:number})=>Math.hypot(p.x-s.x,p.y-s.y)<=s.radius-.05;
      const p=groundTapGoal(map,from,desired,.7,accept);
      expect(p, s.id).not.toBeNull();
      expect(accept(p!)).toBe(true);
      expect(landAt(map,p!.x,p!.y)).toBe(true);
      expect(obstacles(map).every(o=>Math.hypot(p!.x-o.x,p!.y-o.y)>=o.r+.7)).toBe(true);
    }
  }
});

it('finds a walkable healing spot at every real fountain from distant approaches',()=>{
  for(const map of Object.values(maps)){
    const f=map.fountain,accept=(p:{x:number;y:number})=>Math.hypot(p.x-f.x,p.y-f.y)<=f.radius+2;
    for(const from of [map.heroSpawn,...map.gates.map(g=>({x:g.road[0]![0]!,y:g.road[0]![1]!}))]){
      const p=groundTapGoal(map,from,f,.7,accept);
      expect(p,`fountain at ${f.x},${f.y}`).not.toBeNull();expect(accept(p!)).toBe(true);expect(landAt(map,p!.x,p!.y)).toBe(true);
      expect(obstacles(map).every(o=>Math.hypot(p!.x-o.x,p!.y-o.y)>=o.r+.7)).toBe(true);
    }
  }
});

it('captures world taps and enemy identity even when the hero camera or enemy moves',()=>{
 const g=new Game(42,'warrior'),h=g.heroId,w=g.w;
 const point={x:w.x[h]+5,y:w.y[h]-5},a=g.spawnEnemyAt('hound',point.x,point.y);
 const saved=fieldTapAt(g,point);expect(saved.target?.id).toBe(a);
 w.x[h]+=10;w.x[a]+=6;expect(fieldTapTargetLive(g,saved.target!)).toBe(true);
 expect(saved.point).toEqual(point);
 w.remove(a);expect(fieldTapTargetLive(g,saved.target!)).toBe(false);
 const ground=fieldTapAt(g,{x:0,y:0});expect(ground.point).toEqual({x:0,y:0});
});
