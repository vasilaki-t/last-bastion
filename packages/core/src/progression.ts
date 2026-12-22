// Hero progression and derived stats (GDD §4). Shared by the game core and the simulators.
import { content as defaultContent, type Content, type HeroDef, type ItemMods, type StatKey, type Talent } from '@lb/content';
import * as E from '@lb/economy';
import {reforgeFamily,reforgeRank,reforgeMods,type ReforgeRanks} from './reforge';

export interface HeroState {
  def: HeroDef; level: number; xp: number; points: number;
  /** Inventory, max 6 slots (GDD §7). A consumable takes one slot; its count lives in `stacks`. */
  /** Chapter-2 books: purchases per book and the flat stats they gave (absent in older saves). */
  books?: Record<string, number>; bookStats?: Partial<Record<StatKey, number>>;
  skills: Record<string, number>; statBuys: Record<StatKey, number>; items: string[]; stacks: Record<string, number>;
  /** Skill points turned into stats (+2 each, spec 08 §3). */
  pointStats: Record<StatKey, number>;
  /** Flat bonus to each attribute from levels earned after mastering every skill. */
  masteryLevels?: number;
  /** Chosen talent per tier: 0 or 1, -1 = not chosen yet. */
  talents: number[];
  /** Item upgrade levels (default 1) and a 3-slot backpack whose items give no stats (spec 07 §2). */
  itemLevels: Record<string, number>; backpack: string[];
  /** Optional family ranks from explicitly paid reforges; absent on old saves. */
  reforges?:ReforgeRanks;
  /** Bots and simulators spend skill points automatically; a player learns with the «+» button. */
  autoLearn: boolean;
  /** «Дары» picked after boss waves (ids, repeats stack). Absent in older saves. */
  boons?: string[];
}

export function newHero(def: HeroDef, c: Content = defaultContent, autoLearn = true): HeroState {
  const h: HeroState = { def, level: 1, xp: 0, points: 1, skills: { Q: 0, W: 0, E: 0, R: 0 }, statBuys: { str: 0, agi: 0, int: 0 }, items: [], stacks: {}, pointStats: { str: 0, agi: 0, int: 0 }, talents: (def.talents ?? []).map(() => -1), itemLevels: {}, backpack: [], autoLearn, boons: [] };
  if (autoLearn) spendSkillPoints(h, c);
  return h;
}

