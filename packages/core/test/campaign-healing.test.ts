import {it,expect} from 'vitest';
import {Game} from '../src';

function setup(chapter:number,count:number,legacy=false,wave=21,difficulty='normal'){
 const g=new Game(73,'warrior',undefined,{chapter,difficulty});
 if(legacy)g.campaignHealingThroughTick=100000;
 g.nextWaveIn=100000;g.wave=wave;
 const w=g.w,h=g.heroId;w.x[h]=-25;w.y[h]=-25;w.dmg[h]=0;
 const hurt=g.spawnEnemyAt('raider',35,35);w.speed[hurt]=w.dmg[hurt]=0;w.hp[hurt]=w.maxHp[hurt]*.1;
 for(let i=0;i<count;i++){
  const a=i*2*Math.PI/count,e=g.spawnEnemyAt('healer',35+3*Math.cos(a),35+3*Math.sin(a));w.speed[e]=w.dmg[e]=0;
 }
 g.refreshGrid();return {g,hurt,ratio:()=>w.hp[hurt]/w.maxHp[hurt]};
}
it('late chapter healer no longer multiplies a max-HP fraction by chapter damage',()=>{
 for(const chapter of [2,3,4,5]){
  const s=setup(chapter,1);expect(s.g.campaignHealingBalanced).toBe(true);s.g.run(85);expect(s.ratio()).toBeCloseTo(.26,2);
 }
 const old=setup(5,1,true);old.g.run(85);expect(old.ratio()).toBeCloseTo(1,2);
});
it('multiple late healers remain useful but cannot instantly restore entire groups',()=>{
 for(const difficulty of ['easy','normal','hard','hell']){
  const s=setup(5,8,false,21,difficulty);
  s.g.run(85);const first=s.ratio();expect(first).toBeGreaterThan(.25);expect(first).toBeLessThan(.60);
  s.g.run(80);expect(s.ratio()-first).toBeLessThanOrEqual(.34);
 }
});
it('early campaign, story practice and legacy expeditions keep their tuned healing rules',()=>{
 const a=setup(1,1);expect(a.g.campaignHealingBalanced).toBe(false);a.g.run(85);expect(a.ratio()).toBeCloseTo(.26,2);
 expect(new Game(1,'warrior',undefined,{chapter:4,waves:5}).campaignHealingBalanced).toBe(false);
 expect(new Game(1,'warrior',undefined,{expedition:{id:'healoldrun',bonus:[{str:0,agi:0,int:0}],route:'desert'}}).campaignHealingBalanced).toBe(false);
});
it('the new late healing budget is deterministic with the same seed and input',()=>{
 const a=setup(4,5),b=setup(4,5);
 for(let i=0;i<300;i++){a.g.step();b.g.step();expect(a.ratio()).toBe(b.ratio());}
 expect(a.g.stateHash()).toBe(b.g.stateHash());
});

it('old late-chapter saves replay their original healing before adopting the corrected formula',async()=>{
 const {track,persist,resume,store,stopTracking}=await import('../../debug-view/src/save');
 const meta={seed:73,hero:'warrior',chapter:3,difficulty:'normal',waves:20,endless:false};
 const g=new Game(meta.seed,meta.hero,undefined,meta);g.campaignHealingThroughTick=100000;
 try{
  track(g,meta);
  for(let i=0;i<300;i++){if(i%20===0&&i<=120)g.push({t:'callWave'});g.step();}
  persist(true);
  const v=JSON.parse(store().getItem('lb_run_v1')!);delete v.campaignHealingThroughTick;store().setItem('lb_run_v1',JSON.stringify(v));stopTracking();
  const restored=await resume(()=>{});expect(restored?.stateHash()).toBe(g.stateHash());expect(restored?.campaignHealingThroughTick).toBe(g.tick);
  restored!.run(60);expect(restored?.campaignHealingBalanced).toBe(true);persist(true);
  expect((await resume(()=>{}))?.stateHash()).toBe(restored?.stateHash());
 }finally{stopTracking();store().removeItem('lb_run_v1');}
});
