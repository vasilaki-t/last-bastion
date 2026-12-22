import { expect, it } from 'vitest';
import { ARENA_HEROES, ARENA_ENEMIES, MASTERY_UNLOCK, allowed, beginDuel, canAim, duelTurn, freshArena, incoming, purchaseGear, readArena,
  arenaOwns, type ArenaAction, type ArenaHero, type ArenaProgress, type GearId } from '../../debug-view/src/arena';

it('does not spend or change state for illegal moves, and previews the actual enemy turn', () => {
  const p = beginDuel('warrior',freshArena().heroes.warrior);
  expect(incoming(p).type).toBe('advance');
  expect(duelTurn('warrior',p,'quick')).toBe(p);
  expect(duelTurn('warrior',p,'advance').fight).toMatchObject({p:2,e:4,round:2});
  expect(purchaseGear(p,'vest')).toBe(p);
  const close={...p,fight:{...p.fight!,e:2,round:3}};
  expect(incoming(close).type).toBe('heavy');
  expect(duelTurn('warrior',close,'guard').fight!.hp).toBe(close.fight.hp-10);
});

it('isolates equipment and rewards per hero and can restore a duel exactly', () => {
  const state=freshArena();
  const p=state.heroes.lera = purchaseGear(state.heroes.lera,'blade');
  expect(p.coins).toBe(40);
  expect(state.heroes.warrior.coins).toBe(150);
  expect(purchaseGear(p,'vest')).toBe(p);
  const current=state.heroes.lera=beginDuel('lera',p);
  expect(canAim(current,5)).toBe(false);
  expect(duelTurn('lera',current,'skill',99)).toBe(current);
  expect(duelTurn('lera',current,'skill',3).fight?.dragon).toEqual({cell:3,turns:1});
  expect(readArena(JSON.stringify(state))).toEqual(state);
  expect(readArena('{"version":999}')).toEqual(freshArena());
  const singleHit={...current,fight:{...current.fight!,enemyHp:1,p:3,e:4}};
  const victory=duelTurn('lera',singleHit,'quick');
  expect(victory).toMatchObject({wins:1,coins:140,xp:45});
  expect(duelTurn('lera',victory,'quick')).toBe(victory);
});

const actions:ArenaAction[]=['quick','heavy','skill','guard','advance','retreat'];
function win(id:ArenaHero,p:ArenaProgress):ArenaProgress|null {
  let beam=[beginDuel(id,p)];
  const seen=new Set<string>();
  const score=(s:ArenaProgress)=>{
    const f=s.fight!;
    return (f.hp - f.enemyHp*1.5) + f.stamina*1.25 - 1.8*Math.max(0,f.e-f.p-ARENA_HEROES[id].range) - f.round*0.02;
  };
  for(let turn=0;turn<45;turn++){
    const next:ArenaProgress[]=[];
    for(const p of beam) for(const a of actions) if(allowed(id,p,a)){
      const targets=a==='skill'&&id==='lera'?[0,1,2,3,4,5,6].filter(c=>canAim(p,c)):[undefined];
      for(const t of targets){
        const v=duelTurn(id,p,a,t), f=v.fight!;
        if(f.status==='won')return v;
        if(f.status!=='active')continue;
        const key=[f.round,f.p,f.e,f.hp,f.enemyHp,f.stamina,f.enemyStamina,f.dragon?.cell,f.dragon?.turns].join(':');
        if(seen.has(key))continue;
        seen.add(key);next.push(v);
      }
    }
    beam=next.sort((a,b)=>score(b)-score(a)).slice(0,80);
    if(!beam.length)return null;
  }
  return null;
}
for(const id of Object.keys(ARENA_HEROES) as ArenaHero[]) it(`${id}: the four-duel ladder is winnable and unlocks a second style`,()=>{
  let p=freshArena().heroes[id];
  const buy:GearId[]=['blade','vest','ring','axe'];
  for(let i=0;i<4;i++){
    p=purchaseGear(p,buy[i]);
    const v=win(id,p);
    expect(v,`${id}, opponent ${i+1}`).not.toBeNull();
    p=v!;
    expect(p.wins).toBe(i+1);
    if(p.xp>=MASTERY_UNLOCK)p={...p,alt:true};
  }
  expect(p.alt).toBe(true);
  expect(p.xp).toBe(255);
  expect(beginDuel(id,p).fight?.enemyHp).toBe(ARENA_ENEMIES[4].hp);
});

it('replays only defeated opponents and preserves ladder, coins and mastery even after reload', () => {
  const state=freshArena();
  const p={...state.heroes.warrior,wins:4,coins:220,xp:255};
  expect(beginDuel('warrior',p,4)).toBe(p);
  expect(beginDuel('warrior',state.heroes.warrior,0)).toBe(state.heroes.warrior);
  const drill=beginDuel('warrior',p,1);
  expect(drill.fight?.enemyHp).toBe(ARENA_ENEMIES[1].hp);
  drill.fight={...drill.fight!,enemyHp:1,p:1,e:2};
  state.heroes.warrior=drill;
  const resumed=readArena(JSON.stringify(state)).heroes.warrior;
  expect(resumed).toEqual(drill);
  expect(incoming(resumed).type).toBe('retreat');
  const after=duelTurn('warrior',resumed,'quick');
  expect(after).toMatchObject({wins:4,coins:220,xp:255,fight:{status:'won',replay:1}});
  expect(duelTurn('warrior',after,'quick')).toBe(after);
});

