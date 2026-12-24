import {describe,it,expect} from 'vitest';
import {CHAOS_LANDS_MAP as map,type ChaosLandsGate} from '../src/forgottenChaosLandsMap';
import {flCreateChaosLands} from '../src/forgottenChaosLandsCombat';
import {CHAOS_LANDS_ART} from '../../debug-view/src/forgottenChaosLandsArt';
import {CHAOS_MOB_ART,chaosRegionTileDecor,chaosTerrainSprite,chaosObjectSprite,chaosSiteSprite,chaosMapOnlySite,paintChaosDeck} from '../../debug-view/src/forgottenChaosRenderData';
import {chaosHudModel,chaosGoalLabel} from '../../debug-view/src/forgottenChaosHud';
describe('Chaos actual map render binding',()=>{
 it('draws only actual bridges, blocked tiles, and art for all actual roles',()=>{
  const all:ReadonlySet<ChaosLandsGate>=new Set(['rift','god']),used=new Set<string>();let count=0,links=0;
  for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){
   const p={x,y};
   for(const gates of [new Set<ChaosLandsGate>(),new Set<ChaosLandsGate>(['rift']),new Set<ChaosLandsGate>(['god']),all]){
    const d=chaosRegionTileDecor(p,gates);expect(d.bridge).toEqual(map.bridgeLinks(p));expect(d.locked).toBe(map.walkable(p,all)&&!map.walkable(p,gates));expect(d.trunk).toBe(map.trunk(p));expect(d.terrain).toBe(map.terrain(p));
   }
   const t=chaosTerrainSprite(p);expect(!!t).toBe(map.trunk(p));if(t)used.add(t.art);
   const b=map.bridgeLinks(p);if(b.length){count++;links+=b.length;}
  }
  for(const o of map.objects){const a=chaosObjectSprite(o.id,all);expect(a).toBeTruthy();used.add(a!.art);}
  for(const o of map.sites){const a=chaosSiteSprite(o.id);if(a){expect(map.walkable(o.p,all)).toBe(true);used.add(a.art);}if(chaosMapOnlySite(o.id))expect(a).toBeNull();}
  for(const m of map.spawns)used.add(CHAOS_MOB_ART[m.species].art);
  expect([...used].sort()).toEqual(Object.keys(CHAOS_LANDS_ART).sort());expect(used.size).toBe(21);
  expect(count).toBeGreaterThan(0);expect(links).toBeGreaterThan(count);console.log('Actual Chaos bridges',count,'arms',links);
 });
 it('correctly paints only actual directional arms',()=>{
  const calls:number[][]=[],c={fillStyle:'',fillRect:(...r:number[])=>calls.push(r)};
  paintChaosDeck(c,{x:0,y:0,w:100,h:100},['n','e'],true);
  expect(calls).toEqual([[24,24,52,52],[24,0,52,24],[76,24,24,52]]);
 });
 it('initial objective is real and localized; never shows unlocked region if inactive',()=>{
  const s=flCreateChaosLands();const en=(_ru:string,en:string)=>en,ru=(ru:string)=>ru;
  expect(chaosHudModel(s,{active:true,completed:false,side:false},en).detail).toBe('Speak to: Reality keeper');
  expect(chaosHudModel(s,{active:true,completed:false,side:false},ru).detail).toContain('Хранитель');
  expect(chaosHudModel(s,{active:false,completed:false,side:false},en).enabled).toBe(false);
  expect(chaosGoalLabel(null,en)).toBeNull();
 });
});
