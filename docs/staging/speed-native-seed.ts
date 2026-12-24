import fs from 'node:fs';
import {flReadRebirthWorld,flRebirthActive} from '../packages/core/src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER as df} from '../packages/core/src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER as cm} from '../packages/core/src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER as m} from '../packages/core/src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER as w} from '../packages/core/src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER as f} from '../packages/core/src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER as k} from '../packages/core/src/forgottenChaosLandsCombat';
const a=[df,cm,m,w,f,k] as const;
const world=flReadRebirthWorld(fs.readFileSync('packages/core/test/fixtures/natural-chaos-complete-v4-old.json','utf8'),...a)!;
const active=flRebirthActive(world),h=active.hero;
// Controlled test boundary ranks on natural earned world/wallet, not an earned-progress claim.
h.stats.moveSpeed=31;h.stats.attackSpeed=55;h.gear=h.gear.filter(id=>id!=='boots');
const out=JSON.stringify(world);if(!flReadRebirthWorld(out,...a))throw Error('controlled boundary fixture invalid');
fs.writeFileSync('research/speed-native-boundary-v4.json',out);console.log('controlled boundary valid',active.activeRegion,h.souls,h.gold,h.stats.moveSpeed,h.stats.attackSpeed);
