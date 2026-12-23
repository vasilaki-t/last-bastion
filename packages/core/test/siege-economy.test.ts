import {expect,it} from 'vitest';
import {Game,emptyBonus,evaluateContract,type ExpeditionRun} from '../src';
import {emptyExpedition,awardContract,heroBuild,regionalContractEligible} from '../../debug-view/src/expeditionProfile';
import {contractNext} from '../../debug-view/src/contractGuide';
const e:ExpeditionRun={id:'siegeeconomy123',bonus:[emptyBonus()],route:'meadow',contract:'siegeEconomy',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2};
it('only the optional contract closes the farm before wave one and cannot generate farm gold',()=>{
 const g=new Game(47,'warrior',undefined,{expedition:e}),regular=new Game(47,'warrior',undefined,{expedition:{...e,contract:undefined}});
 expect(g.farmLocked).toBe(true);expect(regular.farmLocked).toBe(false);
 for(const v of [g,regular]){const h=v.heroId;v.w.x[h]=v.farm.x;v.w.y[h]=v.farm.y;v.refreshGrid();v.step();}
 expect(g.farmHome.size).toBe(0);expect(g.farmClears).toBe(0);expect(regular.farmHome.size).toBeGreaterThan(0);
 expect(g.expeditionContract()?.siegeEconomy).toEqual({farmClosed:true,eligible:true});
});
it('requires ten waves, real eligible closed farm and 50% health; earns only one seal and does not award on Sunken',()=>{
 const f={cleared:10,won:true,lost:false,deaths:0,camps:0,bastionHealth:.5,siegeEconomy:{farmClosed:true,eligible:true}};
 expect(evaluateContract('siegeEconomy',1,f).completed).toBe(true);
 expect(evaluateContract('siegeEconomy',1,{...f,bastionHealth:.49}).completed).toBe(false);
 expect(evaluateContract('siegeEconomy',1,{...f,siegeEconomy:undefined}).completed).toBe(false);
 expect(evaluateContract('siegeEconomy',1,{...f,siegeEconomy:{farmClosed:true,eligible:false}}).completed).toBe(false);
 expect(regionalContractEligible('sunken','siegeEconomy')).toBe(false);
 const p=awardContract(emptyExpedition(),'warrior',evaluateContract('siegeEconomy',1,f),'meadow');
 expect(p.gain).toBe(1);expect(heroBuild(p.profile,'warrior').medals?.siegeEconomy).toBe(1);expect(awardContract(p.profile,'warrior',evaluateContract('siegeEconomy',1,f),'meadow').gain).toBe(0);
 expect(contractNext(evaluateContract('siegeEconomy',1,{...f,won:false,bastionHealth:.3}))).toBe('repair');
});
