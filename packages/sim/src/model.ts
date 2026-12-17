// Analytic economy simulator (spec/03-economy.md §5–7).
// Wave-by-wave model without space: income → bot spends → hero power P vs wave threat R → leak into the Bastion.
import { content as defaultContent, type Content, type StatKey, type StrategyDef } from '@lb/content';
import { addXp, newHero, heroStats, ITEM_SLOTS, type HeroState } from '@lb/core';
export { addXp, canLearn, newHero, heroStats, spendSkillPoints, type HeroState, type Stats } from '@lb/core';
import * as E from '@lb/economy';

export interface Rng { (): number }
export function makeRng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export interface BastionState { hp: number; maxHp: number; up: { hp: number; armor: number; dps: number } }

/** Spec 03 §5: hero power P = √(DPS · EHP) against the average enemy of wave w. */
export function heroPower(h: HeroState, w: number, c: Content = defaultContent) {
  const s = heroStats(h, c);
  const enemyArmor = c.waves.enemyBase.avgArmor + E.armorBonus(w, c.economy);
  // AoE hits more targets when waves are denser (spec 03 §5, «средн. целей»).
  const density = Math.min(c.sim.targetsCapMult, (E.enemyCount(w, c.economy) / E.enemyCount(1, c.economy)) ** c.sim.targetsDensityExp);
  // Archer «Рикошет»: each attack bounces to extra targets when there are enough enemies around.
  const bounce = 1 + Math.min(s.ricochetBounces, density) * s.ricochetShare;
  const atk = s.damage * (1 + s.attackSpeed) / s.interval * (1 + s.crit * (s.critMult - 1)) * bounce * (1 - E.armorReduction(enemyArmor, c.economy));
  let skill = 0;
  for (const a of h.def.abilities) {
    const lv = h.skills[a.key] ?? 0;
    if (!lv || !a.damage || !a.cooldown) continue;
    const targets = (a.avgTargets ?? 1) > 1 ? (a.avgTargets ?? 1) * density : (a.avgTargets ?? 1);
    skill += a.damage[lv - 1]! * s.spellPower * targets / (a.cooldown[lv - 1]! * (1 - s.cdr));
  }
  skill *= c.sim.skillUptime;
  const dps = atk + skill;
  const ehp = s.hp * (1 + c.economy.armor.factor * s.armor) + s.lifesteal * atk * c.sim.ehpLifestealSeconds + s.hpRegen * c.sim.ehpRegenSeconds;
  return { dps, ehp, P: Math.sqrt(dps * ehp), stats: s };
}

/** Spec 03 §5: wave threat R(w). */
export function waveThreat(w: number, c: Content = defaultContent, noise = 1) {
  const b = c.waves.enemyBase, ec = c.economy.enemies;
  const n = E.enemyCount(w, c.economy), elite = E.isElite(w, c.economy);
  const hp1 = b.hp * b.avgHpFactor * E.hpMult(w, c.economy) * (elite ? ec.eliteHpMult : 1);
  const armor = b.avgArmor + E.armorBonus(w, c.economy);
  const boss = (c.waves.bosses as Record<string, { hp: number; dpsMult: number; xp: number }>)[String(w)];
  const dps1 = b.damage * E.dmgMult(w, c.economy) * (elite ? ec.eliteDmgMult : 1) / b.attackInterval;
  const hpWave = (n * hp1 + (boss?.hp ?? 0)) * (1 + c.economy.armor.factor * armor) * noise;
  const dpsWave = (n * dps1 + (boss ? dps1 * boss.dpsMult : 0)) * noise;
  const R = c.sim.threatScale * Math.sqrt(hpWave / c.waves.targetClearTime * dpsWave * 4);
  return { n, hpWave, dpsWave, R, boss };
}
export const coverage = (w: number, c: Content = defaultContent) =>
  [...c.waves.directions].reverse().find(d => w >= d.fromWave)!.coverage;

