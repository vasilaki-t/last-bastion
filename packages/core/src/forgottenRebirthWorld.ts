import {FL_SPEED_REBIRTH_CAP,flIsSpeedStat,flSpeedRebirthCarry} from './forgottenSpeedEconomy';
/** Inactive opt-in v4 rebirth wrapper. No UI activation, no reset without exact preview confirmation. */
import {FL_STATS,FL_WEAPONS,newForgottenLands,serializeForgottenLands,flMaxHp,type FlStat,type FlState} from './forgottenLands';
import {flMigrateWorld,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import type {FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import type {FlMarshSaveAdapter} from './forgottenMarshWorld';
import type {FlWinterSaveAdapter} from './forgottenWinterWorld';
import type {FlFireSaveAdapter} from './forgottenFireWorld';
import {flReadChaosWorld,flPrepareChaosWorldCandidate,flChaosRebirthEligible,type FlChaosWorld,type FlChaosCapture,type FlChaosRegion,type FlChaosSaveAdapter,type FlChaosFailure} from './forgottenChaosWorld';
import {flOpenStorageUsing,flCommitStorageUsing,type FlStorage,type FlStorageCodec,type FlStorageSession} from './forgottenWorldStorage';

export const FL_REBIRTH_STAT_CAP:Record<FlStat,number>={health:30,physical:16,magic:16,crush:16,armor:12,regen:6,attackSpeed:FL_SPEED_REBIRTH_CAP.attackSpeed,moveSpeed:FL_SPEED_REBIRTH_CAP.moveSpeed,critDamage:12,lifesteal:0};
export const FL_REBIRTH_HISTORY_LIMIT=20;
export const FL_REBIRTH_BOONS={vigor:'health',precision:'physical',resolve:'armor'} as const;
export type FlRebirthBoon=keyof typeof FL_REBIRTH_BOONS;
type Stats=Record<FlStat,number>;
type RegionRecord={tick:number;stage:number;kills:number;claims:number;landmarks:number;contracts:number};
type CycleRecord={cycle:string;revision:number;stats:Stats;xp:number;deaths:number;weaponLevels:Record<keyof typeof FL_WEAPONS,number>;gear:string[];regions:Record<FlChaosRegion,RegionRecord>;nextBoon:FlRebirthBoon};
type History={best:Stats;recent:CycleRecord[]};
type Adapters<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>=[FlDeadForestSaveAdapter<D>,FlCrystalSaveAdapter<C>,FlMarshSaveAdapter<M>,FlWinterSaveAdapter<W>,FlFireSaveAdapter<F>,FlChaosSaveAdapter<K>];
type Active<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>=FlChaosWorld<D,C,M,W,F,K>;
export type FlRebirthWorld<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>=Active<D,C,M,W,F,K>|{v:4;revision:number;cycle:string;boon:FlRebirthBoon;history:History;active:Active<D,C,M,W,F,K>};
export type FlRebirthConfirm={region:'rebirth';confirm:true;revision:number;boon:FlRebirthBoon;backupRaw:string};
type Capture<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>=FlChaosCapture<D,C,M,W,F,K>|FlRebirthConfirm;
type Failure=FlChaosFailure|'notEligible'|'previewMismatch'|'cycleLimit';
const statKeys=Object.keys(FL_STATS) as FlStat[],regionKeys:FlChaosRegion[]=['green','deadforest','crystal','marsh','winter','fire','chaos'];
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:unknown,keys:readonly string[]):v is Record<string,unknown>=>record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const int=(v:unknown,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=max;
const cycleValid=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,63})$/.test(v);
const boonValid=(v:unknown):v is FlRebirthBoon=>typeof v==='string'&&Object.hasOwn(FL_REBIRTH_BOONS,v);
const statsValid=(v:unknown):v is Stats=>exact(v,statKeys)&&statKeys.every(k=>int(v[k],1000000));
const zero=()=>Object.fromEntries(statKeys.map(k=>[k,0])) as Stats;
export const flRebirthActive=<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(w:FlRebirthWorld<D,C,M,W,F,K>)=>w.v===4?w.active:w;
export const flRebirthCycle=(w:{v:number;cycle?:string})=>w.v===4?w.cycle!:'0';
function regionRecord(local:unknown):RegionRecord{
 const l=local as {tick:number;stage?:number;quest?:number;kills:Record<string,number>;claimed:unknown[];landmarks?:unknown[];contracts?:{claimed:unknown[]}};
 return {tick:l.tick,stage:l.stage??l.quest??0,kills:Object.values(l.kills).reduce((a,b)=>a+b,0),claims:l.claimed.length,landmarks:l.landmarks?.length??0,contracts:l.contracts?.claimed.length??0};
}
function cycleRecord(w:FlChaosWorld<object,object,object,object,object,object>,cycle:string,boon:FlRebirthBoon):CycleRecord{
 const h=w.hero;
 return {cycle,revision:w.revision,stats:{...h.stats},xp:h.xp,deaths:h.deaths,weaponLevels:{...h.weaponLevels},gear:[...h.gear],regions:Object.fromEntries(regionKeys.map(k=>[k,regionRecord(w.regions[k])])) as CycleRecord['regions'],nextBoon:boon};
}
function historyValid(value:unknown,cycle:string,revision:number,boon:FlRebirthBoon):value is History{
 if(!exact(value,['best','recent'])||!statsValid(value.best)||!Array.isArray(value.recent))return false;
 const n=BigInt(cycle),count=Number(n<BigInt(FL_REBIRTH_HISTORY_LIMIT)?n:BigInt(FL_REBIRTH_HISTORY_LIMIT));if(n===0n||value.recent.length!==count)return false;
 let prior=-1;
 for(let i=0;i<count;i++){
  const r=value.recent[i];if(!exact(r,['cycle','revision','stats','xp','deaths','weaponLevels','gear','regions','nextBoon'])||r.cycle!==(n-BigInt(count-i)).toString()||!int(r.revision)||r.revision<=prior||r.revision>=revision||!statsValid(r.stats)||!int(r.xp)||!int(r.deaths)||!boonValid(r.nextBoon)||!exact(r.weaponLevels,Object.keys(FL_WEAPONS))||Object.values(r.weaponLevels).some(v=>!int(v,5)||v<1)||!Array.isArray(r.gear)||r.gear.length>4||new Set(r.gear).size!==r.gear.length||r.gear.some(k=>!['vest','boots','ring','emberMantle'].includes(k))||!r.gear.includes('emberMantle')||!exact(r.regions,regionKeys))return false;
  const stats=r.stats as Stats,best=value.best as Stats;if(statKeys.some(k=>stats[k]>best[k])||r.stats.lifesteal<1||r.stats.lifesteal>10)return false;
  for(const k of regionKeys){const z=r.regions[k];if(!exact(z,['tick','stage','kills','claims','landmarks','contracts'])||Object.values(z).some(v=>!int(v))||z.stage!==(k==='green'?6:5))return false;}
  prior=r.revision;
 }
 return value.recent[count-1].nextBoon===boon;
}
export function flReadRebirthWorld<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(raw:string|null,...a:Adapters<D,C,M,W,F,K>):FlRebirthWorld<D,C,M,W,F,K>|null{
 if(!raw||raw.length>1350000)return null;
 try{
  const w:unknown=JSON.parse(raw);
  if(!record(w)||w.v!==4)return flReadChaosWorld(raw,...a);
  if(!exact(w,['v','revision','cycle','boon','history','active'])||!int(w.revision,Number.MAX_SAFE_INTEGER-1)||!cycleValid(w.cycle)||w.cycle==='0'||!boonValid(w.boon)||!historyValid(w.history,w.cycle,w.revision,w.boon))return null;
  const active=flReadChaosWorld(JSON.stringify(w.active),...a);if(!active||active.revision!==w.revision)return null;
  return {v:4,revision:w.revision,cycle:w.cycle,boon:w.boon,history:w.history,active};
 }catch{return null;}
}
/** Exact export bytes returned with preview. Caller presents/downloads before confirmation. */
export function flPreviewRebirth<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(w:NoInfer<FlRebirthWorld<D,C,M,W,F,K>>,boon:FlRebirthBoon,...a:Adapters<D,C,M,W,F,K>){
 if(!boonValid(boon))return null;
 const canonical=flReadRebirthWorld(JSON.stringify(w),...a);if(!canonical)return null;
 const active=flRebirthActive(canonical),adapter=a[5];
 if(active.activeRegion!=='chaos'||!active.regions.chaos||adapter.leaveStatus(active.regions.chaos)!=='ready'||!flChaosRebirthEligible(active,...a))return null;
 const cycle=flRebirthCycle(canonical),next=(BigInt(cycle)+1n).toString();if(!cycleValid(next))return null;
 const stats=Object.fromEntries(statKeys.map(k=>[k,k==='lifesteal'?0:flIsSpeedStat(k)?flSpeedRebirthCarry(k,active.hero.stats[k]):Math.min(FL_REBIRTH_STAT_CAP[k],Math.floor(active.hero.stats[k]*.25)+(FL_REBIRTH_BOONS[boon]===k?3:0))])) as Stats;
 return {revision:canonical.revision,cycle:next,boon,stats,backupRaw:JSON.stringify(canonical),reset:{unlockedSlots:1,lifesteal:0,gear:[],pet:null,regions:['green'] as const}};
}
export function flPrepareRebirthCandidate<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(w:NoInfer<FlRebirthWorld<D,C,M,W,F,K>>,revision:number,capture:NoInfer<Capture<D,C,M,W,F,K>>,destination:FlChaosRegion|undefined,...a:Adapters<D,C,M,W,F,K>):{ok:true;world:FlRebirthWorld<D,C,M,W,F,K>}|{ok:false;reason:Failure}{
 try{
  if(w.revision!==revision)return {ok:false,reason:'stale'};
  const base=flReadRebirthWorld(JSON.stringify(w),...a);if(!base)return {ok:false,reason:'invalid'};
  if(capture.region!=='rebirth'){
   const r=flPrepareChaosWorldCandidate(flRebirthActive(base),revision,capture,...a,destination);if(!r.ok)return r;
   const next=base.v===4?{...base,revision:r.world.revision,active:r.world}:r.world;
   const verified=flReadRebirthWorld(JSON.stringify(next),...a);return verified?{ok:true,world:verified}:{ok:false,reason:'invalid'};
  }
  if(destination!==undefined||!exact(capture,['region','confirm','revision','boon','backupRaw'])||capture.confirm!==true||capture.revision!==revision||!boonValid(capture.boon))return {ok:false,reason:'previewMismatch'};
  const preview=flPreviewRebirth(base,capture.boon,...a);if(!preview)return {ok:false,reason:'notEligible'};
  if(preview.backupRaw!==capture.backupRaw)return {ok:false,reason:'previewMismatch'};
  if(!int(revision+1,Number.MAX_SAFE_INTEGER-1))return {ok:false,reason:'cycleLimit'};
  const active=flRebirthActive(base),prior=base.v===4?base.history:{best:zero(),recent:[]},entry=cycleRecord(active,flRebirthCycle(base),capture.boon);
  const history:History={best:Object.fromEntries(statKeys.map(k=>[k,Math.max(prior.best[k],entry.stats[k])])) as Stats,recent:[...prior.recent,entry].slice(-FL_REBIRTH_HISTORY_LIMIT)};
  const reset:FlState=newForgottenLands();reset.stats=preview.stats;reset.hp=flMaxHp(reset);
  const green=flMigrateWorld<D>(serializeForgottenLands(reset));if(!green)return {ok:false,reason:'invalid'};
  const next={v:4,revision:revision+1,cycle:preview.cycle,boon:capture.boon,history,active:{...green,revision:revision+1}};
  const verified=flReadRebirthWorld(JSON.stringify(next),...a);return verified?{ok:true,world:verified}:{ok:false,reason:'invalid'};
 }catch{return {ok:false,reason:'invalid'};}
}
function codec<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(...a:Adapters<D,C,M,W,F,K>):FlStorageCodec<FlRebirthWorld<D,C,M,W,F,K>,Capture<D,C,M,W,F,K>,FlChaosRegion,Failure>{
 return {read:raw=>flReadRebirthWorld(raw,...a),migrate:raw=>flMigrateWorld<D>(raw),expanding:(p,n)=>{
 const old=flRebirthActive(p),next=flRebirthActive(n);return p.v!==4&&n.v===4||p.v===4&&n.v===4&&p.cycle!==n.cycle||(['crystal','marsh','winter','fire','chaos'] as const).some(k=>!old.regions[k]&&!!next.regions[k]);
 },prepare:(w,r,c,d)=>flPrepareRebirthCandidate(w,r,c,d,...a)};
}
export function flOpenRebirthStorage<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(storage:FlStorage,...a:Adapters<D,C,M,W,F,K>){return flOpenStorageUsing(storage,codec(...a));}
export function flCommitRebirthStorage<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(storage:FlStorage,session:NoInfer<FlStorageSession<FlRebirthWorld<D,C,M,W,F,K>>>,revision:number,capture:NoInfer<Capture<D,C,M,W,F,K>>,destination:FlChaosRegion|undefined,...a:Adapters<D,C,M,W,F,K>){return flCommitStorageUsing(storage,session,revision,capture,codec(...a),destination);}
/** Preserve exact lease on Green travel. An initial legacy save is accepted only if exact just-written bytes match. */
export function flRebirthGreenTravelSession<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(storage:FlStorage,session:NoInfer<FlStorageSession<FlRebirthWorld<D,C,M,W,F,K>>>|null,legacySaved:string|null,...a:Adapters<D,C,M,W,F,K>):FlStorageSession<FlRebirthWorld<D,C,M,W,F,K>>|null{
 if(session&&(session.source==='v2-primary'||session.source==='v2-backup'))return session;
 if(legacySaved===null)return null;
 const opened=flOpenRebirthStorage(storage,...a);return opened.ok&&opened.session.source==='v1-primary'&&opened.session.legacyRaw===legacySaved?opened.session:null;
}
