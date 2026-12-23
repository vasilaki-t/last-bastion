import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {emptyExpedition,heroBuild,freePoints,points} from '../../debug-view/src/expeditionProfile';
import {planPermanentStats} from '../../debug-view/src/permanentAllocation';
import {EQUIPMENT_STYLES} from '../src';
it('every hero and style spends only owned points, keeps manual allocations and is idempotent',()=>{
 for(const id of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES)for(const xp of [0,20,90,400,980]){
  const p=emptyExpedition();p.heroes[id]={...heroBuild(p,id),xp,style,bonus:{str:points(xp)?1:0,agi:0,int:0}};
  const result=planPermanentStats(p,id,style),h=heroBuild(result.profile,id);
  expect(freePoints(h)).toBe(0);expect(h.xp).toBe(xp);expect(h.style).toBe(style);expect(h.bonus.str).toBeGreaterThanOrEqual(p.heroes[id]!.bonus.str);
  expect(Object.values(h.bonus).every(n=>n>=0&&n<=6)).toBe(true);expect(Object.values(h.bonus).reduce((a,b)=>a+b,0)).toBe(points(xp));
  expect(planPermanentStats(result.profile,id,style).profile).toBe(result.profile);
 }
});
