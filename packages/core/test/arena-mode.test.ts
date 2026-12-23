import { expect, it } from 'vitest';
import { ARENA_HEROES, ARENA_ENEMIES, ARENA_CUPS, arenaCupXp, beginCup, combatStats, MASTERY_UNLOCK, allowed, beginDuel, canAim, duelTurn, freshArena, incoming, purchaseGear, readArena,
  arenaOwns, arenaGearOffer, arenaGearAlternative, ARENA_TURN_LIMIT, ARENA_ARCHIVE_LIMIT, type ArenaAction, type ArenaHero, type ArenaCupId, type ArenaProgress, type GearId } from '../../debug-view/src/arena';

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
function win(id:ArenaHero,p:ArenaProgress,cup?:ArenaCupId):ArenaProgress|null {
  let beam=[cup?beginCup(id,p,cup):beginDuel(id,p)];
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
        const key=[f.round,f.p,f.e,f.hp,f.enemyHp,f.stamina,f.enemyStamina,f.dragon?.cell,f.dragon?.turns,f.cooldown].join(':');
        if(seen.has(key))continue;
        seen.add(key);next.push(v);
      }
    }
    beam=next.sort((a,b)=>score(b)-score(a)).slice(0,cup?160:80);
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

it('migrates the old five-hero profile without changing its active duel and creates independent arena profiles for all new heroes',()=>{
 const original=freshArena();original.heroes.lera=beginDuel('lera',purchaseGear(original.heroes.lera,'vest'));
 const legacy={version:1,hero:'lera',heroes:Object.fromEntries(['warrior','archer','ravna','mirra','lera'].map(id=>[id,original.heroes[id as ArenaHero]]))};
 const migrated=readArena(JSON.stringify(legacy));
 expect(Object.keys(migrated.heroes)).toHaveLength(Object.keys(ARENA_HEROES).length);
 expect(migrated.heroes.lera).toEqual(original.heroes.lera);
 expect(migrated.heroes.roma).toEqual(freshArena().heroes.roma);
 migrated.heroes.roma=purchaseGear(migrated.heroes.roma,'blade');
 expect(migrated.heroes.niva.coins).toBe(150);
});
it('Roma pulls from three cells, freezes movement, and cooldown survives reload and clears after one other action',()=>{
 const state=freshArena();state.hero='roma';const p=state.heroes.roma=beginDuel('roma',state.heroes.roma);
 const near={...p,fight:{...p.fight!,e:4,round:1}};
 expect(allowed('roma',near,'skill')).toBe(true);
 const hooked=duelTurn('roma',near,'skill');
 expect(hooked.fight).toMatchObject({p:1,e:2,cooldown:1});
 expect(hooked.fight!.enemyHp).toBe(p.fight!.enemyHp-ARENA_HEROES.roma.damage-8);
 expect(duelTurn('roma',hooked,'skill')).toBe(hooked);
 state.heroes.roma=hooked;const resumed=readArena(JSON.stringify(state)).heroes.roma;
 expect(resumed).toEqual(hooked);
 expect(allowed('roma',duelTurn('roma',resumed,'guard'),'skill')).toBe(true);
});
it('Chronist interrupts a heavy strike, but light strikes still land; Druid roots movement only',()=>{
 const create=(id:ArenaHero,round:number,p=2,e=4)=>{const s=beginDuel(id,{...freshArena().heroes[id],wins:6});return {...s,fight:{...s.fight!,round,p,e}};};
 const hard=create('chronist',3);expect(incoming(hard).type).toBe('heavy');
 expect(duelTurn('chronist',hard,'skill').fight!.hp).toBe(hard.fight!.hp);
 const light=create('chronist',2);expect(incoming(light).type).toBe('quick');
 expect(duelTurn('chronist',light,'skill').fight!.hp).toBeLessThan(light.fight!.hp);
 const rooted=beginDuel('druid',freshArena().heroes.druid);
 const near={...rooted,fight:{...rooted.fight!,e:4}};
 expect(duelTurn('druid',near,'skill').fight!.e).toBe(4);
});
it('Niva heal is capped and stoneguard piercing cancels counter; Vera charge moves and guards',()=>{
 const n=beginDuel('niva',freshArena().heroes.niva),p={...n,fight:{...n.fight!,p:2,e:3,hp:n.fight!.hp-2}};
 expect(duelTurn('niva',p,'skill').fight!.hp).toBe(n.fight!.hp-6);
 const base=beginDuel('stoneguard',{...freshArena().heroes.stoneguard,wins:4}),counter={...base,fight:{...base.fight!,p:3,e:4,round:3}};
 expect(duelTurn('stoneguard',counter,'skill').fight!.hp).toBe(counter.fight.hp);
 const v=beginDuel('vera',freshArena().heroes.vera),charge={...v,fight:{...v.fight!,p:2,e:4}};
 expect(duelTurn('vera',charge,'skill').fight).toMatchObject({p:3,e:4});
});

