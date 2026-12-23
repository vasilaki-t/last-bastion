import {expect,it} from 'vitest';
import {Game} from '../src';
import {content} from '@lb/content';
import {storyGrowthOpportunity} from '../../debug-view/src/trainingGuide';
it('exposes pending talent choices and spare attributes without assigning them',()=>{
 for(const hero of Object.keys(content.heroes)){
  const g=new Game(41,hero),h=g.hero;
  h.level=g.c.stats.talentLevels[0];expect(storyGrowthOpportunity(g).tier).toBe(0);
  expect(h.talents[0]).toBe(-1);
  g.push({t:'talent',tier:0,choice:1});g.step();
  expect(h.talents[0]).toBe(1);expect(storyGrowthOpportunity(g).tier).toBe(-1);
  for(const a of h.def.abilities)h.skills[a.key]=a.maxLevel;
  h.points=1;expect(storyGrowthOpportunity(g).spare).toBe(true);
  expect(h.points).toBe(1);
 }
});
