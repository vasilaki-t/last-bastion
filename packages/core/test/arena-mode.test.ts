import { expect, it } from 'vitest';
import { ARENA_HEROES, ARENA_ENEMIES, MASTERY_UNLOCK, allowed, beginDuel, canAim, duelTurn, freshArena, incoming, purchaseGear, readArena,
  type ArenaAction, type ArenaHero, type ArenaProgress, type GearId } from '../../debug-view/src/arena';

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
  for(let i=0;i<ARENA_ENEMIES.length;i++){
    p=purchaseGear(p,buy[i]);
    const v=win(id,p);
    expect(v,`${id}, opponent ${i+1}`).not.toBeNull();
    p=v!;
    expect(p.wins).toBe(i+1);
    if(p.xp>=MASTERY_UNLOCK)p={...p,alt:true};
  }
  expect(p.alt).toBe(true);
  expect(p.xp).toBe(255);
  expect(beginDuel(id,p)).toBe(p);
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
