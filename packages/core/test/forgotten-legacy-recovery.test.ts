import {describe,it,expect} from 'vitest';
import {newForgottenLands,serializeForgottenLands,readForgottenLands,FORGOTTEN_SAVE_KEY,flStep} from '../src/forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_LEGACY_BACKUP_KEY,FL_WORLD_BACKUP_KEY} from '../src/forgottenWorldStorage';
import {flOpenMarshStorage} from '../src/forgottenMarshStorage';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {flLegacyStart,flCommitLegacyGreen} from '../src/forgottenLegacyStorage';
const primary=FORGOTTEN_SAVE_KEY,backup=FL_LEGACY_BACKUP_KEY;
function fixture(p:string|null,b:string|null){const data=new Map<string,string>();if(p!==null)data.set(primary,p);if(b!==null)data.set(backup,b);let denyRead=false,denyWrite:string|null=null;const store={getItem:(k:string)=>{if(denyRead)throw Error('unavailable');return data.get(k)??null;},setItem:(k:string,v:string)=>{if(k===denyWrite)throw Error('quota');data.set(k,v);}};return {data,store,readDenied:()=>{denyRead=true;},writeDenied:(k:string|null)=>{denyWrite=k;},open:()=>flOpenMarshStorage(store,FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER)};}
const earned=()=>{const state=newForgottenLands();for(let i=0;i<24;i++)flStep(state);state.gold=123;state.xp=50;const raw=serializeForgottenLands(state);expect(readForgottenLands(raw)).toEqual(state);return {raw,state};};
describe('legacy backup recovery and autosave fence',()=>{
 for(const damaged of [null,'','{bad'] as const)it('recovers backup with primary '+String(damaged),()=>{
  const {raw,state}=earned(),f=fixture(damaged,raw),opened=f.open();expect(opened.ok).toBe(true);const loaded=flLegacyStart(opened)!;expect(loaded.recovered).toBe(true);expect(loaded.state).toEqual(state);expect(f.data.get(backup)).toBe(raw);
  flStep(loaded.state);const first=flCommitLegacyGreen(f.store,loaded.lease,loaded.state);expect(first.ok).toBe(true);if(!first.ok)throw Error(first.reason);expect(f.data.get(backup)).toBe(raw);expect(readForgottenLands(f.data.get(primary)!)).toEqual(loaded.state);
  flStep(loaded.state);const second=flCommitLegacyGreen(f.store,first.lease,loaded.state);expect(second.ok).toBe(true);expect(readForgottenLands(f.data.get(backup)!)?.gold).toBe(123);expect(readForgottenLands(f.data.get(primary)!)?.gold).toBe(123);
 });
 it('refuses corrupt both, unavailable storage, and invalid v2 even with valid v1',()=>{
  const {raw}=earned(),corrupt=fixture('{bad','bad');expect(flLegacyStart(corrupt.open())).toBeNull();expect([...corrupt.data]).toEqual([[primary,'{bad'],[backup,'bad']]);
  const denied=fixture(null,raw);denied.readDenied();expect(flLegacyStart(denied.open())).toBeNull();expect(denied.data.get(backup)).toBe(raw);
  const v2=fixture(null,raw);v2.data.set(FORGOTTEN_WORLD_SAVE_KEY,'bad');expect(flLegacyStart(v2.open())).toBeNull();expect(v2.data.get(backup)).toBe(raw);
  expect(flLegacyStart(fixture(null,null).open())?.recovered).toBe(false);
 });
 it('refuses another writer, preserves backup on quota failure, then retries',()=>{
  const {raw}=earned(),f=fixture(null,raw),loaded=flLegacyStart(f.open())!;f.data.set(backup,'other');expect(flCommitLegacyGreen(f.store,loaded.lease,loaded.state)).toEqual({ok:false,reason:'conflict'});expect(f.data.has(primary)).toBe(false);
  f.data.set(backup,raw);f.writeDenied(primary);const fail=flCommitLegacyGreen(f.store,loaded.lease,loaded.state);expect(fail).toMatchObject({ok:false,reason:'write'});expect(f.data.get(backup)).toBe(raw);expect(f.data.has(primary)).toBe(false);
  f.writeDenied(null);expect(flCommitLegacyGreen(f.store,loaded.lease,loaded.state).ok).toBe(true);
  f.data.set(FL_WORLD_BACKUP_KEY,'other');expect(flCommitLegacyGreen(f.store,loaded.lease,loaded.state)).toEqual({ok:false,reason:'conflict'});
 });
});
