import {it,expect} from 'vitest';
import {evaluateContract,type ContractFacts} from '../src';
import {contractNext,contractFollowup} from '../../debug-view/src/contractGuide';
const f:ContractFacts={cleared:3,won:false,lost:false,deaths:0,camps:0,bastionHealth:.8};
it('prioritizes actual incomplete criteria and distinguishes current conditions from victory',()=>{
 expect(contractNext(evaluateContract('warden',1,{...f,bastionHealth:.6}))).toBe('repair');
 expect(contractNext(evaluateContract('warden',1,f))).toBe('maintain');
 expect(contractNext(evaluateContract('champion',1,{...f,bastionHealth:.5}))).toBe('repair');
 expect(contractNext(evaluateContract('champion',1,f))).toBe('camp');
 expect(contractNext(evaluateContract('champion',1,{...f,deaths:1}))).toBe('failed');
 expect(contractNext(evaluateContract('scout',1,{...f,camps:1}))).toBe('win');
 expect(contractNext(evaluateContract('scout',1,{...f,camps:1,cleared:10,won:true}))).toBe('completed');
 expect(contractNext(evaluateContract('recon',1,{...f,recon:{captured:2,total:4,closed:false}}))).toBe('survey');
 expect(contractNext(evaluateContract('recon',1,{...f,recon:{captured:2,total:4,closed:true}}))).toBe('failed');
 expect(contractNext(evaluateContract('recon',1,{...f,recon:{captured:3,total:4,closed:false}}))).toBe('win');
});
it('tracks the active player equipment and never treats shared progress as personal',()=>{
 const build={towerKinds:1,towerLevel:0,player:1,equipment:[{items:9,reforged:2},{items:8,reforged:1}]};
 expect(contractNext(evaluateContract('fortifier',1,{...f,build}))).toBe('build');
 expect(contractNext(evaluateContract('fortifier',1,{...f,build:{...build,towerKinds:2}}))).toBe('upgrade');
 expect(contractNext(evaluateContract('arsenal',1,{...f,build}))).toBe('gear');
 build.equipment[1].items=9;
 expect(contractNext(evaluateContract('arsenal',1,{...f,build}))).toBe('reforge');
 build.equipment[1].reforged=2;
 expect(contractNext(evaluateContract('arsenal',1,{...f,build}))).toBe('win');
});

it('offers only a rank above the permanent best, retries defeated contracts and never advances unsaved results',()=>{
 const win=evaluateContract('warden',1,{...f,cleared:10,won:true}),lost=evaluateContract('warden',2,{...f,lost:true});
 expect(contractFollowup(win,1,true)).toEqual({tier:2,retry:false});
 expect(contractFollowup(win,3,true)).toEqual({tier:4,retry:false});
 expect(contractFollowup(win,4,true)).toBe('all');
 expect(contractFollowup(win,0,true)).toBeNull();
 expect(contractFollowup(win,1,false)).toBeNull();
 expect(contractFollowup(lost,3,true)).toEqual({tier:2,retry:true});
});
