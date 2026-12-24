import {it,expect} from 'vitest';
import {FIRE_LANDS_MAP as map, type FireLandsGate} from '../src/forgottenFireLandsMap';
import {flGridCombatReach,flGridPath} from '../src/forgottenRegionalCombat';
import {FL_FIRE_LANDMARKS,flFireDiscover,flFireValidateLandmarks,flFireCrossingSeal,type FlFireLandmarkId} from '../src/forgottenFireLandsLandmarks';
import {flCreateFireLands,flFireMove,flFirePath,flReadFireLands,flFireLandsPreservesProgress} from '../src/forgottenFireLandsCombat';
it('binds eleven true accessible sites including all six actual lava crossings',()=>{
 expect(FL_FIRE_LANDMARKS).toHaveLength(11);
 const gates=new Set<FireLandsGate>(),grid={width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)};
 let found:FlFireLandmarkId[]=[];
 for(const l of FL_FIRE_LANDMARKS){expect(l.p).toEqual(map.sites.find(x=>x.id===l.sourceId)?.p);const path=flGridPath(grid,map.home,l.p);expect(path.length).toBeGreaterThan(0);for(const p of path)found=flFireDiscover(found,p,gates);expect(found).toContain(l.id);}
 expect(found).toHaveLength(11);expect(flFireValidateLandmarks(found,gates)).toBe(true);expect(flFireCrossingSeal(found)).toBe(true);
 const crossings=FL_FIRE_LANDMARKS.filter(l=>l.sourceId.includes('Bridge')||l.sourceId.endsWith('magmaCrossing'));
 expect(crossings).toHaveLength(6);expect(crossings.every(l=>map.terrain(l.p)==='bridge')).toBe(true);
 expect(flFireCrossingSeal(found.filter(id=>id!==crossings[0].id))).toBe(false);
 for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y};expect(flFireDiscover([],p,gates)).toEqual(FL_FIRE_LANDMARKS.filter(l=>flGridCombatReach(grid,p,l.p,2)).map(l=>l.id));}
});
it('actual movement discovers lore without altering missions, gates, kills or resource nodes; migration and rollback',()=>{
 const s=flCreateFireLands(),old=structuredClone(s);
 for(const l of FL_FIRE_LANDMARKS)for(const p of flFirePath(s,l.p))expect(flFireMove(s,p)).toBe(true);
 expect(s.landmarks).toHaveLength(11);expect(s.stage).toBe(0);expect(s.claimed).toEqual([]);expect(s.kills).toEqual(old.kills);expect(s.nodes).toEqual(old.nodes);expect(flReadFireLands(s)).toEqual(s);expect(flFireLandsPreservesProgress(old,s)).toBe(true);
 const {landmarks,...legacy}=s;expect(flReadFireLands(legacy)?.landmarks).toEqual([]);
 for(const v of [null,{},[landmarks[0],landmarks[0]],['fire:landmark:ember1'],['frost:landmark:lowerPass']])expect(flReadFireLands({...legacy,landmarks:v})).toBeNull();
 expect(flFireLandsPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
});
it('both optional local fields migrate only when absent, reject invalid explicit data',()=>{
 const s=flCreateFireLands();const {landmarks,contracts,...legacy}=s;
 expect(flReadFireLands(legacy)).toEqual(s);
 expect(flReadFireLands({...legacy,landmarks:null,contracts})).toBeNull();
 expect(flReadFireLands({...legacy,landmarks,contracts:null})).toBeNull();
 for(const p of flFirePath(s,FL_FIRE_LANDMARKS[0].p))expect(flFireMove(s,p)).toBe(true);
 expect(s.landmarks).toContain(FL_FIRE_LANDMARKS[0].id);expect(flReadFireLands(s)).toEqual(s);
 expect(flFireLandsPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
});
