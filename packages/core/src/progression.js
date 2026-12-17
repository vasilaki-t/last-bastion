// Hero progression and derived stats (GDD §4). Shared by the game core and the simulators.
import { content as defaultContent } from '@lb/content';
import * as E from '@lb/economy';
export function newHero(def, c = defaultContent, autoLearn = true) {
    const h = { def, level: 1, xp: 0, points: 1, skills: { Q: 0, W: 0, E: 0, R: 0 }, statBuys: { str: 0, agi: 0, int: 0 }, items: [], stacks: {}, pointStats: { str: 0, agi: 0, int: 0 }, talents: (def.talents ?? []).map(() => -1), itemLevels: {}, backpack: [], autoLearn };
    if (autoLearn)
        spendSkillPoints(h, c);
    return h;
}
/** GDD-4.3: normal ability level k needs hero level ≥ 2k−1; ultimate at 6/12/18. */
export function canLearn(h, key, c = defaultContent) {
    const a = h.def.abilities.find(x => x.key === key);
    const cur = h.skills[key] ?? 0;
    if (cur >= a.maxLevel)
        return false;
    if (a.kind === 'ultimate')
        return h.level >= (c.stats.ultimateLevels[cur] ?? Infinity);
    const step = c.stats.normalLevelStep; // spec 08: level k needs hero level ≥ step·k − (step − 1)
    return h.level >= step * (cur + 1) - (step - 1);
}
export function spendSkillPoints(h, c = defaultContent) {
    while (h.points > 0) {
        const key = h.def.skillOrder.find(k => canLearn(h, k, c));
        if (key) {
            h.skills[key] = (h.skills[key] ?? 0) + 1;
            h.points--;
            continue;
        }
        // Nothing to learn right now: bots bank the point into the primary stat only when every ability is maxed.
        if (h.def.abilities.every(a => (h.skills[a.key] ?? 0) >= a.maxLevel)) {
            pointToStat(h, h.def.primary, c);
            continue;
        }
        break;
    }
}
/** Spends a skill point on +2 to a stat (spec 08 §3). */
export function pointToStat(h, stat, _c = defaultContent) {
    if (h.points < 1)
        return false;
    h.pointStats[stat]++;
    h.points--;
    return true;
}
/** Spends one skill point on `key` if allowed (GDD §4.3). */
export function learn(h, key, c = defaultContent) {
    if (h.points < 1 || !canLearn(h, key, c))
        return false;
    h.skills[key] = (h.skills[key] ?? 0) + 1;
    h.points--;
    return true;
}
/** Talents chosen so far. */
export function chosenTalents(h) {
    return (h.def.talents ?? []).flatMap((pair, i) => (h.talents[i] >= 0 ? [pair[h.talents[i]]] : []));
}
/** Sum of talent bonuses for one ability: damage multiplier add and cooldown multiplier add. */
export function talentAbilityMods(h, key) {
    let damage = 0, cooldown = 0;
    for (const t of chosenTalents(h))
        if (t.ability?.key === key) {
            damage += t.ability.damage ?? 0;
            cooldown += t.ability.cooldown ?? 0;
        }
    return { damage, cooldown };
}
export function canPickTalent(h, tier, c = defaultContent) {
    return !!h.def.talents?.[tier] && h.talents[tier] < 0 && h.level >= c.stats.talentLevels[tier];
}
export function pickTalent(h, tier, choice, c = defaultContent) {
    if (!canPickTalent(h, tier, c) || (choice !== 0 && choice !== 1))
        return false;
    h.talents[tier] = choice;
    return true;
}
/** Bots: an ability talent for an ability they have learned, otherwise the stat one. */
export function autoPickTalents(h, c = defaultContent) {
    (h.def.talents ?? []).forEach((pair, i) => {
        if (!canPickTalent(h, i, c))
            return;
        const k = pair.findIndex(t => t.ability && (h.skills[t.ability.key] ?? 0) > 0);
        h.talents[i] = k >= 0 ? k : 0;
    });
}
export function addXp(h, xp, c = defaultContent) {
    let ups = 0;
    if (h.level >= c.stats.maxLevel)
        return 0;
    h.xp += xp;
    while (h.level < c.stats.maxLevel && h.xp >= E.xpToNext(h.level, c.economy)) {
        h.xp -= E.xpToNext(h.level, c.economy);
        h.level++;
        h.points++;
        ups++;
    }
    if (h.autoLearn) {
        spendSkillPoints(h, c);
        autoPickTalents(h, c);
    }
    return ups;
}
export function heroStats(h, c = defaultContent) {
    const d = h.def, L = h.level - 1, st = c.stats, amt = c.economy.shops.stat.amount;
    const m = { damage: 0, armor: 0, str: 0, agi: 0, int: 0, hpRegen: 0, manaRegen: 0, moveSpeed: 0, crit: 0, critMultSet: 0, lifesteal: 0, spellPower: 0, cdr: 0, attackSpeed: 0, bastionArmorAura: 0, splash: 0, splashRadius: 0 };
    const itemMods = (id) => {
        const it = c.items.find(i => i.id === id), lv = h.itemLevels[id] ?? 1;
        const up = {};
        if (it.levels && lv > 1)
            for (const [k, v] of Object.entries(it.levels.perLevel))
                up[k] = v * (lv - 1);
        return [it.mods ?? {}, up];
    };
    const passives = d.abilities.flatMap(a => (a.passiveMods && (h.skills[a.key] ?? 0) > 0 ? [a.passiveMods[h.skills[a.key] - 1]] : []));
    const sources = [...h.items.flatMap(itemMods), ...chosenTalents(h).map(t => t.mods ?? {}), ...passives];
    for (const mods of sources) {
        for (const [k, v] of Object.entries(mods)) {
            const key = k;
            m[key] = key === 'critMultSet' || key === 'splashRadius' ? Math.max(m[key], v) : m[key] + v;
        }
    }
    const attr = (k) => d.base[k] + d.growth[k] * L + h.statBuys[k] * amt + h.pointStats[k] * st.spareStatAmount + (h.bookStats?.[k] ?? 0) + m[k];
    const str = attr('str'), agi = attr('agi'), int = attr('int');
    const prim = { str, agi, int }[d.primary];
    const passive = (field) => {
        const a = d.abilities.find(x => x[field]);
        const lv = a ? h.skills[a.key] ?? 0 : 0;
        return a && lv ? a[field][lv - 1] : 0;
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
        splash: Math.min(0.9, Math.max(m.splash, d.cleave?.share ?? 0)), splashRadius: Math.max(m.splashRadius, d.cleave?.radius ?? 0),
        cdr: m.cdr,
        bastionArmorAura: m.bastionArmorAura,
        ricochetBounces: passive('ricochetBounces'), ricochetShare: passive('ricochetShare'),
    };
}
