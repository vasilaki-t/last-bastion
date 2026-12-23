import {it,expect} from 'vitest';
import {Game,FLAG,RETURN_SCROLL,RETURN_CHANNEL} from '../src';
import {defenseThreat,DefenseReturnIntent} from '../../debug-view/src/emergencyDefense';
it('prioritizes actual attacker and siege at live wall, never neutral, waiting or distant enemies',()=>{
 const g=new Game(42,'warrior'),w=g.w,b=g.bastionId;g.nextWaveIn=1e6;
 const far=g.spawnEnemyAt('raider',60,60);w.setTarget(far,b);expect(defenseThreat(g)).toBeNull();
 const neutral=g.spawnEnemyAt('raider',7,0);w.flags[neutral]|=FLAG.neutral;
 const waiting=g.spawnEnemyAt('guardian',8,0);g.waitingBosses.add(waiting);
 const siege=g.spawnEnemyAt('catapult',16,0);w.setTarget(siege,b);
 const close=g.spawnEnemyAt('hound',8,1);w.setTarget(close,b);
 const a=defenseThreat(g);expect(a?.id).not.toBe(far);expect(a?.id).not.toBe(neutral);expect(a?.id).not.toBe(waiting);expect(a).not.toBeNull();
 const ref={id:siege,gen:w.gen[siege]};expect(defenseThreat(g,ref)).toMatchObject({...ref,reason:'hit',enemy:'catapult'});
 const hash=g.stateHash();defenseThreat(g,ref);expect(g.stateHash()).toBe(hash);
 g.damage(siege,1e9,g.heroId);expect(defenseThreat(g,ref)?.id).toBe(close);
 const recycled=g.spawnEnemyAt('raider',60,60);expect(recycled).toBe(siege);expect(defenseThreat(g,ref)?.id).toBe(close);
});
it('finds approaching threat before wall damage, but does not target anything after the hero falls',()=>{
 const g=new Game(1,'warrior'),w=g.w,b=g.bastionId;const id=g.spawnEnemyAt('catapult',13,0);w.setTarget(id,b);expect(defenseThreat(g)?.id).toBe(id);
 g.damage(g.heroId,1e9,id);expect(defenseThreat(g)).toBeNull();
});

