import {expect,it} from 'vitest';
import {ARENA_HEROES,beginCup,beginDuel,beginGauntlet,duelTurn,freshArena,type ArenaHero} from '../../debug-view/src/arena';
import {practiceForecast} from '../../debug-view/src/arenaForecast';
it('exact legal practice forecasts for all heroes and styles, never mutate profile or award anything',()=>{
 for(const hero of Object.keys(ARENA_HEROES) as ArenaHero[])for(const alt of [false,true]){
  const u={...freshArena().heroes[hero],wins:4,alt},p=beginDuel(hero,u,0),close={...p,fight:{...p.fight!,p:2,e:4,round:3}};
  for(const state of [p,close]){
   const before=JSON.stringify(state),rows=practiceForecast(hero,state);expect(rows.length).toBeGreaterThan(1);
   for(const r of rows){const f=duelTurn(hero,state,r.action,r.cell).fight!;expect(r).toMatchObject({hp:f.hp,enemyHp:f.enemyHp,stamina:f.stamina,enemyStamina:f.enemyStamina,cooldown:f.cooldown??0,dragonTurns:f.dragon?.turns??0,log:f.log,gap:f.e-f.p,status:f.status});}
   expect(JSON.stringify(state)).toBe(before);
  }
  expect(practiceForecast(hero,beginDuel(hero,u))).toEqual([]);
  expect(practiceForecast(hero,beginCup(hero,u,'discipline'))).toEqual([]);
  expect(practiceForecast(hero,beginGauntlet(hero,u))).toEqual([]);
 }
});
