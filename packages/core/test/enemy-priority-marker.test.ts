import { expect,it } from 'vitest';
import { content } from '@lb/content';
import { enemyPriority,enemyMarkerContains } from '../../debug-view/src/enemyPriority';
it('uses actual enemy behavior for tactical marker classification',()=>{
 expect(enemyPriority(content.enemies.healer)).toBe('healer');
 expect(enemyPriority(content.enemies.catapult)).toBe('siege');
 expect(enemyPriority(content.enemies.raider)).toBeNull();
 for(const e of Object.values(content.enemies)){
   if(e.siege)expect(enemyPriority(e)).toBe('siege');
   else if(e.abilities?.some(a=>a.type==='heal_allies'))expect(enemyPriority(e)).toBe('healer');
   else expect(enemyPriority(e)).toBeNull();
 }
});

it('distinguishes visible enemy squares, healer circles and siege diamonds from nearby ground',()=>{
 const normal={x:20,y:40,role:null,half:1.5};
 expect(enemyMarkerContains(normal,21.5,41.5)).toBe(true);
 expect(enemyMarkerContains(normal,22,40)).toBe(false);
 const heal={...normal,role:'healer' as const,half:5.8};
 const siege={...heal,role:'siege' as const};
 expect(enemyMarkerContains(heal,24,44)).toBe(true);
 expect(enemyMarkerContains(siege,24,44)).toBe(false);
 expect(enemyMarkerContains(siege,20,45.8)).toBe(true);
});
