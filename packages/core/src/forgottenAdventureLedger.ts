import {DF_STEALTH_ROUTES,type DfStealthRoute,type DfStealthWin} from './forgottenDeadForestStealth';
export const FL_ADVENTURE_LEDGER_KEY='lb_fl_adventure_ledger_v1';
export const FL_ADVENTURE_MAX_TURNS=1_000_000;
export type AdventureLedger={v:1;stealth:Partial<Record<DfStealthRoute,number>>};
type Storage=Pick<StorageLike,'getItem'|'setItem'>;
interface StorageLike{getItem(key:string):string|null;setItem(key:string,value:string):void}
export type AdventureRead={ok:true;ledger:AdventureLedger;raw:string|null}|{ok:false;reason:'invalid'|'unavailable'};
export type AdventureWrite='saved'|'unchanged'|'invalid'|'unavailable'|'conflict'|'unverified';
const validTurns=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>0&&Number(n)<=FL_ADVENTURE_MAX_TURNS;
const routeValid=(v:unknown):v is DfStealthRoute=>(DF_STEALTH_ROUTES as readonly unknown[]).includes(v);
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const empty=():AdventureLedger=>({v:1,stealth:{}});
export function parseAdventureLedger(raw:string|null):AdventureRead{
 if(raw===null)return {ok:true,ledger:empty(),raw};
 try{if(raw.length>1024)return {ok:false,reason:'invalid'};const v:unknown=JSON.parse(raw);
  if(!plain(v)||Object.keys(v).length!==2||v.v!==1||!plain(v.stealth))return {ok:false,reason:'invalid'};
  const stealth=v.stealth;if(Object.keys(stealth).some(k=>!routeValid(k)||!validTurns(stealth[k])))return {ok:false,reason:'invalid'};
  const ledger=empty();for(const route of DF_STEALTH_ROUTES)if(Object.hasOwn(stealth,route))ledger.stealth[route]=stealth[route] as number;
  return {ok:true,ledger,raw};
 }catch{return {ok:false,reason:'invalid'};}
}
export function readAdventureLedger(storage:Pick<Storage,'getItem'>):AdventureRead{try{return parseAdventureLedger(storage.getItem(FL_ADVENTURE_LEDGER_KEY));}catch{return {ok:false,reason:'unavailable'};}}
/** Called only by the private run's actual win callback, under the existing world
 * writer lease where available. No write on equal/worse, invalid or changed input. */
export function recordStealthWin(storage:Storage,win:DfStealthWin,canWrite:boolean):AdventureWrite{
 if(!canWrite)return 'unavailable';
 if(!win||!routeValid(win.route)||!validTurns(win.turns))return 'invalid';
 const prior=readAdventureLedger(storage);if(!prior.ok)return prior.reason;
 const best=prior.ledger.stealth[win.route];if(best!==undefined&&best<=win.turns)return 'unchanged';
 const next:AdventureLedger={v:1,stealth:{...prior.ledger.stealth,[win.route]:win.turns}},encoded=JSON.stringify(next);
 try{if(storage.getItem(FL_ADVENTURE_LEDGER_KEY)!==prior.raw)return 'conflict';storage.setItem(FL_ADVENTURE_LEDGER_KEY,encoded);if(storage.getItem(FL_ADVENTURE_LEDGER_KEY)!==encoded)return 'unverified';return 'saved';}
 catch{return 'unavailable';}
}
