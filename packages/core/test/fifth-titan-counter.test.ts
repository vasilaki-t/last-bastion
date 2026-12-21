import {describe,expect,it} from 'vitest';
import {FifthBattle,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,hero:'warrior',seed:11,stage:3,smith:true,healer:true};
function mark(b:FifthBattle){
  const g=b.g,w=g.w,h=g.heroId,id=b.boss!.id;
  for(let n=0;n<260;n++){
    w.x[h]=w.x[id]+4.8;w.y[h]=w.y[id];
    g.step();b.update();
    const m=g.telegraphs().find(v=>v.r===6);
    if(m)return m;
  }
  throw new Error('Titan did not commit to a stomp');
}
describe('Fifth Strike Titan counterattack',()=>{
  it('locks the circle until the attack resolves and rewards leaving it',()=>{
    const b=new FifthBattle(p,true),g=b.g,w=g.w,h=g.heroId,id=b.boss!.id;
    const before=g.damage(id,40,h);const m=mark(b);
    const old=w.hp[h];w.x[h]=m.x+m.r+w.r[h]+0.75;w.y[h]=m.y;g.push({t:'move',dx:1,dy:0});
    g.step();expect(g.telegraphs().find(v=>v.r===6)).toMatchObject({x:m.x,y:m.y});
    for(let n=0;n<32&&!g.storyTitanOpening(id);n++){g.step();b.update();}
    expect(g.storyTitanOpening(id)).toBeGreaterThan(2);
    expect(w.hp[h]).toBeGreaterThanOrEqual(old);expect(w.stun[h]).toBeLessThanOrEqual(0);
    expect(g.damage(id,40,h)/before).toBeCloseTo(1.3);
    expect(g.damage(id,40,g.bastionId)).toBeCloseTo(before);
    for(let n=0;n<60;n++){g.step();b.update();}
    expect(g.storyTitanOpening(id)).toBe(0);
    expect(g.damage(id,40,h)).toBeCloseTo(before);
  });
  it('still stuns a hero who stays inside and offers no damage window',()=>{
    const b=new FifthBattle(p,true),g=b.g,w=g.w,h=g.heroId,id=b.boss!.id;
    const m=mark(b),hp=w.hp[h];w.stun[h]=0;
    w.x[h]=m.x+m.r-.5;w.y[h]=m.y;
    for(let n=0;n<28&&w.stun[h]<=0;n++){g.step();b.update();}
    expect(w.stun[h]).toBeGreaterThan(0);expect(w.hp[h]).toBeLessThan(hp);
    expect(g.storyTitanOpening(id)).toBe(0);
  });
});
