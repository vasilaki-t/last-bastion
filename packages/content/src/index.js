import economyJson from '../data/economy.json';
import heroesJson from '../data/heroes.json';
import statsJson from '../data/stats.json';
import itemsJson from '../data/items.json';
import bastionJson from '../data/bastion.json';
import wavesJson from '../data/waves.json';
import simJson from '../data/sim.json';
import strategiesJson from '../data/strategies.json';
import mapJson from '../data/map.json';
import map2Json from '../data/map2.json';
import map3Json from '../data/map3.json';
import chaptersJson from '../data/chapters.json';
import enemiesJson from '../data/enemies.json';
import combatJson from '../data/combat.json';
import difficultyJson from '../data/difficulty.json';
export const economy = economyJson;
export const heroes = heroesJson;
export const stats = statsJson;
export const items = itemsJson;
export const bastion = bastionJson;
export const waves = wavesJson;
export const sim = simJson;
export const strategies = strategiesJson;
export const map = mapJson;
export const chapters = chaptersJson;
export const maps = { map: mapJson, map2: map2Json, map3: map3Json };
export const enemies = enemiesJson;
export const combat = combatJson;
export const difficulty = difficultyJson;
export const content = { economy, heroes, stats, items, bastion, waves, sim, strategies, map, enemies, combat, difficulty };
/** Content checks that run in tests and CI (spec 04 §7, «Схемы»). */
export function validateContent(c = content) {
    const errs = [];
    const ids = new Set(c.items.map(i => i.id));
    if (c.items.length < 20)
        errs.push(`expected at least 20 items, got ${c.items.length}`);
    for (const it of c.items) {
        if (!it.recipe && it.price == null)
            errs.push(`${it.id}: no price and no recipe`);
        for (const comp of it.recipe?.components ?? [])
            if (!ids.has(comp))
                errs.push(`${it.id}: unknown component ${comp}`);
        if (it.levels && it.levels.upgradeCost.length !== it.levels.max - 1)
            errs.push(`${it.id}: upgradeCost needs max-1 values`);
        // Recipe trees go up in tiers: a component is always of a lower tier than the item it builds (spec 07 §2).
        for (const comp of it.recipe?.components ?? []) {
            const ct = c.items.find(x => x.id === comp)?.tier ?? 1;
            if (ct >= (it.tier ?? 2))
                errs.push(`${it.id}: component ${comp} is not of a lower tier`);
        }
    }
    for (const [id, h] of Object.entries(c.heroes)) {
        if (h.abilities.length !== 4)
            errs.push(`${id}: needs 4 abilities`);
        for (const a of h.abilities) {
            const n = a.kind === 'ultimate' ? 5 : 10;
            if (a.maxLevel !== n)
                errs.push(`${id}.${a.key}: maxLevel must be ${n}`);
            if (a.passiveMods && a.passiveMods.length !== n)
                errs.push(`${id}.${a.key}: passiveMods must have ${n} values`);
            for (const arr of [a.cooldown, a.damage, a.mana, a.attackDpsMult, a.critChance, a.critMult, a.ricochetBounces, a.ricochetShare, a.stunChance, a.bonusVsStunned])
                if (arr && arr.length !== n)
                    errs.push(`${id}.${a.key}: per-level array must have ${n} values`);
        }
    }
    for (const w of Object.keys(c.waves.bosses))
        if (!Object.values(c.enemies).some(e => e.boss === Number(w)))
            errs.push(`no boss enemy for wave ${w}`);
    for (const g of c.map.gateOrder)
        if (!c.map.gates.some(x => x.id === g))
            errs.push(`gateOrder: unknown gate ${g}`);
    for (const [id, h] of Object.entries(c.heroes))
        if (h.talents && h.talents.length !== c.stats.talentLevels.length)
            errs.push(`${id}: needs ${c.stats.talentLevels.length} talent tiers`);
    return errs;
}
