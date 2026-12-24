import {it,expect} from 'vitest';
import {CHAOS_LANDS_MAP as map, type ChaosLandsGate} from '../src/forgottenChaosLandsMap';
import {flGridCombatReach,flGridPath} from '../src/forgottenRegionalCombat';
import {FL_CHAOS_LANDMARKS,flChaosDiscover,flChaosValidateLandmarks,flChaosCrossingSeal,type FlChaosLandmarkId} from '../src/forgottenChaosLandsLandmarks';
import {flCreateChaosLands,flChaosMove,flChaosPath,flReadChaosLands,flChaosLandsPreservesProgress,flChaosGates} from '../src/forgottenChaosLandsCombat';
import {renderChaosChronicle} from '../../debug-view/src/forgottenChaosChronicle';
it('binds exactly twelve actual accessible sites including six named route links',()=>{
 expect(FL_CHAOS_LANDMARKS).toHaveLength(map.sites.length);expect(FL_CHAOS_LANDMARKS).toHaveLength(12);
 const gates=new Set<ChaosLandsGate>(),grid={width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)};
 let found:FlChaosLandmarkId[]=[];
 for(const l of FL_CHAOS_LANDMARKS){expect(l.p).toEqual(map.sites.find(x=>x.id===l.sourceId)?.p);const path=flGridPath(grid,map.home,l.p);expect(path.length).toBeGreaterThan(0);for(const p of path)found=flChaosDiscover(found,p,gates);expect(found).toContain(l.id);}
 expect(found).toHaveLength(12);expect(flChaosValidateLandmarks(found,gates)).toBe(true);expect(flChaosCrossingSeal(found)).toBe(true);
 const crossings=FL_CHAOS_LANDMARKS.filter(l=>l.sourceId.includes('Bridge'));
 expect(crossings).toHaveLength(6);expect(crossings.map(l=>map.terrain(l.p))).toEqual(['bridge','road','road','road','bridge','bridge']);
 expect(flChaosCrossingSeal(found.filter(id=>id!==crossings[0].id))).toBe(false);
 for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y};expect(flChaosDiscover([],p,gates)).toEqual(FL_CHAOS_LANDMARKS.filter(l=>flGridCombatReach(grid,p,l.p,2)).map(l=>l.id));}
});
it('actual moves earn optional discoveries without modifying mission flags, kills, resources or gates',()=>{
 const s=flCreateChaosLands(),old=structuredClone(s);
 for(const l of FL_CHAOS_LANDMARKS)for(const p of flChaosPath(s,l.p))expect(flChaosMove(s,p)).toBe(true);
 expect(s.landmarks).toHaveLength(12);expect(s.stage).toBe(0);expect(s.claimed).toEqual([]);expect(s.kills).toEqual(old.kills);expect(s.nodes).toEqual(old.nodes);expect(flChaosGates(s)).toEqual(flChaosGates(old));expect(flReadChaosLands(s)).toEqual(s);expect(flChaosLandsPreservesProgress(old,s)).toBe(true);
 const {landmarks,...legacy}=s;expect(flReadChaosLands(legacy)?.landmarks).toEqual([]);expect(flReadChaosLands(legacy)?.hero).toEqual(s.hero);
 for(const v of [null,{},[landmarks[0],landmarks[0]],['chaos:landmark:bossGate'],['fire:landmark:ashCamp']])expect(flReadChaosLands({...legacy,landmarks:v})).toBeNull();
 expect(flChaosLandsPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
});
it('native localized journal fragment exposes only discovered lore and the next real route',()=>{
 const en=(_:string,e:string)=>e,ru=(r:string)=>r,btn=(a:string,title:string)=>'<button data-act="'+a+'">'+title+'</button>';
 const all=FL_CHAOS_LANDMARKS.map(l=>l.id),gates=new Set<ChaosLandsGate>(),empty=renderChaosChronicle([],gates,en,btn);
 expect(empty).toContain('Chronicle of fragments · 0/12');expect(empty).toContain('data-act="landmark:'+all[0]+'"');expect(empty).not.toContain('data-chaos-landmark=');expect(empty).not.toContain('data-chaos-seal=');
 const done=renderChaosChronicle(all,gates,ru,btn);expect(done).toContain('Летопись осколков · 12/12');expect(done).toContain('Знак шести связей');expect(done).toContain('data-chaos-seal="chaos:seal:sixEchoes"');expect(done).not.toContain('Следующее место:');
 for(const l of FL_CHAOS_LANDMARKS){expect(done).toContain('data-chaos-landmark="'+l.id+'"');expect(done).toContain('data-act="landmark:'+l.id+'"');expect(done).toContain(l.ru);}
});

it('co-migrates absent legacy contracts and landmarks; explicit invalid and rollback fields remain invalid',()=>{
 const s=flCreateChaosLands(),{landmarks,contracts,...legacy}=s;
 expect(flReadChaosLands(legacy)).toEqual(s);expect(flReadChaosLands({...legacy,landmarks:null,contracts})).toBeNull();expect(flReadChaosLands({...legacy,landmarks,contracts:null})).toBeNull();
 for(const p of flChaosPath(s,FL_CHAOS_LANDMARKS[0].p))expect(flChaosMove(s,p)).toBe(true);
 expect(s.contracts).toEqual(contracts);expect(flReadChaosLands(s)).toEqual(s);expect(flChaosLandsPreservesProgress(s,{...s,landmarks:[]})).toBe(false);
});
