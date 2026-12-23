import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game,emptyBonus} from '../src';
import {expeditionGearPaths,EQUIPMENT_STYLES} from '../src/itemRoutes';
it('Saira has 4 active techniques, 3 distinct nine-slot paths and a party parry shield',()=>{
 const h=content.heroes.saira;expect(h.primary).toBe('agi');expect(h.abilities.map(a=>a.id)).toEqual(['saira_arc','saira_parry','saira_step','saira_moon']);
 for(const style of EQUIPMENT_STYLES)expect(expeditionGearPaths(content.items,'saira',style)).toHaveLength(9);
 const group=new Game(1,'saira',undefined,{coop:['saira','warrior'],expedition:{id:'sairaparty',bonus:[emptyBonus(),emptyBonus()],tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,party:1,bond:1,groupCurve:1,scrollBelt:1}});
 const other=group.heroIds()[1];group.w.x[other]=group.w.x[group.heroId]+2;group.w.y[other]=group.w.y[group.heroId];group.w.hp[other]=group.w.maxHp[other]*.4;
 group.hero.skills.W=1;group.mana=group.maxMana();group.push({t:'cast',key:'W'});group.step();expect(group.skillUsage(0).W.casts).toBe(1);expect((group.partyBarrier(1)?.amount??0)).toBeGreaterThan(0);
});
it('Saira uses a fixed solo curve only for the modern expedition, not established heroes',()=>{
 const rules={id:'sairatest',bonus:[emptyBonus()],route:'meadow' as const,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:4 as const,manaBelt:2 as const};
 const s=new Game(7,'saira',undefined,{difficulty:'normal',expedition:rules}),w=new Game(7,'warrior',undefined,{difficulty:'normal',expedition:rules});
 s.wave=w.wave=3;expect(s.diff.enemyHp).toBe(w.diff.enemyHp);s.wave=w.wave=10;expect(s.diff.enemyHp).toBeCloseTo(w.diff.enemyHp*1.025);expect(s.diff.enemyDmg).toBeCloseTo(w.diff.enemyDmg*1.025);
});