it('cups unlock only after their division and use fixed equipment without consuming personal items',()=>{
 const base=freshArena().heroes.warrior,locked=beginCup('warrior',base,'discipline');expect(locked).toBe(base);
 const p={...base,wins:4,gear:{weapon:'axe' as const},coins:999};
 const c=beginCup('warrior',p,'discipline');
 expect(c.gear).toEqual(p.gear);expect(c.coins).toBe(p.coins);
 expect(combatStats('warrior',c).damage).toBe(ARENA_HEROES.warrior.damage+4);
 const close={...c,fight:{...c.fight!,p:2,e:3}};
 expect(allowed('warrior',close,'heavy')).toBe(false);expect(duelTurn('warrior',close,'heavy')).toBe(close);
 expect(beginCup('warrior',c,'tempo')).toBe(c);
});
it('tempo removes passive stamina recovery and legend has real enemy and turn-limit modifiers',()=>{
 const base={...freshArena().heroes.warrior,wins:12};
 const tempo=beginCup('warrior',base,'tempo'),close={...tempo,fight:{...tempo.fight!,p:2,e:3,stamina:5}};
 expect(duelTurn('warrior',close,'quick').fight!.stamina).toBe(4);
 expect(duelTurn('warrior',close,'guard').fight!.stamina).toBe(7);
 const champion=beginCup('warrior',base,'legend'),enemy=ARENA_ENEMIES[11];
 expect(champion.fight!.enemyHp).toBe(Math.round(enemy.hp*1.08));
 expect(champion.fight!.hp).toBe(Math.floor(combatStats('warrior',champion).maxHp*.75));
 const limit={...champion,fight:{...champion.fight!,round:35}};
 expect(duelTurn('warrior',limit,'guard').fight?.status).toBe('draw');
});
it('first cup victory grants only dedicated mastery, repeat improves record without currency or ladder rewards',()=>{
 const state=freshArena(),p={...state.heroes.warrior,wins:4,coins:220,xp:255};
 let c=beginCup('warrior',p,'discipline');c.fight={...c.fight!,enemyHp:1,p:2,e:3,round:8};
 state.heroes.warrior=c;const resumed=readArena(JSON.stringify(state)).heroes.warrior;expect(resumed).toEqual(c);
 const victory=duelTurn('warrior',resumed,'quick');expect(victory.wins).toBe(4);expect(victory.coins).toBe(220);expect(victory.xp).toBe(255);
 expect(victory.records).toBeUndefined();expect(victory.fight?.cupFirst).toBe(true);expect(arenaCupXp(victory)).toBe(30);expect(victory.cups?.discipline?.rounds).toBe(8);
 let retry=beginCup('warrior',victory,'discipline');retry.fight={...retry.fight!,enemyHp:1,p:2,e:3,round:5};
 const better=duelTurn('warrior',retry,'quick');expect(arenaCupXp(better)).toBe(30);expect(better.fight?.cupFirst).toBeUndefined();expect(better.cups?.discipline?.rounds).toBe(5);
 state.heroes.warrior=better;expect(readArena(JSON.stringify(state)).heroes.warrior).toEqual(better);
 const raw=JSON.parse(JSON.stringify(state));raw.heroes.warrior.fight.replay=2;expect(readArena(JSON.stringify(raw)).heroes.warrior.fight).toBeNull();
});
for(const id of Object.keys(ARENA_HEROES) as ArenaHero[])it(`${id}: all five skill cups are beatable in both styles with the fixed gear`,()=>{
 for(const cup of ARENA_CUPS)for(const alt of [false,true]){
  const p={...freshArena().heroes[id],wins:cup.unlock,alt,xp:ARENA_ENEMIES.slice(0,cup.unlock).reduce((n,e)=>n+e.xp,0)};
  const result=win(id,p,cup.id);expect(result,`${id} ${cup.id} style ${alt}`).not.toBeNull();
  expect(result!.cups?.[cup.id]?.rounds).toBeLessThanOrEqual(cup.limit);
  expect(result!.wins).toBe(p.wins);expect(result!.coins).toBe(p.coins);expect(arenaCupXp(result!)).toBe(cup.xp);
 }
});

