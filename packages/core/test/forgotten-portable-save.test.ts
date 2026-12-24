import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {FL_PORTABLE_FORMAT,FL_PORTABLE_LOCK_NAME,FL_PORTABLE_MAX_BYTES,FL_PORTABLE_KEYS,flExportPortableSave,flImportPortableSave,flInspectPortableSave,type FlPortableLockRequest,type FlPortableStorage} from '../src/forgottenPortableSave';
import {FORGOTTEN_SAVE_KEY} from '../src/forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_LEGACY_BACKUP_KEY,FL_WORLD_BACKUP_KEY} from '../src/forgottenWorldStorage';
import {flMigrateWorld} from '../src/forgottenWorldTransition';
const fixture=(name:string)=>readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8');
const green=fixture('natural-green-complete-v1.json'),chaos=fixture('natural-chaos-complete-v3.json'),rebirth=fixture('natural-chaos-complete-v4-old.json');
class Store implements FlPortableStorage{
 values=new Map<string,string>();writes:string[]=[];removed:string[]=[];
 getItem(k:string){return this.values.get(k)??null;}
 setItem(k:string,v:string){this.writes.push(k);this.values.set(k,v);}
 removeItem(k:string){this.removed.push(k);this.values.delete(k);}
}
const locked:FlPortableLockRequest=async(name,options,cb)=>{
 expect(name).toBe(FL_PORTABLE_LOCK_NAME);expect(options).toEqual({mode:'exclusive',ifAvailable:true});
 return cb({name,mode:'exclusive'});
};
const preview=(raw:string)=>{const p=flInspectPortableSave(raw);expect(p.ok).toBe(true);if(!p.ok)throw new Error(p.reason);return p.candidate;};
describe('Forgotten Lands local portable save (empty browser only)',()=>{
 it('reads canonical actual v1 and v3/v4 files without fabricated export dates',()=>{
  for(const [raw,v,slots] of [[green,1,2],[chaos,3,5],[rebirth,4,5]] as const){
   const p=preview(raw);expect(p.preview.summary.version).toBe(v);expect(p.preview.summary.unlockedSlots).toBe(slots);
   expect(p.preview.fileSource).toBeNull();expect(p.preview.fileExportedAt).toBeNull();
   expect(preview(p.canonicalRaw).canonicalRaw).toBe(p.canonicalRaw);
   expect(p.preview.summary.level).toBeGreaterThanOrEqual(1);
  }
  const v2=flMigrateWorld(green);expect(v2).not.toBeNull();expect(preview(JSON.stringify(v2)).preview.summary.version).toBe(2);
 });
 it('exports actual legacy or world primary/backup source without touching storage',()=>{
  for(const [raw,main,backup,source] of [[green,FORGOTTEN_SAVE_KEY,FL_LEGACY_BACKUP_KEY,'v1'],[rebirth,FORGOTTEN_WORLD_SAVE_KEY,FL_WORLD_BACKUP_KEY,'v2']] as const){
   for(const recover of [false,true]){
    const s=new Store();s.values.set(main,recover?'corrupt':raw);if(recover)s.values.set(backup,raw);
    s.values.set('lb_fl_adventure_ledger_v1','unchanged album');
    const before=[...s.values];const e=flExportPortableSave(s,123456789);
    expect(e.ok).toBe(true);if(!e.ok)throw new Error(e.reason);
    expect(JSON.parse(e.raw)).toMatchObject({format:FL_PORTABLE_FORMAT,version:1,exportedAt:123456789,source:source+(recover?'-backup':'-primary')});
    expect(preview(e.raw).canonicalRaw).toBe(preview(raw).canonicalRaw);
    expect(s.writes).toEqual([]);expect([...s.values]).toEqual(before);
   }
  }
 });
 it('never exports stale v1 when any invalid world key exists',()=>{
  const s=new Store();s.values.set(FORGOTTEN_SAVE_KEY,green);s.values.set(FL_WORLD_BACKUP_KEY,'bad');
  expect(flExportPortableSave(s)).toEqual({ok:false,reason:'invalid'});expect(s.writes).toEqual([]);
 });
 it('imports raw and wrapped canonical v1/v3/v4 into exactly their own key pair; no album/profile changes',async()=>{
  for(const raw of [green,chaos,rebirth]){
   const c=preview(raw),legacy=c.preview.summary.version===1;
   const s=new Store();s.values.set('lb_fl_adventure_ledger_v1','unrelated');s.values.set('classic-profile','unrelated');
   const result=await flImportPortableSave(s,locked,raw,true);expect(result.ok).toBe(true);
   const main=legacy?FORGOTTEN_SAVE_KEY:FORGOTTEN_WORLD_SAVE_KEY,backup=legacy?FL_LEGACY_BACKUP_KEY:FL_WORLD_BACKUP_KEY;
   expect(s.writes).toEqual([backup,main]);expect(s.getItem(main)).toBe(c.canonicalRaw);expect(s.getItem(backup)).toBe(c.canonicalRaw);
   expect(FL_PORTABLE_KEYS.filter(k=>s.getItem(k)!==null)).toHaveLength(2);
   expect(s.getItem('lb_fl_adventure_ledger_v1')).toBe('unrelated');expect(s.getItem('classic-profile')).toBe('unrelated');
   const e=flExportPortableSave(s,987654);expect(e.ok).toBe(true);if(!e.ok)throw new Error(e.reason);
   const target=new Store();expect((await flImportPortableSave(target,locked,e.raw,true)).ok).toBe(true);
   expect(target.getItem(main)).toBe(c.canonicalRaw);expect(target.getItem(backup)).toBe(c.canonicalRaw);
  }
 });
 it('refuses any existing key, even empty/corrupt; refuses on fresh state arriving before lock',async()=>{
  for(const key of FL_PORTABLE_KEYS)for(const value of ['', 'corrupt',green]){
   const s=new Store();s.values.set(key,value);const before=[...s.values];
   expect(await flImportPortableSave(s,locked,rebirth,true)).toEqual({ok:false,reason:'occupied'});
   expect(s.writes).toEqual([]);expect([...s.values]).toEqual(before);
  }
  const s=new Store(),delayed:FlPortableLockRequest=async(name,_opts,cb)=>{s.values.set(FORGOTTEN_SAVE_KEY,'another writer');return cb({name,mode:'exclusive'});};
  expect(await flImportPortableSave(s,delayed,green,true)).toEqual({ok:false,reason:'occupied'});
 });
 it('cancel, unavailable, denied, busy and nonexclusive lock write nothing',async()=>{
  const s=new Store();
  expect(await flImportPortableSave(s,locked,green,false)).toEqual({ok:false,reason:'cancelled'});
  expect(await flImportPortableSave(s,undefined,green,true)).toEqual({ok:false,reason:'lockUnavailable'});
  expect(await flImportPortableSave(s,async()=>{throw Error('denied');},green,true)).toEqual({ok:false,reason:'lockUnavailable'});
  expect(await flImportPortableSave(s,async(_n,_o,cb)=>cb(null),green,true)).toEqual({ok:false,reason:'busy'});
  expect(await flImportPortableSave(s,async(name,_o,cb)=>cb({name,mode:'shared'}),green,true)).toEqual({ok:false,reason:'lockUnavailable'});
  expect(s.writes).toEqual([]);expect(s.values.size).toBe(0);
 });
 it('rolls back own exact first successful write if second quota write fails; never deletes unrelated data',async()=>{
  const s=new Store();s.values.set('unrelated','keep');
  s.setItem=(k,v)=>{if(k===FORGOTTEN_SAVE_KEY)throw Error('quota');s.writes.push(k);s.values.set(k,v);};
  expect(await flImportPortableSave(s,locked,green,true)).toEqual({ok:false,reason:'write'});
  expect(s.removed).toEqual([FL_LEGACY_BACKUP_KEY]);expect([...s.values]).toEqual([['unrelated','keep']]);
 });
 it('preserves competing bytes and never overwrites competing new keys when writes conflict',async()=>{
  const s=new Store();
  s.setItem=(k,v)=>{s.writes.push(k);s.values.set(k,v);s.values.set(FORGOTTEN_WORLD_SAVE_KEY,'other writer');};
  expect(await flImportPortableSave(s,locked,green,true)).toEqual({ok:false,reason:'verify'});
  expect(s.writes).toEqual([FL_LEGACY_BACKUP_KEY]);expect(s.removed).toEqual([FL_LEGACY_BACKUP_KEY]);expect(s.getItem(FORGOTTEN_WORLD_SAVE_KEY)).toBe('other writer');
  const t=new Store();t.setItem=(k,v)=>{t.writes.push(k);t.values.set(k,k===FL_LEGACY_BACKUP_KEY?'replacement':v);};
  expect(await flImportPortableSave(t,locked,green,true)).toEqual({ok:false,reason:'verify'});expect(t.getItem(FL_LEGACY_BACKUP_KEY)).toBe('replacement');expect(t.removed).toEqual([]);
 });
 it('reports rollback failure rather than claiming success or deletion',async()=>{
  const s=new Store();s.setItem=(k,v)=>{if(k===FORGOTTEN_SAVE_KEY)throw Error('quota');s.values.set(k,v);};
  s.removeItem=()=>{throw Error('denied');};
  expect(await flImportPortableSave(s,locked,green,true)).toEqual({ok:false,reason:'rollback'});expect(s.getItem(FL_LEGACY_BACKUP_KEY)).toBe(preview(green).canonicalRaw);
 });
 it('rejects malformed, future, dangerous, huge and forged envelope input before writes',async()=>{
  const s=new Store(),v=JSON.parse(green);
  const wrapper={format:FL_PORTABLE_FORMAT,version:1,exportedAt:12,source:'v1-primary',payload:v};
  for(const raw of ['null','[]','{','{"v":5}',JSON.stringify({...wrapper,version:2}),JSON.stringify({...wrapper,source:'v2-primary'}),JSON.stringify({...wrapper,exportedAt:-1}),JSON.stringify({...wrapper,extra:true}),JSON.stringify({...v,unlockedSlots:5}),JSON.stringify(v).slice(0,-1)+',"__proto__":{"polluted":true}}','{"v":1,"x":1e999}','{"v":1,"x":'+ '['.repeat(40)+'0'+']'.repeat(40)+'}']){
   expect(await flImportPortableSave(s,locked,raw,true)).toEqual({ok:false,reason:'invalid'});
  }
  expect(await flImportPortableSave(s,locked,'я'.repeat(Math.floor(FL_PORTABLE_MAX_BYTES/2)+1),true)).toEqual({ok:false,reason:'tooLarge'});expect(s.writes).toEqual([]);
 });
});