function returnSetup(){
 const g=new Game(42,'warrior'),w=g.w,h=g.heroId,b=g.bastionId;
 g.nextWaveIn=1e6;g.gold=5000;expect(g.buy(RETURN_SCROLL,true)).toBe(true);
 w.x[h]=g.farm.x+7;w.y[h]=g.farm.y;w.setTarget(h,-1);w.dmg[h]=0;
 const a=g.spawnEnemyAt('catapult',13,0),z=g.spawnEnemyAt('hound',8,1);
 for(const i of [a,z]){w.speed[i]=0;w.dmg[i]=0;w.hp[i]=w.maxHp[i]=5000;w.setTarget(i,b);}
 g.refreshGrid();g.events.length=0;return {g,a,z};
}
it('returns on a real paid scroll and retargets a live threat after the first one is killed',()=>{
 const {g,a,z}=returnSetup(),intent=new DefenseReturnIntent();
 expect(intent.begin(g,{id:a,gen:g.w.gen[a]})).toBe(true);
 g.push({t:'returnScroll'});g.step();expect(intent.onEvents(g,g.events)).toBeNull();g.events.length=0;
 expect(g.returnScrolls()).toBe(1);expect(intent.active(g)).toBe(true);
 g.damage(a,1e9,g.heroId);const ev=g.run(Math.ceil(RETURN_CHANNEL/g.dt)+1);
 const target=intent.onEvents(g,ev);expect(target?.id).toBe(z);
 expect(g.returnScrolls()).toBe(0);expect(g.inPlaza()).toBe(true);expect(intent.active(g)).toBe(false);expect(intent.onEvents(g,ev)).toBeNull();
 g.push({t:'attack',target:target!.id});g.step();expect(g.focusedEnemy()).toBe(z);
});
it('never attacks after a cancelled channel, manual override, or clear wall',()=>{
 for(const reason of ['damage','move','clear'] as const){
  const {g,a,z}=returnSetup(),intent=new DefenseReturnIntent();expect(intent.begin(g)).toBe(true);
  g.push({t:'returnScroll'});g.step();intent.onEvents(g,g.events);g.events.length=0;
  if(reason==='damage')g.damage(g.heroId,1,a);
  if(reason==='move'){const cmd={t:'moveTo',x:g.farm.x+1,y:g.farm.y} as const;intent.onCommand(cmd);g.push(cmd);}
  if(reason==='clear'){g.damage(a,1e9,g.heroId);g.damage(z,1e9,g.heroId);}
  const ev=g.run(Math.ceil(RETURN_CHANNEL/g.dt)+1);
  expect(intent.onEvents(g,ev)).toBeNull();expect(intent.active(g)).toBe(false);
  expect(g.returnScrolls()).toBe(reason==='clear'?0:1);
 }
 const {g,a,z}=returnSetup(),intent=new DefenseReturnIntent();g.damage(a,1e9,g.heroId);g.damage(z,1e9,g.heroId);expect(intent.begin(g)).toBe(false);
});
it('allows a paid interception teleport from a normal lane, not just the farm, with the same engine accounting',()=>{
 const {g,a,z}=returnSetup(),intent=new DefenseReturnIntent(),w=g.w,h=g.heroId;
 w.x[h]=0;w.y[h]=30;g.refreshGrid();expect(g.onFarm()).toBe(false);expect(g.canReturnScroll()).toBe(true);
 expect(intent.begin(g,{id:a,gen:w.gen[a]})).toBe(true);g.push({t:'returnScroll'});g.step();intent.onEvents(g,g.events);g.events.length=0;
 g.damage(a,1e9,h);const ev=g.run(Math.ceil(RETURN_CHANNEL/g.dt)+1);
 expect(intent.onEvents(g,ev)?.id).toBe(z);expect(g.returnScrolls()).toBe(0);expect(g.inPlaza()).toBe(true);
 expect(intent.begin(g)).toBe(false);
});

import {finaleWallThreats} from '../../debug-view/src/emergencyDefense';
it('during portal finale ignores enemies engaged with hero, ranks actual wall attackers and retargets after a kill',()=>{
 const g=new Game(42,'archer',undefined,{waves:5}),w=g.w,b=g.bastionId,h=g.heroId;g.nextWaveIn=1e6;
 (g as any).startFinal();
 const boss=g.finalBossMarkers()[0].id;g.waitingBosses.delete(boss);w.x[boss]=w.x[b]+6;w.y[boss]=w.y[b];w.setTarget(boss,b);w.hp[boss]=w.maxHp[boss]=50000;w.dmg[boss]=500;
 const add=g.spawnEnemyAt('catapult',w.x[b]+5,w.y[b]);w.setTarget(add,b);w.hp[add]=w.maxHp[add]=500;w.dmg[add]=500;
 const heroEnemy=g.spawnEnemyAt('raider',w.x[b]+4,w.y[b]);w.setTarget(heroEnemy,h);w.dmg[heroEnemy]=1e8;
 const waiting=g.finalBossMarkers()[1].id;w.x[waiting]=w.x[b]+2;w.y[waiting]=w.y[b];w.setTarget(waiting,b);
 g.refreshGrid();const hash=g.stateHash(),rows=finaleWallThreats(g);
 expect(rows.map(x=>x.id)).toContain(add);expect(rows.map(x=>x.id)).toContain(boss);
 expect(rows.map(x=>x.id)).not.toContain(heroEnemy);expect(rows.map(x=>x.id)).not.toContain(waiting);
 expect(rows[0].id).toBe(add);expect(defenseThreat(g)?.id).toBe(add);expect(g.stateHash()).toBe(hash);
 g.damage(add,1e9,h);expect(finaleWallThreats(g)[0]?.id).toBe(boss);expect(defenseThreat(g)?.id).toBe(boss);
 w.setTarget(boss,h);expect(finaleWallThreats(g)).toHaveLength(0);
});