// ---------- purchases ----------
type Category = 'xp' | 'stats' | 'items' | 'bastion';
interface Option { cat: Category; price: number; label: string; apply: () => void; value: number }

function itemOptions(h: HeroState, c: Content): { price: number; label: string; apply: () => void }[] {
  const out: { price: number; label: string; apply: () => void }[] = [];
  for (const it of c.items) {
    if (it.consumable) continue;
    if (it.unique && h.items.includes(it.id)) continue;
    if (it.recipe) {
      const comps = it.recipe.components;
      if (comps.every(x => h.items.includes(x)))
        out.push({ price: it.recipe.cost, label: it.id, apply: () => { for (const x of comps) h.items.splice(h.items.indexOf(x), 1); h.items.push(it.id); } });
    } else if (h.items.length < ITEM_SLOTS) {
      out.push({ price: it.price!, label: it.id, apply: () => { h.items.push(it.id); } });
    }
  }
  return out;
}
function cloneHero(h: HeroState): HeroState {
  return { ...h, autoLearn: h.autoLearn, skills: { ...h.skills }, statBuys: { ...h.statBuys }, items: [...h.items], stacks: { ...h.stacks }, pointStats: { ...h.pointStats }, talents: [...h.talents], itemLevels: { ...h.itemLevels }, backpack: [...h.backpack] };
}

export interface RunResult {
  hero: string; strategy: string; won: boolean; lostAt: number | null; finalP: number; level: number;
  spent: Record<Category, number>; clearTimes: number[]; ratio: number[]; maxGapSec: number; bastionHp: number;
}

