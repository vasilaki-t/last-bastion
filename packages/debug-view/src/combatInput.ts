/** Restore pointer-driven combat controls but never erase keyboard tab focus or a text field. */
export function restoreCombatFocus(s:{pointer:boolean;playing:boolean;blocked:boolean;keyboardMoved:boolean;button:boolean}){
 return s.pointer&&s.playing&&!s.blocked&&!s.keyboardMoved&&s.button;
}
export function blockCombatShortcut(s:{playing:boolean;blocked:boolean;textEntry:boolean}){
 return !s.playing||s.blocked||s.textEntry;
}
/** Nine equipped slots, disjoint from movement, map, shop, wave and return shortcuts. */
export const ITEM_HOTKEYS=['KeyZ','KeyX','KeyC','KeyV','KeyH','KeyJ','KeyK','KeyL','KeyU'] as const;
export function itemHotkeySlot(code:string){return ITEM_HOTKEYS.findIndex(k=>k===code);}

/** Cancel a touch when it became a drag or the inventory slot changed during
 * the press. The real command still acts on the ordinary equipped/pack slot. */
export function inventoryTouchMatches(s:{sameGame:boolean;playing:boolean;expected:string;actual:string|undefined;dx:number;dy:number}){
 return s.sameGame&&s.playing&&s.expected===s.actual&&Math.hypot(s.dx,s.dy)<=12;
}
