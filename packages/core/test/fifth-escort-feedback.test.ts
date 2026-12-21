import {describe,it,expect} from 'vitest';
import {FifthBattle,readFifth,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const base:FifthCheckpoint={version:1,stage:2,hero:'warrior',seed:22,smith:true,healer:true,path:'short'};
describe('Caravan status mirrors the escort without changing combat',()=>{
  it.each(['short','sheltered','ridge'] as const)('keeps a true route and reports moving, waiting and ambush on %s',path=>{
    const b=new FifthBattle({...base,smith:path!=='ridge',healer:path!=='ridge',path:path==='ridge'?undefined:path});
    const g=b.g,h=g.heroId,w=g.w, start={...b.wagon};
    expect(b.escortStatus).toMatchObject({leg:0,total:b.route.length-1,state:'moving'});
    b.update();
    expect(b.escortStatus?.state).toBe('ambush');
    expect(b.escortStatus?.enemies).toBe(2);
    for(const e of b.waveGuards)g.damage(e.id,100_000,h);
    w.x[h]=start.x+16;w.y[h]=start.y;b.update();
    expect(b.wagon).toEqual(start);
    expect(b.escortStatus).toMatchObject({state:'waiting',far:true});
    w.x[h]=start.x;w.y[h]=start.y;b.update();
    expect(b.escortStatus?.state).toBe('moving');expect(b.wagon).not.toEqual(start);
  });
  it('is absent in the siege, and still supports the existing resume format',()=>{
    expect(new FifthBattle({...base,stage:1}).escortStatus).toBeNull();
    const p={...base,carry:new FifthBattle({...base,stage:0}).g.carryOut()};
    expect(readFifth(JSON.stringify(p))).toEqual(p);
  });
});

it('makes the shortcut a single armored encounter and rewards staying beside the healer on the longer road',()=>{
  const short=new FifthBattle({...base,path:'short'}),safe=new FifthBattle({...base,path:'sheltered'});
  const exercise=(b:FifthBattle)=>{
    const g=b.g,w=g.w,h=g.heroId;
    b.update();w.hp[h]=w.maxHp[h]*0.5;
    const startHp=w.hp[h];b.update();
    const aid=w.hp[h]-startHp;
    for(const e of b.waveGuards)g.damage(e.id,1e6,h);
    for(let i=0;i<1000&&!b.wagonLeg;i++){
      w.x[h]=b.wagon.x;w.y[h]=b.wagon.y;b.update();
    }
    expect(b.wagonLeg).toBe(1);
    return {aid,types:b.waveGuards.map(e=>g.enemyTypes[w.type[e.id]])};
  };
  const east=exercise(short),north=exercise(safe);
  expect(east.types).toEqual(['crossbow','plate']);
  expect(north.types).toEqual(['hound','raider','crossbow']);
  expect(north.aid/east.aid).toBeCloseTo(2,2);
  expect(safe.escortStatus?.fieldAid).toBe(true);
  expect(short.escortStatus?.fieldAid).toBe(false);
  expect(safe.route.length).toBeGreaterThan(short.route.length);
});