/** GDD-4.3: normal ability level k needs hero level ≥ 2k−1; ultimate at 6/12/18. */
export function canLearn(h: HeroState, key: string, c: Content = defaultContent): boolean {
  const a = h.def.abilities.find(x => x.key === key)!;
  const cur = h.skills[key] ?? 0;
  if (cur >= a.maxLevel) return false;
  if (a.kind === 'ultimate') return h.level >= (c.stats.ultimateLevels[cur] ?? Infinity);
  const step = c.stats.normalLevelStep; // spec 08: level k needs hero level ≥ step·k − (step − 1)
  return h.level >= step * (cur + 1) - (step - 1);
}
// A temporarily level-locked rank still counts as unfinished.
export function skillsMaxed(h: HeroState): boolean {
  return h.def.abilities.every(a => (h.skills[a.key] ?? 0) >= a.maxLevel);
}
export function spendSkillPoints(h: HeroState, c: Content = defaultContent) {
  while (h.points > 0) {
    const key = h.def.skillOrder.find(k => canLearn(h, k, c));
    if (key) { h.skills[key] = (h.skills[key] ?? 0) + 1; h.points--; continue; }
    // Nothing to learn right now: bots bank the point into the primary stat only when every ability is maxed.
    if (skillsMaxed(h)) { pointToStat(h, h.def.primary, c); continue; }
    break;
  }
}
/** Spends a skill point on +2 to a stat (spec 08 §3). */
export function pointToStat(h: HeroState, stat: StatKey, _c: Content = defaultContent): boolean {
  if (h.points < 1) return false;
  h.pointStats[stat]++; h.points--;
  return true;
}
/** Spends one skill point on `key` if allowed (GDD §4.3). */
export function learn(h: HeroState, key: string, c: Content = defaultContent): boolean {
  if (h.points < 1 || !canLearn(h, key, c)) return false;
  h.skills[key] = (h.skills[key] ?? 0) + 1; h.points--;
  return true;
}
/** Talents chosen so far. */
export function chosenTalents(h: HeroState): Talent[] {
  return (h.def.talents ?? []).flatMap((pair, i) => (h.talents[i] >= 0 ? [pair[h.talents[i]]] : []));
}
/** Sum of talent bonuses for one ability: damage multiplier add and cooldown multiplier add. */
export function talentAbilityMods(h: HeroState, key: string) {
  let damage = 0, cooldown = 0;
  for (const t of chosenTalents(h)) if (t.ability?.key === key) { damage += t.ability.damage ?? 0; cooldown += t.ability.cooldown ?? 0; }
  return { damage, cooldown };
}
export function canPickTalent(h: HeroState, tier: number, c: Content = defaultContent): boolean {
  return !!h.def.talents?.[tier] && h.talents[tier] < 0 && h.level >= c.stats.talentLevels[tier];
}
export function pickTalent(h: HeroState, tier: number, choice: number, c: Content = defaultContent): boolean {
  if (!canPickTalent(h, tier, c) || (choice !== 0 && choice !== 1)) return false;
  h.talents[tier] = choice; return true;
}
/** Bots: an ability talent for an ability they have learned, otherwise the stat one. */
export function autoPickTalents(h: HeroState, c: Content = defaultContent) {
  (h.def.talents ?? []).forEach((pair, i) => {
    if (!canPickTalent(h, i, c)) return;
    const k = pair.findIndex(t => t.ability && (h.skills[t.ability.key] ?? 0) > 0);
    h.talents[i] = k >= 0 ? k : 0;
  });
}
export function addXp(h: HeroState, xp: number, c: Content = defaultContent, legacy = false): number {
  let ups = 0;
  if (h.level >= c.stats.maxLevel) return 0;
  h.xp += xp;
  while (h.level < c.stats.maxLevel && h.xp >= E.xpToNext(h.level, c.economy)) {
    h.xp -= E.xpToNext(h.level, c.economy); h.level++; ups++;
    if (!legacy && skillsMaxed(h)) h.masteryLevels = (h.masteryLevels ?? 0) + 1;
    else {
      h.points++;
      // A bot can finish the last rank partway through a multi-level award.
      if (h.autoLearn && !legacy) spendSkillPoints(h, c);
    }
  }
  if (h.autoLearn) { if (legacy) spendSkillPoints(h, c); autoPickTalents(h, c); }
  return ups;
}

