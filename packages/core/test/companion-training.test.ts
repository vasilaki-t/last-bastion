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

it('all seven selected maps use actual expedition terrain and party rules',()=>{
 for(const route of ['meadow','winter','ash','swamp','desert','sunken','crystal'] as const){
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

it('healing companion spends mana to assist an injured hero between waves',()=>{
 const g=newCompanionTraining({hero:'warrior',ally:'niva',route:'meadow',difficulty:'normal',seed:111}),[player,ally]=g.heroIds(),w=g.w;
 g.view(1);g.hero.skills.W=1;const mana=g.mana;g.view(0);
 w.x[player]=w.x[ally]+2;w.y[player]=w.y[ally];w.hp[player]=w.maxHp[player]*.4;const old=w.hp[player];
 const commands=companionCommands(g,'protect');expect(commands).toContainEqual({t:'cast',key:'W',p:1});
 for(const c of commands)g.push(c);for(let i=0;i<30;i++)g.step();
 expect(w.hp[player]).toBeGreaterThan(old);g.view(1);expect(g.mana).toBeLessThan(mana);expect(g.cds.W).toBeGreaterThan(0);g.view(0);
});
it('engineer repairs a damaged bastion during the pause between waves but never tops up a healthy one',()=>{
 const g=newCompanionTraining({hero:'warrior',ally:'engineer',route:'meadow',difficulty:'normal',seed:112}),w=g.w,b=g.bastionId;
 g.view(1);g.hero.skills.E=1;g.view(0);
 expect(companionCommands(g,'defend').some(c=>c.t==='cast')).toBe(false);
 w.hp[b]=w.maxHp[b]*.5;const old=w.hp[b];const commands=companionCommands(g,'defend');
 expect(commands).toContainEqual({t:'cast',key:'E',p:1});for(const c of commands)g.push(c);g.step();expect(w.hp[b]).toBeGreaterThan(old);
});
it('protect order keeps the companion close instead of chasing the faraway selected enemy',()=>{
 const g=newCompanionTraining({hero:'archer',ally:'paladin',route:'crystal',difficulty:'easy',seed:113}),[player,ally]=g.heroIds(),w=g.w;
 w.x[player]=w.x[ally]+12;w.y[player]=w.y[ally];
 expect(companionCommands(g,'protect')).toContainEqual({t:'moveTo',x:w.x[player],y:w.y[player],p:1});
});
it('a protector shields an injured teammate threatened by a real enemy',()=>{
 const g=newCompanionTraining({hero:'archer',ally:'paladin',route:'meadow',difficulty:'normal',seed:114}),[player,ally]=g.heroIds(),w=g.w;
 g.view(1);g.hero.skills.Q=1;g.view(0);w.x[player]=w.x[ally]+2;w.y[player]=w.y[ally];w.hp[player]=w.maxHp[player]*.6;
 g.spawnEnemyAt('raider',w.x[player]+4,w.y[player]);g.refreshGrid();
 const commands=companionCommands(g,'protect');expect(commands).toContainEqual({t:'cast',key:'Q',p:1});
 for(const c of commands)g.push(c);g.step();expect(g.partyBarrier(0)?.source).toBe(1);
});
