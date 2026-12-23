import {expect,it} from 'vitest';
import {HUNT_BOSS_IDS} from '@lb/content';
import {ACADEMY_HEROES} from '../../debug-view/src/academy';
import {REGIONAL_BOSSES} from '../../debug-view/src/regionalAcademy';
import {bossPracticeTarget} from '../../debug-view/src/bossPractice';
it('routes all real regional and hunt bosses to the exact hero trial without any approximation',()=>{
 for(const hero of ACADEMY_HEROES){
  for(const boss of REGIONAL_BOSSES)expect(bossPracticeTarget(hero,boss)).toEqual({hero,kind:'regional',boss});
  for(const boss of HUNT_BOSS_IDS)expect(bossPracticeTarget(hero,boss)).toEqual({hero,kind:'titan',boss});
 }
 for(const id of [null,undefined,'raider','catapult','__proto__','fake'])expect(bossPracticeTarget('druid',id)).toBeNull();
 expect(bossPracticeTarget('fake','storm_regent')).toBeNull();
});
