import {recordTrialWin,parseAdventureLedger,FL_ADVENTURE_LEDGER_KEY} from '../src/forgottenAdventureLedger';
import {expect,it,describe} from 'vitest';
import {readFileSync} from 'node:fs';
import {createCrystalTacticalDefense,crystalDefenseAvailable,type CrystalDefenseAction} from '../src/forgottenCrystalTacticalDefense';
import {flReadCrystalMines,flCreateCrystalMines,flCmMove,flCmPath,flCmStartRaid,flCmStep,flCmGrid,type FlCmHero,type FlCrystalMinesCombatSnapshot} from '../src/forgottenCrystalMinesCombat';
import {cmContractAccept,cmContractBoard} from '../src/forgottenCrystalMinesContracts';
import {flGridPath,flGridDistance as dist} from '../src/forgottenRegionalCombat';
import {CRYSTAL_MINES_MAP as map} from '../src/forgottenCrystalMinesMap';
const fixtures=JSON.parse(readFileSync(new URL('fixtures/crystal-defense-natural.json',import.meta.url),'utf8')) as {local:FlCrystalMinesCombatSnapshot;hero:FlCmHero}[];
const keeper={x:21,y:17};
function source(i:number){
 const a=structuredClone(fixtures[i]);a.local=flReadCrystalMines(a.local)!;
 for(const p of flCmPath(a.local,keeper,1))expect(flCmMove(a.local,p)).toBe(true);
 expect(dist(a.local.hero,keeper)).toBeLessThanOrEqual(1);
 return a;
}
describe('private tactical Crystal relay defense',()=>{
 it('requires canonical completed mine, no active raid and actual Keeper proximity',()=>{
  const a=source(0);expect(crystalDefenseAvailable(a.local)).toBe(true);
  expect(crystalDefenseAvailable(flCreateCrystalMines())).toBe(false);
  const bad=structuredClone(a.local);bad.kills.stoneTitan=0;expect(crystalDefenseAvailable(bad)).toBe(false);
  const far=structuredClone(a.local);far.hero={...map.home};expect(crystalDefenseAvailable(far)).toBe(false);
  const raid=structuredClone(a.local);raid.hero={...map.home};expect(flCmStartRaid(raid)).toBe(true);expect(crystalDefenseAvailable(raid)).toBe(false);
 });
 it.each([0,1,2])('actual natural %i build: idle loses and active routing defends both with no mutation',i=>{
  const a=source(i);if(!a.local.contracts.active){const c=cmContractBoard(a.local,a.local.contracts)[0];if(c)expect(cmContractAccept(a.local,a.local.contracts,c.id)).toBe(true);}
  const before=JSON.stringify(a);let raw='{"v":2,"stealth":{"east":156},"caravan":{"ore:return":true}}',writes=0,calls=0;const originalRaw=raw,store={getItem:(k:string)=>k===FL_ADVENTURE_LEDGER_KEY?raw:null,setItem:(k:string,v:string)=>{expect(k).toBe(FL_ADVENTURE_LEDGER_KEY);raw=v;writes++;}},win=()=>{calls++;recordTrialWin(store,'crystal-defense',true);};const idle=createCrystalTacticalDefense(a.local,a.hero,win)!;
  let s=idle.snapshot();expect(s.objectives.map(o=>o.p)).toEqual([{x:24,y:17},{x:34,y:18}]);expect(s.walkable).toHaveLength(221);
  const real=flCmGrid(a.local);const grid={...real,walkable:(p:{x:number;y:number})=>s.walkable.some(q=>dist(p,q)===0)&&real.walkable(p)};
  expect(s.walkable.every(p=>real.walkable(p))).toBe(true);
  expect(s.walkable.every(p=>dist(p,map.home)===0||flGridPath(grid,map.home,p).length>0)).toBe(true);
  const corrupt=idle.snapshot();corrupt.objectives[0].hp=0;corrupt.hero.x=100;expect(idle.snapshot()).toEqual(s);
  while(s.status==='playing')s=idle.step();expect(s.status).toBe('lost');expect(s.objectives.find(o=>o.id==='relay')!.hp).toBe(0);
  expect(idle.step({kind:'potion'})).toEqual(s);expect(JSON.stringify(a)).toBe(before);
  const campRelay=createCrystalTacticalDefense(a.local,a.hero)!;s=campRelay.step({kind:'route',target:'relay'});while(s.status==='playing')s=campRelay.step();
  expect(s.status).toBe('lost');expect(s.objectives.find(o=>o.id==='bastion')!.hp).toBe(0);expect(s.objectives.find(o=>o.id==='relay')!.hp).toBeGreaterThan(0);expect(JSON.stringify(a)).toBe(before);
  expect(calls).toBe(0);expect(raw).toBe(originalRaw);const run=createCrystalTacticalDefense(a.local,a.hero,win)!;s=run.snapshot();
  const ids=new Set<string>(),phases=new Set<number>(),targets=new Set<string>();
  let commands=0;
  while(s.status==='playing'){
   phases.add(s.phase);for(const m of s.mobs){ids.add(m.id);targets.add(m.target);expect(grid.walkable(m.p)).toBe(true);}
   for(const m of s.incoming){ids.add(m.id);targets.add(m.target);const goal=s.objectives.find(o=>o.id===m.target)!;expect(grid.walkable(m.p)).toBe(true);expect(flGridPath(grid,m.p,goal.p,1).length).toBeGreaterThan(0);}
   let act:CrystalDefenseAction|undefined;
   if(s.hp<s.maxHp*.5&&s.pots)act={kind:'potion'};
   else if(s.abilityUnlocked&&!s.abilityCd&&s.mobs.some(m=>dist(m.p,s.hero)<=3))act={kind:'ability'};
   else if(s.mobs.length){const m=s.mobs.slice().sort((a,b)=>{const score=(m:typeof a)=>dist(m.p,s.objectives.find(o=>o.id===m.target)!.p)*2+dist(m.p,s.hero)*.5;return score(a)-score(b);})[0];if(s.focus!==m.id)act={kind:'focus',id:m.id};}
   else if(s.incoming.length){const m=s.incoming.slice().sort((a,b)=>a.inTicks-b.inTicks)[0];if(dist(s.hero,m.p)>2&&!s.route.length)act={kind:'tile',p:m.p};}
   if(act)commands++;
   const p=s.hero;s=run.step(act);expect(grid.walkable(s.hero)).toBe(true);expect(dist(p,s.hero)).toBeLessThanOrEqual(1);
   let prev=s.hero;for(const q of s.route){expect(grid.walkable(q)).toBe(true);expect(dist(prev,q)).toBe(1);prev=q;}
  }
  expect(s.status).toBe('won');expect(s.objectives.every(o=>o.hp>0)).toBe(true);expect(s.hp).toBeGreaterThan(0);
  expect(ids.size).toBe(13);expect(phases.size).toBe(3);expect(targets.size).toBe(2);expect(commands).toBeGreaterThan(10);
  expect(run.step({kind:'hold'})).toEqual(s);expect(calls).toBe(1);expect(writes).toBe(1);expect(JSON.parse(raw)).toEqual({v:3,stealth:{east:156},caravan:{'ore:return':true},trials:{'crystal-defense':true}});expect(parseAdventureLedger(raw).ok).toBe(true);expect(JSON.stringify(a)).toBe(before);
 });
 it('normal patrol is byte-identical after private training and abandonment',()=>{
  const a=source(2),b=structuredClone(a),run=createCrystalTacticalDefense(a.local,a.hero)!;
  for(let i=0;i<50;i++)run.step(); // abandon; no claim or commit available.
  expect(a).toEqual(b);
  for(const x of [a,b]){for(const p of flCmPath(x.local,map.home))expect(flCmMove(x.local,p)).toBe(true);expect(flCmStartRaid(x.local)).toBe(true);}
  for(let i=0;i<150;i++){flCmStep(a.local,a.hero,undefined,true);flCmStep(b.local,b.hero,undefined,true);expect(JSON.stringify(a)).toBe(JSON.stringify(b));}
 });
});
