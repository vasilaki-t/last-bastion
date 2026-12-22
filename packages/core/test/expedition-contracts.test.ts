import {expect,it} from 'vitest';
import {Game,emptyBonus,readExpedition,evaluateContract,contractUnlocked,contractSeals,FLAG,type ContractId,type ContractTier} from '../src';
import {emptyExpedition,heroBuild,awardContract,awardExpedition,mergeExpedition,parseExpedition} from '../../debug-view/src/expeditionProfile';
const run='contractabc1';
const facts={cleared:10,won:true,lost:false,deaths:0,camps:1,bastionHealth:.8};
const result=(id:ContractId,tier:ContractTier=1,patch:Partial<typeof facts>={})=>evaluateContract(id,tier,{...facts,...patch});
it('stores only a valid solo contract and leaves existing saved expeditions unchanged',()=>{
 const base={id:run,bonus:[emptyBonus()]};
 expect(readExpedition(base,1)).toEqual(base);
 expect(readExpedition({...base,contract:'warden'},1)?.contract).toBe('warden');
 expect(readExpedition({...base,contract:'invalid'},1)?.contract).toBeUndefined();
 expect(readExpedition({...base,bonus:[emptyBonus(),emptyBonus()],contract:'warden'},2)?.contract).toBe('warden');
});
it('challenges require real victory and their specific conditions',()=>{
 expect(result('warden',1,{bastionHealth:.64}).completed).toBe(false);
 expect(result('warden',1,{bastionHealth:.65}).completed).toBe(true);
 expect(result('undying',1,{deaths:1,won:false}).failed).toBe(true);
 expect(result('scout',1,{camps:0}).completed).toBe(false);
 expect(result('scout',1,{won:false}).completed).toBe(false);
 expect(result('champion',4,{deaths:1}).completed).toBe(false);
 expect(result('champion',4).completed).toBe(true);
});
it('per-hero seals unlock the champion challenge, award only best-tier differences and preserve XP',()=>{
 let p=awardExpedition(emptyExpedition(),'warrior',run,10,true).profile;
 expect(awardContract(p,'warrior',result('champion')).gain).toBe(0);
 for(const id of ['warden','undying','scout'] as const){
  const a=awardContract(p,'warrior',result(id));expect(a.gain).toBe(1);p=a.profile;
  expect(awardContract(p,'warrior',result(id)).gain).toBe(0);
 }
 expect(contractUnlocked('champion',heroBuild(p,'warrior').medals!)).toBe(true);
 expect(contractUnlocked('champion',heroBuild(p,'mage').medals??{})).toBe(false);
 const a=awardContract(p,'warrior',result('warden',4));expect(a.gain).toBe(3);p=a.profile;
 expect(awardContract(p,'warrior',result('warden',2)).gain).toBe(0);
 expect(contractSeals(heroBuild(p,'warrior').medals!)).toBe(6);
 expect(heroBuild(p,'warrior').xp).toBe(100);
 p=awardContract(p,'warrior',result('champion',2)).profile;
 const imported=parseExpedition(JSON.stringify(p))!;
 const merged=mergeExpedition(mergeExpedition(emptyExpedition(),imported),imported);
 expect(contractSeals(heroBuild(merged,'warrior').medals!)).toBe(8);
 expect(heroBuild(merged,'warrior').xp).toBe(100);
});
it('tracks actual camp and hero death events in the engine; selecting a contract does not change combat',()=>{
 const g=new Game(5,'warrior',undefined,{expedition:{id:run,bonus:[emptyBonus()],contract:'scout'}});
 const plain=new Game(5,'warrior',undefined,{expedition:{id:run,bonus:[emptyBonus()]}});
 g.run(40);plain.run(40);expect(g.stateHash()).toBe(plain.stateHash());
 expect(g.expeditionContract()?.camps).toBe(0);
 const w=g.w,ids:number[]=[];
 for(let i=0;i<w.n;i++)if(w.alive[i]&&(w.flags[i]&FLAG.neutral))ids.push(i);
 for(const id of ids)g.damage(id,1e9,g.heroId);
 expect(g.expeditionContract()?.camps).toBe(1);
 expect(g.expeditionContract()?.completed).toBe(false);
 g.damage(g.heroId,1e9,-1);
 expect(g.expeditionContract()?.deaths).toBe(1);
});
it('replays a real ordered expedition with deterministic contract facts and unchanged game state',()=>{
 const opts={expedition:{id:run,bonus:[emptyBonus()],contract:'scout' as const}};
 const a=new Game(18,'warrior',undefined,opts),b=new Game(18,'warrior',undefined,opts);
 const plain=new Game(18,'warrior',undefined,{expedition:{id:run,bonus:[emptyBonus()]}});
 for(const g of [a,b,plain]){
  g.push({t:'learn',key:'Q'});g.step();
  const camp=g.camp!;g.push({t:'moveTo',x:camp.x,y:camp.y});
  g.run(120);g.push({t:'callWave'});
  for(let i=0;i<14;i++){g.push({t:'cast',key:'Q'});g.run(40);}
 }
 expect(a.expeditionContract()).toEqual(b.expeditionContract());
 expect(a.stateHash()).toBe(b.stateHash());
 expect(a.stateHash()).toBe(plain.stateHash());
});

it('uses the actual victory wave even if the final clear event was not emitted before final bosses',()=>{
 const g=new Game(13,'warrior',undefined,{expedition:{id:run,bonus:[emptyBonus()],contract:'warden'}});
 g.wave=10;g.clearedWave=9;g.state='won';
 expect(g.expeditionContract()?.cleared).toBe(10);
 expect(g.expeditionContract()?.completed).toBe(true);
});

it('group contract counts all deaths and any shared camp, and per-hero rewards remain separate',()=>{
 const make=()=>new Game(10,'warrior',undefined,{coop:['warrior','mage','niva'],expedition:{id:run,bonus:[emptyBonus(),emptyBonus(),emptyBonus()],route:'swamp',contract:'champion'}});
 const a=make(),b=make();
 for(const g of [a,b]){
  expect(g.chapter.theme).toBe('swamp');g.run(40);
  for(let i=0;i<g.w.n;i++)if(g.w.alive[i]&&(g.w.flags[i]&FLAG.neutral))g.damage(i,1e9,g.heroIds()[2]);
  expect(g.expeditionContract()?.camps).toBe(1);
  g.damage(g.heroIds()[1],1e9,-1);
  expect(g.expeditionContract()?.deaths).toBe(1);
  expect(g.expeditionContract()?.failed).toBe(true);
 }
 expect(a.expeditionContract()).toEqual(b.expeditionContract());expect(a.stateHash()).toBe(b.stateHash());
 const valid=result('scout',3);
 const host=awardContract(emptyExpedition(),'warrior',valid).profile,guest=awardContract(emptyExpedition(),'niva',valid).profile;
 expect(heroBuild(host,'warrior').medals).toEqual({scout:3});expect(heroBuild(host,'niva').medals).toBeUndefined();
 expect(heroBuild(guest,'niva').medals).toEqual({scout:3});expect(heroBuild(guest,'warrior').medals).toBeUndefined();
});
