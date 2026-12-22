import {expect,it} from 'vitest';
import {maps} from '@lb/content';
import {housePos} from '../src/props';
import {minimapShopHalf,minimapShopPick} from '../../debug-view/src/storyMinimap';
it('uses visible shop squares for hit testing on all six maps and all HUD sizes',()=>{
 for(const map of Object.values(maps))for(const width of [72,78,82,104,120,160]){
  const half=minimapShopHalf(160,map.size,width);
  const marker=map.shops.map(sh=>{const p=housePos(sh);return {id:sh.id,x:160*(p.x/map.size+.5),y:160*(p.y/map.size+.5)}});
  for(const p of marker){
   expect(minimapShopPick(p.x,p.y,marker,half)?.id).toBe(p.id);
   expect(minimapShopPick(p.x+half+.4,p.y,marker,half)?.id).toBe(p.id);
   expect(minimapShopPick(p.x+half+.6,p.y+half+.6,[p],half)).toBeUndefined();
  }
 }
 // Ordinary map at 78 CSS pixels: (22,-22) is 7 canvas px beyond center of training shop.
 const half=minimapShopHalf(160,160,78);
 expect(half).toBeLessThan(6.5);
 expect(minimapShopPick(102,58,[{x:95,y:65}],half)).toBeUndefined();
});
