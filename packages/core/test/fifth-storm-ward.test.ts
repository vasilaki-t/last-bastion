import {describe,expect,it} from 'vitest';
import {FifthBattle,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:12,smith:true,healer:true};
function prepare(){
  const b=new FifthBattle(p),g=b.g,w=g.w,h=g.heroId;
  for(let n=0;n<12&&!b.ward;n++){
    if(b.site){w.x[h]=b.site.x;w.y[h]=b.site.y;}
    for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
    b.update();
  }
  expect(b.ward).not.toBeNull();
  const ward={...b.ward!},id=b.boss!.id;
  for(let n=0;n<220&&!b.stormTargetsWard;n++){
    w.x[id]=ward.x-8;w.y[id]=ward.y;
    w.x[h]=ward.x;w.y[h]=ward.y;w.hp[h]=w.maxHp[h];
    g.step();b.update();
  }
  expect(b.stormTargetsWard).toBe(true);
  expect(b.wardStatus?.guards).toBeGreaterThan(0);
  return {b,g,w,h,ward};
}
describe('Storm Regent lightning can break only the unguarded ward',()=>{
  it('opens it when the hero leaves the marked circle after clearing the guards',()=>{
    const {b,g,w,h,ward}=prepare();
    for(const e of b.wardGuards)g.damage(e.id,1e6,h);
    w.x[h]=ward.x+6;w.y[h]=ward.y;
    g.push({t:'move',dx:1,dy:0});
    for(let i=0;i<32&&!b.stormOpenedWard;i++){g.step();b.update();}
    expect(b.stormOpenedWard).toBe(true);
    expect(g.storyStorm?.strike).toBeDefined();
    expect(b.ward).toBeNull();
    expect(g.storyWard).toBeUndefined();
  });
  it('leaves the ward intact if its guards survive the lightning',()=>{
    const {b,g,w,h,ward}=prepare();
    w.x[h]=ward.x+6;w.y[h]=ward.y;
    g.push({t:'move',dx:1,dy:0});
    for(let i=0;i<29;i++){g.step();b.update();}
    expect(g.storyStorm?.strike).toBeDefined();
    expect(b.stormOpenedWard).toBe(false);
    expect(b.wardStatus?.guards).toBeGreaterThan(0);
    expect(g.storyWard).toBeDefined();
  });
});
