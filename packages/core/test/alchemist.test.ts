import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game,emptyBonus} from '../src';
import {expeditionGearPaths,EQUIPMENT_STYLES} from '../src/itemRoutes';
it('Alchemist has four distinct real spells, a poison element and three nine-slot gear routes',()=>{
 const h=content.heroes.alchemist;expect(h.element).toBe('poison');
 expect(h.abilities.map(a=>a.id)).toEqual(['alchemist_flask','alchemist_corrode','alchemist_elixir','alchemist_reaction']);
 for(const style of EQUIPMENT_STYLES)expect(expeditionGearPaths(content.items,'alchemist',style)).toHaveLength(9);
 const group=new Game(1,'alchemist',undefined,{coop:['alchemist','warrior'],expedition:{id:'alchemparty',bonus:[emptyBonus(),emptyBonus()],tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,party:1,bond:1,groupCurve:1}});
 group.nextWaveIn=1e6;const w=group.w,[a,b]=group.heroIds();w.x[b]=w.x[a]+1;w.y[b]=w.y[a];w.hp[a]*=.5;w.hp[b]*=.5;
 group.hero.skills.E=1;group.mana=group.maxMana();const hp=w.hp[b];group.push({t:'cast',key:'E'});group.run(25);
 expect(w.hp[b]).toBeGreaterThan(hp);expect(group.partyBarrier(1)?.amount??0).toBeGreaterThan(0);
});
