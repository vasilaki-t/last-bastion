import {expect,it} from 'vitest';
import {Game,emptyBonus,evaluateContract,readExpedition,reforgeFamily,reforgeRank,type ContractId,type Command} from '../src';
import {emptyExpedition,heroBuild,awardContract,mergeExpedition,parseExpedition} from '../../debug-view/src/expeditionProfile';
import {content} from '@lb/content';
const make=(contract?:ContractId,roster=['warrior'])=>new Game(121,'warrior',undefined,{...(roster.length>1?{coop:roster}:{}),expedition:{id:'buildcontract121',bonus:roster.map(emptyBonus),...(contract?{contract}:{}),tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,...(roster.length>1?{party:1,bond:1,groupCurve:1}:{})}});
const fixture=(g:Game,p=0)=>{g.view(p);g.gold=1e6;g.w.x[g.heroId]=6;g.w.y[g.heroId]=0;g.nextWaveIn=1e8;g.refreshGrid();};
const cmd=(g:Game,c:Command)=>{g.push(c);g.step();};
it('architect counts actual distinct paid construction and upgrades; destroyed towers preserve construction credit',()=>{
 const g=make('fortifier',['warrior','mage']),plain=make(undefined,['warrior','mage']);
 for(const x of [g,plain]){fixture(x,0);fixture(x,1);cmd(x,{t:'tower',kind:'ice',plaza:true,p:0});cmd(x,{t:'tower',kind:'ice',plaza:true,p:1});cmd(x,{t:'towerUp',plaza:true,p:0});cmd(x,{t:'towerUp',plaza:true,p:1});}
 expect(g.stateHash()).toBe(plain.stateHash());
 expect(g.expeditionContract()?.build).toMatchObject({towerKinds:1,towerLevel:2});
 expect(g.expeditionContract()?.met).toBe(false);
 for(const x of [g,plain])cmd(x,{t:'tower',kind:'fire',plaza:true,p:1});
 expect(g.expeditionContract()?.met).toBe(true);expect(g.expeditionContract()?.completed).toBe(false);expect(g.stateHash()).toBe(plain.stateHash());
 const fire=g.towerIds.find(id=>g.towerKind.get(id)==='fire')!;g.damage(fire,1e9,-1);
 expect(g.expeditionContract()?.met).toBe(true);
 cmd(g,{t:'tower',kind:'poison',plaza:true,p:0});g.wave=10;g.state='won';
 expect(g.expeditionContract()?.completed).toBe(true);
});
it('arsenal is actual active equipment; each group member qualifies independently; consumables and backpack are not counted',()=>{
 const g=make('arsenal',['warrior','mage']);
 for(let p=0;p<2;p++){fixture(g,p);g.push({t:'autoGear',config:{style:'balanced',reserve:1},p});}
 g.run(2000);
 const facts=g.expeditionContract()!;
 expect(facts.build?.equipment).toEqual([{items:9,reforged:expect.any(Number)},{items:9,reforged:expect.any(Number)}]);
 expect(facts.build!.equipment.every(x=>x.reforged>=2)).toBe(true);expect(facts.met).toBe(true);
 g.view(1);const family=g.hero.items.find(id=>reforgeRank(g.c.items,g.hero.reforges,id)>0)!;
 // Exchanging a real active item for a consumable must not pass even if its old reforge persists.
 g.hero.backpack.push(g.hero.items.pop()!);g.hero.items.push('potion_health');
 expect(g.expeditionContract()?.build?.equipment[1].items).toBe(8);expect(g.expeditionContract()?.met).toBe(false);
 g.hero.items.pop();g.hero.items.push(g.hero.backpack.pop()!);
 g.hero.reforges={[reforgeFamily(g.c.items,family)]:1};
 expect(g.expeditionContract()?.build?.equipment[1].reforged).toBe(1);expect(g.expeditionContract()?.met).toBe(false);
 g.view(0);expect(g.expeditionContract()?.met).toBe(true);
});
it('both objectives require true completed end-state & valid facts, persist tiers once, merge backups, never grant permanent XP',()=>{
 const base={cleared:10,won:true,lost:false,deaths:0,camps:0,bastionHealth:.9,build:{towerKinds:2,towerLevel:2,player:0,equipment:[{items:9,reforged:2}]}};
 for(const id of ['fortifier','arsenal'] as const){
  expect(readExpedition({id:'buildcontract121',bonus:[emptyBonus()],contract:id},1)?.contract).toBe(id);
  expect(evaluateContract(id,2,{...base,won:false}).completed).toBe(false);
  expect(evaluateContract(id,2,{...base,build:undefined}).completed).toBe(false);
  expect(evaluateContract(id,2,{...base,build:{...base.build,equipment:[]}}).completed).toBe(false);
 }
 let p=emptyExpedition();
 for(const id of ['fortifier','arsenal'] as const){const r=evaluateContract(id,2,base),a=awardContract(p,'warrior',r);expect(a.gain).toBe(2);p=a.profile;expect(awardContract(p,'warrior',r).gain).toBe(0);}
 const parsed=parseExpedition(JSON.stringify(p))!;p=mergeExpedition(p,parsed);expect(heroBuild(p,'warrior').medals).toEqual({fortifier:2,arsenal:2});expect(heroBuild(p,'warrior').xp).toBe(0);
});
