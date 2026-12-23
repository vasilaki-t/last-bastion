import {it,expect} from 'vitest';
import {Game,emptyBonus,landAt,FLAG} from '../src';
import {laneIntercept,laneSnapshot,laneActionKey,laneActionMatches} from '../../debug-view/src/laneDispatch';
import {EXPEDITION_ROUTES} from '../src/expeditionRoutes';
const build={id:'laneplan01',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:1 as const};
it('next wave forecast reports exact open gates from each real map and never advances the RNG',()=>{
 for(const r of EXPEDITION_ROUTES){
  const a=new Game(123,'warrior',undefined,{expedition:{...build,route:r.id}}),b=new Game(123,'warrior',undefined,{expedition:{...build,route:r.id}});
  const expected=a.laneForecast().filter(x=>x.next).map(x=>x.id);
  for(let i=0;i<100;i++)expect(a.laneForecast().filter(x=>x.next).map(x=>x.id)).toEqual(expected);
  expect(a.stateHash()).toBe(b.stateHash());
  a.push({t:'callWave'});b.push({t:'callWave'});a.step();b.step();
  const event=a.events.find(e=>e.t==='waveStarted');expect(event?.t==='waveStarted'&&event.gates).toEqual(expected);
  expect(a.stateHash()).toBe(b.stateHash());
  for(let i=0;i<a.c.map.gates.length;i++){const pt=laneIntercept(a.c.map,i);expect(pt,r.id+' '+i).toBeDefined();expect(landAt(a.c.map,pt!.x,pt!.y)).toBe(true);}
 }
});
it('lane counts use exact entity origin, queued deployments and live priorities; neutral and waiting excluded',()=>{
 const g=new Game(123,'warrior',undefined,{expedition:{...build,route:'meadow'}});g.nextWaveIn=1e6;
 const a=g.spawnEnemyAt('hound',4,7),b=g.spawnEnemyAt('catapult',5,8),c=g.spawnEnemyAt('hound',7,8),d=g.spawnEnemyAt('hound',1,2);
 g.w.gate[a]=0;g.w.gate[b]=0;g.w.gate[c]=1;g.w.gate[d]=0;g.w.flags[d]|=FLAG.neutral;
 g.waitingBosses.add(c);
 let rows=laneSnapshot(g);expect(rows[0].alive).toBe(2);expect(rows[0].siege).toBe(1);expect(rows[0].target?.id).toBe(b);expect(rows[1].alive).toBe(0);
 g.w.remove(b);rows=laneSnapshot(g);expect(rows[0].alive).toBe(1);expect(rows[0].target?.id).toBe(a);
 const h=new Game(11,'warrior',undefined,{expedition:build});h.push({t:'callWave'});h.step();
 const forecast=h.laneForecast(),sum=forecast.reduce((s,x)=>s+x.queued,0),alive=laneSnapshot(h).reduce((s,x)=>s+x.alive,0);
 expect(sum+alive).toBe((h as unknown as {waveSize:number}).waveSize);
});

it('rejects a lane action if the displayed live enemy died or its entity generation changed',()=>{
 const g=new Game(123,'warrior',undefined,{expedition:{...build,route:'meadow'}});g.nextWaveIn=1e6;
 const h=g.spawnEnemyAt('hound',4,7),c=g.spawnEnemyAt('catapult',5,8);
 g.w.gate[h]=g.w.gate[c]=0;
 const row=laneSnapshot(g)[0],shown=laneActionKey(row);expect(row.target?.id).toBe(c);expect(laneActionMatches(row,shown)).toBe(true);
 expect(laneActionMatches({...row,target:{...row.target!,gen:row.target!.gen+1}},shown)).toBe(false);
 g.w.remove(c);const changed=laneSnapshot(g)[0];
 expect(changed.target?.id).toBe(h);expect(laneActionMatches(changed,shown)).toBe(false);
 expect(laneActionMatches(changed,laneActionKey(changed))).toBe(true);
});
