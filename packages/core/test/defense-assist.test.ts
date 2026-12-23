import {expect,it} from 'vitest';
import {Game,emptyBonus,type ExpeditionRun} from '../src';
import {defenseAssistAllowed,defenseAssistCommand} from '../../debug-view/src/defenseAssist';
const e:ExpeditionRun={id:'defassist01',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
function fight(hero='saira'){
 const g=new Game(21,hero,undefined,{difficulty:'normal',expedition:e}),w=g.w,h=g.heroId;
 g.nextWaveIn=1e6;g.hero.skills.W=1;g.hero.skills.E=1;g.syncHero(true);g.mana=g.maxMana();w.hp[h]*=.40;
 const t=g.spawnEnemyAt('raider',w.x[h]+2,w.y[h]);w.speed[t]=0;w.dmg[t]=0;g.refreshGrid();return {g,h,t,w};
}
it('uses ordinary self-defense skill, real mana/cooldown, no movement or target change',()=>{
 const {g,h,w}=fight(),before=g.mana,x=w.x[h],y=w.y[h],hp=w.hp[h];
 expect(defenseAssistCommand(g)).toEqual({t:'cast',key:'W'});
 g.push(defenseAssistCommand(g)!);g.step();
 expect(g.skillUsage(0).W.casts).toBe(1);expect(g.mana).toBeLessThan(before);expect(g.cds.W).toBeGreaterThan(0);
 expect(g.shield).toBeGreaterThan(0);expect(w.hp[h]).toBeGreaterThan(hp);
 expect(w.x[h]).toBe(x);expect(w.y[h]).toBe(y);
 expect(defenseAssistCommand(g)).toBeNull();
});
it('does nothing while healthy, without active threats, with no mana, or while returning',()=>{
 const {g,h,t,w}=fight();w.hp[h]=w.maxHp[h]*.8;expect(defenseAssistCommand(g)).toBeNull();
 w.hp[h]=w.maxHp[h]*.4;g.waitingBosses.add(t);expect(defenseAssistCommand(g)).toBeNull();g.waitingBosses.delete(t);
 g.mana=0;expect(defenseAssistCommand(g)).toBeNull();g.mana=g.maxMana();g.returnAt=g.tick+100;expect(defenseAssistCommand(g)).toBeNull();
});
it('never auto-casts blink, dash, ultimate, party or ranked friend challenge',()=>{
 const {g}=fight('assassin');expect(defenseAssistCommand(g)).toBeNull();
 const plain=new Game(1,'saira');expect(defenseAssistAllowed(plain)).toBe(false);
 const co=new Game(1,'saira',undefined,{coop:['saira','warrior'],expedition:{...e,bonus:[emptyBonus(),emptyBonus()]}});expect(defenseAssistAllowed(co)).toBe(false);
 const c=new Game(1,'saira',undefined,{expedition:{...e,id:'ch2sairatest',heroBalance:1,manaBelt:undefined,friendChallenge:2}});expect(defenseAssistAllowed(c)).toBe(false);
});
