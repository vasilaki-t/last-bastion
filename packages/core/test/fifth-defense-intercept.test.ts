import {describe,expect,it} from 'vitest';
import {FifthBattle,INTERCEPT_GOLD,INTERCEPT_RADIUS,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const initial=(stage=1):FifthCheckpoint=>({version:1,hero:'warrior',seed:41,stage,smith:false,healer:false});
function launch(b:FifthBattle){
  b.wait=b.g.dt;b.update();
  expect(b.waveGuards.length).toBeGreaterThan(0);
}
function defeat(b:FifthBattle){
  for(const e of b.waveGuards)if(b.alive(e))b.g.damage(e.id,10_000,b.g.heroId);
}
describe('First story defense: a road worth intercepting',()=>{
  it('warns of the right entry before each attack and pays once per clean intercept',()=>{
    const b=new FifthBattle(initial());
    expect(b.markers()[0]).toMatchObject({x:-16,y:0,label:'attack'});
    launch(b);expect(b.markers()).toHaveLength(0);
    defeat(b);let gold=b.g.gold;b.update();
    expect(b.intercepts).toBe(1);expect(b.g.gold-gold).toBe(INTERCEPT_GOLD);
    expect(b.markers()[0]).toMatchObject({x:0,y:16,label:'attack'});
    b.update();expect(b.g.gold-gold).toBe(INTERCEPT_GOLD);
    launch(b);defeat(b);gold=b.g.gold;
    expect(b.update()).toBe('won');expect(b.intercepts).toBe(2);
    expect(b.g.gold-gold).toBe(INTERCEPT_GOLD);
    expect(b.nextCheckpoint()?.carry?.[0].gold).toBe(b.g.gold);
    b.update();expect(b.g.gold-gold).toBe(INTERCEPT_GOLD);
  });
  it('a breach loses only that wave bonus; the next attack is a fresh chance',()=>{
    const b=new FifthBattle(initial()),{g}=b;
    launch(b);const e=b.waveGuards[0].id;
    g.w.x[e]=g.w.x[g.bastionId]+INTERCEPT_RADIUS-.1;g.w.y[e]=g.w.y[g.bastionId];
    b.update();expect(b.interceptBreached).toBe(true);
    defeat(b);const gold=g.gold;b.update();expect(g.gold).toBe(gold);
    expect(b.intercepts).toBe(0);
    launch(b);expect(b.interceptBreached).toBe(false);
    defeat(b);expect(b.update()).toBe('won');expect(b.intercepts).toBe(1);
  });
  it('leaves other stages alone',()=>{
    const b=new FifthBattle(initial(3));
    expect(b.defenseWarning).toBeNull();
    launch(b);defeat(b);const gold=b.g.gold;b.update();expect(b.g.gold).toBe(gold);
    expect(b.intercepts).toBe(0);
  });
});
