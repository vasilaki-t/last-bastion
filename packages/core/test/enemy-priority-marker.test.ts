import { expect,it } from 'vitest';
import { content } from '@lb/content';
import { enemyPriority,enemyMarkerContains,minimapContactPick,reconMarkerHalf } from '../../debug-view/src/enemyPriority';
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

it('honors painted enemy/post layers and small-touch offsets on both small and expanded maps',()=>{
 for(const displaySize of [72,78,82,104,120,160,300]){
  const half=reconMarkerHalf(160,displaySize),post={id:1,x:60,y:60,half},touch=Math.max(8,4.5*160/displaySize);
  const healer={id:2,x:60,y:60,half:5.8,role:'healer' as const},siege={...healer,id:3,role:'siege' as const};
  const grunt={id:4,x:60,y:60,half:1.5,role:null};
  expect(minimapContactPick(60,60,[grunt,healer],[post],touch)).toEqual({kind:'enemy',marker:healer});
  expect(minimapContactPick(60,60,[healer,siege],[post],touch)).toEqual({kind:'enemy',marker:siege});
  expect(minimapContactPick(60,60,[grunt],[post],touch)).toEqual({kind:'post',marker:post});
  const offset={...healer,x:60+half+8};
  expect(minimapContactPick(60+half-1,60,[offset],[post],touch)).toEqual({kind:'post',marker:post});
  expect(minimapContactPick(offset.x,offset.y,[offset],[post],touch)).toEqual({kind:'enemy',marker:offset});
  const corner={...grunt,x:60+half*.75,y:60+half*.75};
  expect(minimapContactPick(corner.x,corner.y,[corner],[post],touch)).toEqual({kind:'enemy',marker:corner});
  expect(minimapContactPick(60,60,[],[],touch)).toBeUndefined();
 }
});
