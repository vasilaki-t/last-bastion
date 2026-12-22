import { expect,it } from 'vitest';
import { content } from '@lb/content';
import { enemyPriority } from '../../debug-view/src/enemyPriority';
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
