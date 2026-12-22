import {afterEach,expect,it} from 'vitest';
import {Game,readExpedition} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const empty={str:0,agi:0,int:0};
const old={id:'aimrevision1',bonus:[empty],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const};
const next={...old,aim:1 as const};
function fixture(hero:string,revised=true){
 const g=new Game(47,hero,undefined,{expedition:revised?next:old}),w=g.w,h=g.heroId;
 w.x[h]=20;w.y[h]=20;w.dmg[h]=0;w.speed[h]=0;g.nextWaveIn=1e8;g.refreshGrid();return g;
}
function enemy(g:Game,type:string,x:number,y:number){const i=g.spawnEnemyAt(type,x,y);const w=g.w;w.maxHp[i]=w.hp[i]=1e5;w.speed[i]=w.dmg[i]=0;g.refreshGrid();return i;}
function cast(g:Game,k:'Q'|'W'|'E'|'R',xy?:[number,number]){
 g.hero.skills[k]=1;g.mana=g.maxMana();g.push({t:'cast',key:k,...(xy?{x:xy[0],y:xy[1]}:{})});g.step();
 expect(g.events.some(e=>e.t==='cast'&&e.key===k)).toBe(true);
}
afterEach(()=>clearSave(true));
it('quick warrior charge follows the selected active enemy rather than the nearer distraction and stops at melee range',()=>{
 for(const revised of [true,false]){
  const g=fixture('warrior',revised),w=g.w,h=g.heroId;
  const add=enemy(g,'plate',20,23),boss=enemy(g,'void_herald',25,20);
  g.push({t:'attack',target:boss});g.step();expect(g.focusedEnemy()).toBe(boss);
  cast(g,'E');g.run(7);
  if(revised){expect(w.hp[boss]).toBeLessThan(1e5);expect(w.gap(h,boss)).toBeLessThan(w.range[h]+.25);expect(w.x[h]).toBeGreaterThan(21);expect(w.hp[add]).toBe(1e5);}
  else{expect(w.hp[add]).toBeLessThan(1e5);expect(w.hp[boss]).toBe(1e5);}
 }
});
it('an explicitly aimed dash keeps its full distance and direction even if another target is selected',()=>{
 const g=fixture('warrior');const w=g.w,h=g.heroId;
 const target=enemy(g,'plate',20,24);g.push({t:'attack',target});g.step();
 cast(g,'E',[35,20]);g.run(7);expect(w.x[h]).toBeCloseTo(27,1);expect(w.y[h]).toBeCloseTo(20,1);expect(w.hp[target]).toBe(1e5);
});
it('berserk leap shows its true landing marker and deals damage there rather than at takeoff',()=>{
 for(const revised of [true,false]){
  const g=fixture('berserk',revised),w=g.w,h=g.heroId;
  const start=enemy(g,'plate',20,23),landing=enemy(g,'plate',28,22);
  cast(g,'E',[35,20]);const marker=g.debugShapes().delayed[0];
  expect(marker.x).toBeCloseTo(revised?28:20,1);
  g.run(8);
  expect(w.x[h]).toBeCloseTo(28,0);
  if(revised){expect(w.hp[landing]).toBeLessThan(1e5);expect(w.slowT[landing]).toBeGreaterThan(0);expect(w.hp[start]).toBe(1e5);}
  else{expect(w.hp[start]).toBeLessThan(1e5);expect(w.hp[landing]).toBe(1e5);}
 }
});
it('Vera ultimate applies control near landing rather than just at takeoff',()=>{
 const g=fixture('vera'),w=g.w,h=g.heroId;
 const start=enemy(g,'plate',20,23),landing=enemy(g,'plate',31,22);
 // R level 1 mana cost fits at level one? grant via skill fixture if necessary.
 cast(g,'R',[35,20]);g.run(9);expect(w.x[h]).toBeCloseTo(31,0);
 expect(w.slowT[landing]).toBeGreaterThan(0);expect(w.slowT[start]).toBe(0);
});
it('quick mage and assassin escape goes away from threat and clears pursuit, explicit aiming is unchanged',()=>{
 for(const hero of ['assassin','mage'])for(const revised of [true,false]){
  const g=fixture(hero,revised),w=g.w,h=g.heroId,t=enemy(g,'plate',24,20);
  g.push({t:'attack',target:t});g.step();cast(g,'E');
  if(revised){expect(w.x[h]).toBeLessThan(15);expect(g.focusedEnemy()).toBe(-1);expect(g.escapeHoldSeconds).toBeGreaterThan(0);
   const x=w.x[h];w.speed[h]=7;g.run(10);expect(w.x[h]).toBeCloseTo(x,1);}
  else{expect(w.x[h]).toBeGreaterThan(25);expect(g.focusedEnemy()).toBe(t);}
 }
 const explicit=fixture('assassin');const t=enemy(explicit,'plate',24,20);explicit.push({t:'attack',target:t});explicit.step();cast(explicit,'E',[35,20]);
 expect(explicit.w.x[explicit.heroId]).toBeGreaterThan(25);expect(explicit.focusedEnemy()).toBe(t);expect(explicit.escapeHoldSeconds).toBe(0);
});
it('cluster casts prefer the selected active enemy; sleeping bosses are not auto-aim candidates',()=>{
 const g=fixture('niva'),w=g.w,h=g.heroId,sleep=enemy(g,'void_herald',18,20),active=enemy(g,'plate',25,20);
 g.waitingBosses.add(sleep);cast(g,'Q');let e=g.events.find(e=>e.t==='cast');
 expect(e?.t==='cast'&&e.x).toBeCloseTo(w.x[active],1);expect(w.hp[sleep]).toBe(1e5);expect(w.hp[active]).toBeLessThan(1e5);
 const near=enemy(g,'void_herald',20,24);g.cds.Q=0;g.events.length=0;g.push({t:'attack',target:active});g.step();cast(g,'Q');
 e=g.events.find(e=>e.t==='cast');expect(e?.t==='cast'&&e.x).toBeCloseTo(w.x[active],1);
 g.cds.Q=0;g.events.length=0;cast(g,'Q',[20,24]);e=g.events.find(e=>e.t==='cast');expect(e?.t==='cast'&&e.y).toBeCloseTo(w.y[near],1);
});
it('aim revision is opt-in, saves during a real leap replay exactly, old ranking retained',async()=>{
 expect(readExpedition({...old,gear:undefined,aim:1},1)?.aim).toBeUndefined();
 for(const expedition of [old,next]){
  const meta={seed:24,hero:'berserk',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);
  g.push({t:'learn',key:'E'});g.step();expect(g.hero.skills.E).toBe(1);
  g.push({t:'cast',key:'E',x:15,y:10});g.run(2);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.aim).toBe(expedition===next?1:undefined);expect(r?.stateHash()).toBe(g.stateHash());
  g.run(30);r!.run(30);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 }
 const prev:RunEntry={id:'old',hero:'vera',difficulty:'exp6-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const key=expeditionBalanceRankId('normal',true,true,true,true,true),rows=readHistory(JSON.stringify({version:1,runs:appendRun([prev],{...prev,id:'new',difficulty:key,at:2})}));
 expect(rows.length).toBe(2);expect(localRanking(rows,{difficulty:key,mode:'expedition',chapter:1})[0].id).toBe('new');
});

