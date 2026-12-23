import {expect,it} from 'vitest';
import {Game,emptyBonus,RETURN_SCROLL,type ExpeditionRun} from '../src';
import {gearSupplySnapshot,gearSupplyMatches,gearSupplyScrollAvailable} from '../../debug-view/src/gearSupplyReturn';
const expedition:ExpeditionRun={id:'gearsupply133',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
it('validates real quote and scroll: supplies still require actual arrival and gold',()=>{
 const g=new Game(42,'warrior',undefined,{expedition});g.gold=5000;
 g.push({t:'autoGear',config:{style:'balanced',reserve:1}});g.step();
 const h=g.heroId;g.w.x[h]=40;g.w.y[h]=20;g.refreshGrid();
 const choice=g.expeditionGearPreview('balanced',1).choice,shown=gearSupplySnapshot(choice);
 expect(choice).not.toBeNull();expect(gearSupplyMatches(choice,shown)).toBe(true);
 expect(gearSupplyMatches(choice,{...shown!,cost:shown!.cost+1})).toBe(false);
 expect(gearSupplyScrollAvailable(g,choice)).toBe(false);
 g.hero.stacks[RETURN_SCROLL]=2;expect(gearSupplyScrollAvailable(g,choice)).toBe(true);
 const inventory=g.hero.items.slice(),gold=g.gold;g.push({t:'returnScroll'});g.step();
 expect(g.hero.items).toEqual(inventory);expect(g.gold).toBe(gold);expect(g.returnScrolls()).toBe(2);
 g.run(120);expect(g.returnScrolls()).toBe(1);expect(g.hero.items.length).toBeGreaterThan(inventory.length);expect(g.gold).toBeGreaterThanOrEqual(g.gearReserve(1));
});