export function runGame(heroId: string, strat: StrategyDef, seed: number, c: Content = defaultContent): RunResult {
  const rng = makeRng(seed);
  const h = newHero(c.heroes[heroId]!);
  const bst: BastionState = { hp: c.bastion.hp, maxHp: c.bastion.hp, up: { hp: 0, armor: 0, dps: 0 } };
  let gold = c.waves.startGold;
  const spent: Record<Category, number> = { xp: 0, stats: 0, items: 0, bastion: 0 };
  const clearTimes: number[] = [], ratio: number[] = [], events: number[] = [0];
  let lostAt: number | null = null;
  const W = c.economy.waveCount, T = c.economy.waveInterval;

  for (let w = 1; w <= W; w++) {
    // ---- shopping before the wave ----
    const shopNow = !strat.shopEvery || (w - 1) % strat.shopEvery === 0;
    let tomes = 0;
    while (shopNow && !(strat.weights && Object.values(strat.weights).every(v => v === 0))) {
      const base = heroPower(h, w, c).P;
      const opts: Option[] = [];
      const wt = strat.weights ?? { xp: 1, stats: 1, items: 1, bastion: 1 };
      const gain = (mut: (x: HeroState) => void) => { const x = cloneHero(h); mut(x); return heroPower(x, w, c).P - base; };
      if (wt.xp > 0 && tomes < c.economy.shops.tome.maxPerWave && h.level < c.stats.maxLevel) {
        const price = E.tomePrice(h.level, c.economy);
        const share = E.tomeXp(h.level, c.economy) / E.xpToNext(h.level, c.economy);
        opts.push({ cat: 'xp', price, label: 'tome', value: share * gain(x => addXp(x, E.xpToNext(x.level, c.economy) - x.xp, c)),
          apply: () => { if (addXp(h, E.tomeXp(h.level, c.economy), c)) events.push(w); tomes++; } });
      }
      if (wt.stats > 0) for (const k of ['str', 'agi', 'int'] as StatKey[]) {
        const price = E.statPrice(h.statBuys[k], c.economy);
        opts.push({ cat: 'stats', price, label: k, value: gain(x => { x.statBuys[k]++; }), apply: () => { h.statBuys[k]++; } });
      }
      if (wt.items > 0) for (const o of itemOptions(h, c)) {
        const x = cloneHero(h); const xo = itemOptions(x, c).find(i => i.label === o.label)!; xo.apply();
        opts.push({ cat: 'items', price: o.price, label: o.label, value: heroPower(x, w, c).P - base, apply: () => { o.apply(); events.push(w); } });
      }
      if (wt.bastion > 0) {
        const frac = bst.hp / bst.maxHp;
        if (frac < 0.6) opts.push({ cat: 'bastion', price: E.repairPrice(w, c.economy), label: 'repair', value: 1e6,
          apply: () => { bst.hp = Math.min(bst.maxHp, bst.hp + bst.maxHp * c.economy.shops.bastion.repairShare); } });
        for (const k of ['hp', 'armor', 'dps'] as const) {
          const price = E.bastionUpgradePrice(bst.up[k], c.economy);
          if (price == null) continue;
          // Proxy value: a Bastion upgrade is worth a fixed share of hero power, more when the Bastion is hurt.
          opts.push({ cat: 'bastion', price, label: 'bastion_' + k, value: base * 0.06 * (1.4 - frac),
            apply: () => { bst.up[k]++; if (k === 'hp') { const add = c.bastion.hp * c.bastion.upgrades.hp; bst.maxHp += add; bst.hp += add; } } });
        }
      }
      const afford = opts.filter(o => o.price <= gold && (o.value > 0));
      if (!afford.length) break;
      let pick: Option;
      if (strat.random) pick = afford[Math.floor(rng() * afford.length)]!;
      else pick = afford.reduce((a, b) => (b.value / b.price * wt[b.cat] > a.value / a.price * wt[a.cat] ? b : a));
      if (strat.random && rng() < 0.15) break;
      gold -= pick.price; spent[pick.cat] += pick.price; pick.apply();
      if (pick.cat === 'stats') events.push(w);
    }

    // ---- the wave ----
    const noise = 1 + (rng() * 2 - 1) * c.sim.waveNoise;
    const th = waveThreat(w, c, noise);
    const hp = heroPower(h, w, c);
    const r = hp.P / th.R;
    ratio.push(r);
    clearTimes.push(th.hpWave / hp.dps);
    const leak = Math.min(1, Math.max(0, 1 - r ** c.sim.leakExponent * coverage(w, c)));
    const bArmor = c.bastion.armor + bst.up.armor * c.bastion.upgrades.armor + hp.stats.bastionArmorAura;
    const bDps = c.bastion.dps * (1 + bst.up.dps * c.bastion.upgrades.dps);
    const killTime = Math.min(c.sim.bastionLeakWindow, leak * th.hpWave / bDps);
    bst.hp -= leak * th.dpsWave * killTime * (1 - E.armorReduction(bArmor, c.economy));
    if (bst.hp <= 0) { lostAt = w; break; }

    // ---- income ----
    gold += E.interest(gold, w, c.economy);
    const killed = 1 - leak * (1 - c.sim.leakedGoldShare);
    gold += th.n * E.killGold(w, c.waves.enemyBase.avgGoldMult, E.isElite(w, c.economy), c.economy) * killed;
    gold += E.waveBonus(w, c.economy) + (th.boss && leak < 1 ? E.bossGold(w, c.economy) * (1 - leak) : 0);
    const xp = th.n * E.killXp(w, E.isElite(w, c.economy), c.economy) * (1 - leak) + (th.boss ? th.boss.xp * (1 - leak) : 0);
    if (addXp(h, xp, c)) events.push(w);
  }
  events.push(lostAt ?? W);
  let maxGap = 0; const ev = [...new Set(events)].sort((a, b) => a - b);
  for (let i = 1; i < ev.length; i++) maxGap = Math.max(maxGap, (ev[i]! - ev[i - 1]!) * T);
  return { hero: heroId, strategy: strat.id, won: lostAt == null, lostAt, finalP: heroPower(h, lostAt ?? W, c).P, level: h.level,
    spent, clearTimes, ratio, maxGapSec: maxGap, bastionHp: Math.max(0, bst.hp) };
}
