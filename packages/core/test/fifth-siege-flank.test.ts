import {describe,expect,it} from 'vitest';
import {FifthBattle,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:9,smith:true,healer:true};
describe('Story siege breaker shield',()=>{
  it('locks its shield facing and allows the hero, not other damage, to bypass it from behind',()=>{
    const b=new FifthBattle(p,true),g=b.g,w=g.w,h=g.heroId,id=b.boss!.id;
    w.hp[id]=w.maxHp[id]=10000;
    const baseline=g.damage(id,20,h);
    for(let n=0;n<210&&!g.storySiegePanel(id);n++){
      w.x[h]=w.x[id]+5;w.y[h]=w.y[id];w.hp[h]=w.maxHp[h];w.setTarget(id,h);
      g.step();b.update();
    }
    const panel=g.storySiegePanel(id)!;
    expect(w.alive[h]).toBe(1);
    w.x[h]=w.x[id]+panel.dx*5;w.y[h]=w.y[id]+panel.dy*5;
    expect(g.storySiegePanel(id)).toMatchObject({rear:false});
    const front=g.damage(id,20,h);
    expect(front).toBeLessThan(baseline);
    w.x[h]=w.x[id]-panel.dx*5;w.y[h]=w.y[id]-panel.dy*5;
    expect(g.storySiegePanel(id)).toMatchObject({rear:true,dx:panel.dx,dy:panel.dy});
    expect(g.damage(id,20,h)).toBeCloseTo(baseline);
    expect(g.damage(id,20,g.bastionId)).toBeCloseTo(front);
    for(let n=0;n<85;n++){g.step();b.update();}
    expect(g.storySiegePanel(id)).toBeNull();
    expect(g.damage(id,20,h)).toBeCloseTo(baseline);
  });
  it('is not enabled for the Titan or for maps before a Siege Breaker appears',()=>{
    expect(new FifthBattle({...p,stage:3},true).g.storySiege).toBeUndefined();
    expect(new FifthBattle(p).g.storySiege).toBeUndefined();
  });
});
