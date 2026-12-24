import {it,expect} from 'vitest';
import {FROST_MOUNTAINS_MAP as map, type FrostMountainsGate} from '../src/forgottenFrostMountainsMap';
import {flGridCombatReach,flGridPath} from '../src/forgottenRegionalCombat';
import {FL_FROST_LANDMARKS,flFrostDiscover,flFrostValidateLandmarks,flFrostPassSeal,type FlFrostLandmarkId} from '../src/forgottenFrostMountainsLandmarks';
import {flCreateFrostMountains,flFrostMove,flFrostPath,flReadFrostMountains,flFrostMountainsPreservesProgress} from '../src/forgottenFrostMountainsCombat';
it('binds ten real sites; only canonical accessible sites discover, no fake locked paths',()=>{
 expect(FL_FROST_LANDMARKS).toHaveLength(10);
 for(const l of FL_FROST_LANDMARKS)expect(l.p).toEqual(map.sites.find(x=>x.id===l.sourceId)?.p);
 for(const gates of [new Set<FrostMountainsGate>(),new Set<FrostMountainsGate>(['lowerPermit']),new Set<FrostMountainsGate>(['lowerPermit','highPermit'])]){
  const grid={width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)};
  let found:FlFrostLandmarkId[]=[];
  for(const l of FL_FROST_LANDMARKS.filter(x=>!x.gate||gates.has(x.gate))){
   const path=flGridPath(grid,map.home,l.p);expect(path.length).toBeGreaterThan(0);for(const p of path)found=flFrostDiscover(found,p,gates);expect(found).toContain(l.id);
  }
  expect(found).toHaveLength(FL_FROST_LANDMARKS.filter(x=>!x.gate||gates.has(x.gate)).length);
  expect(flFrostValidateLandmarks(found,gates)).toBe(true);
  for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y};expect(flFrostDiscover([],p,gates)).toEqual(FL_FROST_LANDMARKS.filter(l=>(!l.gate||gates.has(l.gate))&&flGridCombatReach(grid,p,l.p,2)).map(l=>l.id));}
  expect(flFrostPassSeal(found)).toBe(gates.has('highPermit'));
 }
});
it('actual movement discovers only accessible lore; absent-only migration and rollback rejection',()=>{
 const s=flCreateFrostMountains(),old=structuredClone(s);
 for(const l of FL_FROST_LANDMARKS.filter(l=>!l.gate))for(const p of flFrostPath(s,l.p))expect(flFrostMove(s,p)).toBe(true);
 expect(s.landmarks).toHaveLength(3);expect(s.stage).toBe(0);expect(s.claimed).toEqual([]);expect(s.kills).toEqual(old.kills);expect(flReadFrostMountains(s)).toEqual(s);expect(flFrostMountainsPreservesProgress(old,s)).toBe(true);
 const {landmarks,...legacy}=s;expect(flReadFrostMountains(legacy)?.landmarks).toEqual([]);
 for(const v of [null,{},[landmarks[0],landmarks[0]],['frost:landmark:highPass'],['marsh:landmark:westBridge']])expect(flReadFrostMountains({...legacy,landmarks:v})).toBeNull();
 expect(flFrostMountainsPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
});
it('both new local fields migrate absent-only, reject malformed fields and preserve navigation discoveries',()=>{
 const s=flCreateFrostMountains();const {landmarks,contracts,...legacy}=s;
 expect(flReadFrostMountains(legacy)).toEqual(s);
 expect(flReadFrostMountains({...legacy,landmarks:null,contracts})).toBeNull();
 expect(flReadFrostMountains({...legacy,landmarks,contracts:null})).toBeNull();
 for(const p of flFrostPath(s,FL_FROST_LANDMARKS[0].p))expect(flFrostMove(s,p)).toBe(true);
 expect(s.landmarks).toContain(FL_FROST_LANDMARKS[0].id);
 expect(flReadFrostMountains(s)).toEqual(s);
 expect(flFrostMountainsPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
});