export interface Stats {
  str: number; agi: number; int: number; hp: number; damage: number; interval: number; attackSpeed: number;
  armor: number; crit: number; critMult: number; lifesteal: number; spellVamp: number; hpRegen: number; spellPower: number; cdr: number; maxMana: number; manaRegen: number; moveSpeed: number;
  bastionArmorAura: number; ricochetBounces: number; ricochetShare: number;
  /** Splash: share of each attack's damage dealt to other enemies within splashRadius of the target. */
  splash: number; splashRadius: number;
  /** Micro-bash: chance per basic attack of a very short stun plus bonus damage. */
  bash: number;
}
export const BOOTS = new Set(['boots', 'wind_boots', 'pilgrim_boots', 'tempest_boots']);
export function heroStats(h: HeroState, c: Content = defaultContent, legacyMobility = false): Stats {
  const d = h.def, L = h.level - 1, st = c.stats, amt = c.economy.shops.stat.amount;
  const m: Required<ItemMods> = { damage: 0, armor: 0, str: 0, agi: 0, int: 0, hpRegen: 0, manaRegen: 0, moveSpeed: 0, crit: 0, critMultSet: 0, lifesteal: 0, spellVamp: 0, spellPower: 0, cdr: 0, attackSpeed: 0, bastionArmorAura: 0, splash: 0, splashRadius: 0, bash: 0 };
  const reforged=new Map<string,string>();
  if(h.reforges)for(const id of h.items){
    if(!reforgeRank(c.items,h.reforges,id))continue;
    const family=reforgeFamily(c.items,id),old=reforged.get(family),tier=c.items.find(i=>i.id===id)?.tier??1;
    if(!old||tier>(c.items.find(i=>i.id===old)?.tier??1))reforged.set(family,id);
  }
  const applied=new Set<string>();
  const itemMods = (id: string): ItemMods[] => {
    const it = c.items.find(i => i.id === id)!, lv = h.itemLevels[id] ?? 1;
    const up: ItemMods = {};
    if (it.levels && lv > 1) for (const [k, v] of Object.entries(it.levels.perLevel)) up[k as keyof ItemMods] = v * (lv - 1);
    const family=h.reforges?reforgeFamily(c.items,id):'';
    if(reforged.get(family)===id&&!applied.has(family)){
      applied.add(family);return [it.mods??{},up,reforgeMods(it,reforgeRank(c.items,h.reforges,id))];
    }
    return [it.mods ?? {}, up];
  };
  const passives = d.abilities.flatMap(a => (a.passiveMods && (h.skills[a.key] ?? 0) > 0 ? [a.passiveMods[h.skills[a.key] - 1]] : []));
  let bootsSpeed = 0;
  const gear = h.items.flatMap(id => {
    const mods = itemMods(id);
    if (legacyMobility || !BOOTS.has(id)) return mods;
    bootsSpeed = Math.max(bootsSpeed, mods.reduce((total, m) => total + (m.moveSpeed ?? 0), 0));
    return mods.map(({ moveSpeed: _speed, ...rest }) => rest);
  });
  const sources = [...gear, ...chosenTalents(h).map(t => t.mods ?? {}), ...passives];
  for (const mods of sources) {
    for (const [k, v] of Object.entries(mods)) {
      const key = k as keyof ItemMods;
      m[key] = key === 'critMultSet' || key === 'splashRadius' ? Math.max(m[key], v) : m[key] + v;
    }
  }
  const attr = (k: StatKey) => d.base[k] + d.growth[k] * L + h.statBuys[k] * amt + h.pointStats[k] * st.spareStatAmount + (h.bookStats?.[k] ?? 0) + (h.masteryLevels ?? 0) + m[k];
  const str = attr('str'), agi = attr('agi'), int = attr('int');
  const prim = { str, agi, int }[d.primary];
  const passive = (field: 'critChance' | 'critMult' | 'attackDpsMult' | 'ricochetBounces' | 'ricochetShare') => {
    const a = d.abilities.find(x => x[field]); const lv = a ? h.skills[a.key] ?? 0 : 0;
    return a && lv ? a[field]![lv - 1]! : 0;
  };
  const critMult = Math.max(st.baseCritMult, m.critMultSet, passive('critMult'));
  return {
    str, agi, int,
    hp: d.baseHp + str * st.perStr.hp,
    damage: (d.baseDamage + prim * st.primaryDamagePerPoint + m.damage) * (1 + passive('attackDpsMult')),
    interval: d.attackInterval,
    attackSpeed: agi * st.perAgi.attackSpeed + m.attackSpeed,
    armor: d.baseArmor + agi * st.perAgi.armor + m.armor,
    crit: Math.min(st.critCap, m.crit + passive('critChance')),
    critMult,
    lifesteal: m.lifesteal, spellVamp: m.spellVamp,
    hpRegen: st.baseHpRegen + str * st.perStr.hpRegen + m.hpRegen,
    maxMana: d.baseMana + int * st.perInt.mana,
    moveSpeed: Math.min(legacyMobility ? st.moveSpeedCap : st.moveSpeedCap * 1.25, d.moveSpeed * (legacyMobility ? 1 : 1.25) + m.moveSpeed + bootsSpeed),
    manaRegen: st.baseManaRegen + int * st.perInt.manaRegen + m.manaRegen,
    spellPower: 1 + int * st.perInt.spellPower + m.spellPower,
    splash: Math.min(0.9, Math.max(m.splash, d.cleave?.share ?? 0)), splashRadius: Math.max(m.splashRadius, d.cleave?.radius ?? 0),
    cdr: m.cdr,
    bastionArmorAura: m.bastionArmorAura,
    ricochetBounces: passive('ricochetBounces'), ricochetShare: passive('ricochetShare'),
    bash: Math.min(st.microBash?.cap ?? 0.5, (d.range > 3 ? st.microBash?.ranged ?? 0 : st.microBash?.melee ?? 0) + m.bash),
  };
}

