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

it('puts a real, vulnerable siege engine behind the second attack without inflating rewards',()=>{
  const b=new FifthBattle(initial()),{g}=b,w=g.w,fort=g.bastionId;
  launch(b);
  expect(b.waveGuards.map(e=>g.enemyTypes[w.type[e.id]])).toEqual(['raider','hound','crossbow']);
  expect(b.defenseSiege).toBeNull();
  defeat(b);b.update();
  expect(b.defenseWarning).toMatchObject({siege:true});
  launch(b);
  const t=b.defenseSiege!.id;
  expect(g.enemyTypes[w.type[t]]).toBe('catapult');
  expect(b.markers()[0]).toMatchObject({label:'siege'});
  expect(w.range[t]).toBeGreaterThan(w.range[fort]);
  expect(w.hp[t]).toBeLessThan(w.maxHp[g.heroId]*0.6);
  expect(w.gold[t]).toBeLessThan(40);
  const hp=w.hp[fort];
  for(let n=0;n<220&&w.hp[fort]===hp;n++){g.step();b.update();}
  expect(w.hp[fort]).toBeLessThan(hp);
  defeat(b);
  expect(b.update()).toBe('won');
  expect(b.nextCheckpoint()?.stage).toBe(2);
});

it('retargets the most urgent live enemy and gives priority to the real siege engine',()=>{
 const b=new FifthBattle(initial()),g=b.g,w=g.w,h=g.heroId,base=g.bastionId;
 expect(b.firstDefenseTarget).toBeNull();
 launch(b);const close=b.waveGuards[1];
 for(const e of b.waveGuards){w.x[e.id]=w.x[base]+20;w.y[e.id]=w.y[base];}
 w.x[close.id]=w.x[base]+12;w.y[close.id]=w.y[base];
 expect(b.firstDefenseTarget?.id).toBe(close.id);
 g.damage(close.id,10000,h);
 expect(b.firstDefenseTarget?.id).not.toBe(close.id);
 defeat(b);b.update();expect(b.firstDefenseTarget).toBeNull();
 launch(b);const siege=b.defenseSiege!;
 expect(b.firstDefenseTarget?.id).toBe(siege.id);
 g.damage(siege.id,10000,h);
 expect(b.firstDefenseTarget).not.toBeNull();
 expect(b.firstDefenseTarget?.id).not.toBe(siege.id);
 defeat(b);b.update();expect(b.firstDefenseTarget).toBeNull();
});
