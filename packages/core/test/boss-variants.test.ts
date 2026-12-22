import { expect, it } from 'vitest';
import { BOSS_VARIANT_IDS, content, pickBossVariant } from '@lb/content';
import { Game,KIND,FLAG } from '../src';

it('boss variants have distinct mechanics and preserve canonical selection in old rule content',()=>{
  const enemies=Object.fromEntries(Object.entries(content.enemies).filter(([id])=>!BOSS_VARIANT_IDS.includes(id)));
  expect(pickBossVariant('guardian',2,10,false,1,enemies)).toBe('guardian');
  expect(pickBossVariant('guardian',2,10,false,1,content.enemies)).toBe('siege_breaker');
  expect(pickBossVariant('swarm_queen',4,20,false,1,content.enemies)).toBe('bog_matron');
  expect(pickBossVariant('rift_lord',5,30,false,1,content.enemies)).toBe('storm_regent');
  expect(pickBossVariant('frost_titan',2,20,true,1,content.enemies)).toBe('siege_breaker');
  const types=BOSS_VARIANT_IDS.map(id=>content.enemies[id].abilities!.map(a=>a.type).join('/'));
  expect(new Set(types).size).toBe(3);
  const g=new Game(1,'warrior',undefined,{chapter:2,waves:50});
  const bosses:string[]=[];
  for(let i=0;i<10;i++){
    g.push({t:'callWave'});g.step();
    bosses.push(...g.events.flatMap(e=>e.t==='waveStarted'&&e.boss?[e.boss]:[]));g.events.length=0;
    (g as unknown as {queue:unknown[]}).queue.length=0;for(let j=0;j<g.w.n;j++)if(g.w.alive[j]&&g.w.kind[j]===KIND.enemy&&!(g.w.flags[j]&FLAG.neutral))g.w.remove(j);
  }
  expect(bosses).toContain('siege_breaker');
});
function tryStrike(move:boolean) {
  const g=new Game(4,'warrior'),w=g.w,h=g.heroId;
  w.x[h]=32;w.y[h]=20;w.maxHp[h]=w.hp[h]=10000;
  const boss=g.spawnEnemyAt('storm_regent',38,20);
  w.speed[boss]=0;w.range[boss]=.01;
  g.refreshGrid();
  let mark;
  for(let i=0;i<350&&!mark;i++){g.step();mark=g.telegraphs()[0];}
  expect(mark).toMatchObject({y:20,r:3.6});
  const point=mark!;
  g.events.length=0;
  for(let i=0;i<Math.ceil(1.5/g.dt);i++){
    w.x[h]=point.x;w.y[h]=point.y+(move?8:0);
    g.step();
  }
  const events=g.events;
  expect(events.some(e=>e.t==='enemyAbility'&&e.ability==='marked_strike'&&e.id===boss&&e.x===point.x&&e.y===point.y)).toBe(true);
  expect(g.telegraphs()).toHaveLength(0);
  return events.some(e=>e.t==='damage'&&e.target===h&&e.source===boss);
}
it('the visible strike stays on its initial point and can be dodged',()=>{
  expect(tryStrike(true)).toBe(false);
  expect(tryStrike(false)).toBe(true);
});
