import {describe,it,expect} from 'vitest';
import {forgottenMenuPreview} from '../../debug-view/src/forgottenMenuPreview';
import {newForgottenLands,serializeForgottenLands,FORGOTTEN_SAVE_KEY} from '../src/forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
const memory=(seed:Record<string,string>={})=>{const values=new Map(Object.entries(seed));return {getItem:(k:string)=>values.get(k)??null,setItem:()=>{throw Error('Menu must not write');}};};
describe('Forgotten Lands menu preview uses the actual travel opener',()=>{
 it('shows fresh/no-save and a validated legacy Green run without writing',()=>{
  expect(forgottenMenuPreview(memory())).toEqual({kind:'empty'});
  const raw=serializeForgottenLands(newForgottenLands());
  expect(forgottenMenuPreview(memory({[FORGOTTEN_SAVE_KEY]:raw}))).toMatchObject({kind:'resume',region:'green',stage:0,total:6,source:'v1-primary'});
 });
 it('does not advertise stale v1 when existing v2 is corrupt',()=>{
  const raw=serializeForgottenLands(newForgottenLands());
  expect(forgottenMenuPreview(memory({[FORGOTTEN_SAVE_KEY]:raw,[FORGOTTEN_WORLD_SAVE_KEY]:'bad'}))).toEqual({kind:'invalid'});
  expect(forgottenMenuPreview(memory({[FORGOTTEN_SAVE_KEY]:raw,[FORGOTTEN_WORLD_SAVE_KEY+'_backup']:'bad'}))).toEqual({kind:'invalid'});
 });
 it('reports storage unavailability',()=>{
  expect(forgottenMenuPreview({getItem:()=>{throw Error('unavailable');},setItem:()=>{throw Error('forbidden');}})).toEqual({kind:'unavailable'});
 });
});
