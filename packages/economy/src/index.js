// Formulas from spec/03-economy.md. Pure functions: no balance numbers in code,
// every coefficient comes from the EconomyConfig passed in.
import { economy as defaultConfig } from '@lb/content';
/** GDD-6: every 5th wave is special; boss waves (every 10th) bring a boss + normal escort, others are elite. */
export const isSpecial = (w, c = defaultConfig) => w % c.enemies.eliteEvery === 0;
export const isBossWave = (w, c = defaultConfig) => w % c.enemies.bossEvery === 0;
export const isElite = (w, c = defaultConfig) => isSpecial(w, c) && !isBossWave(w, c);
/** ECO-2.1: enemies in wave w; elite/boss waves have fewer, stronger enemies. */
export function enemyCount(w, c = defaultConfig) {
    const n = c.enemies.baseCount + c.enemies.perWave * w;
    return isSpecial(w, c) ? Math.round(n * c.enemies.eliteCountMult) : n;
}
/** ECO-2.2 */
export const hpMult = (w, c = defaultConfig) => c.enemies.hpGrowth ** (w - 1);
/** ECO-2.3 */
export const dmgMult = (w, c = defaultConfig) => c.enemies.dmgGrowth ** (w - 1);
/** ECO-2.4 */
export const armorBonus = (w, c = defaultConfig) => Math.floor((w - 1) / c.enemies.armorEveryWaves);
/** ECO-3.1: gold for one kill. typeMult comes from the enemy's config. */
export function killGold(w, typeMult = 1, elite = false, c = defaultConfig) {
    const g = c.gold.killBase * c.gold.killGrowth ** (w - 1) * typeMult * (elite ? c.gold.eliteKillMult : 1);
    return Math.round(g);
}
/** ECO-3.2 */
export const waveBonus = (w, c = defaultConfig) => c.gold.waveBonusBase + c.gold.waveBonusPerWave * w;
/** ECO-3.3 */
export const earlyCallBonus = (secondsLeft, c = defaultConfig) => Math.floor(Math.max(0, secondsLeft) * c.gold.earlyCallPerSecond);
/** ECO-3.4: interest on unspent gold at wave end, capped. */
export function interest(goldOnHand, w, c = defaultConfig) {
    const cap = c.gold.interestCapBase + c.gold.interestCapPerWave * w;
    return Math.floor(Math.min(Math.max(0, goldOnHand) * c.gold.interestRate, cap));
}
/** ECO-3.5 */
export const bossGold = (w, c = defaultConfig) => c.gold.bosses[String(w)] ?? 0;
/** ECO-3.6 */
export const killXp = (w, elite = false, c = defaultConfig) => Math.round(c.xp.killBase * c.xp.killGrowth ** (w - 1) * (elite ? c.xp.eliteKillMult : 1));
/** ECO-3.7: xp needed to go from level L to L+1. */
/** Past level `lateFrom` every level costs `lateGrowth` times more on top (levels to 300 stay a long climb). */
export const xpToNext = (L, c = defaultConfig) => Math.round(c.xp.levelBase * L ** c.xp.levelExp * c.xp.lateGrowth ** Math.max(0, L - c.xp.lateFrom));
/** ECO-4.1: experience tome — xp given and price at hero level L. */
export const tomeXp = (L, c = defaultConfig) => Math.round(xpToNext(L, c) * c.shops.tome.xpShare);
export function tomePrice(L, c = defaultConfig) {
    const t = c.shops.tome;
    return Math.round(tomeXp(L, c) * (t.goldPerXpBase + t.goldPerXpPerLevel * L));
}
/** ECO-4.2: price of the (k+1)-th purchase of the same stat. */
export const statPrice = (k, c = defaultConfig) => Math.round(c.shops.stat.basePrice * c.shops.stat.growth ** k);
/** Stat tome (+amount) after k earlier +2 steps: the same as `amount / 2` single buys in a row, minus the tome's bulk discount. */
export const statTomePrice = (k, amount, c = defaultConfig) => {
    const st = c.shops.stat, steps = amount / st.amount, disc = st.tomes.find(t => t.amount === amount)?.discount ?? 0;
    return Math.round(st.basePrice * st.growth ** k * (st.growth ** steps - 1) / (st.growth - 1) * (1 - disc));
};
/** ECO-4.3: Bastion upgrade from level k to k+1; null when maxed. */
export function bastionUpgradePrice(k, c = defaultConfig) {
    const b = c.shops.bastion;
    return k >= b.maxLevel ? null : Math.round(b.basePrice * b.growth ** k);
}
/** ECO-4.4 */
export const repairPrice = (w, c = defaultConfig) => c.shops.bastion.repairBase + c.shops.bastion.repairPerWave * w;
/** GDD-4.1: damage reduction from armor A. */
export function armorReduction(A, c = defaultConfig) {
    const x = c.armor.factor * A;
    return x / (1 + x);
}
