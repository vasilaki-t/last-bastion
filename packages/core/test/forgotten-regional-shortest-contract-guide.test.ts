import {it,expect} from 'vitest';
import fs from 'node:fs';
import {flReadRebirthWorld,flRebirthActive} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import * as cm from '../src/forgottenCrystalMinesCombat';
import * as ma from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import * as fi from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {cmContractGuide} from '../src/forgottenCmContractGuide';
import {marshContractGuide} from '../src/forgottenMarshContractGuide';
import {fireContractGuide} from '../src/forgottenFireContractGuide';
import {flClosestContractTarget} from '../src/forgottenContractRouting';
import {flGridDistance} from '../src/forgottenRegionalCombat';
import type {FlTravellingHero} from '../src/forgottenWorldTransition';
import {FIRE_LANDS_MAP} from '../src/forgottenFireLandsMap';
const a=[FL_DF_COMBAT_ADAPTER,cm.FL_CM_COMBAT_ADAPTER,ma.FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,fi.FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
function actual(){const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8'),...a)!;return structuredClone(flRebirthActive(w));}
function sword(h:FlTravellingHero){for(let i=1;i<5;i++)expect(fi.flFireEquip(h,i,null)).toBe(true);expect(fi.flFireEquip(h,0,'sword')).toBe(true);}
it('Crystal real terrain: 8 versus 25 steps; active hunt remains canonical',()=>{
 const w=actual(),s=w.regions.crystal!,h=w.hero;sword(h);s.hero={x:38,y:1};s.contracts.active={id:'crystal:v1:h-prismWisp-3',startKills:{prismWisp:s.kills.prismWisp}};
 const candidates=cm.flCmAvailable(s).filter(m=>!m.raid&&m.kind==='prismWisp');const near=candidates.slice().sort((a,b)=>flGridDistance(s.hero,a.p)-flGridDistance(s.hero,b.p))[0];expect(near.id).toBe('crystal:titanGuard2');expect(cm.flCmPath(s,near.p,1,true)).toHaveLength(25);
 expect(cmContractGuide(s,h)).toEqual({kind:'mob',id:'crystal:prismWisp3'});expect(cm.flCmPath(s,candidates.find(m=>m.id==='crystal:prismWisp3')!.p,1,true)).toHaveLength(8);expect(cm.flReadCrystalMines(s)).not.toBeNull();
});
it('Marsh real boardwalk terrain: 3 versus 24 steps',()=>{
 const w=actual(),s=w.regions.marsh!,h=w.hero;sword(h);s.hero={x:43,y:25};s.contracts.active={id:'marsh:v1:h-boneBandit-3',startKills:{boneBandit:s.kills.boneBandit}};
 const candidates=ma.flMarshAvailable(s).filter(m=>!m.raid&&m.kind==='boneBandit');const near=candidates.slice().sort((a,b)=>flGridDistance(s.hero,a.p)-flGridDistance(s.hero,b.p))[0];expect(near.id).toBe('marsh:bandit4');expect(ma.flMarshPath(s,near.p,1,true)).toHaveLength(24);
 expect(marshContractGuide(s,h)).toEqual({kind:'mob',id:'marsh:necromancerGuard1'});expect(ma.flMarshPath(s,candidates.find(m=>m.id==='marsh:necromancerGuard1')!.p,1,true)).toHaveLength(3);expect(ma.flReadCursedMarsh(s)).not.toBeNull();
});
it('Fire real lava terrain: 9 versus 45 steps; cooldown and supplier fallback correct',()=>{
 const w=actual(),s=w.regions.fire!,h=w.hero;sword(h);s.hero={x:39,y:7};s.contracts.active={id:'fire:v1:h-flameWisp-3',startKills:{flameWisp:s.kills.flameWisp}};
 const candidates=fi.flFireAvailable(s).filter(m=>!m.raid&&m.kind==='flameWisp');const near=candidates.slice().sort((a,b)=>flGridDistance(s.hero,a.p)-flGridDistance(s.hero,b.p))[0];expect(near.id).toBe('fire:demonGuard2');expect(fi.flFirePath(s,near.p,1,true)).toHaveLength(45);
 expect(fireContractGuide(s,h)).toEqual({kind:'mob',id:'fire:wisp3'});expect(fi.flFirePath(s,candidates.find(m=>m.id==='fire:wisp3')!.p,1,true)).toHaveLength(9);expect(fi.flReadFireLands(s)).not.toBeNull();
 s.contracts.active={id:'fire:v1:ore-2',startKills:{}};h.ore=0;const nodes=FIRE_LANDS_MAP.objects.filter(o=>o.kind==='ore');const r={grid:fi.flFireGrid(s),hero:s.hero,path:(p:typeof s.hero,n:number,b:boolean)=>fi.flFirePath(s,p,n,b)};
 const best=flClosestContractTarget(r,nodes,1)!;expect(fireContractGuide(s,h)).toEqual({kind:'object',id:best.id});s.nodes[best.id]=s.tick+90;expect(fireContractGuide(s,h)).not.toEqual({kind:'object',id:best.id});for(const n of nodes)s.nodes[n.id]=s.tick+90;expect(fireContractGuide(s,h)?.kind).toBe('ground');h.ore=2;expect(fireContractGuide(s,h)).toEqual({kind:'object',id:'fire:keeper'});
 expect(flClosestContractTarget(r,[{id:'fire:fake',p:{x:-100,y:-100}}],1)).toBeUndefined();
});
