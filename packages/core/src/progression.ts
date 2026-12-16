// Hero progression and derived stats (GDD §4). Shared by the game core and the simulators.
import { content as defaultContent, type Content, type HeroDef, type ItemMods, type StatKey } from '@lb/content';
import * as E from '@lb/economy';

export interface HeroState {
  def: HeroDef; level: number; xp: number; points: number;
  /** Inventory, max 6 slots (GDD §7). A consumable takes one slot; its count lives in `stacks`. */
  skills: Record<string, number>; statBuys: Record<StatKey, number>; items: string[]; stacks: Record<string, number>;
  /** Skill points turned into stats (+2 each, spec 08 §3). */
  pointStats: Record<StatKey, number>;
  /** Bots and simulators spend skill points automatically; a player learns with the «+» button. */
  autoLearn: boolean;
}

export function newHero(def: HeroDef, c: Content = defaultContent, autoLearn = true): HeroState {
  const h: HeroState = { def, level: 1, xp: 0, points: 1, skills: { Q: 0, W: 0, E: 0, R: 0 }, statBuys: { str: 0, agi: 0, int: 0 }, items: [], stacks: {}, pointStats: { str: 0, agi: 0, int: 0 }, autoLearn };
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
export function spendSkillPoints(h: HeroState, c: Content = defaultContent) {
  while (h.points > 0) {
    const key = h.def.skillOrder.find(k => canLearn(h, k, c));
    if (key) { h.skills[key] = (h.skills[key] ?? 0) + 1; h.points--; continue; }
    // Nothing to learn right now: bots bank the point into the primary stat only when every ability is maxed.
    if (h.def.abilities.every(a => (h.skills[a.key] ?? 0) >= a.maxLevel)) { pointToStat(h, h.def.primary, c); continue; }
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
export function addXp(h: HeroState, xp: number, c: Content = defaultContent): number {
  let ups = 0;
  if (h.level >= c.stats.maxLevel) return 0;
  h.xp += xp;
  while (h.level < c.stats.maxLevel && h.xp >= E.xpToNext(h.level, c.economy)) {
    h.xp -= E.xpToNext(h.level, c.economy); h.level++; h.points++; ups++;
  }
  if (h.autoLearn) spendSkillPoints(h, c);
  return ups;
}

export interface Stats {
  str: number; agi: number; int: number; hp: number; damage: number; interval: number; attackSpeed: number;
  armor: number; crit: number; critMult: number; lifesteal: number; hpRegen: number; spellPower: number; cdr: number; maxMana: number; manaRegen: number; moveSpeed: number;
  bastionArmorAura: number; ricochetBounces: number; ricochetShare: number;
}
export function heroStats(h: HeroState, c: Content = defaultContent): Stats {
  const d = h.def, L = h.level - 1, st = c.stats, amt = c.economy.shops.stat.amount;
  const m: Required<ItemMods> = { damage: 0, armor: 0, str: 0, agi: 0, int: 0, hpRegen: 0, manaRegen: 0, moveSpeed: 0, crit: 0, critMultSet: 0, lifesteal: 0, spellPower: 0, cdr: 0, attackSpeed: 0, bastionArmorAura: 0 };
  for (const id of h.items) {
    const it = c.items.find(i => i.id === id)!;
    for (const [k, v] of Object.entries(it.mods ?? {})) {
      const key = k as keyof ItemMods;
      m[key] = key === 'critMultSet' ? Math.max(m[key], v) : m[key] + v;
    }
  }
  const attr = (k: StatKey) => d.base[k] + d.growth[k] * L + h.statBuys[k] * amt + h.pointStats[k] * st.spareStatAmount + m[k];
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
    lifesteal: m.lifesteal,
    hpRegen: st.baseHpRegen + str * st.perStr.hpRegen + m.hpRegen,
    maxMana: d.baseMana + int * st.perInt.mana,
    moveSpeed: Math.min(st.moveSpeedCap, d.moveSpeed + m.moveSpeed),
    manaRegen: st.baseManaRegen + int * st.perInt.manaRegen + m.manaRegen,
    spellPower: 1 + int * st.perInt.spellPower + m.spellPower,
    cdr: m.cdr,
    bastionArmorAura: m.bastionArmorAura,
    ricochetBounces: passive('ricochetBounces'), ricochetShare: passive('ricochetShare'),
  };
}