it('records actual ordered turns, retains a bounded history through save and ignores bad optional history',()=>{
 const state=freshArena();let p=beginDuel('warrior',state.heroes.warrior);
 const first=p.fight!,a=duelTurn('warrior',p,'advance');
 expect(first.turns).toBeUndefined();expect(a.fight!.turns).toEqual([{round:1,action:'advance',intent:'advance',before:{hp:first.hp,enemyHp:first.enemyHp,stamina:first.stamina,enemyStamina:first.enemyStamina,gap:4},after:{hp:a.fight!.hp,enemyHp:a.fight!.enemyHp,stamina:a.fight!.stamina,enemyStamina:a.fight!.enemyStamina,gap:2},log:a.fight!.log}]);
 p=a;for(let i=0;i<20&&p.fight?.status==='active';i++)p=duelTurn('warrior',p,'guard');
 state.heroes.warrior=p;expect(p.fight!.turns!.length).toBeLessThanOrEqual(ARENA_TURN_LIMIT);
 expect(readArena(JSON.stringify(state)).heroes.warrior.fight).toEqual(p.fight);
 const bad=JSON.parse(JSON.stringify(state));bad.heroes.warrior.fight.turns.at(-1).after.hp=999;
 const read=readArena(JSON.stringify(bad)).heroes.warrior;expect(read.fight?.turns).toBeUndefined();
 expect(read.fight?.hp).toBe(p.fight?.hp);expect(read.coins).toBe(p.coins);
 const legacy=freshArena();legacy.heroes.warrior=beginDuel('warrior',legacy.heroes.warrior);
 const restored=readArena(JSON.stringify(legacy));expect(restored.heroes.warrior.fight?.turns).toBeUndefined();
 expect(duelTurn('warrior',restored.heroes.warrior,'advance').fight?.turns).toHaveLength(1);
});
it('records a real aimed cell only after a legal Lera skill, no reward or invalid turn changes',()=>{
 const state=freshArena(),p=beginDuel('lera',state.heroes.lera);
 expect(duelTurn('lera',p,'skill',99)).toBe(p);
 const a=duelTurn('lera',p,'skill',3);expect(a.fight?.turns?.[0]).toMatchObject({action:'skill',cell:3,round:1});expect(a.coins).toBe(p.coins);
 state.heroes.lera=a;expect(readArena(JSON.stringify(state)).heroes.lera.fight).toEqual(a.fight);
});

it('keeps the last three completed fights when a new duel replaces them, without granting awards twice',()=>{
 const state=freshArena();let p=beginDuel('warrior',state.heroes.warrior);
 for(let i=0;i<5;i++){
  const prior=p; p=duelTurn('warrior',{...p,fight:{...p.fight!,p:2,e:3,enemyHp:1}},'quick');
  expect(p.fight?.status).toBe('won');const finished=p.fight!,coins=p.coins,xp=p.xp;
  expect(duelTurn('warrior',p,'quick')).toBe(p);
  p=beginDuel('warrior',p,0);
  expect(p.archive?.at(-1)).toMatchObject({opponent:0,mode:i===0?'ladder':'practice',status:'won',rounds:finished.round,turns:finished.turns});
  expect(p.archive?.length).toBe(Math.min(i+1,ARENA_ARCHIVE_LIMIT));
  expect(p.coins).toBe(coins);expect(p.xp).toBe(xp);expect(p.fight?.turns).toBeUndefined();
  expect(prior.archive?.length??0).toBe(Math.min(i,ARENA_ARCHIVE_LIMIT));
 }
 state.heroes.warrior=p;expect(readArena(JSON.stringify(state)).heroes.warrior.archive).toEqual(p.archive);
 const bad=JSON.parse(JSON.stringify(state));bad.heroes.warrior.archive[0].final.enemyHp=1;
 const clean=readArena(JSON.stringify(bad)).heroes.warrior;expect(clean.archive).toHaveLength(2);expect(clean.fight).toEqual(p.fight);expect(clean.coins).toBe(p.coins);
});

