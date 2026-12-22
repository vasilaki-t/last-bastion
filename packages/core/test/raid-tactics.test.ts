import {afterEach,describe,expect,it} from 'vitest';
import {Game,KIND,FLAG,BROOD_WINDUP,RAID_OPENING_DAMAGE,readExpedition} from '../src';
import {persist,track,resume,clearSave,store} from '../../debug-view/src/save';
const empty={str:0,agi:0,int:0};
const heroes=['warrior','mage','vera','archer'];
const setup=(type:string,players=1,tactics=true)=>{
 const hs=heroes.slice(0,players);
 const exp={id:'raidtactics1',bonus:hs.map(()=>empty),...(tactics?{tactics:1 as const}:{})};
 const g=new Game(71,hs[0],undefined,{expedition:exp,...(players>1?{coop:hs}:{})});
 const w=g.w,ids=g.heroIds();g.nextWaveIn=1e8;g.wave=10;
 for(const [p,h] of ids.entries()){w.x[h]=20+p*.9;w.y[h]=22;w.dmg[h]=0;w.range[h]=0;w.hp[h]=w.maxHp[h]=1e6;}
 const b=g.spawnEnemyAt(type,24,22);w.speed[b]=0;w.dmg[b]=60;w.hp[b]=w.maxHp[b]=1e5;
 w.hp[g.bastionId]=w.maxHp[g.bastionId]=1e6;g.refreshGrid();
 return {g,w,ids,b,exp};
};
const until=(g:Game,check:()=>boolean,max=800)=>{for(let n=0;n<max&&!check();n++)g.step();expect(check()).toBe(true);};
const mark=(g:Game,b:number)=>g.raidBossStatus(b)?.warnings[0];
function place(g:Game,h:number,x:number,y:number){
 const back=g.cur;g.view(g.ownerOf(h));const w=g.w;w.x[h]=x;w.y[h]=y;
 // Relocating the fixture must discard the old standing anchor, just like a completed dodge.
 const state=g as unknown as {anchor:unknown;heroMoveTo:unknown;focus:number};
 state.anchor=null;state.heroMoveTo=null;state.focus=-1;w.setTarget(h,-1);g.view(back);
}

