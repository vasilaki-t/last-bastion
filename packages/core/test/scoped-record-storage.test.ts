import {beforeEach,describe,expect,it,vi} from 'vitest';
const memory=vi.hoisted(()=>({local:new Map<string,string>(),cloud:new Map<string,string>()}));
vi.mock('../../debug-view/src/save',()=>({store:()=>({getItem:(k:string)=>memory.local.get(k)??null,setItem:(k:string,v:string)=>memory.local.set(k,v),removeItem:(k:string)=>memory.local.delete(k)}),cloudRef:async(name:string)=>({get:async()=>({exists:memory.cloud.has(name),data:()=>({json:memory.cloud.get(name)})}),set:async(v:{json:string})=>{memory.cloud.set(name,v.json);},delete:async()=>{memory.cloud.delete(name);}})}));
const old='lb_records_v1', scoped='lb_records_scoped_v2',r={wave:20,level:8,kills:100,won:false,at:1800000000000},win={...r,wave:50,won:true};
const key=(n:number)=>`warrior|v4-normal|${n?'p'+n:''}c`;
const read=(m:Map<string,string>,k:string)=>JSON.parse(m.get(k)??'{}');
beforeEach(()=>{memory.local.clear();memory.cloud.clear();vi.resetModules();});
describe('scoped record persistence',()=>{
 it('migrates old scoped bytes and survives cached legacy writer',async()=>{
  memory.local.set(old,JSON.stringify({[key(0)]:r,[key(1)]:win,[key(2)]:r}));
  const a=await import('../../debug-view/src/records');expect(read(memory.local,scoped)).toEqual({[key(1)]:win,[key(2)]:r});
  memory.local.set(old,JSON.stringify({[key(0)]:win}));expect(a.getRecord('warrior','v4-normal',false,1)).toEqual(win);
  vi.resetModules();const b=await import('../../debug-view/src/records');a.submitRecord('warrior','v4-normal',false,r,3);b.submitRecord('warrior','v4-normal',false,win,4);
  expect(read(memory.local,scoped)).toEqual({[key(1)]:win,[key(2)]:r,[key(3)]:r,[key(4)]:win});
  expect(a.getRecord('warrior','v4-normal',false,4)).toEqual(win);await Promise.all([a.syncRecords(),b.syncRecords()]);
 });
 it('migrates scoped cloud records to a distinct document, immune to old document overwrite',async()=>{
  memory.cloud.set('records',JSON.stringify({[key(0)]:r,[key(1)]:win}));memory.cloud.set('records_scoped_v2',JSON.stringify({[key(2)]:r}));
  const a=await import('../../debug-view/src/records');expect(await a.syncRecords()).toBe(true);
  expect(read(memory.cloud,'records_scoped_v2')).toEqual({[key(1)]:win,[key(2)]:r});
  memory.cloud.set('records',JSON.stringify({[key(0)]:win}));memory.local.clear();vi.resetModules();
  const b=await import('../../debug-view/src/records');expect(await b.syncRecords()).toBe(true);
  expect(read(memory.local,scoped)).toEqual({[key(1)]:win,[key(2)]:r});expect(b.getRecord('warrior','v4-normal',false)).toEqual(win);
 });
});
