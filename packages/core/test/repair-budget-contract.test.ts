import {expect,it} from 'vitest';
import {Game,emptyBonus,evaluateContract,type ExpeditionRun} from '../src';
import {emptyExpedition,awardContract,heroBuild} from '../../debug-view/src/expeditionProfile';
import {contractNext} from '../../debug-view/src/contractGuide';
const e:ExpeditionRun={id:'repairbudget123',bonus:[emptyBonus()],route:'meadow',contract:'repairBudget',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1};
it('counts paid repairs including automatic and fails only the contract at the third',()=>{
 const g=new Game(47,'warrior',undefined,{expedition:e}),w=g.w,b=g.bastionId;g.gold=1e5;g.nextWaveIn=1e6;
 w.hp[b]=w.maxHp[b]*.20;expect(g.upgradeBastion('repair',true)).toBe(true);
 expect(g.expeditionContract()?.repairs).toBe(1);g.push({t:'autoRepair',on:true});g.step();
 expect(g.expeditionContract()?.repairs).toBe(2);expect(g.expeditionContract()?.failed).toBe(false);
 expect(contractNext(g.expeditionContract()!)).toBe('maintain');
 expect(g.upgradeBastion('repair',true)).toBe(true);
 expect(g.expeditionContract()?.repairs).toBe(3);expect(g.expeditionContract()?.failed).toBe(true);expect(g.state).toBe('playing');
});
it('requires full victory and valid budget, earns rank only once',()=>{
 const f={cleared:10,won:true,lost:false,deaths:0,camps:0,bastionHealth:.2,repairs:2};
 const r=evaluateContract('repairBudget',2,f);expect(r.completed).toBe(true);
 expect(evaluateContract('repairBudget',2,{...f,repairs:3}).completed).toBe(false);
 expect(evaluateContract('repairBudget',2,{...f,repairs:undefined}).completed).toBe(false);
 expect(evaluateContract('repairBudget',2,{...f,won:false}).completed).toBe(false);
 const p=awardContract(emptyExpedition(),'warrior',r,'meadow');expect(p.gain).toBe(2);expect(heroBuild(p.profile,'warrior').medals?.repairBudget).toBe(2);expect(awardContract(p.profile,'warrior',r,'meadow').gain).toBe(0);
});

import {persist,track,resume,clearSave} from '../../debug-view/src/save';
it('new optional contract survives replay; regular old saves keep their original state',async()=>{
 for(const contract of [undefined,'repairBudget'] as const){
  const expedition={...e,contract},meta={seed:19,hero:'warrior',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(140);persist(true);
  const r=await resume(()=>{},true);
  expect(r?.expedition?.contract).toBe(contract);expect(r?.stateHash()).toBe(g.stateHash());
  expect(r?.expeditionContract()?.repairs).toBe(contract?g.battleReview().repairCount:undefined);clearSave(true);
 }
});

it('shared expedition counts paid repairs across different players',()=>{
 const g=new Game(23,'warrior',undefined,{coop:['warrior','mage'],expedition:{...e,bonus:[emptyBonus(),emptyBonus()]}});
 const w=g.w,b=g.bastionId;w.hp[b]=w.maxHp[b]*.1;
 for(const p of [0,1,0]){g.view(p);g.gold=10000;expect(g.upgradeBastion('repair',true)).toBe(true);}
 for(const p of [0,1]){g.view(p);expect(g.expeditionContract()?.repairs).toBe(3);expect(g.expeditionContract()?.failed).toBe(true);}
});

it('offers a direct auto-repair stop before the budget runs out, not after failure',()=>{
 const f={cleared:5,won:false,lost:false,deaths:0,camps:0,bastionHealth:.5,repairs:0};
 expect(contractNext(evaluateContract('repairBudget',2,f),true)).toBe('maintain');
 for(const repairs of [1,2]){
  const p=evaluateContract('repairBudget',2,{...f,repairs});
  expect(contractNext(p,true)).toBe('stopRepair');expect(contractNext(p,false)).toBe('maintain');
 }
 expect(contractNext(evaluateContract('repairBudget',2,{...f,repairs:3}),true)).toBe('failed');
});
