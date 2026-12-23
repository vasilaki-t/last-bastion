import {expect,it} from 'vitest';
import {Game,MANA_DRAUGHT,emptyBonus,expeditionGearPaths} from '../src';
import {autoManaEligible,manaSupplyCommand} from '../../debug-view/src/manaSupply';
const exp={id:'automana90',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:3 as const,manaBelt:2 as const};
function make(){const g=new Game(41,'mage',undefined,{expedition:exp});g.nextWaveIn=1e8;g.gold=1e5;g.w.x[g.heroId]=g.c.map.bastion.x;g.w.y[g.heroId]=g.c.map.bastion.y;g.refreshGrid();for(const path of expeditionGearPaths(g.c.items,'mage').slice(0,3))expect(g.buy(path[0].id,true)).toBe(true);return g;}
it('buys two ordinary paid charges only after wave 4 and protects automatic repair reserve',()=>{
 const g=make();g.autoRepair=true;expect(manaSupplyCommand(g)).toBeNull();g.wave=4;const price=g.itemPrice(g.item(MANA_DRAUGHT)!),reserve=g.gearReserve(1);g.gold=price+reserve-1;expect(manaSupplyCommand(g)).toBeNull();
 g.gold=reserve+price*2;const old=g.gold;
 for(let i=0;i<2;i++){expect(manaSupplyCommand(g)).toEqual({t:'buy',item:MANA_DRAUGHT,plaza:true});g.push(manaSupplyCommand(g)!);g.step();}
 expect(g.manaDraughts()).toBe(2);expect(g.manaDraughtAllowance()).toBe(0);expect(g.gold).toBe(old-2*price);expect(manaSupplyCommand(g)).toBeNull();
 expect(autoManaEligible(new Game(1,'mage',undefined,{expedition:{...exp,heroBalance:1,manaBelt:1}}))).toBe(false);
 expect(autoManaEligible(new Game(1,'mage',undefined,{coop:['mage','warrior'],expedition:{...exp,bonus:[emptyBonus(),emptyBonus()]}}))).toBe(false);
});
it('only uses low-mana charge against actual nearby threats, holds one before finale, never drinks in safe interlude',()=>{
 const g=make(),w=g.w,h=g.heroId;g.buy(MANA_DRAUGHT,true);g.buy(MANA_DRAUGHT,true);g.hero.skills.Q=1;
 w.x[h]=30;w.y[h]=30;g.refreshGrid();g.mana=0;g.wave=5;const a=g.spawnEnemyAt('raider',31,30),b=g.spawnEnemyAt('raider',32,30);w.dmg[a]=w.dmg[b]=0;w.speed[a]=w.speed[b]=0;g.refreshGrid();
 expect(manaSupplyCommand(g)).toBeNull();g.wave=6;expect(manaSupplyCommand(g)).toEqual({t:'manaDraught'});g.push(manaSupplyCommand(g)!);g.step();expect(g.manaDraughts()).toBe(1);
 g.itemCds[MANA_DRAUGHT]=0;g.mana=0;expect(manaSupplyCommand(g)).toBeNull();
 g.wave=10;(g as any).startFinal();expect(g.finalBossTotal).toBe(4);g.mana=0;expect(manaSupplyCommand(g)).toEqual({t:'manaDraught'});
 w.alive[a]=w.alive[b]=0;g.refreshGrid();expect(manaSupplyCommand(g)).toBeNull();
});
