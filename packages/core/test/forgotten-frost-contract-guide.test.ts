import {it,expect} from 'vitest';
import fs from 'node:fs';
import {FROST_MOUNTAINS_MAP as map} from '../src/forgottenFrostMountainsMap';
import {flFrostPath,flFrostAvailable,flReadFrostMountains,flFrostEquip} from '../src/forgottenFrostMountainsCombat';
import {frostClosestContractTarget,frostContractGuide} from '../src/forgottenFrostContractGuide';
import {FROST_CONTRACT_BY_ID} from '../src/forgottenFrostMountainsContracts';
import {flReadRebirthWorld,flRebirthActive} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {flGridDistance} from '../src/forgottenRegionalCombat';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
function actual(){const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8'),...a)!;const active=flRebirthActive(w);return {s:structuredClone(active.regions.winter!),h:structuredClone(active.hero)};}
it('completed Frost actual map: wolf guide 31 vs 66 steps and timber guide 52 vs 65',()=>{
 const {s,h}=actual();for(let i=1;i<5;i++)expect(flFrostEquip(h,i,null)).toBe(true);expect(flFrostEquip(h,0,'sword')).toBe(true);
 const hunt='frost:v1:h-frostWolf-3';expect(FROST_CONTRACT_BY_ID.has(hunt)).toBe(true);s.contracts.active={id:hunt,startKills:{frostWolf:s.kills.frostWolf}};s.hero={x:34,y:1};
 const wolves=flFrostAvailable(s).filter(m=>!m.raid&&m.kind==='frostWolf');const nearest=wolves.slice().sort((a,b)=>flGridDistance(s.hero,a.p)-flGridDistance(s.hero,b.p))[0];expect(nearest.id).toBe('frost:wolf3');expect(flFrostPath(s,nearest.p,1,true)).toHaveLength(66);
 const goal=frostContractGuide(s,h);expect(goal).toEqual({kind:'mob',id:'frost:wolf5'});const chosen=wolves.find(m=>m.id==='frost:wolf5')!;expect(flFrostPath(s,chosen.p,1,true)).toHaveLength(31);expect(flReadFrostMountains(s)).not.toBeNull();
 const supply='frost:v1:wood-2';s.contracts.active={id:supply,startKills:{}};expect(FROST_CONTRACT_BY_ID.has(supply)).toBe(true);h.wood=0;s.hero={x:32,y:1};const timber=map.objects.filter(o=>o.kind==='wood');
 const bad=timber.find(o=>o.id==='frost:wood2')!;expect(flFrostPath(s,bad.p,1)).toHaveLength(65);expect(frostContractGuide(s,h)).toEqual({kind:'object',id:'frost:wood1'});expect(flFrostPath(s,timber.find(o=>o.id==='frost:wood1')!.p,1)).toHaveLength(52);
 s.nodes['frost:wood1']=s.tick+90;expect(frostContractGuide(s,h)).toEqual({kind:'object',id:'frost:wood2'});s.nodes['frost:wood2']=s.tick+90;expect(frostContractGuide(s,h)?.kind).toBe('ground');h.wood=2;expect(frostContractGuide(s,h)).toEqual({kind:'object',id:'frost:keeper'});
 expect(frostClosestContractTarget(s,[{id:'frost:fake',p:{x:-100,y:-100}}],1)).toBeUndefined();
});
