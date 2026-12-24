import {describe,it,expect} from 'vitest';
import {BACKUP_FORMAT,BACKUP_KEYS,applyBackup,exportBackup,planBackup,readBackup,type BackupStore} from '../../debug-view/src/profileBackup';
import {PROFILE_KEY,freshProfile,awardCampaign} from '../../debug-view/src/mastery';
import {FL_ADVENTURE_LEDGER_KEY as ALBUM,parseAdventureLedger} from '../src/forgottenAdventureLedger';
import {FORGOTTEN_SAVE_KEY} from '../src/forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY,FL_LEGACY_BACKUP_KEY} from '../src/forgottenWorldStorage';

const WORLD=[FORGOTTEN_SAVE_KEY,FL_LEGACY_BACKUP_KEY,FORGOTTEN_WORLD_SAVE_KEY,FL_WORLD_BACKUP_KEY] as const;
class Mem implements BackupStore{
  m=new Map<string,string>();writes:string[]=[];fail:string|null=null;
  getItem(k:string){return this.m.get(k)??null;}
  setItem(k:string,v:string){if(k===this.fail)throw Error('quota');this.writes.push(k);this.m.set(k,v);}
  removeItem(k:string){this.writes.push(k);this.m.delete(k);}
  put(k:string,v:unknown){this.m.set(k,JSON.stringify(v));}
}
const backup=(value:unknown)=>readBackup(JSON.stringify({format:BACKUP_FORMAT,version:1,createdAt:1,sections:{[ALBUM]:value}}));
const preserved=(s:Mem)=>WORLD.map(k=>s.getItem(k));
const seedWorld=(s:Mem)=>WORLD.forEach((k,i)=>s.m.set(k,'  {"opaqueWorldFixture":'+i+'}  '));
const current=(s:Mem)=>{const r=parseAdventureLedger(s.getItem(ALBUM));if(!r.ok)throw Error('invalid album');return r.ledger;};

