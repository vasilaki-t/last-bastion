import {it,expect} from 'vitest';
import {Game,emptyBonus,RETURN_SCROLL} from '../src';
import {challengeRun} from '../../debug-view/src/friendChallenge';
import {autoScrollEligible,scrollSupplyCommand} from '../../debug-view/src/scrollSupply';
const exp={id:'scrollsupply01',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:1 as const,scrollBelt:1 as const};
it('buys exactly one ordinary scroll only at base, preserving paid repair reserve',()=>{
 const g=new Game(9,'druid',undefined,{expedition:exp});g.nextWaveIn=1e6;g.autoRepair=true;
 const reserve=g.gearReserve(1),price=g.itemPrice(g.item(RETURN_SCROLL)!);
 g.gold=reserve+price-1;expect(scrollSupplyCommand(g)).toBeNull();
 g.gold=reserve+price;const cmd=scrollSupplyCommand(g);expect(cmd).toEqual({t:'buy',item:RETURN_SCROLL,plaza:true});
 g.push(cmd!);g.step();expect(g.returnScrolls()).toBe(1);expect(g.gold).toBe(reserve);expect(scrollSupplyCommand(g)).toBeNull();expect(g.hero.items).not.toContain(RETURN_SCROLL);
 g.hero.stacks[RETURN_SCROLL]=0;g.gold=10000;g.w.x[g.heroId]=40;g.w.y[g.heroId]=-20;expect(scrollSupplyCommand(g)).toBeNull();
});
it('disables for old rules, party and fair friend challenge, and respects larger reserve',()=>{
 const a=new Game(9,'druid',undefined,{expedition:{...exp,scrollBelt:undefined}});expect(autoScrollEligible(a)).toBe(false);
 const b=new Game(9,'druid',undefined,{difficulty:'normal',expedition:challengeRun({version:2,hero:'druid',difficulty:'normal',route:'meadow',seed:9})});expect(b.expedition?.friendChallenge).toBe(2);expect(autoScrollEligible(b)).toBe(false);
 const party=new Game(9,'druid',undefined,{expedition:{...exp,bonus:[emptyBonus(),emptyBonus()],party:1,bond:1,groupCurve:1,soloBalance:undefined},coop:['druid','warrior']});expect(autoScrollEligible(party)).toBe(false);
 const g=new Game(9,'druid',undefined,{expedition:exp});g.autoGear={style:'balanced',reserve:2};g.gold=g.gearReserve(2)+79;expect(scrollSupplyCommand(g)).toBeNull();
});
