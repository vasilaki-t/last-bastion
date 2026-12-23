import {expect,it} from 'vitest';
import {Game,emptyBonus,KIND,FLAG,evaluateContract,type ExpeditionRun} from '../src';
import {awardContract,emptyExpedition,heroBuild} from '../../debug-view/src/expeditionProfile';
import {contractNext,guardReadiness} from '../../debug-view/src/contractGuide';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
const e:ExpeditionRun={id:'garrison123',bonus:[emptyBonus()],route:'meadow',contract:'garrison',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1};
it('counts only actual started waves with at least two living paid guards; replacement preserves credit',()=>{
 const g=new Game(47,'warrior',undefined,{expedition:e}),w=g.w,h=g.heroId;g.gold=1e5;
 const hire=()=>{g.push({t:'guard'});g.step();};
 const clear=(wave:number)=>{
  g.push({t:'callWave'});
  for(let n=0;n<3000;n++){
   g.step();for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy&&!(w.flags[i]&FLAG.neutral))g.damage(i,1e9,h);
   if(g.events.some(x=>x.t==='waveCleared'&&x.wave===wave)){g.events.length=0;return;}
   g.events.length=0;
  }throw new Error('wave not cleared '+wave);
 };
 hire();expect(contractNext(g.expeditionContract()!)).toBe('guard');clear(1);expect(g.expeditionContract()?.garrison?.waves).toEqual([]);
 hire();expect(contractNext(g.expeditionContract()!)).toBe('waitGuard');clear(2);expect(g.expeditionContract()?.garrison?.waves).toEqual([2]);
 const guard=[...g.guards.keys()][0];g.damage(guard,1e9,-1);expect(g.guards.size).toBe(1);clear(3);expect(g.expeditionContract()?.garrison?.waves).toEqual([2]);
 hire();clear(4);expect(g.expeditionContract()?.garrison?.waves).toEqual([2,4]);expect(contractNext(g.expeditionContract()!)).toBe('win');
});
it('needs real two distinct credited waves and full victory; medal awarded once',()=>{
 const f={cleared:10,won:true,lost:false,deaths:0,camps:0,bastionHealth:.5,garrison:{guards:0,waves:[2,4]}};
 const r=evaluateContract('garrison',2,f);expect(r.completed).toBe(true);
 expect(evaluateContract('garrison',2,{...f,garrison:{guards:3,waves:[2,2]}}).completed).toBe(false);
 expect(evaluateContract('garrison',2,{...f,won:false}).completed).toBe(false);
 const p=awardContract(emptyExpedition(),'warrior',r,'meadow');expect(p.gain).toBe(2);expect(heroBuild(p.profile,'warrior').medals?.garrison).toBe(2);expect(awardContract(p.profile,'warrior',r,'meadow').gain).toBe(0);
});
it('new contract and old regular saves replay without changing combat state',async()=>{
 for(const contract of [undefined,'garrison'] as const){
  const expedition={...e,contract},meta={seed:19,hero:'warrior',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(140);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.contract).toBe(contract);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expeditionContract()?.garrison).toEqual(g.expeditionContract()?.garrison);clearSave(true);
 }
});

it('marks impossible garrison early without ending the fight, and remains compatible with old facts',()=>{
 const base={cleared:8,won:false,lost:false,deaths:0,camps:0,bastionHealth:.5};
 expect(evaluateContract('garrison',2,{...base,garrison:{guards:2,waves:[],remaining:2}}).failed).toBe(false);
 expect(evaluateContract('garrison',2,{...base,garrison:{guards:2,waves:[],remaining:1}}).failed).toBe(true);
 expect(evaluateContract('garrison',2,{...base,garrison:{guards:2,waves:[1],remaining:1}}).failed).toBe(false);
 expect(evaluateContract('garrison',2,{...base,garrison:{guards:0,waves:[1,2],remaining:0}}).failed).toBe(false);
 expect(evaluateContract('garrison',2,{...base,garrison:{guards:0,waves:[]}}).failed).toBe(false);
 const g=new Game(47,'warrior',undefined,{expedition:e});
 g.wave=8;expect(g.expeditionContract()?.garrison?.remaining).toBe(2);expect(g.expeditionContract()?.failed).toBe(false);
 g.wave=9;expect(g.expeditionContract()?.garrison?.remaining).toBe(1);expect(g.expeditionContract()?.failed).toBe(true);
 expect(g.state).toBe('playing');
});

it('uses the second healthiest live paid guard, not the weakest third guard, to flag risk',()=>{
 const g=new Game(47,'warrior',undefined,{expedition:e});g.gold=1e5;
 for(let i=0;i<2;i++){g.push({t:'guard'});g.step();}
 const [first,second]=[...g.guards.keys()];g.w.hp[second]=g.w.maxHp[second]*.30;
 expect(guardReadiness(g)).toMatchObject({second:30,atRisk:true});
 expect(contractNext(g.expeditionContract()!,false,guardReadiness(g).atRisk)).toBe('protectGuard');
 g.push({t:'guard'});g.step();expect(guardReadiness(g)).toMatchObject({second:100,atRisk:false});
 g.damage(first,1e9,-1);expect(guardReadiness(g).atRisk).toBe(true);
});
