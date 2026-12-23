import {afterEach,expect,it} from 'vitest';
import {enemyCount} from '@lb/economy';
import {Game,emptyBonus,readExpedition,EXPEDITION_ROUTES,frontierOrder,frontierGate} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
const base={id:'frontier001',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
const newRun={...base,frontierOrders:1 as const};
afterEach(()=>clearSave(true));
it('all seven routes and three formation waves forecast the actual eligible gate and queued replacement enemies, no extra enemies',()=>{
 for(const {id:route} of EXPEDITION_ROUTES)for(const wave of [4,7,9])for(const seed of [1,42,12345]){
  const g=new Game(seed,'warrior',undefined,{expedition:{...newRun,route}});g.wave=wave-1;
  const order=g.frontierWaveOrder()!;
  expect(order).toMatchObject(frontierOrder(route,wave)!);expect(g.laneForecast()[order.gate].next).toBe(true);
  expect(g.nextWaveObjective()).toBe(order.formation);
  (g as any).startWave();
  const queued=(g as any).queue as {type:number;gate:number}[];
  expect(queued).toHaveLength(enemyCount(wave,g.c.economy));
  expect(queued.filter(e=>g.enemyTypes[e.type]===order.enemy&&e.gate===order.gate).length).toBeGreaterThanOrEqual(order.count);
  expect(g.events.find(e=>e.t==='waveStarted')).toMatchObject({objective:order.formation,frontierGate:order.gateId,wave});
 }
});
it('only valid new ordinary solo runs change formations; challenge and old variants untouched',()=>{
 expect(readExpedition({...newRun,friendChallenge:1,id:'ch1warriornormalmeadow42',route:'meadow'},1)?.frontierOrders).toBeUndefined();
 expect(readExpedition({...newRun,scrollBelt:undefined},1)?.frontierOrders).toBeUndefined();
 const a=new Game(3,'warrior',undefined,{expedition:base}),b=new Game(3,'warrior',undefined,{coop:['warrior','mage'],expedition:{...newRun,bonus:[emptyBonus(),emptyBonus()]}});
 a.wave=b.wave=3;expect(a.frontierWaveOrder()).toBeUndefined();expect(b.frontierWaveOrder()).toBeUndefined();
 const c=new Game(3,'warrior',undefined,{expedition:newRun});for(const wave of [1,2,3,5,6,8,10])expect(c.frontierWaveOrder(wave)).toBeUndefined();
 expect(frontierGate(1,4,[])).toBeUndefined();expect(frontierGate(42,4,[2,3])).toBe(frontierGate(42,4,[2,3]));
});

it('tactical settings replay exactly, lane UI preview agrees with queue, rankings isolated',async()=>{
 const {laneSnapshot}=await import('../../debug-view/src/laneDispatch');
 const {appendRun,readHistory,localRanking,expeditionBalanceRankId}=await import('../../debug-view/src/history');
 const meta={seed:21,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition:{...newRun,route:'swamp' as const}};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
 const replay=await resume(()=>{},true);expect(replay?.expedition?.frontierOrders).toBe(1);expect(replay?.stateHash()).toBe(g.stateHash());
 const b=new Game(21,'mage',undefined,meta);b.wave=6;
 const o=b.frontierWaveOrder()!,rows=laneSnapshot(b);expect(rows.filter(x=>x.order)).toHaveLength(1);expect(rows[o.gate].order).toEqual({formation:o.formation,count:o.count});
 const old=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true),fresh=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true,false,true);
 expect(old).toBe('exp14-normal');expect(fresh).toBe('exp16-normal');
 const row={id:'old',hero:'mage',difficulty:old,mode:'expedition' as const,chapter:4,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const entries=readHistory(JSON.stringify({version:1,runs:appendRun([row],{...row,id:'tactical',difficulty:fresh})}));
 expect(localRanking(entries,{difficulty:fresh,mode:'expedition',chapter:4}).map(x=>x.id)).toEqual(['tactical']);expect(localRanking(entries,{difficulty:old,mode:'expedition',chapter:4}).map(x=>x.id)).toEqual(['old']);
 expect(appendRun(entries,{...row,id:'bad',mode:'expedition-coop',difficulty:fresh})).toEqual(entries);
 expect(readExpedition({...newRun,hellCurve:1},1)?.hellCurve).toBeUndefined();
});
