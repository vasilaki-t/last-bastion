// «Дары» (boons): after every boss wave each player picks one of three random perks. They stack and stay with
// the hero across chapters. Values are kept modest so a run feels different without tipping the balance.
import type { Stats } from './progression';

export interface BoonDef { id: string; name: string; desc: string; icon: string; max?: number }
export const BOONS: BoonDef[] = [
  { id: 'fury', name: 'Ярость', desc: '+10% урона героя', icon: 'fist' },
  { id: 'swift', name: 'Быстрые руки', desc: '+10% скорости атаки', icon: 'bolt' },
  { id: 'vigor', name: 'Стойкость', desc: '+15% здоровья героя', icon: 'heart' },
  { id: 'leech', name: 'Жажда жизни', desc: '+5% вампиризма', icon: 'drop' },
  { id: 'eye', name: 'Меткий глаз', desc: '+5% шанс крита', icon: 'eye', max: 4 },
  { id: 'arcane', name: 'Чародейство', desc: '+12% силы умений, перезарядка на 6% быстрее', icon: 'orb', max: 4 },
  { id: 'thunder', name: 'Громовой удар', desc: 'Каждая 5-я атака бьёт молнией по врагам вокруг цели (60% урона)', icon: 'bolt' },
  { id: 'thorns', name: 'Шипы', desc: 'Враги, бьющие героя, получают 20% урона в ответ', icon: 'shield' },
  { id: 'mason', name: 'Каменщик', desc: 'Бастион чинится сам: 0,25% прочности в секунду', icon: 'castle' },
  { id: 'towers', name: 'Мастер башен', desc: 'Башни бьют на 25% сильнее и стреляют на 15% быстрее', icon: 'castle' },
  { id: 'greed', name: 'Жадность', desc: '+15% золота за убийства', icon: 'coin' },
  { id: 'wisdom', name: 'Мудрость', desc: '+20% опыта', icon: 'book' },
  { id: 'phoenix', name: 'Феникс', desc: 'Возрождение на 40% быстрее', icon: 'wing', max: 2 },
  { id: 'source', name: 'Источник', desc: '+40% восстановления здоровья и маны', icon: 'drop' },
];
export const boonDef = (id: string) => BOONS.find(b => b.id === id);
export const boonCount = (boons: readonly string[] | undefined, id: string) => { let n = 0; for (const b of boons ?? []) if (b === id) n++; return n; };

/** Hero-only boons on top of the stats from level, items and talents. */
export function applyBoons(s: Stats, boons: readonly string[] | undefined, critCap: number): Stats {
  if (!boons?.length) return s;
  const n = (id: string) => boonCount(boons, id);
  s.damage *= 1 + 0.1 * n('fury');
  s.attackSpeed += 0.1 * n('swift');
  s.hp *= 1 + 0.15 * n('vigor');
  s.lifesteal += 0.05 * n('leech');
  s.crit = Math.min(critCap + 0.2, s.crit + 0.05 * n('eye'));
  s.spellPower *= 1 + 0.12 * n('arcane');
  s.cdr = Math.min(0.6, s.cdr + 0.06 * n('arcane'));
  const src = 1 + 0.4 * n('source'); s.hpRegen *= src; s.manaRegen *= src;
  return s;
}

/** Three different boons not yet at their cap, drawn with the game's seeded generator (same on every co-op page). */
export function rollBoons(boons: readonly string[] | undefined, rng: () => number): string[] {
  const pool = BOONS.filter(b => b.max === undefined || boonCount(boons, b.id) < b.max).map(b => b.id), out: string[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}
