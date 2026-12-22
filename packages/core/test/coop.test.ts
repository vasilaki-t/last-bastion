// Co-op: several heroes in one deterministic simulation, each player with their own state.
import { describe, expect, it } from 'vitest';
import { Game, KIND, FLAG, type Command } from '../src/index';

const two = () => new Game(11, 'warrior', undefined, { coop: ['warrior', 'mage'] });

describe('co-op', () => {
  it('spawns a hero per player with separate state', () => {
    const g = two(), ids = g.heroIds();
    expect(ids.length).toBe(2); expect(ids[0]).not.toBe(ids[1]);
    expect(g.heroClassOf(0)).toBe('warrior'); expect(g.heroClassOf(1)).toBe('mage');
    expect(g.w.kind[ids[1]]).toBe(KIND.hero);
    g.view(1); expect(g.heroId).toBe(ids[1]); expect(g.hero.def.name).not.toBe(''); g.view(0);
  });
  it('commands move only the hero of their player', () => {
    const g = two(), [a, b] = g.heroIds(), ax = g.w.x[a], bx = g.w.x[b];
    g.push({ t: 'moveTo', x: 20, y: 9, p: 1 });
    for (let i = 0; i < 20; i++) g.step();
    expect(g.w.x[a]).toBeCloseTo(ax, 3);
    expect(g.w.x[b]).toBeGreaterThan(bx + 3);
  });
  it('each player has their own gold; wave bonus goes to everyone', () => {
    const g = two(); g.view(0); const g0 = g.gold; g.view(1); const g1 = g.gold;
    g.view(1); g.gold += 500; g.view(0); expect(g.gold).toBe(g0);
    g.push({ t: 'callWave' }); g.step();
    (g as unknown as {queue:unknown[]}).queue.length=0;
    for(let i=0;i<g.w.n;i++)if(g.w.alive[i]&&g.w.kind[i]===KIND.enemy&&!(g.w.flags[i]&FLAG.neutral))g.w.remove(i);
    g.push({ t: 'callWave' }); g.step();
    g.view(0); expect(g.gold).toBeGreaterThan(g0); g.view(1); expect(g.gold).toBeGreaterThan(g1 + 500);
  });
  it('enemies go for the nearest hero', () => {
    const g = two(), [a, b] = g.heroIds(), w = g.w;
    w.x[a] = -30; w.y[a] = -30; w.x[b] = 30; w.y[b] = 30; w.dmg[a] = w.dmg[b] = 0;
    const e = g.spawnEnemyAt('raider', 33, 30); g.refreshGrid();
    for (let i = 0; i < 10; i++) g.step();
    expect(w.validTarget(e)).toBe(b);
  });
  it('is deterministic: same seed and commands give the same state', () => {
    const run = () => {
      const g = two(); const cmds: [number, Command][] = [[2, { t: 'callWave' }], [5, { t: 'moveTo', x: 5, y: -10, p: 1 }], [40, { t: 'learn', key: 'Q', p: 1 }], [60, { t: 'cast', key: 'Q', p: 1 }], [70, { t: 'moveTo', x: -8, y: 0 }]];
      for (let t = 0; t < 600; t++) { for (const [at, c] of cmds) if (at === t) g.push(c); g.step(); g.events.length = 0; }
      return g.stateHash();
    };
    expect(run()).toBe(run());
  });
  it('events are tagged with the player they belong to', () => {
    const g = two(); g.push({ t: 'learn', key: 'Q', p: 1 }); g.step();
    const ev = g.events.find(e => e.t === 'learned'); expect(ev?.p).toBe(1);
  });
  it('enemies are tougher with more players', () => {
    const solo = new Game(11, 'warrior'), duo = two();
    const a = solo.spawnEnemyAt('raider', 0, 30), b = duo.spawnEnemyAt('raider', 0, 30);
    expect(duo.w.maxHp[b] / solo.w.maxHp[a]).toBeCloseTo(1.6, 5);
  });
});

