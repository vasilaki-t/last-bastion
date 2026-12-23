import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {newCompanionTraining,companionCommands,recommendedCompanion} from '../../debug-view/src/companionTraining';
it('all heroes train with an independent real ally, use ordinary commands and restore the player view',()=>{
 for(const hero of Object.keys(content.heroes)){
  const ally=recommendedCompanion(hero);expect(ally).not.toBe(hero);
  const g=newCompanionTraining({hero,ally,route:'meadow',difficulty:'easy',seed:47});
  expect(g.playerCount).toBe(2);expect(g.expedition?.route).toBe('meadow');expect(g.partyRescue).toBe(true);expect(g.groupCurve).toBe(true);expect(g.raidGear).toBe(true);expect(g.heroClassOf(0)).toBe(hero);expect(g.heroClassOf(1)).toBe(ally);
  for(let i=0;i<260;i++){for(const cmd of companionCommands(g,'defend')){expect(cmd.p).toBe(1);g.push(cmd);}g.step();expect(g.cur).toBe(0);}
  g.view(1);expect(g.hero.autoLearn).toBe(true);expect(g.hero.skills.Q).toBeGreaterThan(0);expect(g.autoGear?.style).toBe('balanced');g.view(0);expect(g.hero.autoLearn).toBe(false);
 }
});
it('follows the actual hero position rather than consuming player gold or issuing player commands',()=>{
 const g=newCompanionTraining({hero:'archer',ally:'warrior',route:'meadow',difficulty:'easy',seed:50}),[player,ally]=g.heroIds();
 g.w.x[player]=g.w.x[ally]+14;g.w.y[player]=g.w.y[ally];const commands=companionCommands(g,'follow');
 expect(commands.some(c=>c.t==='moveTo'&&c.p===1)).toBe(true);expect(g.cur).toBe(0);
});

it('all six selected maps use actual expedition terrain and party rules',()=>{
 for(const route of ['meadow','winter','ash','swamp','desert','sunken'] as const){
  const g=newCompanionTraining({hero:'warrior',ally:'niva',route,difficulty:'normal',seed:2});
  expect(g.expedition?.route).toBe(route);expect(g.partyRescue).toBe(true);expect(g.partyBond).toBe(true);
  if(route==='sunken')expect(g.c.map.islands?.length).toBeGreaterThan(0);
 }
});

it('assist order focuses the selected living enemy and never wakes another dormant boss',()=>{
 const g=newCompanionTraining({hero:'archer',ally:'warrior',route:'meadow',difficulty:'easy',seed:78});
 g.push({t:'callWave'});let target=-1;
 for(let i=0;i<600&&target<0;i++){g.step();const w=g.w;target=Array.from({length:w.n},(_,id)=>id).find(id=>w.alive[id]&&w.kind[id]===1&&!(w.flags[id]&8))??-1;}
 expect(target).toBeGreaterThan(0);g.push({t:'attack',target});do{g.step();}while(g.tick%10!==0);
 expect(g.focusedEnemy()).toBe(target);const commands=companionCommands(g,'assist');
 expect(commands.some(c=>c.t==='attack'&&c.target===target&&c.p===1)).toBe(true);
 g.waitingBosses.add(target);expect(companionCommands(g,'assist').some(c=>c.t==='attack'&&c.target===target)).toBe(false);
});
