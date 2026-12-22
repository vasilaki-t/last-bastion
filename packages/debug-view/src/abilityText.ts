// Human-readable ability description built from content data (for long-press tips on touch screens).
import type { Ability } from '@lb/content';
import { DRAGON_DEPLOY_RANGE } from '@lb/core';

type Any = Record<string, unknown>;
const pct = (v: number) => Math.round(v * 100) + '%';
const num = (v: number) => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toString();

export function describeAbility(a: Ability, level: number): string {
  const A = a as unknown as Any, L = Math.max(1, level) - 1;
  const at = (v: unknown): number => (v === 'damage' ? (A.damage as number[])[L] : Array.isArray(v) ? (v as number[])[Math.min(L, v.length - 1)] : (v as number));
  const parts: string[] = [];
  const effects = A.effects as Any[] | undefined;
  if (!effects) {
    const P: Record<string, (v: number) => string> = {
      attackDpsMult: v => `+${pct(v)} к урону атак`, stunChance: v => `шанс оглушить ${pct(v)}`, stunDuration: v => `оглушение ${num(v)} с`,
      bonusVsStunned: v => `+${pct(v)} урона по оглушённым`, ricochetBounces: v => `рикошет ×${v}`, ricochetShare: v => `рикошет наносит ${pct(v)}`,
      critChance: v => `шанс крита ${pct(v)}`, critMult: v => `крит ×${num(v)}`,
    };
    for (const [k, f] of Object.entries(P)) if (A[k] !== undefined) parts.push(f(at(A[k])));
    const pm = A.passiveMods as Any[] | undefined;
    if (pm) { const m = pm[Math.min(L, pm.length - 1)] as Record<string, number>;
      if (m.damage) parts.push(`+${m.damage} к урону`); if (m.attackSpeed) parts.push(`+${pct(m.attackSpeed)} скорость атаки`);
      if (m.hpRegen) parts.push(`+${num(m.hpRegen)} регенерация здоровья`); if(m.manaRegen)parts.push(`+${num(m.manaRegen)} регенерация маны`);if(m.spellPower)parts.push(`+${pct(m.spellPower)} сила заклинаний`);if(m.moveSpeed)parts.push(`+${num(m.moveSpeed)} скорость движения`); if (m.bastionArmorAura) parts.push(`+${num(m.bastionArmorAura)} броня Бастиона`); if(m.lifesteal)parts.push(`вампиризм ${pct(m.lifesteal)}`);if(m.spellVamp)parts.push(`магический вампиризм ${pct(m.spellVamp)}`); }
    return 'Пассивное. ' + parts.join(', ') + '.';
  }
  const walk = (list: Any[]) => {
    for (const e of list) {
      const v = (k: string) => at(e[k]);
      switch (e.type) {
        case 'damage_area': parts.push(`урон ${num(v('amount'))} в радиусе ${num(v('radius'))}`); break;
        case 'stun_area': parts.push(`оглушение ${num(v('duration'))} с`); break;
        case 'slow_area': parts.push(`замедление ${pct(v('amount'))} на ${num(v('duration'))} с`); break;
        case 'hook': parts.push(`крюк на ${num(v('distance'))} м: первого врага на линии — урон ${num(v('amount'))}, подтянуть к себе и оглушить на ${num(v('duration'))} с (босса не тянет)`); break;
        case 'dash': parts.push(`рывок на ${num(v('distance'))} м${v('amount') ? `, урон ${num(v('amount'))}` : ''}`); break;
        case 'blink': parts.push(`телепорт на ${num(v('distance'))} м`); break;
        case 'projectiles': parts.push(`${e.count && v('count') > 1 ? v('count') + ' снарядов, ' : 'снаряд, '}урон ${num(v('amount'))}${e.explodeRadius ? `, взрыв r${num(v('explodeRadius'))}` : ''}`); break;
        case 'zone': parts.push(`${e.heal ? 'лечащая' : 'опасная'} зона r${num(v('radius'))} на ${num(v('duration'))} с${e.amount !== undefined && v('amount') ? `, урон ${num(v('amount'))}${e.perSecond ? '/с' : ''}` : ''}${e.heal ? `, лечение ${num(v('heal'))}/с` : ''}${e.slow ? `, замедление ${pct(v('slow'))}` : ''}${e.healAllies ? ', союзники получают 60% лечения' : ''}`); break;
        case 'delayed': { const before = parts.length; walk(e.effects as Any[]); if (parts.length > before) parts[before] = `через ${num(v('delay'))} с — ${parts[before]}`; break; }
        case 'empower_attack': parts.push(`следующая атака ×${num(v('amount'))} урона`); break;
        case 'mark': parts.push(`метка: +${pct(v('amount'))} урона по цели ${num(v('duration'))} с`); break;
        case 'stealth': parts.push(`невидимость ${num(v('duration'))} с`); break;
        case 'summon': parts.push(`призыв ×${num(v('count') || 1)} на ${num(v('duration'))} с`); break;
        case 'shield': parts.push(`щит ${num(v('amount'))} на ${num(v('duration'))} с`); break;
        case 'heal_self': parts.push(`лечение ${num(v('amount'))}`); break;
        case 'heal_bastion': parts.push(`ремонт Бастиона ${num(v('amount'))}`); break;
        case 'invulnerable': parts.push(`${e.bastion ? 'Бастион' : 'герой'} неуязвим ${num(v('duration'))} с`); break;
        case 'curse': parts.push(`проклятие: −${num(v('armor'))} брони на ${num(v('duration'))} с`); break;
        case 'buff': { const b: string[] = []; if (e.damageMult) b.push(`+${pct(v('damageMult'))} урона`); if (e.attackSpeed) b.push(`+${pct(v('attackSpeed'))} скорость атаки`); if (e.move) b.push(`+${pct(v('move'))} скорость`); if (e.armor) b.push(`+${num(v('armor'))} брони`); if (e.lifesteal) b.push(`вампиризм ${pct(v('lifesteal'))}`); if (e.splash) b.push(`атаки бьют по площади ${pct(v('splash'))} (r${num(e.splashRadius as number)})`); parts.push(`усиление на ${num(v('duration'))} с: ${b.join(', ')}`); break; }
        case 'chain': parts.push(`молния по ${num(v('count'))} целям, урон ${num(v('amount'))}`); break;
      }
    }
  };
  walk(effects);
  if (a.id === 'lera_drake') parts.push(`перетащите кнопку, чтобы выбрать точку до ${DRAGON_DEPLOY_RANGE} м; нажатие призывает дракончика рядом с Лерой`);
  const cd = A.cooldown as number[] | undefined, mana = A.mana as number[] | undefined;
  return parts.join('; ') + '.' + (cd ? ` Перезарядка ${num(cd[L])} с` : '') + (mana ? `, мана ${mana[L]}` : '') + '.';
}
