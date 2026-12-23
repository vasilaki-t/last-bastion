import {describe,it,expect} from 'vitest';
import {expeditionHeroesV5,expeditionHeroesV8} from '@lb/content';
import {describeAbility,localizedAbility} from '../../debug-view/src/abilityText';
describe('hero skill book',()=>{
 it('shows valid base and maximum descriptions for every skill and every hero in both modes',()=>{
  for(const roster of [expeditionHeroesV5,expeditionHeroesV8])for(const hero of Object.values(roster)){
   expect(hero.abilities.map(a=>a.key).sort()).toEqual(['E','Q','R','W']);
   for(const a of hero.abilities)for(const rank of [1,a.maxLevel]){
    const s=describeAbility(a,rank);expect(s).not.toMatch(/NaN|undefined/);expect(s.length).toBeGreaterThan(10);expect(localizedAbility(a,rank)).not.toMatch(/[А-Яа-яЁё]/);
   }
  }
 });
 it('uses the real tuned alchemist spell values and maximum rank',()=>{
  const a=expeditionHeroesV8.alchemist.abilities.find(x=>x.key==='Q')!;
  expect(describeAbility(a,1)).not.toBe(describeAbility(a,a.maxLevel));
  expect(describeAbility(a,1)).toContain(String(a.mana![0]));
 });
});
