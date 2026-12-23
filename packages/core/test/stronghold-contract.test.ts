import {expect,it} from 'vitest';
import {Game,emptyBonus,evaluateContract,type ExpeditionRun} from '../src';
import {awardContract,emptyExpedition,heroBuild} from '../../debug-view/src/expeditionProfile';
import {contractNext} from '../../debug-view/src/contractGuide';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
const e:ExpeditionRun={id:'stronghold01',bonus:[emptyBonus()],route:'meadow',contract:'stronghold',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1};
it('requires all three real upgrade types and four levels; repair is not credit',()=>{
 const g=new Game(47,'warrior',undefined,{expedition:e});g.gold=1e5;
 const buy=(upgrade:'hp'|'armor'|'dps'|'repair')=>{g.push({t:'bastion',upgrade,plaza:true});g.step();};
 buy('hp');buy('hp');buy('armor');expect(g.expeditionContract()?.met).toBe(false);expect(contractNext(g.expeditionContract()!)).toBe('stronghold');
 g.w.hp[g.bastionId]*=.8;buy('repair');expect(g.expeditionContract()?.stronghold).toEqual({hp:2,armor:1,dps:0});
 buy('dps');expect(g.expeditionContract()?.stronghold).toEqual({hp:2,armor:1,dps:1});expect(g.expeditionContract()?.met).toBe(true);expect(contractNext(g.expeditionContract()!)).toBe('win');expect(g.expeditionContract()?.completed).toBe(false);
});
it('rejects missing types, wins with all branches, and awards the regional mark once',()=>{
 const f={cleared:10,won:true,lost:false,deaths:0,camps:0,bastionHealth:.3,stronghold:{hp:1,armor:1,dps:2}};
 const r=evaluateContract('stronghold',2,f);expect(r.completed).toBe(true);
 expect(evaluateContract('stronghold',2,{...f,stronghold:{hp:1,armor:1,dps:1}}).completed).toBe(false);
 expect(evaluateContract('stronghold',2,{...f,stronghold:{hp:2,armor:2,dps:0}}).completed).toBe(false);
 const a=awardContract(emptyExpedition(),'warrior',r,'meadow');expect(a.gain).toBe(2);expect(heroBuild(a.profile,'warrior').regionalMedals?.meadow?.stronghold).toBe(2);expect(awardContract(a.profile,'warrior',r,'meadow').gain).toBe(0);
});
it('replays both ordinary and stronghold expedition saves',async()=>{
 for(const contract of [undefined,'stronghold'] as const){
  const expedition={...e,contract},meta={seed:19,hero:'warrior',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'bastion',upgrade:'hp',plaza:true});g.run(140);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.contract).toBe(contract);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expeditionContract()?.stronghold).toEqual(g.expeditionContract()?.stronghold);clearSave(true);
 }
});
