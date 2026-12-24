import {describe,it,expect} from 'vitest';
import {acquireForgottenWriterLock,FL_WRITER_LOCK_NAME,FL_WRITER_RETRY_MS} from '../../debug-view/src/forgottenWriterLock';
const settle=()=>new Promise<void>(r=>setTimeout(r,0));
describe('Forgotten Lands native writer lock retry',()=>{
 it('retries transient contention and never launches until an exclusive native grant',async()=>{
  let n=0,held=false,released=false,release:undefined|(()=>void);const waited:number[]=[],events:string[]=[];
  const request=async(name:string,o:{ifAvailable:true},cb:(lock:unknown|null)=>void|Promise<void>)=>{expect(name).toBe(FL_WRITER_LOCK_NAME);expect(o.ifAvailable).toBe(true);n++;if(n<3){await cb(null);return;}held=true;await cb({name});held=false;released=true;};
  acquireForgottenWriterLock(request,{acquired:r=>{events.push('grant');release=r;},waiting:()=>events.push('wait'),busy:()=>events.push('busy'),failed:()=>events.push('failed')},async ms=>{waited.push(ms);});
  await settle();expect(events).toEqual(['wait','wait','grant']);expect(waited).toEqual(FL_WRITER_RETRY_MS.slice(0,2));expect(held).toBe(true);expect(released).toBe(false);release!();release!();await settle();expect(released).toBe(true);
 });
 it('bounded busy path never calls writer',async()=>{
  let n=0,grants=0,busy=0;const waited:number[]=[];
  acquireForgottenWriterLock(async(_n,_o,cb)=>{n++;await cb(null);},{acquired:()=>{grants++;},waiting:()=>{},busy:()=>{busy++;},failed:()=>{}},async ms=>{waited.push(ms);});
  await settle();expect(n).toBe(FL_WRITER_RETRY_MS.length+1);expect(waited).toEqual(FL_WRITER_RETRY_MS);expect(grants).toBe(0);expect(busy).toBe(1);
 });
 it('cancelled pending acquisition cannot later become writer',async()=>{
  let next:undefined|(()=>void),n=0,grants=0;const cancel=acquireForgottenWriterLock(async(_n,_o,cb)=>{n++;await cb(null);},{acquired:()=>{grants++;},waiting:()=>{},busy:()=>{},failed:()=>{}},()=>new Promise<void>(r=>next=r));
  await settle();cancel();next?.();await settle();expect(n).toBe(1);expect(grants).toBe(0);
 });
 it('native request rejection never falls back to unlocked writer',async()=>{
  let failed=0,grants=0;acquireForgottenWriterLock(async()=>{throw Error('Unavailable');},{acquired:()=>{grants++;},waiting:()=>{},busy:()=>{},failed:()=>{failed++;}});await settle();expect(failed).toBe(1);expect(grants).toBe(0);
 });
});
