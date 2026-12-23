import {expect,it} from 'vitest';
import {Game,canLearn,emptyBonus,readExpedition,EXPEDITION_ROUTES,FIELD_WORK_COST,FIELD_WORK_COUNT,FIELD_WORK_SLOW,FIELD_WORK_SECONDS,KIND,FLAG} from '../src';
import {enemyCount} from '@lb/economy';
const base={id:'fieldwork001',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,frontierOrders:1 as const,fieldWorks:1 as const};
it('all six maps: buy once, exact gate, only six actual new queued enemies, no extra spawn or damage',()=>{
 for(const {id:route} of EXPEDITION_ROUTES)for(const wave of [3,4,7,9]){
 const g=new Game(42,'warrior',undefined,{expedition:{...base,route}});g.wave=wave-1;g.nextWaveIn=1000;g.gold=1000;
 const f=g.fieldWorkForecast()!,gate=f.gates[0];expect(f.wave).toBe(wave);const before=g.gold;
 g.push({t:'fieldWork',gate,wave:wave-1});g.push({t:'fieldWork',gate:99,wave});g.step();expect(g.gold).toBe(before);
 g.push({t:'fieldWork',gate,wave});g.push({t:'fieldWork',gate,wave});g.step();expect(g.gold).toBe(before-FIELD_WORK_COST);expect(g.fieldWorkForecast()?.paid).toBe(gate);
 (g as any).startWave();const queue=(g as any).queue as {gate:number;screened?:1;type:number;at:number}[];
 const marked=queue.filter(s=>s.screened===1);expect(marked.length).toBe(Math.min(FIELD_WORK_COUNT,queue.filter(s=>s.gate===gate).length));expect(marked.every(s=>s.gate===gate)).toBe(true);
 expect(queue.length).toBeGreaterThanOrEqual(enemyCount(wave,g.c.economy)*0.9);
 expect(g.events.find(e=>e.t==='fieldWorkTriggered')).toMatchObject({count:marked.length,gate:g.c.map.gates[gate].id,wave});
 if(marked.length){(g as any).spawnEnemy(marked[0]);const id=(g as any).lastSpawned;expect(g.w.kind[id]).toBe(KIND.enemy);expect(g.w.flags[id]&FLAG.boss).toBe(0);expect(g.w.slow[id]).toBeCloseTo(FIELD_WORK_SLOW);expect(g.w.slowT[id]).toBeCloseTo(FIELD_WORK_SECONDS);expect(g.w.hp[id]).toBe(g.w.maxHp[id]);}
 }
});
it('rejects no-power variants, low gold, boss wave and stale commands; equal input deterministic',()=>{
 expect(readExpedition({...base,frontierOrders:undefined},1)?.fieldWorks).toBeUndefined();
 expect(readExpedition({...base,friendChallenge:1,id:'ch1warriornormalmeadow42',route:'meadow'},1)?.fieldWorks).toBeUndefined();
 expect(readExpedition({...base,bonus:[emptyBonus(),emptyBonus()]},2)?.fieldWorks).toBeUndefined();
 const a=new Game(51,'mage',undefined,{expedition:base}),b=new Game(51,'mage',undefined,{expedition:base});
 for(const g of [a,b]){g.wave=2;g.nextWaveIn=999;g.gold=129;const f=g.fieldWorkForecast()!;expect(f.affordable).toBe(false);g.push({t:'fieldWork',gate:f.gates[0],wave:3});g.step();expect(g.gold).toBe(129);g.gold=200;g.push({t:'fieldWork',gate:f.gates[0],wave:3});g.step();expect(g.gold).toBe(70);g.push({t:'callWave'});g.run(100);expect(g.fieldWorkForecast()?.paid??null).toBeNull();}
 expect(a.stateHash()).toBe(b.stateHash());
 a.wave=4;expect(a.fieldWorkForecast()).toBeUndefined();
 const old=new Game(51,'mage',undefined,{expedition:{...base,fieldWorks:undefined}});old.wave=2;old.gold=200;old.nextWaveIn=999;old.push({t:'fieldWork',gate:0,wave:3});old.step();expect(old.gold).toBe(200);
});
it('field version keeps old rankings separate, preserves payment in a real replay',async()=>{
 const {expeditionBalanceRankId,appendRun,localRanking}=await import('../../debug-view/src/history');
 const {persist,track,resume,clearSave}=await import('../../debug-view/src/save');
 const {botCommands,newBot}=await import('../../sim/src/bot');const {content}=await import('@lb/content');
 const meta={seed:42,hero:'warrior',difficulty:'easy',endless:false,waves:10,expedition:{...base,route:'meadow' as const}};
 const g=new Game(meta.seed,meta.hero,undefined,meta);const bot=newBot(content.strategies.find(x=>x.id==='balanced')!,42,true,true);
 // Use real commands rather than mutating the save fixture.
 track(g,meta);let paid=false;
 while(g.state==='playing'&&g.tick<22000){if(g.tick%10===0){const f=g.fieldWorkForecast();if(f&&f.affordable&&f.paid===null){g.push({t:'fieldWork',gate:f.gates[0],wave:f.wave});paid=true;g.step();break;}for(const key of ['R','Q','W','E'] as const)if(g.hero.points&&canLearn(g.hero,key)){g.push({t:'learn',key});break;}for(const cmd of botCommands(g,bot))g.push(cmd);}g.step();g.events.length=0;}
 expect(paid).toBe(true);expect(g.fieldWorkForecast()?.paid).not.toBeNull();persist(true);
 const replay=await resume(()=>{},true);expect(replay?.fieldWorkForecast()?.paid).toBe(g.fieldWorkForecast()?.paid);expect(replay?.stateHash()).toBe(g.stateHash());clearSave(true);
 const old=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true,false,true),fresh=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true,false,true,true);
 expect(old).toBe('exp16-normal');expect(fresh).toBe('exp17-normal');
 const row={id:'old',hero:'warrior',difficulty:old,mode:'expedition' as const,chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const rows=appendRun([row],{...row,id:'new',difficulty:fresh});expect(localRanking(rows,{difficulty:fresh,mode:'expedition',chapter:1}).map(r=>r.id)).toEqual(['new']);
 expect(appendRun(rows,{...row,id:'invalid',difficulty:fresh,mode:'expedition-coop'})).toEqual(rows);
});
