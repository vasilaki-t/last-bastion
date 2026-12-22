import {expect,it} from 'vitest';
import {Game,KIND,FLAG} from '../src';
import {track,persist,resume,stopTracking,store} from '../../debug-view/src/save';

const queue=(g:Game)=>(g as unknown as {queue:unknown[]}).queue;
function clear(g:Game,except:number[]=[]){
 for(let i=0;i<g.w.n;i++)if(g.w.alive[i]&&g.w.kind[i]===KIND.enemy&&!(g.w.flags[i]&FLAG.neutral)&&!except.includes(i))g.w.remove(i);
}
it('early calls and an expired timer cannot overlap an unfinished spawn queue or pay twice',()=>{
 const g=new Game(7,'warrior',undefined,{waves:20});
 g.push({t:'callWave'});g.step();expect(g.wave).toBe(1);expect(queue(g).length).toBeGreaterThan(0);
 const before=g.gold;
 for(let i=0;i<5;i++){g.push({t:'callWave'});g.step();}
 expect(g.wave).toBe(1);expect(g.gold).toBe(before);
 g.nextWaveIn=0;g.step();expect(g.wave).toBe(1);expect(g.waveHold()?.reason).toBe('deploying');
 // No new wave is born until the original queue is exhausted and combat is sufficiently cleared.
 queue(g).length=0;clear(g);g.nextWaveIn=g.dt;g.step();
 expect(g.clearedWave).toBe(1);expect(g.nextWaveIn).toBe(g.c.combat.firstWaveDelay);
 g.run(Math.round(g.nextWaveIn/g.dt)+1);expect(g.wave).toBe(2);
});
it('difficulty limits the surviving crowd while boss waves must be completely cleared',()=>{
 for(const [difficulty,allowed] of [['easy',0],['normal',8],['hard',12],['hell',20]] as const){
  const g=new Game(11,'warrior',undefined,{difficulty,waves:50});g.wave=6;g.nextWaveIn=10000;
  (g as unknown as {waveSize:number}).waveSize=100;
  for(let i=0;i<25;i++){const e=g.spawnEnemyAt('raider',-40+i*.2,30);g.w.speed[e]=g.w.dmg[e]=0;}
  expect(g.waveHold()).toEqual({reason:'crowd',remaining:25-allowed,allowed});
  const alive=Array.from({length:g.w.n},(_,i)=>i).filter(i=>g.w.alive[i]&&g.w.kind[i]===KIND.enemy&&!(g.w.flags[i]&FLAG.neutral));
  clear(g,alive.slice(0,allowed));expect(g.waveHold()).toBeNull();
  g.wave=5;const e=g.spawnEnemyAt('raider',-40,30);
  expect(g.waveHold()).toMatchObject({reason:'boss',allowed:0});
  clear(g);expect(g.waveHold()).toBeNull();
  g.wave=6;const boss=g.spawnEnemyAt('guardian',-40,30);
  expect(g.waveHold()).toMatchObject({reason:'boss',allowed:0});
  g.w.remove(boss);
 }
});
it('boss waves offer the boon and a real shopping window before starting the next wave',()=>{
 const g=new Game(12,'warrior',undefined,{waves:20});
 g.wave=4;g.nextWaveIn=0;g.step();expect(g.wave).toBe(5);
 queue(g).length=0;clear(g);const e=g.spawnEnemyAt('raider',-50,30);g.w.speed[e]=g.w.dmg[e]=0;
 g.nextWaveIn=g.dt;g.step();expect(g.wave).toBe(5);expect(g.waveHold()?.reason).toBe('boss');
 const before=g.gold;g.push({t:'callWave'});g.step();expect(g.gold).toBe(before);expect(g.wave).toBe(5);
 g.w.remove(e);g.events.length=0;g.step();
 expect(g.clearedWave).toBe(5);expect(g.nextWaveIn).toBe(g.c.combat.firstWaveDelay);
 expect(g.events.some(e=>e.t==='waveCleared'&&e.wave===5)).toBe(true);
 expect(g.boonOffer?.length).toBeGreaterThan(0);
});
it('co-op commands share one gate and cannot double-call or skip enemies',()=>{
 const g=new Game(19,'warrior',undefined,{coop:['warrior','mage'],waves:30});
 g.push({t:'callWave',p:0});g.step();
 g.view(0);const a=g.gold;g.view(1);const b=g.gold;
 g.push({t:'callWave',p:0});g.push({t:'callWave',p:1});g.step();
 expect(g.wave).toBe(1);g.view(0);expect(g.gold).toBe(a);g.view(1);expect(g.gold).toBe(b);
 queue(g).length=0;clear(g);g.step();g.push({t:'callWave',p:0});g.push({t:'callWave',p:1});g.step();expect(g.wave).toBe(2);
 g.view(0);expect(g.gold).toBeGreaterThan(a);g.view(1);expect(g.gold).toBeGreaterThan(b);
});
it('short story missions, tuned expeditions, endless and historical ticks keep earlier pacing',()=>{
 for(const opts of [{waves:5},{expedition:{id:'untouched01',bonus:[{str:0,agi:0,int:0}],route:'meadow' as const}},{endless:true}]){
  const g=new Game(11,'warrior',undefined,opts);expect(g.campaignWavePacing).toBe(false);
  g.push({t:'callWave'});g.step();g.push({t:'callWave'});g.step();expect(g.wave).toBe(2);
 }
 const g=new Game(11,'warrior');g.campaignPacingThroughTick=100;g.push({t:'callWave'});g.step();g.push({t:'callWave'});g.step();expect(g.wave).toBe(2);
});
it('migrates the pre-pacing command log exactly and then prevents the existing backlog growing',async()=>{
 const meta={seed:19,hero:'warrior',difficulty:'normal',chapter:1,waves:50,endless:false};
 const old=new Game(meta.seed,meta.hero,undefined,meta);old.campaignPacingThroughTick=100000;
 try{
  track(old,meta);
  for(let i=0;i<220;i++){if(i%30===0&&i<=150)old.push({t:'callWave'});old.step();}
  persist(true);const data=JSON.parse(store().getItem('lb_run_v1')!);delete data.campaignPacingThroughTick;store().setItem('lb_run_v1',JSON.stringify(data));stopTracking();
  const g=await resume(()=>{});expect(g?.stateHash()).toBe(old.stateHash());
  expect(g?.campaignPacingThroughTick).toBe(old.tick);g!.step();expect(g?.campaignWavePacing).toBe(true);
  const before=g!.wave;g!.push({t:'callWave'});g!.step();expect(g!.wave).toBe(before);
  g!.run(40);persist(true);expect((await resume(()=>{}))?.stateHash()).toBe(g?.stateHash());
 }finally{stopTracking();store().removeItem('lb_run_v1');}
});