it('unselected dash retains crowd-sweep distance and unthreatened escape can be used for travel',()=>{
 const g=fixture('warrior'),w=g.w,h=g.heroId;enemy(g,'plate',23,20);
 cast(g,'E');g.run(7);expect(w.x[h]).toBeCloseTo(27,0);
 const m=fixture('mage');m.facing={x:1,y:0};cast(m,'E');expect(m.w.x[m.heroId]).toBeGreaterThan(25);expect(m.escapeHoldSeconds).toBe(0);
});
it('simultaneous leap and escape are independent for two players and their view cannot alter hash',()=>{
 const opts={coop:['berserk','assassin'],expedition:{...next,bonus:[empty,empty]}};
 const a=new Game(84,'berserk',undefined,opts),b=new Game(84,'berserk',undefined,opts);
 for(const g of [a,b]){
  g.nextWaveIn=1e6;
  for(let p=0;p<2;p++){g.view(p);g.w.x[g.heroId]=20;g.w.y[g.heroId]=20+p*12;g.w.speed[g.heroId]=0;g.hero.skills.E=1;g.mana=g.maxMana();}
  g.view(0);enemy(g,'plate',27,20);enemy(g,'plate',24,32);
  g.push({t:'cast',key:'E',x:32,y:20,p:0});g.push({t:'cast',key:'E',p:1});
 }
 for(let i=0;i<25;i++){a.view(i%2);b.view((i+1)%2);a.step();b.step();expect(a.stateHash()).toBe(b.stateHash());}
 a.view(0);expect(a.w.x[a.heroId]).toBeGreaterThan(27);expect(a.escapeHoldSeconds).toBe(0);
 a.view(1);expect(a.w.x[a.heroId]).toBeLessThan(15);
});
