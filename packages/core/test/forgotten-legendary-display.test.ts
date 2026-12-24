import {expect,it} from 'vitest';
import {newForgottenLands} from '../src/forgottenLands';
import {flEarnedLegendaryCard,flGearDisplay} from '../../debug-view/src/forgottenGearDisplay';
const en=(_r:string,e:string)=>e,ru=(r:string,_e:string)=>r;
it('earned-only legendary card has actual bonuses, no buying or boots preview',()=>{
 const h=newForgottenLands();expect(flEarnedLegendaryCard(h,en)).toBe('');h.gear.push('emberMantle');
 const before=JSON.stringify(h),card=flEarnedLegendaryCard(h,en);expect(card).toContain('Ember Watch Mantle');expect(card).toContain('Armor +3');expect(card).toContain('Regeneration +2');expect(card).not.toContain('data-act');expect(flEarnedLegendaryCard(h,ru)).toContain('Плащ огненного дозора');
 expect(flGearDisplay(h,'emberMantle' as never,en)).toBe('Reward not sold');expect(flGearDisplay(h,'boots',en)).toContain('Step time');expect(JSON.stringify(h)).toBe(before);
});
