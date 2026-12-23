import {HUNT_BOSS_IDS,type HuntBossId} from '@lb/content';
import {ACADEMY_HEROES} from './academy';
import {regionalBoss,type RegionalBoss} from './regionalAcademy';
export type BossPracticeTarget={hero:string;kind:'regional';boss:RegionalBoss}|{hero:string;kind:'titan';boss:HuntBossId};
/** Only genuine supported boss identities; never guess an enemy or teammate hero. */
export function bossPracticeTarget(hero:unknown,enemy:unknown):BossPracticeTarget|null{
 if(typeof hero!=='string'||!ACADEMY_HEROES.includes(hero)||typeof enemy!=='string')return null;
 const region=regionalBoss(enemy);if(region)return {hero,kind:'regional',boss:region};
 const titan=HUNT_BOSS_IDS.find(b=>b===enemy);return titan?{hero,kind:'titan',boss:titan}:null;
}
