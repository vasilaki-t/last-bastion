import {it,expect} from 'vitest';import fs from 'node:fs';
import {flReadChaosLands,flChaosGrid,flChaosEquip} from '../src/forgottenChaosLandsCombat';
import {chaosContractGuide,chaosContractRouteKey} from '../src/forgottenChaosContractGuide';
import {CHAOS_LANDS_MAP as map} from '../src/forgottenChaosLandsMap';
function actual(){const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8'));return {s:flReadChaosLands(raw.active.regions.chaos)!,h:raw.active.hero};}
it('stationary real hunt reuses choice across idle ticks and passive economy, but refreshes movement/death/respawn/range',()=>{
 const {s,h}=actual();s.hero={...map.home};s.contracts.active={id:'chaos:v1:h-voidBoar-3',startKills:{voidBoar:s.kills.voidBoar}};
 const initial=chaosContractRouteKey(s,h),goal=chaosContractGuide(s,h);for(let i=0;i<40;i++){s.tick++;h.gold++;expect(chaosContractRouteKey(s,h)).toBe(initial);expect(chaosContractGuide(s,h)).toEqual(goal);}
 const m=s.mobs.find(m=>m.kind==='voidBoar'&&m.hp>0)!;const p=m.p;const target=[{x:p.x+1,y:p.y},{x:p.x-1,y:p.y},{x:p.x,y:p.y+1},{x:p.x,y:p.y-1}].find(q=>flChaosGrid(s).walkable(q))!;m.p=target;expect(chaosContractRouteKey(s,h)).not.toBe(initial);m.p=p;const hp=m.hp;m.hp=0;expect(chaosContractRouteKey(s,h)).not.toBe(initial);m.hp=hp;expect(chaosContractRouteKey(s,h)).toBe(initial);
 const far={x:s.hero.x-1,y:s.hero.y};expect(flChaosGrid(s).walkable(far)).toBe(true);s.hero=far;expect(chaosContractRouteKey(s,h)).not.toBe(initial);s.hero={...map.home};
 for(let i=1;i<5;i++)expect(flChaosEquip(h,i,null)).toBe(true);expect(flChaosEquip(h,0,'sword')).toBe(true);expect(chaosContractRouteKey(s,h)).not.toBe(initial);
 s.kills.voidBoar+=3;expect(chaosContractGuide(s,h)).toEqual({kind:'object',id:'chaos:keeper'});expect(chaosContractRouteKey(s,h)).not.toBe(initial);
});
it('supply route key changes only at ready boundary, target completion, and gate changes',()=>{
 const {s,h}=actual();s.contracts.active={id:'chaos:v1:ore-2',startKills:{}};h.ore=0;s.hero={...map.home};
 const node=map.objects.find(o=>o.kind==='ore')!;s.nodes[node.id]=s.tick+20;const a=chaosContractRouteKey(s,h);s.tick+=19;expect(chaosContractRouteKey(s,h)).toBe(a);s.tick++;expect(chaosContractRouteKey(s,h)).not.toBe(a);
 const ready=chaosContractRouteKey(s,h);h.ore=1;expect(chaosContractRouteKey(s,h)).toBe(ready);h.ore=2;expect(chaosContractGuide(s,h)).toEqual({kind:'object',id:'chaos:keeper'});expect(chaosContractRouteKey(s,h)).not.toBe(ready);
 const before=chaosContractRouteKey(s,h);if(!s.claimed.includes('chaos:secretGate'))s.claimed.push('chaos:secretGate');else s.claimed=s.claimed.filter(x=>x!=='chaos:secretGate');expect(chaosContractRouteKey(s,h)).not.toBe(before);
});