describe('portable cosmetic adventure album only',()=>{
 it('exports canonical v1/v2 without any Forgotten world key or currency and keeps the four world bytes',()=>{
   for(const sourceAlbum of [{v:1,stealth:{west:33}},{v:2,stealth:{west:33},caravan:{'ore:aid':true}}]){
     const s=new Mem(),dst=new Mem();seedWorld(s);seedWorld(dst);s.put(ALBUM,sourceAlbum);
     const sourceWorld=preserved(s),destWorld=preserved(dst),exported=exportBackup(s,2);
     expect(exported.skipped).toEqual([]);expect(Object.keys(exported.backup.sections)).toEqual([ALBUM]);
     expect(WORLD.every(k=>!BACKUP_KEYS.includes(k as any))).toBe(true);
     expect(JSON.stringify(exported.backup)).not.toContain('opaqueWorldFixture');
     const imported=readBackup(JSON.stringify(exported.backup))!;
     expect(applyBackup(dst,planBackup(dst,imported))).toBe('ok');expect(current(dst)).toEqual(sourceAlbum);
     expect(preserved(s)).toEqual(sourceWorld);expect(preserved(dst)).toEqual(destWorld);expect(s.writes).toEqual([]);expect(dst.writes).toEqual([ALBUM]);
   }
 });
 it('merges route minimums and medal union, retaining the local v2 on older/equal or v1 import',()=>{
   const s=new Mem();seedWorld(s);const world=preserved(s);
   s.put(ALBUM,{v:1,stealth:{west:20,center:70}});
   let p=planBackup(s,backup({v:2,stealth:{west:40,center:30,east:50},caravan:{'ore:aid':true}})!);
   expect(p.changes.map(c=>c.key)).toEqual([ALBUM]);expect(applyBackup(s,p)).toBe('ok');
   expect(current(s)).toEqual({v:2,stealth:{west:20,center:30,east:50},caravan:{'ore:aid':true}});
   p=planBackup(s,backup({v:2,stealth:{west:10,east:70},caravan:{'ore:aid':true,'refuge:return':true}})!);
   expect(applyBackup(s,p)).toBe('ok');
   expect(current(s)).toEqual({v:2,stealth:{west:10,center:30,east:50},caravan:{'ore:aid':true,'refuge:return':true}});
   const raw=' { "v":2,"stealth":{"east":50,"center":30,"west":10},"caravan":{"refuge:return":true,"ore:aid":true} } ';
   s.m.set(ALBUM,raw);s.writes=[];
   for(const old of [{v:1,stealth:{west:10,center:31}},{v:2,stealth:{west:10},caravan:{'ore:aid':true}},{v:1,stealth:{}}]){
     p=planBackup(s,backup(old)!);expect(p.changes).toEqual([]);expect(applyBackup(s,p)).toBe('ok');
   }
   expect(s.getItem(ALBUM)).toBe(raw);expect(s.writes).toEqual([]);expect(preserved(s)).toEqual(world);
 });
 it('does not rewrite equal/worse v1 bytes or create an empty album',()=>{
   const s=new Mem();s.m.set(ALBUM,' { "v":1,"stealth":{"west":12} } ');const raw=s.getItem(ALBUM);
   const old=backup({v:1,stealth:{west:13}})!;
   expect(planBackup(s,old).changes).toEqual([]);expect(s.getItem(ALBUM)).toBe(raw);expect(s.writes).toEqual([]);
   const fresh=new Mem();expect(planBackup(fresh,backup({v:1,stealth:{}})!).changes).toEqual([]);expect(fresh.getItem(ALBUM)).toBeNull();
 });
 it('rejects malformed source strictly, omits malformed exports and skips corrupt local bytes',()=>{
   for(const bad of [
    {v:3,stealth:{}},{v:1,stealth:{north:1}},{v:1,stealth:{west:0}},{v:1,stealth:{west:1.5}},
    {v:1,stealth:{west:1000001}},{v:1,stealth:{},caravan:{}},{v:2,stealth:{},caravan:{}},
    {v:2,stealth:{},caravan:{'ore:aid':false}},{v:2,stealth:{},caravan:{'ore:unknown':true}},
    {v:2,stealth:{},caravan:{'ore:aid':true},gold:99},{v:2,stealth:{},caravan:{'ore:aid':1}}
   ]){
     expect(backup(bad)).toBeNull();const s=new Mem();s.put(ALBUM,bad);expect(exportBackup(s,2).skipped).toEqual([ALBUM]);const raw=s.getItem(ALBUM);
     const p=planBackup(s,backup({v:1,stealth:{west:3}})!);expect(p.skipped).toBe(1);expect(p.changes).toEqual([]);expect(s.getItem(ALBUM)).toBe(raw);
   }
   for(const key of WORLD)expect(readBackup(JSON.stringify({format:BACKUP_FORMAT,version:1,createdAt:1,sections:{[key]:{v:4}}}))).toBeNull();
 });
 it('uses existing preview CAS and rollback when a concurrent album change or quota hits',()=>{
   const incoming=new Mem();
   incoming.put(PROFILE_KEY,awardCampaign(freshProfile(),'mage',1,50,true).profile);
   incoming.put(ALBUM,{v:2,stealth:{west:7},caravan:{'ore:return':true}});
   const b=readBackup(JSON.stringify(exportBackup(incoming,1).backup))!;
   const s=new Mem();seedWorld(s);s.put(ALBUM,{v:1,stealth:{west:20}});const world=preserved(s);
   const preview=planBackup(s,b);const concurrent='{"v":1,"stealth":{"west":5}}';s.m.set(ALBUM,concurrent);
   expect(applyBackup(s,preview)).toBe('changed');expect(s.getItem(ALBUM)).toBe(concurrent);expect(s.writes).toEqual([]);
   s.fail=ALBUM;const refreshed=planBackup(s,b);expect(applyBackup(s,refreshed)).toBe('failed');expect(s.getItem(PROFILE_KEY)).toBeNull();
   expect(s.getItem(ALBUM)).toBe(concurrent);expect(preserved(s)).toEqual(world);
   const racing=new class extends Mem{override setItem(k:string,v:string){super.setItem(k,v);if(k===PROFILE_KEY)this.m.set(ALBUM,concurrent);}};
   seedWorld(racing);const rw=preserved(racing);expect(applyBackup(racing,planBackup(racing,b))).toBe('changed');
   expect(racing.getItem(PROFILE_KEY)).toBeNull();expect(racing.getItem(ALBUM)).toBe(concurrent);expect(preserved(racing)).toEqual(rw);
 });
 it('merges v3 trial medals across v1/v2/v3 and never downgrades on older imports',()=>{
   const s=new Mem();seedWorld(s);const world=preserved(s);
   s.put(ALBUM,{v:1,stealth:{west:15}});
   const first=backup({v:3,stealth:{west:30,center:12},caravan:{},trials:{'frost-dragon':true}})!;
   expect(first).not.toBeNull();expect(applyBackup(s,planBackup(s,first))).toBe('ok');
   expect(current(s)).toEqual({v:3,stealth:{west:15,center:12},caravan:{},trials:{'frost-dragon':true}});
   const olderSchemaNewMedal=backup({v:2,stealth:{east:21,west:9},caravan:{'ore:aid':true}})!;
   expect(applyBackup(s,planBackup(s,olderSchemaNewMedal))).toBe('ok');
   expect(current(s)).toEqual({v:3,stealth:{west:9,center:12,east:21},caravan:{'ore:aid':true},trials:{'frost-dragon':true}});
   const newer=backup({v:3,stealth:{center:20,east:11},caravan:{'refuge:return':true},trials:{'crystal-defense':true}})!;
   expect(applyBackup(s,planBackup(s,newer))).toBe('ok');
   const merged={v:3,stealth:{west:9,center:12,east:11},caravan:{'ore:aid':true,'refuge:return':true},trials:{'frost-dragon':true,'crystal-defense':true}};
   expect(current(s)).toEqual(merged);
   const raw=' { "v":3,"stealth":{"east":11,"center":12,"west":9},"trials":{"crystal-defense":true,"frost-dragon":true},"caravan":{"refuge:return":true,"ore:aid":true} } ';
   s.m.set(ALBUM,raw);s.writes=[];
   for(const old of [first,olderSchemaNewMedal,newer,backup({v:1,stealth:{west:9}})!]){
     expect(planBackup(s,old).changes).toEqual([]);expect(applyBackup(s,planBackup(s,old))).toBe('ok');
   }
   expect(s.getItem(ALBUM)).toBe(raw);expect(s.writes).toEqual([]);expect(preserved(s)).toEqual(world);
   const exported=exportBackup(s,4);expect(exported.skipped).toEqual([]);expect(exported.backup.sections[ALBUM]).toEqual(merged);
   const fresh=new Mem();seedWorld(fresh);const fw=preserved(fresh);
   expect(applyBackup(fresh,planBackup(fresh,readBackup(JSON.stringify(exported.backup))!))).toBe('ok');
   expect(current(fresh)).toEqual(merged);expect(preserved(fresh)).toEqual(fw);
 });
 it('strictly rejects malformed v3 trial medals and skips corrupt local v3',()=>{
   for(const bad of [
     {v:3,stealth:{},caravan:{},trials:{}},
     {v:3,stealth:{},caravan:{},trials:{'crystal-defense':false}},
     {v:3,stealth:{},caravan:{},trials:{'frost-dragon':1}},
     {v:3,stealth:{},caravan:{},trials:{'unknown-trial':true}},
     {v:3,stealth:{},caravan:{'ore:aid':false},trials:{'frost-dragon':true}},
     {v:3,stealth:{west:1000001},caravan:{},trials:{'frost-dragon':true}},
     {v:3,stealth:{},trials:{'frost-dragon':true}},
     {v:3,stealth:{},caravan:{},trials:{'frost-dragon':true},xp:123},
     {v:2,stealth:{},caravan:{'ore:aid':true},trials:{'frost-dragon':true}}
   ]){
     expect(backup(bad)).toBeNull();const s=new Mem();s.put(ALBUM,bad);const raw=s.getItem(ALBUM);
     expect(exportBackup(s,5).skipped).toEqual([ALBUM]);
     const p=planBackup(s,backup({v:3,stealth:{},caravan:{},trials:{'crystal-defense':true}})!);
     expect(p.skipped).toBe(1);expect(p.changes).toEqual([]);expect(s.getItem(ALBUM)).toBe(raw);expect(s.writes).toEqual([]);
   }
 });
});
