import {it,expect} from 'vitest';
import fs from 'node:fs';
import {regionMapDestination} from '../../debug-view/src/forgottenMapDestination';
import {FIRE_LANDS_MAP} from '../src/forgottenFireLandsMap';import {CHAOS_LANDS_MAP} from '../src/forgottenChaosLandsMap';
import {flReadFireLands,flFireGrid,flFirePath} from '../src/forgottenFireLandsCombat';import {flReadChaosLands,flChaosGrid,flChaosPath} from '../src/forgottenChaosLandsCombat';
import {flGridDistance} from '../src/forgottenRegionalCombat';
import type {FlPoint} from '../src/forgottenLands';
const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8'));
function verify(hero:FlPoint,base:FlPoint,portal:FlPoint,water:FlPoint,walkable:(p:FlPoint)=>boolean,path:(p:FlPoint,r:number)=>FlPoint[]){
 expect(walkable(base)).toBe(false);const route=path(base,1),end=route.at(-1)!;expect(route.length).toBeGreaterThan(0);expect(regionMapDestination(base,hero,walkable,path,base)).toEqual(end);expect(walkable(end)).toBe(true);expect(flGridDistance(end,base)).toBe(1);expect(route.every(walkable)).toBe(true);
 expect(walkable(water)).toBe(false);expect(regionMapDestination(water,hero,walkable,path,base)).toBeNull();
 expect(walkable(portal)).toBe(true);expect(regionMapDestination(portal,hero,walkable,path,base)).toEqual(portal);
 expect(regionMapDestination(base,end,walkable,()=>[],base)).toEqual(end);
}
it('Fire real base marker blocked, adjacent reachable approach; lava ignored and return stone exact',()=>{const s=flReadFireLands(raw.active.regions.fire)!;s.hero={x:22,y:30};const g=flFireGrid(s);verify(s.hero,FIRE_LANDS_MAP.objects[0].p,FIRE_LANDS_MAP.objects.find(o=>o.id==='fire:portal')!.p,{x:13,y:27},g.walkable,(p,r)=>flFirePath(s,p,r));});
it('Chaos real base marker blocked, adjacent reachable approach; void ignored and return stone exact',()=>{const s=flReadChaosLands(raw.active.regions.chaos)!;s.hero={x:24,y:20};const g=flChaosGrid(s);verify(s.hero,CHAOS_LANDS_MAP.objects[0].p,CHAOS_LANDS_MAP.objects.find(o=>o.id==='chaos:portal')!.p,{x:50,y:20},g.walkable,(p,r)=>flChaosPath(s,p,r));});
