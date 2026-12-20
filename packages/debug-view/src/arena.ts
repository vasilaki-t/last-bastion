// The Arena has no dependency on the campaign simulation or save file.
export const ARENA_KEY = 'lb_arena_v1', MASTERY_UNLOCK = 100;
export const ARENA_HEROES = {
  warrior: { name: 'Бранд', role: 'Ломает стойку', hp: 112, damage: 15, range: 1, skill: 'Пробой', alt: 'Ответный удар' },
  archer: { name: 'Иллея', role: 'Держит дистанцию', hp: 94, damage: 11, range: 3, skill: 'Выстрел с отскоком', alt: 'Прицельный выстрел' },
  ravna: { name: 'Равна', role: 'Атакует из стойки', hp: 110, damage: 13, range: 1, skill: 'Щитовой выпад', alt: 'Стойка с ответом' },
  mirra: { name: 'Мирра', role: 'Бьёт разрядом издали', hp: 98, damage: 12, range: 2, skill: 'Дальняя искра', alt: 'Пробойный разряд' },
  lera: { name: 'Лера', role: 'Контролирует клетки', hp: 100, damage: 12, range: 2, skill: 'Дракончик', alt: 'Огненная искра' },
} as const;
export type ArenaHero = keyof typeof ARENA_HEROES;
export const ARENA_ENEMIES = [
  { name: 'Каменный страж', plan: 'Сближается, чередует тяжёлые удары и защиту.', hp: 69, damage: 11, range: 1, coins: 100, xp: 45 },
  { name: 'Болотный стрелок', plan: 'Отступает от тех, кто подходит вплотную.', hp: 78, damage: 11, range: 3, coins: 120, xp: 45 },
  { name: 'Рунный дозорный', plan: 'Бьёт на две клетки и прикрывается стойкой.', hp: 96, damage: 13, range: 2, coins: 150, xp: 45 },
  { name: 'Чемпион рубежа', plan: 'На половине здоровья усиливает удары и бьёт дальше.', hp: 125, damage: 16, range: 1, coins: 220, xp: 120 },
] as const;
type Slot = 'weapon' | 'armor' | 'charm';
export const ARENA_GEAR = [
  { id:'blade', slot:'weapon', name:'Клинок караула', price:110, hp:0, damage:4, stamina:0 },
  { id:'axe', slot:'weapon', name:'Секира героя', price:240, hp:0, damage:8, stamina:0 },
  { id:'vest', slot:'armor', name:'Стёганка', price:100, hp:16, damage:0, stamina:0 },
  { id:'plate', slot:'armor', name:'Панцирь чемпиона', price:240, hp:30, damage:0, stamina:0 },
  { id:'ring', slot:'charm', name:'Печать равновесия', price:120, hp:0, damage:0, stamina:1 },
  { id:'amulet', slot:'charm', name:'Медальон рубежа', price:250, hp:12, damage:2, stamina:2 },
] as const;
export type GearId = typeof ARENA_GEAR[number]['id'];
export type ArenaAction = 'advance' | 'retreat' | 'quick' | 'heavy' | 'guard' | 'skill';
type BattleStatus = 'active' | 'won' | 'lost' | 'draw';
export type Fight = {
  round: number; p: number; e: number; hp: number; enemyHp: number; stamina: number; enemyStamina: number;
  dragon: { cell: number; turns: number } | null; status: BattleStatus; log: string; replay?: number;
};
export type ArenaProgress = { wins: number; coins: number; xp: number; alt: boolean; gear: Partial<Record<Slot,GearId>>; fight: Fight | null };
export type ArenaSave = { version: 1; hero: ArenaHero; heroes: Record<ArenaHero,ArenaProgress> };
export type Intent = { type: Exclude<ArenaAction,'skill'>; range: number; damage: number; cost: number };
const actions = ['advance','retreat','quick','heavy','guard','skill'] as const;
const heroIds = Object.keys(ARENA_HEROES) as ArenaHero[];
const fresh = (): ArenaProgress => ({ wins:0, coins:150, xp:0, alt:false, gear:{}, fight:null });
export const freshArena = (): ArenaSave => ({ version:1,hero:'warrior',heroes:{warrior:fresh(),archer:fresh(),lera:fresh(),ravna:fresh(),mirra:fresh()} });
const hasHero = (v: unknown): v is ArenaHero => typeof v === 'string' && heroIds.includes(v as ArenaHero);
const integer = (v:unknown, min:number, max:number):v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
export function readArena(raw: string | null, campaignXp: (hero: ArenaHero) => number = () => 0): ArenaSave {
  const save = freshArena();
  try {
    const v = JSON.parse(raw ?? 'null');
    if (v?.version !== 1 || !v.heroes || !hasHero(v.hero)) return save;
    save.hero = v.hero;
    for (const id of heroIds) {
      const p = v.heroes[id], n = save.heroes[id];
      if (!p || !integer(p.wins,0,4) || !integer(p.coins,0,740)) continue;
      n.wins = p.wins; n.coins = p.coins;
      n.xp = ARENA_ENEMIES.slice(0,n.wins).reduce((a,e)=>a+e.xp,0);
      n.alt = p.alt === true && n.xp + campaignXp(id) >= MASTERY_UNLOCK;
      for (const g of ARENA_GEAR) if (p.gear?.[g.slot] === g.id) n.gear[g.slot] = g.id;
      const f = p.fight, b = combatStats(id,n);
      if (f && integer(f.round,1,60) && integer(f.p,0,6) && integer(f.e,f.p+1,6) && integer(f.hp,0,b.maxHp) &&
          integer(f.enemyHp,0,125) && integer(f.stamina,0,b.maxStamina) && integer(f.enemyStamina,0,8) &&
          (f.status === 'active' || f.status === 'lost' || f.status === 'won' || f.status === 'draw')) {
        const replay = integer(f.replay,0,n.wins-1) ? f.replay : undefined;
        if (f.replay !== undefined && replay === undefined) continue;
        if (f.status === 'active' && (!f.hp || !f.enemyHp || (n.wins === 4 && replay === undefined))) continue;
        n.fight = { round:f.round,p:f.p,e:f.e,hp:f.hp,enemyHp:f.enemyHp,stamina:f.stamina,enemyStamina:f.enemyStamina,
          dragon: f.dragon && integer(f.dragon.cell,0,6) && integer(f.dragon.turns,1,2) ? { cell:f.dragon.cell,turns:f.dragon.turns } : null,
          status:f.status,...(replay === undefined ? {} : {replay}),log:typeof f.log === 'string' ? f.log.slice(0,240) : '' };
      }
    }
  } catch { /* Local storage is optional; start a separate Arena profile. */ }
  return save;
}
export function combatStats(id:ArenaHero,p:ArenaProgress) {
  const h=ARENA_HEROES[id], gear=ARENA_GEAR.filter(g=>p.gear[g.slot] === g.id);
  return { maxHp:h.hp+gear.reduce((s,g)=>s+g.hp,0), damage:h.damage+gear.reduce((s,g)=>s+g.damage,0),
    maxStamina:8+gear.reduce((s,g)=>s+g.stamina,0), range:h.range };
}
export function purchaseGear(p:ArenaProgress,id:GearId):ArenaProgress {
  const g=ARENA_GEAR.find(x=>x.id===id);
  if(!g || p.fight?.status==='active' || p.coins<g.price || p.gear[g.slot]===id) return p;
  return {...p,coins:p.coins-g.price,gear:{...p.gear,[g.slot]:id}};
}
export function opponentIndex(p:ArenaProgress):number {
  return p.fight?.replay ?? Math.min(3,p.fight?.status==='won'?Math.max(0,p.wins-1):p.wins);
}
export function beginDuel(id:ArenaHero,p:ArenaProgress,replay?:number):ArenaProgress {
  if (replay!==undefined && !integer(replay,0,p.wins-1)) return p;
  const enemy=ARENA_ENEMIES[replay ?? p.wins], stats=combatStats(id,p);
  if (!enemy || p.fight?.status==='active') return p;
  return {...p,fight:{round:1,p:1,e:5,hp:stats.maxHp,enemyHp:enemy.hp,stamina:6,enemyStamina:6,dragon:null,status:'active',...(replay === undefined ? {} : {replay}),log:'Дуэль началась. Читай намерение соперника перед ходом.'}};
}
export function incoming(p:ArenaProgress):Intent {
  const f=p.fight!, slot=opponentIndex(p), enemy=ARENA_ENEMIES[slot], gap=f.e-f.p, enraged=slot===3 && f.enemyHp<=enemy.hp/2;
  const range=enraged ? 2 : enemy.range, damage=enemy.damage+(enraged?3:0);
  if (gap>range) return {type:'advance',range,damage:0,cost:0};
  if (slot===1 && gap===1 && f.e<6 && f.round%2!==0) return {type:'retreat',range,damage:0,cost:0};
  if (f.enemyStamina>=3 && (enraged ? f.round%2===0 : f.round%3===0)) return {type:'heavy',range,damage:damage+8,cost:3};
  if (f.enemyStamina<1 || ((slot===0 || slot===2) && f.round%4===0)) return {type:'guard',range,damage:0,cost:0};
  return {type:'quick',range,damage,cost:1};
}
export function allowed(id:ArenaHero,p:ArenaProgress,action:ArenaAction) {
  const f=p.fight;
  if (!f || f.status!=='active' || !actions.includes(action)) return false;
  const range=ARENA_HEROES[id].range, gap=f.e-f.p;
  if(action==='advance') return gap>1;
  if(action==='retreat') return f.p>0;
  if(action==='quick') return gap<=range && f.stamina>=1;
  if(action==='heavy') return gap<=range && f.stamina>=3;
  if(action==='skill') return f.stamina>=3 && (id==='lera' ? !f.dragon : gap<=range+((id==='archer'&&p.alt)||(id==='mirra'&&!p.alt)?1:0));
  return action==='guard';
}
export function canAim(p:ArenaProgress,cell:number) {
  if(!p.fight || p.fight.status!=='active' || !integer(cell,0,6) || Math.abs(cell-p.fight.p)>3) return false;
  return p.alt ? Math.abs(cell-p.fight.e)<=1 : cell!==p.fight.p && cell!==p.fight.e;
}
export function duelTurn(id:ArenaHero,p:ArenaProgress,action:ArenaAction,cell?:number):ArenaProgress {
  if (!allowed(id,p,action) || action==='skill' && id==='lera' && (cell===undefined || !canAim(p,cell))) return p;
  const old=p.fight!, stats=combatStats(id,p), opponent=ARENA_ENEMIES[opponentIndex(p)], intent=incoming(p);
  const f:Fight={...old,dragon:old.dragon?{...old.dragon}:null}, log:string[]=[];
  let defense=false, damage=0, ignore=false;
  if (action==='advance') f.p++;
  if (action==='retreat') f.p--;
  if (action==='guard') { defense=true; f.stamina++; log.push('Стойка: меньше урона, больше сил.'); }
  if (action==='quick' || action==='heavy') { const heavy=action==='heavy'; damage=stats.damage+(heavy?9:0); f.stamina-=heavy?3:1; }
  if (action==='skill') {
    f.stamina-=3;
    if(id==='warrior') { damage=stats.damage+(p.alt?3:8); defense=p.alt; ignore=!p.alt; }
    if(id==='ravna') { damage=stats.damage+(p.alt?2:6); defense=true; if(p.alt&&(intent.type==='quick'||intent.type==='heavy')) damage+=6; }
    if(id==='mirra') { damage=stats.damage+(p.alt?9:5); ignore=p.alt; }
    if(id==='archer') { damage=stats.damage+(p.alt?11:4); if(!p.alt && f.p>0) f.p--; }
    if(id==='lera' && cell!==undefined) {
      if(p.alt) { damage=19; log.push('Искра взорвалась.'); }
      else { f.dragon={cell,turns:2}; log.push('Дракончик занял клетку.'); }
    }
  }
  const wound=(amount:number,piercing=false) => {
    const hit=intent.type==='guard'&&!piercing ? Math.ceil(amount/2) : amount;
    f.enemyHp=Math.max(0,f.enemyHp-hit); log.push(`Ты: −${hit} ОЗ врагу.`);
  };
  if(damage) wound(damage,ignore);
  if(f.enemyHp>0) {
    if(intent.type==='advance' && f.e-f.p>1) f.e--;
    if(intent.type==='retreat' && f.e<6) f.e++;
    if(intent.type==='quick' || intent.type==='heavy') {
      f.enemyStamina-=intent.cost;
      if(f.e-f.p<=intent.range) {
        const hit=defense?Math.ceil(intent.damage/2):intent.damage;
        f.hp=Math.max(0,f.hp-hit); log.push(`Враг: −${hit} ОЗ тебе.`);
      } else log.push('Враг не достал.');
    }
    if(intent.type==='guard') f.enemyStamina++;
  }
  if(f.hp>0 && f.enemyHp>0 && f.dragon) {
    if(Math.abs(f.dragon.cell-f.e)<=1) { wound(10); log.push('Удар дракончика.'); }
    f.dragon.turns--; if(!f.dragon.turns) f.dragon=null;
  }
  f.stamina=Math.min(stats.maxStamina,f.stamina+1);
  f.enemyStamina=Math.min(8,f.enemyStamina+1);
  f.log=log.join(' ') || 'Дистанция изменилась.';
  if(!f.enemyHp) {
    f.status='won';
    if(f.replay!==undefined) {f.log+=' Тренировочная победа, без наград.';return {...p,fight:f};}
    f.log+=` +${opponent.coins} жетонов · +${opponent.xp} мастерства.`;
    return {...p,fight:f,wins:p.wins+1,coins:p.coins+opponent.coins,xp:p.xp+opponent.xp};
  }
  if(!f.hp) {f.status='lost'; return {...p,fight:f};}
  if(f.round===60) {f.status='draw';return {...p,fight:f};}
  f.round++;
  return {...p,fight:f};
}
