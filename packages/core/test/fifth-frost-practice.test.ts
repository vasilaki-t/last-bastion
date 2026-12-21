import {describe,it,expect} from 'vitest';
import {FifthBattle,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
describe('Optional Frost Titan practice',()=>{
  const initial:FifthCheckpoint={version:1,hero:'warrior',seed:22,stage:0,smith:true,healer:true};
  it('uses the saved hero equipment, starts on the boss only, and cannot produce a checkpoint',()=>{
    const starter=new FifthBattle(initial);
    starter.g.gold=500;
    expect(starter.g.buy('iron_sword',true)).toBe(true);
    const p:FifthCheckpoint={...initial,stage:3,carry:starter.g.carryOut()};
    const bytes=JSON.stringify(p),b=new FifthBattle(p,true),g=b.g;
    expect(b.wave).toBe(3);
    expect(b.waveGuards).toHaveLength(1);
    expect(g.hero.items).toContain('iron_sword');
    const id=b.boss!.id;
    expect(g.enemyTypes[g.w.type[id]]).toBe('frost_titan');
    expect(g.w.gold[id]).toBe(0);
    g.damage(id,1e8,g.heroId);
    expect(b.update()).toBe('won');
    expect(b.nextCheckpoint()).toBeNull();
    expect(JSON.stringify(p)).toBe(bytes);
  });
  it('keeps the siege sparring fight independent of chapter encounters and save progress',()=>{
    const b=new FifthBattle({...initial,stage:9},true),g=b.g;
    expect(b.practiceBoss).toBe('siege_breaker');
    expect(b.waveGuards).toHaveLength(1);
    expect(b.markers()[0]).toMatchObject({label:'boss',name:{en:'Siege Breaker'}});
    const id=b.boss!.id;
    expect(g.w.gold[id]).toBe(0);
    g.damage(id,1e8,g.heroId);
    expect(b.update()).toBe('won');
    expect(b.nextCheckpoint()).toBeNull();
  });
  it('keeps the real stage 3 initial waves',()=>{
    const normal=new FifthBattle({...initial,stage:3});
    expect(normal.wave).toBe(0);
    expect(normal.boss).toBeNull();
    expect(normal.wait).toBe(7);
  });
});
