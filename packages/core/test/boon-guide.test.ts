import {it,expect} from 'vitest';
import {chooseBoon,type BoonContext} from '../../debug-view/src/boonGuide';
const base:BoonContext={primary:'int',style:'balanced',heroHp:1,bastionHp:1,towers:0,wave:10,lastWave:10};
it('suggests a real offered boon based on actual role, danger and remaining waves',()=>{
 expect(chooseBoon(['fury','arcane','greed'],base)).toMatchObject({index:1,id:'arcane',reason:'spell'});
 expect(chooseBoon(['fury','arcane','mason'],{...base,bastionHp:.3})).toMatchObject({id:'mason',reason:'bastion'});
 expect(chooseBoon(['fury','vigor','greed'],{...base,heroHp:.3,style:'guardian'})).toMatchObject({id:'vigor',reason:'survival'});
 expect(chooseBoon(['arcane','swift','greed'],{...base,primary:'agi'})).toMatchObject({id:'swift',reason:'attack'});
 expect(chooseBoon(['unknown'],base)).toBeUndefined();
});
it('the suggested choice is an ordinary replayable boon command with no extra RNG or duplicate reward',async()=>{
 const {Game,emptyBonus}=await import('../src');
 const opts={difficulty:'normal',expedition:{id:'boonguide01',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const}};
 const a=new Game(123,'mage',undefined,opts),b=new Game(123,'mage',undefined,opts);
 for(const g of [a,b]){g.wave=5;(g as any).queue=[];(g as any).waveBastionHp=1;(g as any).waveClearTick=-1;g.nextWaveIn=1e9;(g as any).offerBoons();}
 expect(a.boonOffer).toEqual(b.boonOffer);const choices=a.boonOffer!.slice(),before=a.stateHash(),pick=chooseBoon(choices,base)!;expect(a.stateHash()).toBe(before);expect(a.boonOffer).toEqual(choices);
 const command={t:'boon' as const,i:pick.index};a.push(command);b.push(command);a.step();b.step();
 expect(a.hero.boons).toEqual([pick.id]);expect(a.stateHash()).toBe(b.stateHash());
});
