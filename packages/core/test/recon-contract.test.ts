import {expect,it} from 'vitest';
import {Game,emptyBonus,EXPEDITION_ROUTES,reconPoints,RECON_REQUIRED,RECON_RADIUS,RECON_SECONDS,landAt,evaluateContract} from '../src';
import {terrainPath} from '../src/terrainPath';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
const base={id:'recon001',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,contract:'recon' as const};
it('four real reachable road points on every map and actual movement captures three',()=>{
 for(const {id:route} of EXPEDITION_ROUTES){
  const g=new Game(42,'warrior',undefined,{expedition:{...base,route},difficulty:'normal'}),ps=reconPoints(g.c.map);
  expect(ps).toHaveLength(4);expect(new Set(ps.map(p=>p.gate)).size).toBe(4);
  for(const p of ps){expect(landAt(g.c.map,p.x,p.y)).toBe(true);expect(terrainPath(g.c.map,g.c.map.heroSpawn,p,1.2,true).length).toBeGreaterThan(0);}
  g.wave=1;g.nextWaveIn=999999;
  for(const p of ps.slice(0,3)){g.push({t:'moveTo',x:p.x,y:p.y});for(let i=0;i<3000&&!g.reconStatus().find(x=>x.gate===p.gate)?.captured;i++)g.step();expect(g.reconStatus().find(x=>x.gate===p.gate)?.captured,route+':'+p.id).toBe(true);expect(Math.hypot(g.w.x[g.heroId]-p.x,g.w.y[g.heroId]-p.y)).toBeLessThanOrEqual(RECON_RADIUS);}
  expect(g.expeditionContract()?.recon?.captured).toBe(RECON_REQUIRED);g.state='won';g.wave=10;expect(g.expeditionContract()?.completed).toBe(true);
 }
});
it('standing continuously, no capture before wave1 or after wave9, no duplicate credit',()=>{
 const g=new Game(9,'mage',undefined,{expedition:base}),p=g.reconStatus()[0],h=g.heroId,need=Math.ceil(RECON_SECONDS/g.dt);
 g.nextWaveIn=999999;g.w.x[h]=p.x;g.w.y[h]=p.y;g.run(need);expect(g.reconStatus()[0].progress).toBe(0);
 g.wave=1;g.run(Math.floor(need/2));expect(g.reconStatus()[0].progress).toBeGreaterThan(0);
 g.w.x[h]=0;g.w.y[h]=0;g.step();expect(g.reconStatus()[0].progress).toBe(0);
 g.w.x[h]=p.x;g.w.y[h]=p.y;g.run(need+5);expect(g.reconStatus()[0].captured).toBe(true);g.run(need+5);expect(g.expeditionContract()?.recon?.captured).toBe(1);
 g.wave=10;expect(g.expeditionContract()?.failed).toBe(true);expect(evaluateContract('recon',2,{cleared:10,won:true,lost:false,deaths:0,camps:0,bastionHealth:1}).completed).toBe(false);
});
it('real replay retains recon contract and progress; ordinary run never gets points',async()=>{
 const meta={seed:42,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition:{...base,route:'meadow' as const}};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});const p=reconPoints(g.c.map)[0];g.push({t:'moveTo',x:p.x,y:p.y});
 for(let i=0;i<1000&&!g.reconStatus()[0].captured;i++)g.step();
 expect(g.reconStatus()[0].captured).toBe(true);persist(true);
 const replay=await resume(()=>{},true);expect(replay?.reconStatus()).toEqual(g.reconStatus());expect(replay?.stateHash()).toBe(g.stateHash());clearSave(true);
 const old=new Game(42,'mage',undefined,{expedition:{...base,contract:undefined}});expect(old.reconStatus()).toEqual([]);
});

it('two teammates can survey different posts concurrently, shared progress and hash',()=>{
 const exp={...base,bonus:[emptyBonus(),emptyBonus()],soloBalance:undefined,regionalBalance:undefined,party:1 as const,bond:1 as const,groupCurve:1 as const};
 const a=new Game(59,'warrior',undefined,{coop:['warrior','mage'],expedition:exp}),b=new Game(59,'warrior',undefined,{coop:['warrior','mage'],expedition:exp});
 for(const g of [a,b]){g.wave=1;g.nextWaveIn=99999;const points=g.reconStatus();g.push({t:'moveTo',p:0,x:points[0].x,y:points[0].y});g.push({t:'moveTo',p:1,x:points[1].x,y:points[1].y});}
 for(let i=0;i<1000&&a.expeditionContract()?.recon?.captured!==2;i++){a.step();b.step();}
 expect(a.expeditionContract()?.recon?.captured).toBe(2);expect(b.reconStatus()).toEqual(a.reconStatus());expect(a.stateHash()).toBe(b.stateHash());
});
