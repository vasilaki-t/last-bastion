import { afterEach,describe,expect,it } from 'vitest';
import { BROOD_BREAK_SHARE,BROOD_ENGAGE,BROOD_WINDUP,FLAG,Game,KIND } from '../src';
import {clearSave,persist,resume,store,track} from '../../debug-view/src/save';
function setup(opts:ConstructorParameters<typeof Game>[3]={},type='swarm_queen'){
 const g=new Game(821,'warrior',undefined,opts),w=g.w,h=g.heroId;
 g.nextWaveIn=1e9;g.wave=15;
 w.x[h]=30;w.y[h]=20;w.range[h]=0;w.dmg[h]=0;w.hp[h]=w.maxHp[h]=1e9;w.hp[g.bastionId]=w.maxHp[g.bastionId]=1e9;
 const b=g.spawnEnemyAt(type,42,20);w.speed[b]=0;w.dmg[b]=0;w.hp[b]=w.maxHp[b]=100000;
 g.refreshGrid();
 return {g,w,h,b};
}
const children=(g:Game,type='hound')=>Array.from({length:g.w.n},(_,i)=>i).filter(i=>g.w.alive[i]&&g.w.kind[i]===KIND.enemy&&!(g.w.flags[i]&FLAG.neutral)&&g.enemyTypes[g.w.type[i]]===type);
const until=(g:Game,check:()=>boolean,max=1600)=>{for(let i=0;i<max&&!check();i++){g.step();}expect(check()).toBe(true);};
afterEach(()=>clearSave());
describe('campaign brood boss: counterable and bounded summons',()=>{
 it('cannot summon across the map; summons only after a visible windup near a defender',()=>{
   const {g,w,h,b}=setup();w.x[h]=-40;w.y[h]=-40;g.refreshGrid();g.run(500);
   expect(g.bossBroodStatus(b)).toMatchObject({alive:0,cap:6,seconds:0});expect(children(g)).toHaveLength(0);
   w.x[h]=w.x[b]-BROOD_ENGAGE/2;w.y[h]=w.y[b];g.refreshGrid();until(g,()=>!!g.bossBroodStatus(b)?.seconds);
   expect(g.broodChannels()).toHaveLength(1);expect(children(g)).toHaveLength(0);
   expect(g.bossBroodStatus(b)!.seconds).toBeGreaterThan(BROOD_WINDUP-.1);
   until(g,()=>children(g).length===6);expect(g.bossBroodStatus(b)).toMatchObject({alive:6,cap:6,seconds:0});
 });
 it('retains the queen’s poison spit during the new encounter',()=>{
   const {g,w,h,b}=setup();w.x[h]=w.x[b]-7;w.y[h]=w.y[b];g.refreshGrid();
   until(g,()=>w.slowT[h]>0&&w.slow[h]>=.4);
 });
 it('can be interrupted by actual damage from any hero, or by a stun; countdown and cooldown reset',()=>{
   const {g,w,h,b}=setup();
   until(g,()=>!!g.bossBroodStatus(b)?.seconds);
   const need=g.bossBroodStatus(b)!.needed;expect(need).toBe(Math.ceil(w.maxHp[b]*BROOD_BREAK_SHARE));
   g.damage(b,need*3,h);expect(g.bossBroodStatus(b)?.seconds).toBe(0);
   expect(g.events.some(e=>e.t==='broodInterrupted')).toBe(true);expect(children(g)).toHaveLength(0);
   g.run(Math.ceil(BROOD_WINDUP/g.dt)+3);expect(children(g)).toHaveLength(0);
   until(g,()=>!!g.bossBroodStatus(b)?.seconds);
   w.stun[b]=1;g.step();expect(g.bossBroodStatus(b)?.seconds).toBe(0);expect(children(g)).toHaveLength(0);
 });
 it('bounds live reinforcements, rewards only two groups, then produces no gold or experience or score',()=>{
   const {g,w,h,b}=setup();
   until(g,()=>children(g).length===6);
   expect(children(g).every(id=>w.gold[id]>0&&w.xp[id]>0)).toBe(true);
   // Prevent death while the boss waits; 30 seconds is multiple summon cooldowns.
   for(const id of children(g)){w.speed[id]=0;w.dmg[id]=0;w.hp[id]=w.maxHp[id]=1e8;}
   g.run(Math.ceil(30/g.dt));expect(children(g)).toHaveLength(6);
   for(const id of children(g))g.damage(id,1e12,h);
   until(g,()=>children(g).length===6);
   expect(children(g).every(id=>w.gold[id]>0&&w.xp[id]>0)).toBe(true);
   for(const id of children(g))g.damage(id,1e12,h);
   until(g,()=>children(g).length===6);
   expect(children(g).every(id=>w.gold[id]===0&&w.xp[id]===0&&!!(w.flags[id]&FLAG.broodNoReward))).toBe(true);
   const gold=g.gold,kills=g.kills,level=g.hero.level,xp=g.hero.xp;
   for(const id of children(g))g.damage(id,1e12,h);
   expect(g.gold).toBe(gold);expect(g.kills).toBe(kills);expect(g.hero.level).toBe(level);expect(g.hero.xp).toBe(xp);
 });
 it('applies to the other periodic brood boss without changing one-shot summons, short story or expedition',()=>{
   const {g,b}=setup({},'bog_matron');until(g,()=>!!g.bossBroodStatus(b)?.seconds);expect(g.bossBroodStatus(b)?.cap).toBe(4);
   for(const opts of [{waves:5},{endless:true},{expedition:{id:'broodtesting',bonus:[{str:0,agi:0,int:0}]}},{legacyBalance:true}]){
     const f=setup(opts);expect(f.g.bossBroodStatus(f.b)).toBeNull();
   }
   const other=setup({},'rift_lord');expect(other.g.bossBroodStatus(other.b)).toBeNull();
 });
 it('keeps phase and interruption identical for multiple heroes in the same match',()=>{
   const a=setup({coop:['warrior','mage']}),b=setup({coop:['warrior','mage']});
   for(const v of [a,b]){
     const {g,w,b:boss}=v;g.view(1);w.x[g.heroId]=w.x[boss]-11;w.y[g.heroId]=w.y[boss];w.hp[g.heroId]=w.maxHp[g.heroId]=1e9;w.dmg[g.heroId]=0;g.view(0);g.refreshGrid();
     until(g,()=>!!g.bossBroodStatus(boss)?.seconds);
   }
   expect(a.g.stateHash()).toBe(b.g.stateHash());
   for(const {g,b:boss} of [a,b]){g.view(1);g.damage(boss,g.bossBroodStatus(boss)!.needed*3,g.heroId);g.run(20);}
   expect(a.g.bossBroodStatus(a.b)?.seconds).toBe(0);expect(a.g.stateHash()).toBe(b.g.stateHash());
 });
 it('replays old logs under their old rule through the recorded tick; new logs store the compatibility marker',async()=>{
   const meta={seed:55,hero:'mage',difficulty:'normal',endless:false,waves:20};
   const old=new Game(meta.seed,meta.hero,undefined,meta);old.campaignBroodThroughTick=999999;track(old,meta);
   old.push({t:'callWave'});old.run(140);persist(true);
   const key='lb_run_v1',d=JSON.parse(store().getItem(key)!);delete d.campaignBroodThroughTick;store().setItem(key,JSON.stringify(d));
   const restored=await resume(()=>{});expect(restored?.stateHash()).toBe(old.stateHash());expect(restored?.campaignBroodThroughTick).toBe(140);
   restored!.run(10);expect(restored?.campaignBroodBalanced).toBe(true);persist(true);
   expect(JSON.parse(store().getItem(key)!).campaignBroodThroughTick).toBe(140);expect((await resume(()=>{}))?.stateHash()).toBe(restored?.stateHash());
 });
});
