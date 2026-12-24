import {describe,it,expect} from 'vitest';
import {CURSED_MARSH_MAP,type CursedMarshGate} from '../src/forgottenCursedMarshMap';
import {flGridPath,flGridCombatReach} from '../src/forgottenRegionalCombat';
import {createFlRegionLandmarkCatalog} from '../src/forgottenRegionLandmarkCatalog';
import {FL_MARSH_LANDMARKS,flMarshDiscover,flMarshValidateLandmarks,flMarshFourCrossings,flMarshChronicleGoal,type FlMarshLandmarkId} from '../src/forgottenCursedMarshLandmarks';
const gates=new Set<CursedMarshGate>(),map=CURSED_MARSH_MAP;
const grid={width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)};
describe('Marsh chronicle independent of story',()=>{
it('binds all eight real sources and traverses cardinal paths with gates closed',()=>{
 expect(map.ready).toBe(true);expect(FL_MARSH_LANDMARKS).toHaveLength(8);
 let known:FlMarshLandmarkId[]=[],hero=map.home;
 for(const site of FL_MARSH_LANDMARKS){
 const source=map.sites.find(s=>s.id===site.sourceId)!;
 expect(site.p).toEqual(source.p);expect(site.name).toBe(source.name);expect(site.en).toBe(source.en);
 const path=flGridPath(grid,hero,site.p);expect(path.length).toBeGreaterThan(0);
 for(const p of path)known=flMarshDiscover(known,p,gates);
 expect(known).toContain(site.id);hero=site.p;
 }
 expect(known).toHaveLength(8);expect(flMarshFourCrossings(known)).toBe(true);expect(flMarshChronicleGoal(known)).toBeNull();
 expect(flMarshValidateLandmarks(JSON.parse(JSON.stringify(known)),gates)).toBe(true);
});
it('never discovers through water, cliffs, or gate tiles',()=>{
 for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){
 const p={x,y};const found=flMarshDiscover([],p,gates);
 expect(found).toEqual(FL_MARSH_LANDMARKS.filter(s=>flGridCombatReach(grid,p,s.p,2)).map(s=>s.id));
 if(!grid.walkable(p))expect(found).toEqual([]);
 }
 expect(flMarshDiscover([],{x:38,y:7},gates)).toEqual([]);
 expect(flMarshDiscover([],{x:36,y:27},gates)).toEqual([]);
});
it('rejects corrupted snapshots, foreign IDs, and fake gate lore',()=>{
 const west='marsh:landmark:westBridge';
 for(const v of [null,{},[west,west],['crystal:landmark:tunnelN'],['marsh:landmark:ward1'],['marsh:landmark:secretChest']])expect(flMarshValidateLandmarks(v,gates)).toBe(false);
 expect(flMarshValidateLandmarks([],gates)).toBe(true);
 expect(flMarshFourCrossings([west])).toBe(false);
 expect(()=>createFlRegionLandmarkCatalog('marsh',map,[{sourceId:'marsh:ward1',ru:'x',descEn:'y'}],['crypt','necromancer'])).toThrow();
});
});
import {flCreateCursedMarsh,flReadCursedMarsh,flMarshPath,flMarshMove,flCursedMarshPreservesProgress,flMarshGates} from '../src/forgottenCursedMarshCombat';
it('discovers solely by actual movement while no story actions or gates are taken; strict local legacy and rollback',()=>{
 const s=flCreateCursedMarsh(),old=structuredClone(s);
 for(const l of FL_MARSH_LANDMARKS){
  for(const p of flMarshPath(s,l.p))expect(flMarshMove(s,p)).toBe(true);
  expect(s.landmarks).toContain(l.id);expect(flReadCursedMarsh(s)).toEqual(s);
 }
 expect(s.stage).toBe(0);expect(s.claimed).toEqual([]);expect(s.kills).toEqual(old.kills);expect(s.nodes).toEqual(old.nodes);expect(flMarshGates(s).size).toBe(0);
 expect(flMarshFourCrossings(s.landmarks)).toBe(true);expect(flCursedMarshPreservesProgress(old,s)).toBe(true);
 const {landmarks,...legacy}=s;expect(flReadCursedMarsh(legacy)?.landmarks).toEqual([]);
 for(const v of [null,{},[landmarks[0],landmarks[0]],['marsh:landmark:ward1'],['deadforest:landmark:westBridge']])
  expect(flReadCursedMarsh({...legacy,landmarks:v})).toBeNull();
 expect(flCursedMarshPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
 expect(flMarshMove(s,{x:38,y:7})).toBe(false);
});
it('both fields migrate absent-only, reject explicit null, and preserve claimed contracts as well as discovery',()=>{
 const s=flCreateCursedMarsh();const {landmarks,contracts,...legacy}=s;
 expect(flReadCursedMarsh(legacy)).toEqual(s);
 expect(flReadCursedMarsh({...legacy,landmarks:null,contracts})).toBeNull();
 expect(flReadCursedMarsh({...legacy,landmarks,contracts:null})).toBeNull();
 for(const p of flMarshPath(s,FL_MARSH_LANDMARKS[0].p))expect(flMarshMove(s,p)).toBe(true);
 expect(s.landmarks).toContain(FL_MARSH_LANDMARKS[0].id);expect(flReadCursedMarsh(s)).toEqual(s);
 expect(flCursedMarshPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
});
