import {describe,it,expect} from 'vitest';
import {parseAdventureLedger,recordTrialWin,recordCaravanWin,recordStealthWin,readAdventureLedger,FL_ADVENTURE_LEDGER_KEY} from '../src/forgottenAdventureLedger';
describe('v3 local trial album',()=>{
 it('strict v1 and v2 read no write, new trials migrate and all prior medals survive',()=>{
  let raw='{"v":2,"stealth":{"west":56,"center":52,"east":156},"caravan":{"ore:return":true,"ore:aid":true,"refuge:return":true,"refuge:aid":true}}',writes=0;
  const s={getItem:(k:string)=>k===FL_ADVENTURE_LEDGER_KEY?raw:null,setItem:(k:string,v:string)=>{expect(k).toBe(FL_ADVENTURE_LEDGER_KEY);raw=v;writes++;}};
  expect(readAdventureLedger(s).ok).toBe(true);expect(writes).toBe(0);
  expect(recordTrialWin(s,'frost-dragon',true)).toBe('saved');expect(recordTrialWin(s,'frost-dragon',true)).toBe('unchanged');
  expect(recordTrialWin(s,'crystal-defense',true)).toBe('saved');expect(recordTrialWin(s,'crystal-defense',true)).toBe('unchanged');
  expect(recordStealthWin(s,{route:'west',turns:55},true)).toBe('saved');expect(recordCaravanWin(s,{branch:'ore',ending:'return'},true)).toBe('unchanged');expect(writes).toBe(3);
  expect(JSON.parse(raw)).toEqual({v:3,stealth:{west:55,center:52,east:156},caravan:{'ore:return':true,'ore:aid':true,'refuge:return':true,'refuge:aid':true},trials:{'frost-dragon':true,'crystal-defense':true}});
  expect(parseAdventureLedger(raw).ok).toBe(true);
  raw='{"v":1,"stealth":{"west":56}}';expect(recordTrialWin(s,'crystal-defense',true)).toBe('saved');expect(recordCaravanWin(s,{branch:'ore',ending:'aid'},true)).toBe('saved');expect(JSON.parse(raw)).toEqual({v:3,stealth:{west:56},caravan:{'ore:aid':true},trials:{'crystal-defense':true}});
 });
 it('rejects invalid and quota without overwriting, lease required',()=>{
  const invalid=[{v:3,stealth:{},caravan:{},trials:{}},{v:3,stealth:{},caravan:{},trials:{'frost-dragon':false}},{v:3,stealth:{},caravan:{},trials:{extra:true}},{v:3,stealth:{},caravan:{bad:true},trials:{'crystal-defense':true}}];
  for(const v of invalid){const raw=JSON.stringify(v),s={getItem:()=>raw,setItem:()=>{throw Error('must not write');}};expect(parseAdventureLedger(raw).ok).toBe(false);expect(recordTrialWin(s,'frost-dragon',true)).toBe('invalid');}
  const store={getItem:()=>null,setItem:()=>{throw Error('quota');}};expect(recordTrialWin(store,'frost-dragon',false)).toBe('unavailable');expect(recordTrialWin(store,'frost-dragon',true)).toBe('unavailable');
 });
});
