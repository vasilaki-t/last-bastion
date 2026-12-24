import {DF_STEALTH_ROUTES,type DfStealthRoute,type DfStealthWin} from './forgottenDeadForestStealth';
import type {EastwoodWin} from './forgottenEastwoodCaravan';
export const FL_ADVENTURE_LEDGER_KEY='lb_fl_adventure_ledger_v1';
export const FL_ADVENTURE_MAX_TURNS=1_000_000;
export const FL_CARAVAN_MEDALS=['ore:return','ore:aid','refuge:return','refuge:aid'] as const;
export type CaravanMedal=typeof FL_CARAVAN_MEDALS[number];
export const FL_TRIAL_MEDALS=['frost-dragon','crystal-defense'] as const;
export type TrialMedal=typeof FL_TRIAL_MEDALS[number];
type Trials=Partial<Record<TrialMedal,true>>;
type Stealth=Partial<Record<DfStealthRoute,number>>;
export type AdventureLedger={v:1;stealth:Stealth}|{v:2;stealth:Stealth;caravan:Partial<Record<CaravanMedal,true>>}|{v:3;stealth:Stealth;caravan:Partial<Record<CaravanMedal,true>>;trials:Trials};
type Storage=Pick<StorageLike,'getItem'|'setItem'>;
interface StorageLike{getItem(key:string):string|null;setItem(key:string,value:string):void}
export type AdventureRead={ok:true;ledger:AdventureLedger;raw:string|null}|{ok:false;reason:'invalid'|'unavailable'};
export type AdventureWrite='saved'|'unchanged'|'invalid'|'unavailable'|'conflict'|'unverified';
const validTurns=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>0&&Number(n)<=FL_ADVENTURE_MAX_TURNS;
const routeValid=(v:unknown):v is DfStealthRoute=>(DF_STEALTH_ROUTES as readonly unknown[]).includes(v);
const medalValid=(v:unknown):v is CaravanMedal=>(FL_CARAVAN_MEDALS as readonly unknown[]).includes(v);
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const empty=():AdventureLedger=>({v:1,stealth:{}});
export const caravanMedals=(ledger:AdventureLedger):Partial<Record<CaravanMedal,true>>=>ledger.v===1?{}:ledger.caravan;
export const trialMedals=(ledger:AdventureLedger):Trials=>ledger.v===3?ledger.trials:{};
export function parseAdventureLedger(raw:string|null):AdventureRead{
 if(raw===null)return {ok:true,ledger:empty(),raw};
 try{if(raw.length>1024)return {ok:false,reason:'invalid'};const v:unknown=JSON.parse(raw);
  if(!plain(v)||!plain(v.stealth)||(v.v!==1&&v.v!==2&&v.v!==3)||Object.keys(v).length!==v.v+1)return {ok:false,reason:'invalid'};
  const stealth=v.stealth;if(Object.keys(stealth).some(k=>!routeValid(k)||!validTurns(stealth[k])))return {ok:false,reason:'invalid'};
  const routes:Stealth={};for(const route of DF_STEALTH_ROUTES)if(Object.hasOwn(stealth,route))routes[route]=stealth[route] as number;
  if(v.v===1)return {ok:true,ledger:{v:1,stealth:routes},raw};
  const caravan=v.caravan;if(!plain(caravan)||(v.v===2&&Object.keys(caravan).length===0)||Object.keys(caravan).some(k=>!medalValid(k)||caravan[k]!==true))return {ok:false,reason:'invalid'};
  const medals:Partial<Record<CaravanMedal,true>>={};for(const id of FL_CARAVAN_MEDALS)if(caravan[id]===true)medals[id]=true;
  if(v.v===2)return {ok:true,ledger:{v:2,stealth:routes,caravan:medals},raw};
  const trials=v.trials;if(!plain(trials)||!Object.keys(trials).length||Object.keys(trials).some(k=>!(FL_TRIAL_MEDALS as readonly string[]).includes(k)||trials[k]!==true))return {ok:false,reason:'invalid'};
  const earned:Trials={};for(const id of FL_TRIAL_MEDALS)if(trials[id]===true)earned[id]=true;
  return {ok:true,ledger:{v:3,stealth:routes,caravan:medals,trials:earned},raw};
 }catch{return {ok:false,reason:'invalid'};}
}
export function readAdventureLedger(storage:Pick<Storage,'getItem'>):AdventureRead{try{return parseAdventureLedger(storage.getItem(FL_ADVENTURE_LEDGER_KEY));}catch{return {ok:false,reason:'unavailable'};}}
function write(storage:Storage,prior:string|null,next:AdventureLedger):AdventureWrite{const encoded=JSON.stringify(next);try{if(storage.getItem(FL_ADVENTURE_LEDGER_KEY)!==prior)return 'conflict';storage.setItem(FL_ADVENTURE_LEDGER_KEY,encoded);if(storage.getItem(FL_ADVENTURE_LEDGER_KEY)!==encoded)return 'unverified';return 'saved';}catch{return 'unavailable';}}
/** Actual private win callback under existing world writer lease where available. */
export function recordStealthWin(storage:Storage,win:DfStealthWin,canWrite:boolean):AdventureWrite{
 if(!canWrite)return 'unavailable';
 if(!win||!routeValid(win.route)||!validTurns(win.turns))return 'invalid';
 const prior=readAdventureLedger(storage);if(!prior.ok)return prior.reason;
 const best=prior.ledger.stealth[win.route];if(best!==undefined&&best<=win.turns)return 'unchanged';
 return write(storage,prior.raw,{...prior.ledger,stealth:{...prior.ledger.stealth,[win.route]:win.turns}});
}
/** V1 is read as-is. Only a genuine new delivered-caravan medal migrates to V2. */
export function recordCaravanWin(storage:Storage,win:EastwoodWin,canWrite:boolean):AdventureWrite{
 if(!canWrite)return 'unavailable';
 if(!win||(win.branch!=='ore'&&win.branch!=='refuge')||(win.ending!=='return'&&win.ending!=='aid'))return 'invalid';
 const id:CaravanMedal=`${win.branch}:${win.ending}`,prior=readAdventureLedger(storage);if(!prior.ok)return prior.reason;
 const medals=caravanMedals(prior.ledger);if(medals[id])return 'unchanged';
 return write(storage,prior.raw,prior.ledger.v===3?{...prior.ledger,caravan:{...medals,[id]:true}}:{v:2,stealth:{...prior.ledger.stealth},caravan:{...medals,[id]:true}});
}

/** Only invoked by the actual private terminal-win closures. */
export function recordTrialWin(storage:Storage,id:TrialMedal,canWrite:boolean):AdventureWrite{
 if(!canWrite)return 'unavailable';
 if(!(FL_TRIAL_MEDALS as readonly unknown[]).includes(id))return 'invalid';
 const prior=readAdventureLedger(storage);if(!prior.ok)return prior.reason;
 const medals=trialMedals(prior.ledger);if(medals[id])return 'unchanged';
 return write(storage,prior.raw,{v:3,stealth:{...prior.ledger.stealth},caravan:{...caravanMedals(prior.ledger)},trials:{...medals,[id]:true}});
}