for(const id of Object.keys(ARENA_HEROES) as ArenaHero[]) it(`${id}: extended twelve-duel tournament is winnable with earned coins only`,()=>{
 let p=freshArena().heroes[id];
 const buy:(GearId|undefined)[]=['blade','vest','ring','axe',undefined,'fang','wall','sigil',undefined,'legend_blade','legend_plate','legend_charm'];
 for(let i=0;i<ARENA_ENEMIES.length;i++){
   if(buy[i])p=purchaseGear(p,buy[i]!);
   const v=win(id,p);expect(v,`${id}, opponent ${i+1}, gear ${JSON.stringify(p.gear)}, coins ${p.coins}`).not.toBeNull();p=v!;
   if(p.xp>=MASTERY_UNLOCK)p={...p,alt:true};
   expect(p.wins).toBe(i+1);expect(p.records?.[i]?.rounds).toBeGreaterThan(0);
   const save=freshArena();save.heroes[id]=p;expect(readArena(JSON.stringify(save)).heroes[id]).toEqual(p);
 }
 expect(p.xp).toBe(ARENA_ENEMIES.reduce((n,e)=>n+e.xp,0));expect(beginDuel(id,p)).toBe(p);
});
it('collection retains old purchases, equips free between fights and locks advanced tiers',()=>{
 let p={...freshArena().heroes.warrior,coins:740,wins:4,xp:255};
 expect(purchaseGear(p,'legend_blade')).toBe(p);
 p=purchaseGear(p,'blade');p=purchaseGear(p,'fang');expect(arenaOwns(p,'blade')).toBe(true);
 const gold=p.coins;p=purchaseGear(p,'blade');expect(p.coins).toBe(gold);expect(p.gear.weapon).toBe('blade');
 const active=beginDuel('warrior',p);expect(purchaseGear(active,'fang')).toBe(active);
 const old=freshArena();old.heroes.warrior={...old.heroes.warrior,wins:4,xp:255,coins:180,gear:{weapon:'axe',armor:'vest',charm:'ring'}};
 const restored=readArena(JSON.stringify(old)).heroes.warrior;expect(restored.wins).toBe(4);expect(restored.gear.weapon).toBe('axe');expect(arenaOwns(restored,'axe')).toBe(true);
 expect(beginDuel('warrior',restored).fight?.enemyHp).toBe(ARENA_ENEMIES[4].hp);
});
it('counter, drain and two-cell advance are telegraphed and execute exactly; piercing cancels counter',()=>{
 const initial=freshArena().heroes.warrior,p=beginDuel('warrior',{...initial,wins:4});
 const guard={...p,fight:{...p.fight!,p:3,e:4,round:3}};
 expect(incoming(guard)).toMatchObject({type:'guard',counter:18});
 expect(duelTurn('warrior',guard,'quick').fight!.hp).toBe(guard.fight.hp-18);
 expect(duelTurn('warrior',guard,'skill').fight!.hp).toBe(guard.fight.hp);
 expect(duelTurn('warrior',guard,'guard').fight!.hp).toBe(guard.fight.hp);
 const alchemist=beginDuel('warrior',{...initial,wins:6});
 const drain={...alchemist,fight:{...alchemist.fight!,p:2,e:4,round:3,stamina:5}};
 expect(incoming(drain)).toMatchObject({type:'heavy',drain:3});
 expect(duelTurn('warrior',drain,'retreat').fight!.stamina).toBe(3);
 const dodge={...drain,fight:{...drain.fight,p:1,e:4}};
 expect(duelTurn('warrior',dodge,'retreat').fight!.stamina).toBe(6);
 const shadow=beginDuel('warrior',{...initial,wins:8});
 expect(incoming(shadow)).toMatchObject({type:'advance',steps:2});
 expect(duelTurn('warrior',shadow,'guard').fight!.e).toBe(shadow.fight!.e-2);
});

for(const id of Object.keys(ARENA_HEROES) as ArenaHero[]) it(`${id}: original style can also finish the legendary division`,()=>{
 let p=freshArena().heroes[id];
 const buy:(GearId|undefined)[]=['blade','vest','ring','axe',undefined,'fang','wall','sigil',undefined,'legend_blade','legend_plate','legend_charm'];
 for(let i=0;i<ARENA_ENEMIES.length;i++){
  if(buy[i])p=purchaseGear(p,buy[i]!);
  const v=win(id,p);expect(v,`${id}, original style opponent ${i+1}`).not.toBeNull();p=v!;
 }
 expect(p.alt).toBe(false);expect(p.wins).toBe(ARENA_ENEMIES.length);
});
it('careless heavy/quick spam no longer wins the entire tournament, while planned play does',()=>{
 const buy:(GearId|undefined)[]=['blade','vest','ring','axe',undefined,'fang','wall','sigil',undefined,'legend_blade','legend_plate','legend_charm'];
 for(const id of ['archer','ravna','mirra','lera'] as ArenaHero[]){
  let p=freshArena().heroes[id];
  for(let i=0;i<ARENA_ENEMIES.length;i++){
   if(buy[i])p=purchaseGear(p,buy[i]!);
   p=beginDuel(id,p);
   for(let j=0;j<60&&p.fight?.status==='active';j++){
    const a=allowed(id,p,'heavy')?'heavy':allowed(id,p,'quick')?'quick':p.fight.e-p.fight.p>ARENA_HEROES[id].range&&allowed(id,p,'advance')?'advance':'guard';
    p=duelTurn(id,p,a);
   }
   if(p.fight?.status!=='won')break;
  }
  expect(p.wins).toBeGreaterThanOrEqual(4);
  expect(p.wins).toBeLessThan(12);
 }
});