describe('chapters', () => {
  it('chapter 5 «Песчаные дюны»: sandstorms come and go, enemies run faster during them', () => {
    const g = new Game(4, 'warrior', undefined, { chapter: 5 }), st = g.chapter.storm!;
    expect(g.chapter.theme).toBe('desert');
    g.push({ t: 'callWave' }); g.step();
    let on = false, off = false;
    for (let i = 0; i < (st.every + st.duration + 2) * 20; i++) { g.w.hp[g.bastionId] = g.w.maxHp[g.bastionId]; g.step(); for (const e of g.events) if (e.t === 'storm') { if (e.on) on = true; else off = true; } g.events.length = 0; }
    expect(on).toBe(true); expect(off).toBe(true);
  });
  it('chapter 4 «Гнилые топи» runs on its own map, and first-born items need it', () => {
    const g = new Game(4, 'warrior', undefined, { chapter: 4 });
    expect(g.chapter.theme).toBe('swamp'); expect(g.c.map.gates[0].road[0]).toEqual([-30, -76]);
    const first = g.c.items.find(i => i.tier === 6)!;
    expect(first.chapter).toBe(4);
    const g3 = new Game(4, 'warrior', undefined, { chapter: 3 }); g3.gold = 1e9;
    expect(g3.buy(first.id)).toBe(false);
  });
  it('chapter 2 keeps the hero, gold and Bastion upgrades, on its own map', async () => {
    const { Game } = await import('../src/game');
    const g1 = new Game(3, 'warrior', undefined, { autoLearn: true });
    g1.hero.items.push('iron_sword'); g1.gold = 5000; g1.bastionLevels.armor = 2;
    const { addXp } = await import('../src/progression'); addXp(g1.hero, 50000);
    const carry = g1.carryOut();
    const g2 = new Game(4, 'warrior', undefined, { chapter: 2, carry });
    expect(g2.hero.level).toBe(g1.hero.level);
    expect(g2.hero.items).toContain('iron_sword');
    expect(g2.gold).toBe(5000);
    expect(g2.bastionLevels.armor).toBe(2);
    expect(g2.c.map.gates[0].id).toBe('nw');
    expect(g2.chapter.id).toBe(2);
  });
  it('standing at the fountain heals quickly', async () => {
    const { Game } = await import('../src/game');
    const g = new Game(1, 'warrior'), f = g.c.map.fountain, h = g.heroId;
    g.w.x[h] = f.x + f.radius + 1; g.w.y[h] = f.y; g.w.hp[h] = 10;
    for (let i = 0; i < 100; i++) { g.w.x[h] = f.x + f.radius + 1; g.w.y[h] = f.y; g.step(); } // 5 s
    expect(g.w.hp[h]).toBeGreaterThan(g.w.maxHp[h] * 0.29);
  });
  it('heroes cannot walk into the fountain or the Bastion', async () => {
    const { Game } = await import('../src/game');
    const g = new Game(1, 'warrior'); const f = g.c.map.fountain;
    for (let i = 0; i < 300; i++) { g.push({ t: 'moveTo', x: f.x, y: f.y }); g.step(); }
    expect(Math.hypot(g.w.x[g.heroId] - f.x, g.w.y[g.heroId] - f.y)).toBeGreaterThanOrEqual(f.radius);
    for (let i = 0; i < 100; i++) { g.push({ t: 'moveTo', x: 0, y: 0 }); g.step(); }
    expect(Math.hypot(g.w.x[g.heroId], g.w.y[g.heroId])).toBeGreaterThanOrEqual(g.c.map.bastion.radius + 1.2);
  });
});

it('all five group expedition regions use the same simulated map and 2–4 distinct permanent hero slots',()=>{
 const routes=['meadow','winter','ash','swamp','desert'] as const;
 for(const route of routes)for(const n of [2,3,4]){
  const heroes=['warrior','mage','niva','roma'].slice(0,n);
  const opts={coop:heroes,difficulty:'normal',expedition:{id:'grouptest1',route,contract:'warden' as const,bonus:heroes.map((_,i)=>({str:i,agi:0,int:0}))}};
  const a=new Game(81,heroes[0],undefined,opts),b=new Game(81,heroes[0],undefined,opts);
  for(const g of [a,b]){
   expect(g.expedition?.route).toBe(route);expect(g.lastWave).toBe(10);expect(g.playerCount).toBe(n);
   for(let i=0;i<n;i++){g.view(i);expect(g.hero.bookStats?.str).toBe(i);g.push({t:'moveTo',x:15+i*2,y:-10,p:i});}
   g.push({t:'callWave'});g.run(200);
  }
  expect(a.stateHash()).toBe(b.stateHash());expect(a.expeditionContract()).toEqual(b.expeditionContract());
 }
});