afterEach(()=>clearSave(true));
describe('revisioned expedition boss combat',()=>{
 it('leaves old run metadata and legacy warnings unchanged; new metadata round-trips',()=>{
   expect(readExpedition({id:'raidtactics1',bonus:[empty]},1)?.tactics).toBeUndefined();
   expect(readExpedition({id:'raidtactics1',bonus:[empty],tactics:1},1)?.tactics).toBe(1);
   const {g,b}=setup('guardian',1,false);expect(g.raidBossStatus(b)).toBeNull();expect(g.raidTactics).toBe(false);
 });
 for(const type of ['guardian','frost_titan','rift_lord','void_herald','siege_breaker','bog_matron','storm_regent'])it(type+' has a fixed warning, full party dodge opens a real counterattack',()=>{
   const {g,w,ids,b}=setup(type,2);until(g,()=>!!mark(g,b));
   const m=mark(g,b)!;expect(m.seconds).toBeGreaterThan(1);
   expect(g.telegraphs().some(x=>x.x===m.x&&x.y===m.y&&x.r===m.r)).toBe(true);
   // Two actual defenders move outside of the warning, not the boss's new location.
   const old={x:m.x,y:m.y};
   for(const [i,h] of ids.entries())place(g,h,old.x-m.r-4-i,old.y-4-i);
   g.refreshGrid();g.step();expect(mark(g,b)?.x).toBe(old.x);expect(mark(g,b)?.y).toBe(old.y);
   until(g,()=>!mark(g,b),120);expect(g.raidBossStatus(b)!.opening).toBeGreaterThan(2);
   expect(g.events.some(e=>e.t==='raidOpening'&&e.id===b)).toBe(true);
   const before=w.hp[b],raw=500;g.view(1);const dealt=g.damage(b,raw,ids[1]);expect(dealt).toBeGreaterThan(0);expect(before-w.hp[b]).toBeCloseTo(dealt);
   const damaged=g.raidBossStatus(b)!.opening;expect(damaged).toBeGreaterThan(0);
   g.run(Math.ceil(3/g.dt));g.view(1);const normal=g.damage(b,raw,ids[1]);
   // Armor can change over time on siege, but opening never remains active past its duration.
   expect(g.raidBossStatus(b)!.opening).toBe(0);if(type==='guardian')expect(dealt/normal).toBeCloseTo(RAID_OPENING_DAMAGE,2);
 });
 it('stomp hits every defender inside the red area, not a teammate outside; no opening if any hero was hit',()=>{
   const {g,w,ids,b}=setup('guardian',4);until(g,()=>!!mark(g,b));const m=mark(g,b)!;const health=ids.map(h=>w.hp[h]);
   place(g,ids[0],m.x-m.r-5,m.y-4);place(g,ids[1],m.x-2,m.y-2);place(g,ids[2],m.x+2,m.y+2);place(g,ids[3],m.x+m.r+5,m.y+4);
   g.refreshGrid();until(g,()=>!mark(g,b),120);
   expect(w.stun[ids[1]]).toBeGreaterThan(0);expect(w.stun[ids[2]]).toBeGreaterThan(0);
   expect(w.stun[ids[0]]).toBe(0);expect(w.stun[ids[3]]).toBe(0);
   expect(w.hp[ids[1]]).toBeLessThan(health[1]);expect(w.hp[ids[2]]).toBeLessThan(health[2]);expect(g.raidBossStatus(b)!.opening).toBe(0);
 });
 it('an actual dodge clears a fixed stomp zone and does not auto-run back into it',()=>{
  const {g,w,ids,b}=setup('guardian');
  place(g,ids[0],w.x[b]-4,w.y[b]);g.refreshGrid();
  until(g,()=>!!mark(g,b));const m=mark(g,b)!;
  g.push({t:'move',dx:-1,dy:0});g.push({t:'dodge'});g.step();g.push({t:'move',dx:0,dy:0});
  until(g,()=>!mark(g,b),120);
  expect(Math.hypot(w.x[ids[0]]-m.x,w.y[ids[0]]-m.y)).toBeGreaterThan(m.r+w.r[ids[0]]);
  expect(w.stun[ids[0]]).toBe(0);expect(g.raidBossStatus(b)!.opening).toBeGreaterThan(0);
 });
 it('periodic brood is visible, interruptible and capped; interruption gives the whole team a short opening',()=>{
   const {g,w,ids,b}=setup('swarm_queen',3);until(g,()=>!!g.bossBroodStatus(b)?.seconds);
   expect(g.broodChannels()).toHaveLength(1);expect(g.bossBroodStatus(b)!.seconds).toBeGreaterThan(BROOD_WINDUP-.1);
   g.view(2);g.damage(b,g.bossBroodStatus(b)!.needed*3,ids[2]);expect(g.bossBroodStatus(b)!.seconds).toBe(0);
   expect(g.raidBossStatus(b)!.opening).toBeGreaterThan(0);
   until(g,()=>g.bossBroodStatus(b)!.alive>0);
   expect(g.bossBroodStatus(b)!.alive).toBeLessThanOrEqual(g.bossBroodStatus(b)!.cap);
   for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy&&i!==b){w.speed[i]=0;w.hp[i]=w.maxHp[i]=1e9;w.dmg[i]=0;}
   g.run(700);expect(g.bossBroodStatus(b)!.alive).toBeLessThanOrEqual(g.bossBroodStatus(b)!.cap);
 });
 it('siege shield faces its target; hero at the rear ignores shield armor',()=>{
   const {g,w,ids,b}=setup('siege_breaker',2);until(g,()=>!!g.raidBossStatus(b)?.shield);
   const s=g.raidBossStatus(b)!.shield!,h=ids[0];
   w.x[h]=s.x+s.dx*4;w.y[h]=s.y+s.dy*4;g.view(0);const front=g.damage(b,500,h);
   w.x[h]=s.x-s.dx*4;w.y[h]=s.y-s.dy*4;const rear=g.damage(b,500,h);
   expect(rear).toBeGreaterThan(front);expect(g.raidPanels()).toHaveLength(1);
 });
 it('same seed/commands yield the same tactical state hash on 2, 3 and 4 players',()=>{
   for(const players of [2,3,4]){
     const a=setup('frost_titan',players),b=setup('frost_titan',players);
     for(let n=0;n<320;n++){
       if(n===160)for(const v of [a,b])for(const h of v.ids){v.w.x[h]=8;v.w.y[h]=8;v.g.refreshGrid();}
       a.g.step();b.g.step();if(n%10===0)expect(a.g.stateHash()).toBe(b.g.stateHash());
     }
   }
 });
 it('new expedition save retains revision and deterministic replay, historical save stays legacy',async()=>{
   for(const tactics of [false,true]){
     const expedition={id:'raidtactics1',bonus:[empty],...(tactics?{tactics:1 as const}:{})};
     const meta={seed:23,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition};
     const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(140);persist(true);
     const raw=JSON.parse(store().getItem('lb_expedition_run_v1')!);
     expect(raw.expedition.tactics).toBe(tactics?1:undefined);
     const r=await resume(()=>{},true);expect(r?.raidTactics).toBe(tactics);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
   }
 });
});
