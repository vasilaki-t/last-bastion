import type { ItemDef } from '@lb/content';

/** Nine distinct equipment goals for each hero, in order. Boots never stack. */
const builds: Readonly<Record<string, readonly string[]>> = {
  warrior: ['tempest_boots','storm_herald','titan_plate','vampire_maw','thunder_maul','fortress_wall','reaper_blade','troll_crown','garrison_horn'],
  archer: ['tempest_boots','storm_herald','shadow_veil','hawk_crown','vampire_maw','scout_clasp','blast_quiver','titan_plate','dragon_lance'],
  mage: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','bastion_crown','glacier_scepter','titan_plate','frost_orb','storm_censer'],
  assassin: ['tempest_boots','shadow_veil','hawk_crown','storm_herald','vampire_maw','reaper_blade','scout_clasp','plague_fang','titan_plate'],
  paladin: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','bastion_crown','dragon_lance','sage_crown','vampire_maw','ravna_buckle'],
  necromancer: ['pilgrim_boots','sage_crown','eternity_staff','moon_scepter','bastion_crown','glacier_scepter','storm_censer','titan_plate','frost_orb'],
  berserk: ['tempest_boots','vampire_maw','thunder_maul','storm_herald','titan_plate','reaper_blade','dragon_lance','troll_crown','rally_banner'],
  shaman: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','storm_censer','bastion_crown','frost_orb','glacier_scepter','titan_plate'],
  engineer: ['pilgrim_boots','sage_crown','moon_scepter','fortress_wall','eternity_staff','storm_censer','bastion_crown','titan_plate','glacier_scepter'],
  druid: ['pilgrim_boots','sage_crown','eternity_staff','titan_plate','bastion_crown','moon_scepter','troll_crown','storm_censer','glacier_scepter'],
  huntress: ['tempest_boots','storm_herald','hawk_crown','shadow_veil','dragon_lance','scout_clasp','blast_quiver','vampire_maw','titan_plate'],
  chronist: ['pilgrim_boots','sage_crown','eternity_staff','moon_scepter','bastion_crown','mirra_prism','glacier_scepter','storm_censer','titan_plate'],
  lancer: ['tempest_boots','storm_herald','dragon_lance','hawk_crown','shadow_veil','vampire_maw','scout_clasp','thunder_maul','titan_plate'],
  frostwitch: ['pilgrim_boots','eternity_staff','sage_crown','glacier_scepter','moon_scepter','frost_orb','bastion_crown','storm_censer','titan_plate'],
  stoneguard: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','thunder_maul','skull_crusher','ravna_buckle','vampire_maw','garrison_horn'],
  roma: ['tempest_boots','titan_plate','skull_crusher','vampire_maw','fortress_wall','thunder_maul','troll_crown','winter_maul','rally_banner'],
  lera: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','storm_censer','glacier_scepter','bastion_crown','titan_plate','mirra_prism'],
  ravna: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','ravna_buckle','skull_crusher','dragon_lance','garrison_horn','vampire_maw'],
  mirra: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','mirra_prism','storm_censer','glacier_scepter','bastion_crown','frost_orb'],
  vera: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','ravna_buckle','bastion_crown','garrison_horn','vampire_maw','thunder_maul'],
  sokol: ['tempest_boots','hawk_crown','storm_herald','shadow_veil','scout_clasp','blast_quiver','dragon_lance','vampire_maw','titan_plate'],
  niva: ['pilgrim_boots','sage_crown','eternity_staff','moon_scepter','bastion_crown','frost_orb','glacier_scepter','titan_plate','mirra_prism'],
};

export function chapterEquipment(items: readonly ItemDef[], hero: string, chapter: number): ItemDef[] {
  const byId = new Map(items.map(i => [i.id, i]));
  const upgrade = new Map<string, ItemDef>();
  for (const i of items) {
    if ((i.chapter ?? 1) <= chapter && (i.chapter ?? 1) > 1 && i.recipe?.components.length === 1)
      upgrade.set(i.recipe.components[0], i);
  }
  // Pre-expedition campaign saves lack the three later equipment additions.
  const substitute:Record<string,string>={ravna_buckle:'guardian_armor',scout_clasp:'falcon_eye',mirra_prism:'tome_power'};
  return (builds[hero] ?? []).flatMap(id => {
    let item = byId.get(id) ?? byId.get(substitute[id]);
    const seen = new Set<string>();
    while (item && !seen.has(item.id)) {
      const next = upgrade.get(item.id);
      if (!next) break;
      seen.add(item.id);
      item = next;
    }
    return item ? [item] : [];
  });
}

