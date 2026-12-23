import {expect,it} from 'vitest';
import {Game,INTERCEPTOR_REQUIRED,evaluateContract,readContractMedals,readExpedition} from '../src';
import {emptyBonus} from '../src/expedition';
import {contractNext} from '../../debug-view/src/contractGuide';
const run={id:'intercept123',bonus:[emptyBonus()],contract:'interceptor' as const,route:'meadow' as const};
const make=()=>new Game(41,'warrior',undefined,{difficulty:'normal',expedition:run});
function threat(g:Game,wave:number,type='healer'){
 const x=g as any;g.wave=wave;x.spawnEnemy({at:0,type:g.enemyTypes.indexOf(type),gate:0,elite:false,contractWave:wave});return x.lastSpawned as number;
}
function select(g:Game,id:number){g.push({t:'attack',target:id});g.step();expect(g.focusedEnemy()).toBe(id);}
it('credits only selected real wave targets with effective contribution and only once per wave',()=>{
 const g=make(),h=g.heroId;
 const incidental=threat(g,6);g.damage(incidental,1e8,h);
 expect(g.expeditionContract()?.interceptor?.waves).toEqual([]);
 const neutral=g.spawnEnemyAt('healer',12,12);g.damage(neutral,1e8,h);
 expect(g.expeditionContract()?.interceptor?.waves).toEqual([]);
 const first=threat(g,6);expect(g.interceptorTargets()[0].id).toBe(first);select(g,first);
 g.damage(first,g.w.maxHp[first]*.02,h);
 g.damage(first,1e8,g.bastionId);
 expect(g.expeditionContract()?.interceptor?.waves).toEqual([]);
 const credited=threat(g,6);select(g,credited);g.damage(credited,1e8,h);
 expect(g.expeditionContract()?.interceptor?.waves).toEqual([6]);
 const duplicate=threat(g,6);select(g,duplicate);g.damage(duplicate,1e8,h);
 expect(g.expeditionContract()?.interceptor?.waves).toEqual([6]);
 const second=threat(g,7);select(g,second);g.damage(second,1e8,h);
 expect(g.expeditionContract()?.interceptor?.waves).toEqual([6,7]);
 expect(g.expeditionContract()?.met).toBe(true);
 expect(g.expeditionContract()?.completed).toBe(false);
});
it('requires victory and unique real waves, supports save and medal validation',()=>{
 const f={cleared:10,won:true,lost:false,deaths:2,camps:0,bastionHealth:.4};
 expect(evaluateContract('interceptor',2,{...f,interceptor:{waves:[6,6]}}).completed).toBe(false);
 expect(evaluateContract('interceptor',2,{...f,interceptor:{waves:[6,7]}}).completed).toBe(true);
 expect(evaluateContract('interceptor',2,{...f,won:false,interceptor:{waves:[6,7]}}).completed).toBe(false);
 expect(INTERCEPTOR_REQUIRED).toBe(2);
 expect(contractNext(evaluateContract('interceptor',2,{...f,won:false,interceptor:{waves:[]}}))).toBe('intercept');
 expect(readContractMedals({interceptor:2}).interceptor).toBe(2);
 expect(readExpedition(run,1)?.contract).toBe('interceptor');
});

it('guarantees a real priority enemy on two distinct waves in every region without adding enemies',()=>{
 for(const route of ['meadow','winter','ash','swamp','desert','sunken'] as const)for(const seed of [5,42,3271]){
  const g=new Game(seed,'warrior',undefined,{expedition:{...run,route}}),plain=new Game(seed,'warrior',undefined,{expedition:{...run,contract:undefined,route}});
  for(const wave of [6,9]){
   g.wave=plain.wave=wave-1;
   const a=g as any,b=plain as any;a.queue.length=b.queue.length=0;a.startWave();b.startWave();
   expect(a.queue.length).toBe(b.queue.length);
   expect(a.queue.some((s:any)=>{const d=g.c.enemies[g.enemyTypes[s.type]];return s.contractWave===wave&&(d.siege||d.abilities?.some(x=>x.type==='heal_allies'));})).toBe(true);
  }
 }
});
it('credits an ally selecting a threat even when the simulation is viewing the other hero',()=>{
 const g=new Game(42,'warrior',undefined,{coop:['warrior','archer'],expedition:{...run,bonus:[emptyBonus(),emptyBonus()]}});
 const target=threat(g,6),ally=g.heroIds()[1];
 g.push({t:'attack',target,p:1});g.step();g.view(1);expect(g.focusedEnemy()).toBe(target);
 g.view(0);g.damage(target,1e8,ally);
 expect(g.expeditionContract()?.interceptor?.waves).toEqual([6]);
 const hash=g.stateHash();g.view(1);expect(g.stateHash()).toBe(hash);
});
