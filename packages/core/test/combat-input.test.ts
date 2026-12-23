import {it,expect} from 'vitest';
import {restoreCombatFocus,inventoryTouchMatches,blockCombatShortcut} from '../../debug-view/src/combatInput';
it('restores pointer-selected combat buttons only with no modal or keyboard navigation',()=>{
 const b={pointer:true,playing:true,blocked:false,keyboardMoved:false,button:true};
 expect(restoreCombatFocus(b)).toBe(true);
 for(const k of ['pointer','playing','button'] as const)expect(restoreCombatFocus({...b,[k]:false})).toBe(false);
 for(const k of ['blocked','keyboardMoved'] as const)expect(restoreCombatFocus({...b,[k]:true})).toBe(false);
});
it('blocks combat actions in modal, menu or text field',()=>{
 const b={playing:true,blocked:false,textEntry:false};
 expect(blockCombatShortcut(b)).toBe(false);
 expect(blockCombatShortcut({...b,blocked:true})).toBe(true);
 expect(blockCombatShortcut({...b,playing:false})).toBe(true);
 expect(blockCombatShortcut({...b,textEntry:true})).toBe(true);
});
it('assigns all nine equipment slots without map, shop, movement or skill conflicts',async()=>{
 const {ITEM_HOTKEYS,itemHotkeySlot}=await import('../../debug-view/src/combatInput');
 expect(new Set(ITEM_HOTKEYS).size).toBe(9);
 expect(ITEM_HOTKEYS.map(itemHotkeySlot)).toEqual([0,1,2,3,4,5,6,7,8]);
 for(const k of ['KeyM','KeyB','KeyW','KeyA','KeyS','KeyD','Space','KeyT','KeyN','KeyP','Digit1','Digit2','Digit3','Digit4'])expect(itemHotkeySlot(k)).toBe(-1);
});

it('rejects a stale item slot, different game, dead battle and touch drag',()=>{const start={sameGame:true,playing:true,expected:'potion_health',actual:'potion_health',dx:0,dy:0};expect(inventoryTouchMatches(start)).toBe(true);for(const changed of [{actual:'potion_mana'},{sameGame:false},{playing:false},{dx:13},{dx:9,dy:9}])expect(inventoryTouchMatches({...start,...changed})).toBe(false);});
