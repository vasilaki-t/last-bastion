import {expect,it} from 'vitest';
import {ARENA_ENEMIES,ARENA_GAUNTLET,beginGauntlet,advanceGauntlet,beginDuel,combatStats,duelTurn,freshArena,readArena} from '../../debug-view/src/arena';
it('three duels carry real health/stamina, record final win separately, and resume each stage',()=>{
 const s=freshArena();let p=s.heroes.warrior;
 expect(beginGauntlet('warrior',p)).toBe(p);
 p={...p,wins:4,xp:ARENA_ENEMIES.slice(0,4).reduce((a,e)=>a+e.xp,0)};
 const prior={xp:p.xp,wins:p.wins,coins:p.coins,gear:p.gear,records:p.records};
 p=beginGauntlet('warrior',p);expect(p.fight?.replay).toBe(ARENA_GAUNTLET.opponents[0]);
 const max=combatStats('warrior',p).maxHp,stamina=combatStats('warrior',p).maxStamina;
 for(let stage=0;stage<3;stage++){
  s.heroes.warrior=p;expect(readArena(JSON.stringify(s)).heroes.warrior).toEqual(p);
  p=duelTurn('warrior',{...p,fight:{...p.fight!,p:1,e:2,enemyHp:1,hp:50,stamina:4}},'quick');
  expect(p.fight?.status).toBe('won');expect(p).toMatchObject({xp:prior.xp,wins:prior.wins,coins:prior.coins,gear:prior.gear});
  s.heroes.warrior=p;expect(readArena(JSON.stringify(s)).heroes.warrior).toEqual(p);
  if(stage<2){expect(p.gauntletBest).toBeUndefined();const next=advanceGauntlet('warrior',p,stage===0?'heal':'rest');
   expect(next.fight?.hp).toBe(50+Math.floor(max*(stage===0?ARENA_GAUNTLET.heal:ARENA_GAUNTLET.restHeal)));
   expect(next.fight?.stamina).toBe(stage===0?p.fight?.stamina:stamina);p=next;
  }
 }
 expect(p.gauntletBest?.rounds).toBe(3);expect(p.records).toEqual(prior.records);expect(advanceGauntlet('warrior',p,'heal')).toBe(p);
 const ladder=beginDuel('warrior',p);expect(ladder.fight?.gauntlet).toBeUndefined();expect(ladder.fight?.replay).toBeUndefined();expect(ladder.fight?.hp).toBe(combatStats('warrior',ladder).maxHp);
});

it('pending recovery cannot silently be replaced and malformed stages do not load',async()=>{
 const {beginCup,purchaseGear,gauntletPending,abandonGauntlet}=await import('../../debug-view/src/arena');
 const s=freshArena();let p=beginGauntlet('warrior',{...s.heroes.warrior,wins:4,xp:255});
 p=duelTurn('warrior',{...p,fight:{...p.fight!,p:1,e:2,enemyHp:1}},'quick');
 expect(gauntletPending(p)).toBe(true);
 expect(beginDuel('warrior',p)).toBe(p);expect(beginGauntlet('warrior',p)).toBe(p);expect(beginCup('warrior',p,'discipline')).toBe(p);expect(purchaseGear(p,'blade')).toBe(p);
 expect(abandonGauntlet(p).fight).toBeNull();expect(p.wins).toBe(4);
 s.heroes.warrior={...p,fight:{...p.fight!,gauntlet:{stage:2,turns:0}}};
 expect(readArena(JSON.stringify(s)).heroes.warrior.fight).toBeNull();
});

it('portable backup merges an earned record without replacing a pending series or spending currency',async()=>{
 const {exportBackup,readBackup,applyBackup,planBackup}=await import('../../debug-view/src/profileBackup');
 const {ARENA_KEY}=await import('../../debug-view/src/arena');
 class Mem{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const a=freshArena(),b=freshArena(),target=new Mem(),source=new Mem();
 let p=beginGauntlet('warrior',{...a.heroes.warrior,wins:4,xp:255,coins:80});
 p=duelTurn('warrior',{...p,fight:{...p.fight!,p:1,e:2,enemyHp:1}},'quick');a.heroes.warrior=p;
 b.heroes.warrior={...b.heroes.warrior,wins:4,xp:255,coins:150,gauntletBest:{rounds:20,hp:80}};
 target.setItem(ARENA_KEY,JSON.stringify(a));source.setItem(ARENA_KEY,JSON.stringify(b));
 const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;expect(applyBackup(target,planBackup(target,backup))).toBe('ok');
 const result=readArena(target.getItem(ARENA_KEY)).heroes.warrior;expect(result.gauntletBest).toEqual({rounds:20,hp:80});expect(result.fight).toEqual(p.fight);expect(result.coins).toBe(80);
 expect(planBackup(target,backup).changes).toEqual([]);
});

it('endurance grants one derived mastery seal, never repeating or adding ladder experience',async()=>{
 const {arenaEnduranceXp,arenaTotalXp}=await import('../../debug-view/src/arena');
 const p={...freshArena().heroes.warrior,wins:4,xp:255};
 expect(arenaEnduranceXp(p)).toBe(0);
 const earned={...p,gauntletBest:{rounds:24,hp:80}};
 expect(arenaTotalXp(earned)).toBe(315);expect(earned.xp).toBe(255);
 expect(arenaTotalXp({...earned,gauntletBest:{rounds:18,hp:90}})).toBe(315);
});
