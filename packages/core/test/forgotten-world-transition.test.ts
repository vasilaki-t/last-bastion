import {expect,it} from 'vitest';
import {FL_HOME,FL_OBJECTS,flDistance,flInteract,flMove,flPath,flSpendSoul,flStartRaid,newForgottenLands,serializeForgottenLands,type FlPoint} from '../src/forgottenLands';
import {flContractBoard,flAcceptContract} from '../src/forgottenLandsContracts';
import {DEAD_FOREST_MAP,type DeadForestGate} from '../src/forgottenDeadForestMap';
import {flSerializeGreenWorldSave} from '../src/forgottenWorldSave';
import {flMigrateWorld,flPrepareWorldCandidate,flReadWorld,flRestoreWorldGreen,type FlDeadForestSaveAdapter,type FlWorldCandidate} from '../src/forgottenWorldTransition';

/** Minimal synthetic local fixture for the inactive save seam. Uses actual map coordinates
 * but is NOT a playable Dead Forest combat or quest adapter. No runtime readiness changed. */
type Local={hero:FlPoint;tick:number;quest:number;gates:DeadForestGate[];claimed:string[];landmarks:string[];contractIds:string[];raid:boolean};
const copy=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
const point=(v:unknown):v is FlPoint=>!!v&&typeof v==='object'&&Number.isInteger((v as FlPoint).x)&&Number.isInteger((v as FlPoint).y);
const unique=(x:unknown):x is string[]=>Array.isArray(x)&&x.every(v=>typeof v==='string')&&new Set(x).size===x.length;
const contains=(before:readonly string[],after:readonly string[])=>before.every(v=>after.includes(v));
const portal=DEAD_FOREST_MAP.objects.find(o=>o.id==='deadforest:portal')!.p;
function fixture(ready=true){
 let creations=0;
 const adapter:FlDeadForestSaveAdapter<Local>={
  ready,create:()=>{creations++;return {hero:{...DEAD_FOREST_MAP.home},tick:0,quest:0,gates:[],claimed:[],landmarks:[],contractIds:[],raid:false};},
  read:value=>{
   if(!value||typeof value!=='object'||Array.isArray(value))return null;const x=value as Local;
   if(Object.keys(x).sort().join(',')!=='claimed,contractIds,gates,hero,landmarks,quest,raid,tick'||!point(x.hero)||!unique(x.gates)||x.gates.some(g=>g!=='crypt'&&g!=='ent')||!DEAD_FOREST_MAP.walkable(x.hero,new Set(x.gates))||!Number.isInteger(x.tick)||x.tick<0||!Number.isInteger(x.quest)||x.quest<0||x.quest>2||typeof x.raid!=='boolean'||!unique(x.claimed)||x.claimed.some(id=>id!=='deadforest:camp')||!unique(x.landmarks)||x.landmarks.some(id=>!DEAD_FOREST_MAP.sites.some(s=>s.id===id))||!unique(x.contractIds)||x.contractIds.some(id=>id!=='deadforest:fixture-contract'))return null;
   return copy(x);
  },
  leaveStatus:x=>x.raid?'raid':flDistance(x.hero,DEAD_FOREST_MAP.home)<=1||flDistance(x.hero,portal)<=1?'ready':'bastion',
  preservesProgress:(a,b)=>b.tick>=a.tick&&b.quest>=a.quest&&contains(a.gates,b.gates)&&contains(a.claimed,b.claimed)&&contains(a.landmarks,b.landmarks)&&contains(a.contractIds,b.contractIds)
 };
 return {adapter,count:()=>creations};
}
function moveLocal(local:Local,to:FlPoint){
 const queue=[local.hero],key=(p:FlPoint)=>p.x+','+p.y,prev=new Map<string,FlPoint|null>([[key(local.hero),null]]);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(flDistance(p,to)<=1){
   let k=key(p),steps=0;while(prev.get(k)){k=key(prev.get(k)!);steps++;}
   local.hero=p;local.tick+=steps;return;
  }
  for(const d of [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]){const n={x:p.x+d.x,y:p.y+d.y};if(prev.has(key(n))||!DEAD_FOREST_MAP.walkable(n,new Set(local.gates)))continue;prev.set(key(n),p);queue.push(n);}
 }
 throw new Error('unreachable fixture destination');
}
function completed(){
 const s=newForgottenLands();s.quest=5;s.defense=3;s.kills.king=1;s.unlockedSlots=2;s.hero={x:21,y:18};expect(flInteract(s,'elder')).toBe(true);
 const contract=flContractBoard(s,s.contracts)[0];expect(flAcceptContract(s,s.contracts,contract.id)).toBe(true);
 const cache=FL_OBJECTS.find(o=>o.id==='eastCache')!;
 for(const p of flPath(s,s.hero,cache.p,1))expect(flMove(s,p)).toBe(true);
 expect(flInteract(s,'eastCache')).toBe(true);
 for(const p of flPath(s,s.hero,FL_HOME))expect(flMove(s,p)).toBe(true);
 s.souls=10;expect(flSpendSoul(s,'armor')).toBe(true);s.dodgeCd=5;s.returnCd=11;s.weaponCd[0]=1;s.abilityCd=3;
 return s;
}
function success(c:FlWorldCandidate<Local>){if(!c.ok)throw new Error(c.reason);return c.world;}
it('canonical Green v1 and old Green v2 migrate to shared hero pet null, revision zero; original bytes stay untouched',()=>{
 const s=completed(),raw=serializeForgottenLands(s),legacyV2=flSerializeGreenWorldSave(s)!,{adapter}=fixture();
 const a=flMigrateWorld<Local>(raw)!,b=flMigrateWorld<Local>(legacyV2)!;
 expect(a).toEqual(b);expect(flReadWorld(legacyV2,adapter)).toEqual(a);
 expect(a.revision).toBe(0);expect(a.hero.pet).toBeNull();expect(flRestoreWorldGreen(a)).toEqual(s);
 expect(serializeForgottenLands(s)).toBe(raw);
 const broken=copy(a);broken.revision=-1;expect(flReadWorld(JSON.stringify(broken),adapter)).toBeNull();
 expect(flReadWorld(legacyV2,adapter)?.hero.xp).toBe(s.xp);
});
it('candidate transition, reload, return and revisit carry one hero, freeze region fields and never recreate reward state',()=>{
 const s=completed(),{adapter,count}=fixture(),w0=flMigrateWorld<Local>(serializeForgottenLands(s))!,raw0=JSON.stringify(w0);
 const w1=success(flPrepareWorldCandidate(w0,0,{region:'green',state:s},adapter,'deadforest'));
 expect(count()).toBe(1);expect(w1.hero).toEqual(w0.hero);expect(w1.regions.green).toEqual(w0.regions.green);expect(JSON.stringify(w0)).toBe(raw0);
 expect(w1.activeRegion).toBe('deadforest');expect(w1.revision).toBe(1);
 const local=copy(w1.regions.deadforest!),hero=copy(w1.hero);
 // Walk actual map tiles to a real camp. Simulate a single validated local reward;
 // the save/transition layer itself must grant nothing on travel or reload.
 moveLocal(local,DEAD_FOREST_MAP.objects.find(o=>o.id==='deadforest:camp')!.p);
 local.claimed.push('deadforest:camp');local.quest=1;hero.gold+=50;hero.xp+=20;
 const w2=success(flPrepareWorldCandidate(w1,1,{region:'deadforest',local,hero},adapter));
 expect(w2.regions.green).toEqual(w0.regions.green);expect(w2.hero.gold).toBe(w0.hero.gold+50);
 const restored=flReadWorld(JSON.stringify(w2),adapter)!;expect(restored).toEqual(w2);
 const returnLocal=copy(restored.regions.deadforest!);moveLocal(returnLocal,portal);
 const w3=success(flPrepareWorldCandidate(restored,2,{region:'deadforest',local:returnLocal,hero:restored.hero},adapter,'green'));
 expect(w3.activeRegion).toBe('green');expect(w3.hero).toEqual(restored.hero);
 const green=flRestoreWorldGreen(w3)!;expect(green.hero).toEqual(s.hero);expect(green.tick).toBe(s.tick);
 expect(green.contracts).toEqual(s.contracts);expect(green.landmarks).toEqual(s.landmarks);expect(green.claimed).toContain('eastCache');
 expect(green.gold).toBe(hero.gold);expect(green.xp).toBe(hero.xp);expect(green.dodgeCd).toBe(s.dodgeCd);
 const w4=success(flPrepareWorldCandidate(w3,3,{region:'green',state:green},adapter,'deadforest'));
 expect(count()).toBe(1);expect(w4.regions.deadforest).toEqual(returnLocal);expect(w4.hero).toEqual(w3.hero);expect(w4.hero.gold).toBe(50+w0.hero.gold);
 expect(flReadWorld(JSON.stringify(w4),adapter)).toEqual(w4);
 expect(flPrepareWorldCandidate(w4,4,{region:'deadforest',local,hero},adapter)).toEqual({ok:false,reason:'invalid'}); // older local tick
 const replay=copy(returnLocal);replay.claimed=[];
 expect(flPrepareWorldCandidate(w4,4,{region:'deadforest',local:replay,hero:w4.hero},adapter)).toEqual({ok:false,reason:'invalid'});
});
it('rejects locked, unfinished, active raid, stale revision, wrong active capture and malformed local data atomically',()=>{
 const s=completed(),{adapter,count}=fixture(),locked=fixture(false).adapter,w=flMigrateWorld<Local>(serializeForgottenLands(s))!,raw=JSON.stringify(w);
 expect(DEAD_FOREST_MAP.ready).toBe(false);
 expect(flPrepareWorldCandidate(w,0,{region:'green',state:s},locked,'deadforest')).toEqual({ok:false,reason:'locked'});
 expect(flPrepareWorldCandidate(w,9,{region:'green',state:s},adapter,'deadforest')).toEqual({ok:false,reason:'stale'});
 expect(flPrepareWorldCandidate(w,0,{region:'green',state:s},adapter,'green')).toEqual({ok:false,reason:'same'});
 const fresh=newForgottenLands(),f=flMigrateWorld<Local>(serializeForgottenLands(fresh))!;
 expect(flPrepareWorldCandidate(f,0,{region:'green',state:fresh},adapter,'deadforest')).toEqual({ok:false,reason:'unfinished'});
 const raid=copy(s);expect(flStartRaid(raid)).toBe(true);expect(flPrepareWorldCandidate(w,0,{region:'green',state:raid},adapter,'deadforest')).toEqual({ok:false,reason:'raid'});
 const distant=copy(s);distant.hero={x:1,y:1};expect(flPrepareWorldCandidate(w,0,{region:'green',state:distant},adapter,'deadforest')).toEqual({ok:false,reason:'bastion'});
 const reverted=copy(s);reverted.xp=0;expect(flPrepareWorldCandidate(w,0,{region:'green',state:reverted},adapter,'deadforest')).toEqual({ok:false,reason:'invalid'});
 expect(JSON.stringify(w)).toBe(raw);expect(count()).toBe(0);
 const w1=success(flPrepareWorldCandidate(w,0,{region:'green',state:s},adapter,'deadforest'));
 expect(flPrepareWorldCandidate(w1,1,{region:'green',state:s},adapter,'green')).toEqual({ok:false,reason:'stale'});
 const invalidLocal=copy(w1.regions.deadforest!);invalidLocal.hero={x:57,y:33};
 expect(flPrepareWorldCandidate(w1,1,{region:'deadforest',local:invalidLocal,hero:w1.hero},adapter,'green')).toEqual({ok:false,reason:'invalid'});
 const broken=copy(w1) as any;broken.regions.deadforest.gold=100;expect(flReadWorld(JSON.stringify(broken),adapter)).toBeNull();
 expect(flReadWorld(JSON.stringify(w1),locked)).toBeNull();
 const raw1=JSON.stringify(w1),bad=copy(w1.regions.deadforest!);bad.hero={x:1,y:1};
 expect(flPrepareWorldCandidate(w1,1,{region:'deadforest',local:bad,hero:w1.hero},adapter,'green')).toEqual({ok:false,reason:'bastion'});
 expect(JSON.stringify(w1)).toBe(raw1);
});
