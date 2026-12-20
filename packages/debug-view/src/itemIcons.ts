import { ITEM_ART } from './itemArt';
// Simple line icons for items (original drawings, 24×24 viewBox). Colour comes from the item tier.
const P: Record<string, string> = {
  sword: '<path d="M14 3h7v7L9 22l-3-3zM5 16l3 3M3 21l2-2"/>',
  axe: '<path d="M6 21L18 9M13 4c4 0 7 3 7 7l-5-2-2-5z"/>',
  armor: '<path d="M7 3l5 2 5-2 3 4-3 3v11H7V10L4 7z"/>',
  mail: '<path d="M7 3l5 2 5-2 3 4-3 3v11H7V10L4 7z"/><path d="M9 12h6M9 15h6M9 18h6"/>',
  belt: '<rect x="2" y="9" width="20" height="6" rx="1"/><rect x="9" y="8" width="6" height="8" rx="1"/>',
  gloves: '<path d="M8 21v-8L5 9V5h2v4h1V3h2v6h1V3h2v6h1V4h2v9l-2 2v6z"/>',
  robe: '<path d="M9 3h6l2 4-2 2 3 12H6l3-12-2-2z"/>',
  ring: '<circle cx="12" cy="14" r="6"/><path d="M10 6l2-3 2 3-2 2z"/>',
  gem: '<path d="M6 9l6-6 6 6-6 12z"/><path d="M6 9h12"/>',
  boots: '<path d="M7 3h6v10l6 3v4H5V13z"/>',
  claws: '<path d="M5 20C6 13 8 7 10 3M10 20c1-6 3-12 5-16M15 20c1-5 2-9 4-12"/>',
  fang: '<path d="M7 3h10l-2 8-3 10-3-10z"/>',
  reaper: '<path d="M4 20L18 6M18 6c-4-3-9-3-12 0 4 0 8 1 12 4z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M12 7v10M8 11h8"/>',
  staff: '<path d="M6 21L16 8"/><circle cx="18" cy="6" r="3"/>',
  drop: '<path d="M12 3c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z"/>',
  wing: '<path d="M5 21l3-10 7-7 4 1-2 4-6 7z"/><path d="M8 11l5 2"/>',
  potion: '<path d="M9 3h6M10 3v5l-5 9a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-5-9V3M7 14h10"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 0 4H6zM6 8v12h11V8M9 12h5M9 15h5"/>',
  feather: '<path d="M20 4C10 4 5 10 4 20M20 4c-1 7-6 11-14 12M12 12l-3 3"/>',
  duel: '<path d="M4 4l16 16M20 4L4 20M3 7l4-4M17 21l4-4"/>',
  horn: '<path d="M3 9c6 0 12-3 16-6v14c-4-3-10-6-16-6z"/><path d="M7 11v6"/>',
  orb: '<circle cx="12" cy="12" r="8"/><path d="M8 9l8 6M16 9l-8 6"/>',
  crown: '<path d="M3 18l2-10 5 5 2-7 2 7 5-5 2 10z"/>',
};
const ITEM_ICON: Record<string, string> = {
  ravna_buckle: 'belt', scout_clasp: 'wing', mirra_prism: 'gem',
  iron_sword: 'sword', battle_axe: 'axe', leather_armor: 'armor', chainmail: 'mail', belt_strength: 'belt', gloves_agility: 'gloves', robe_wisdom: 'robe',
  ring_regen: 'ring', mana_stone: 'gem', boots: 'boots', predator_claws: 'claws', vampire_fang: 'fang', reaper_blade: 'reaper', guardian_armor: 'shield',
  storm_staff: 'staff', bloodthirst: 'drop', wind_boots: 'wing', potion_health: 'potion', potion_mana: 'potion', scroll_fury: 'scroll', scroll_return: 'scroll',
  wanderer_feather: 'feather', duelist_blade: 'duel', garrison_horn: 'horn', frost_orb: 'orb', bastion_crown: 'crown',
  dagger: 'fang', hood: 'robe', tunic: 'armor', amulet_vigor: 'ring', spell_tome: 'scroll', crystal_shard: 'gem', quiver: 'claws', iron_ring: 'ring',
  wind_blade: 'sword', night_cloak: 'robe', giant_belt: 'belt', sage_amulet: 'ring', tome_power: 'scroll', warden_bracers: 'gloves', blood_dagger: 'drop',
  pilgrim_boots: 'boots', thorn_shield: 'shield', predator_fang: 'fang', spark_wand: 'staff', garrison_banner: 'shield', snare_net: 'duel', life_orb: 'orb',
  storm_herald: 'reaper', titan_plate: 'mail', sage_crown: 'crown', vampire_maw: 'drop', shadow_veil: 'feather', eternity_staff: 'staff', tempest_boots: 'wing',
  bastion_aegis: 'shield', potion_big: 'potion', fire_bomb: 'orb',
  cleave_axe: 'axe', blast_quiver: 'claws', thunder_maul: 'axe', rally_banner: 'horn', storm_censer: 'orb',
  frost_blade: 'sword', glacier_plate: 'mail', winter_fang: 'fang', avalanche_maul: 'axe', snow_veil: 'feather', aurora_staff: 'staff', frost_crown: 'crown',
  war_gauntlet: 'gloves', iron_helm: 'armor', hunter_charm: 'ring', moon_pendant: 'gem', knight_shield: 'shield', fury_gauntlets: 'gloves', falcon_eye: 'wing',
  moon_staff: 'staff', troll_heart: 'drop', dragon_lance: 'reaper', heavy_club: 'axe', iron_flail: 'axe', skull_crusher: 'axe', fortress_wall: 'shield', hawk_crown: 'crown', moon_scepter: 'staff', troll_crown: 'crown',
  dragon_fang: 'fang', eternal_bulwark: 'mail', moon_throne: 'crown', storm_eye: 'orb',
  ember_blade: 'sword', magma_plate: 'mail', phoenix_fang: 'fang', volcano_maul: 'axe', cinder_veil: 'feather', sun_staff: 'staff', flame_crown: 'crown', dragon_heart: 'drop', titan_bulwark: 'shield', star_throne: 'crown', tempest_eye: 'orb', sun_scimitar: 'sword', dune_plate: 'mail', scorpion_fang: 'fang', sandstone_maul: 'axe', mirage_veil: 'feather', oasis_staff: 'staff', pharaoh_crown: 'crown', sun_heart: 'drop', pyramid_bulwark: 'shield', star_dune_throne: 'crown', sandstorm_eye: 'orb', ember_sword: 'sword', venom_dagger: 'fang', chill_wand: 'staff', frost_hammer: 'axe', inferno_blade: 'sword', plague_fang: 'fang', glacier_scepter: 'staff', winter_maul: 'axe', bog_blade: 'sword', mire_plate: 'mail', hydra_fang: 'fang', root_maul: 'axe', mist_veil: 'feather', willow_staff: 'staff', moss_crown: 'crown', swamp_heart: 'drop', ancient_bulwark: 'shield', moon_bog_throne: 'crown', marsh_eye: 'orb',
};
const TIER_COL = ['#e8dfc4', '#e8dfc4', '#7ab8ff', '#f2a64e', '#e07aff', '#7dffc0', '#c8ff5a', '#ffd23a'];
export function itemIcon(id: string, tier = 1): string {
  if (ITEM_ART[id]) return `<img class="ico pic" src="${ITEM_ART[id]}" alt="" draggable="false">`;
  const col = id === 'potion_health' || id === 'potion_big' ? '#ff6a6a' : id === 'fire_bomb' ? '#ff9a4a' : id === 'potion_mana' ? '#6aa8ff' : TIER_COL[tier] ?? TIER_COL[1];
  return `<svg class="ico" viewBox="0 0 24 24" style="stroke:${col}">${P[ITEM_ICON[id]] ?? P.gem}</svg>`;
}
