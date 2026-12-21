import { describe,expect,it } from 'vitest';
import { chapters, sunkenKeep } from '@lb/content';
import { Game,islandRoute,landAt,landCrossing } from '../src';
import { FifthBattle,FIFTH_TOTAL,SUNKEN_STAGE,readFifth,type FifthCheckpoint } from '../../debug-view/src/fifthStrike';

describe('Sunken Keep story detour',()=>{
  it('does not insert a sixth map into ordinary campaign',()=>{
    expect(chapters.map(c=>c.id)).toEqual([1,2,3,4,5]);
    for(const id of [1,2,3,4,5,6])expect(new Game(1,'warrior',undefined,{chapter:id}).c.map).not.toBe(sunkenKeep);
    expect(FIFTH_TOTAL).toBe(21);
  });

  it('blocks walking into water and finds dry links to all three objective islands',()=>{
    const g=new Game(17,'warrior',undefined,{chapter:4,storyMap:sunkenKeep}),h=g.heroId;
    g.nextWaveIn=10000;
    const w=g.w;
    const targets=[[33,-20],[-53,12],[-34,44],[11,53]];
    const flood=targets.shift()!;
    expect(landAt(sunkenKeep,...flood as [number,number])).toBe(false);
    g.push({t:'move',dx:.7,dy:-.7});g.run(200);
    expect(landAt(sunkenKeep,w.x[h],w.y[h])).toBe(true);
    g.push({t:'move',dx:0,dy:0});
    for(const [x,y] of targets){
      const path=islandRoute(sunkenKeep,w.x[h],w.y[h],x,y);
      expect(path.length).toBeGreaterThan(0);
      let ax=w.x[h],ay=w.y[h];
      for(const p of path){expect(landCrossing(sunkenKeep,ax,ay,p.x,p.y)).toBe(true);ax=p.x;ay=p.y;}
      g.push({t:'moveTo',x,y});g.run(700);
      expect(Math.hypot(w.x[h]-x,w.y[h]-y),`target ${x},${y}`).toBeLessThan(4);
    }
  });
  it('an attack order across water finds a bridge and reaches the target without steering',()=>{
    const g=new Game(42,'warrior',undefined,{chapter:4,storyMap:sunkenKeep}),w=g.w,h=g.heroId;
    g.nextWaveIn=10000;w.x[h]=-47.5;w.y[h]=17.4;
    const id=g.spawnEnemyAt('plate',-34,44);
    w.speed[id]=0;w.dmg[id]=0;w.hp[id]=w.maxHp[id]=10000;
    expect(landCrossing(sunkenKeep,w.x[h],w.y[h],w.x[id],w.y[id])).toBe(false);
    for(let i=0;i<850&&w.hp[id]===10000;i++){
      if(i%10===0)g.push({t:'attack',target:id});
      g.step();
      expect(landAt(sunkenKeep,w.x[h],w.y[h])).toBe(true);
    }
    expect(w.hp[id]).toBeLessThan(10000);
  });
  it('preserves stage numbers, carried gear, and adds the star exactly once after the three fights',()=>{
    const starter=new Game(17,'warrior');starter.gold=5000;
    expect(starter.buy('iron_sword',true)).toBe(true);
    const p:FifthCheckpoint={version:1,hero:'warrior',seed:17,stage:SUNKEN_STAGE,smith:false,healer:false,bonusRequested:true,carry:starter.carryOut()};
    let b=new FifthBattle(p);
    const kill=()=>{for(const e of b.waveGuards)if(b.alive(e))b.g.damage(e.id,1e8,b.g.heroId);};
    for(let i=0;i<1000&&!b.detourReady;i++){kill();b.update();}
    const detour=readFifth(JSON.stringify(b.detourCheckpoint()))!;
    expect(detour).toMatchObject({stage:SUNKEN_STAGE,sunken:true});
    b=new FifthBattle(detour);
    expect(b.g.c.map).toBe(sunkenKeep);expect(b.g.hero.items).toContain('iron_sword');
    for(let n=0;n<3;n++){
      expect(b.wave).toBe(n+1);
      expect(landAt(sunkenKeep,b.site!.x,b.site!.y)).toBe(true);
      kill();b.g.w.x[b.g.heroId]=b.site!.x;b.g.w.y[b.g.heroId]=b.site!.y;b.update();
    }
    expect(b.bonusDone).toBe(true);
    expect(b.nextCheckpoint()).toMatchObject({stage:SUNKEN_STAGE+1,stars:[SUNKEN_STAGE]});
    expect(b.nextCheckpoint()?.sunken).toBeUndefined();
  });
});
