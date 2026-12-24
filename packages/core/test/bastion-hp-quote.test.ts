import {describe,it,expect} from 'vitest';
import {Game} from '../src/index';
import {bastionHpQuote} from '../../debug-view/src/bastionHpQuote';
describe('bastion HP shop quote',()=>{
 it.each(['easy','normal','hard','hell'] as const)('matches paid flat HP grant on all chapters and levels: %s',difficulty=>{
  let carry:ReturnType<Game['carryOut']>|undefined;
  for(let chapter=1;chapter<=5;chapter++){
   const g=new Game(101,'warrior',undefined,{chapter,difficulty,waves:50});
   g.gold=1e8;
   for(let level=0;level<5;level++){
    const before=g.w.maxHp[g.bastionId],gold=g.gold,price=g.bastionPrice('hp'),quote=bastionHpQuote(g);
    expect(quote.percent).toBeCloseTo(100*quote.amount/before,8);
    expect(g.upgradeBastion('hp',true)).toBe(true);
    expect(g.w.maxHp[g.bastionId]-before).toBeCloseTo(quote.amount,8);
    expect(gold-g.gold).toBe(price);
   }
   expect(g.bastionPrice('hp')).toBeNull();
   carry=g.carryOut();
   const resumed=new Game(101,'warrior',undefined,{chapter,difficulty,waves:50,carry});
   expect(bastionHpQuote(resumed)).toEqual(bastionHpQuote(g));
  }
 });
});