it('recommends only attainable positive gear improvements for every hero and all league tiers',()=>{
 for(const id of Object.keys(ARENA_HEROES) as ArenaHero[])for(const wins of [0,4,8,12]){
  let p={...freshArena().heroes[id],wins,coins:2000};
  for(let k=0;k<15;k++){
   const before=JSON.stringify(p),offer=arenaGearOffer(id,p);expect(JSON.stringify(p)).toBe(before);if(!offer)break;
   const old=combatStats(id,p),next=purchaseGear(p,offer.id),now=combatStats(id,next);
   expect(next).not.toBe(p);expect(next.coins).toBe(p.coins-offer.cost);
   expect([now.damage-old.damage,now.maxHp-old.maxHp,now.maxStamina-old.maxStamina]).toEqual([offer.damage,offer.hp,offer.stamina]);
   expect([offer.damage,offer.hp,offer.stamina].every(n=>n>=0)).toBe(true);expect(offer.damage+offer.hp+offer.stamina).toBeGreaterThan(0);
   if(offer.replaces)expect(arenaOwns(next,offer.replaces)).toBe(true);
   p=next;
  }
  const fresh=freshArena().heroes[id];expect(arenaGearOffer(id,{...fresh,coins:0})).toBeNull();
  expect(arenaGearOffer(id,beginDuel(id,fresh))).toBeNull();
 }
});

it('finds a legal optional alternative for Lera when no loss-free upgrade remains, and never hides the trade-off',()=>{
 const p={...freshArena().heroes.lera,wins:9,coins:950,gear:{weapon:'swift' as const,charm:'focus' as const,armor:'light' as const},owned:['blade','axe','vest','ring','swift','light','focus'] as GearId[]};
 expect(arenaGearOffer('lera',p)).toBeNull();
 const a=arenaGearAlternative('lera',p)!;expect(a).toMatchObject({id:'legend_blade',cost:550,damage:9,hp:0,stamina:-2,replaces:'swift'});
 const next=purchaseGear(p,a.id);expect(next.coins).toBe(400);expect(arenaOwns(next,'swift')).toBe(true);
 expect(arenaGearAlternative('lera',freshArena().heroes.lera)).toBeNull();expect(arenaGearAlternative('lera',beginDuel('lera',p))).toBeNull();
});
it('all 22 heroes can win the full 12-duel ladder using the real recommended purchases and optional trade-offs with earned coins',()=>{
 for(const id of Object.keys(ARENA_HEROES) as ArenaHero[]){
  let p=freshArena().heroes[id];
  for(let i=0;i<12;i++){
   for(let k=0;k<15;k++){
    const q=arenaGearOffer(id,p)??arenaGearAlternative(id,p);if(!q)break;
    const before=p.coins;p=purchaseGear(p,q.id);expect(p.coins).toBe(before-q.cost);expect(p.coins).toBeGreaterThanOrEqual(0);
   }
   const result=win(id,p);expect(result,id+' opponent '+(i+1)).not.toBeNull();p=result!;
   if(p.xp>=MASTERY_UNLOCK)p={...p,alt:true};
  }
  expect(p.wins).toBe(12);
 }
},15000);

it('new cups enforce distinct tactical rules and preserve active fights, prior medals and mastery',()=>{
 const state=freshArena(),base={...state.heroes.warrior,wins:8,xp:ARENA_ENEMIES.slice(0,8).reduce((n,e)=>n+e.xp,0),cups:{discipline:{rounds:8,hp:75}}};
 const stand=beginCup('warrior',base,'stand');
 expect(allowed('warrior',stand,'retreat')).toBe(false);
 expect(duelTurn('warrior',stand,'retreat')).toBe(stand);
 const precision=beginCup('warrior',base,'precision');
 expect(precision.fight!.hp).toBe(Math.floor(combatStats('warrior',precision).maxHp*.65));
 expect(allowed('warrior',precision,'quick')).toBe(false);
 expect(duelTurn('warrior',precision,'quick')).toBe(precision);
 state.heroes.warrior=precision;
 expect(readArena(JSON.stringify(state)).heroes.warrior).toEqual(precision);
 const result=win('warrior',base,'precision')!;
 expect(arenaCupXp(result)).toBe(75);
 expect(result.cups?.discipline).toEqual(base.cups.discipline);
 expect(result.coins).toBe(base.coins);
});
