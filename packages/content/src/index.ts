import farmJson from '../data/farm.json';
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
import map4Json from '../data/map4.json';
import map5Json from '../data/map5.json';
import map6Json from '../data/map6.json';
import map7Json from '../data/map7.json';
import chaptersJson from '../data/chapters.json';
import storyJson from '../data/story.json';
import enemiesJson from '../data/enemies.json';
import combatJson from '../data/combat.json';
import difficultyJson from '../data/difficulty.json';
import { campaignDifficulty } from './balance';
import { tunedExpeditionHeroes,tunedExpeditionHeroesV2,tunedExpeditionHeroesV3,tunedExpeditionHeroesV4, tunedExpeditionHeroesV5,tunedExpeditionHeroesV6, tunedExpeditionHeroesV7,tunedExpeditionHeroesV8,tunedLeraKit,tunedFrostKit,tunedAssassinKit,tunedArcherKit } from './expeditionTuning';
import {campaignV4Heroes} from './campaignV4';
export {CAMPAIGN_V4_HERO_IDS,CAMPAIGN_V4_PEAK,campaignV4Pressure,CAMPAIGN_V5_PEAK,campaignV5Pressure,CAMPAIGN_V6_PEAK,campaignV6Pressure} from './campaignV4';
import {tunedCampaignHeroes} from './campaignHeroTuning';
export {CAMPAIGN_TUNED_IDS} from './campaignHeroTuning';
export { DIFFICULTY_IDS, WIN_TARGET, newDifficultyId, expeditionDifficulty } from './balance';

export const farm = farmJson;
export type EconomyConfig = typeof economyJson;
export const economy: EconomyConfig = economyJson;

export type StatKey = 'str' | 'agi' | 'int';
export interface Ability {
  key: 'Q' | 'W' | 'E' | 'R'; id: string; kind: 'active' | 'passive' | 'ultimate'; maxLevel: number;
  cooldown?: number[]; damage?: number[]; avgTargets?: number;
  attackDpsMult?: number[]; critChance?: number[]; critMult?: number[];
  ricochetBounces?: number[]; ricochetShare?: number[];
  stunChance?: number[]; stunDuration?: number; bonusVsStunned?: number[];
  target?: 'self' | 'direction' | 'away' | 'cluster'; range?: number; mana?: number[];
  botUse?: 'aoe' | 'target' | 'escape' | 'defend'; botRadius?: number; effects?: EffectDef[];
  /** Passive stat bonuses per level (e.g. Paladin aura). */
  passiveMods?: ItemMods[];
}
/** A value that is fixed, per ability level, or the ability's own `damage` array. */
export type LevelValue = number | number[] | 'damage';
export interface EffectDef {
  type: 'damage_area' | 'stun_area' | 'slow_area' | 'dash' | 'blink' | 'projectiles' | 'zone' | 'delayed' | 'heal_self' | 'heal_bastion'
    | 'empower_attack' | 'mark' | 'stealth' | 'summon' | 'shield' | 'invulnerable' | 'curse' | 'buff' | 'chain' | 'hook';
  element?: Element; unit?: 'clone' | 'skeleton' | 'wolf' | 'turret' | 'golem' | 'treant' | 'beast' | 'drake'; atPoint?: boolean;
  attackSpeed?: LevelValue; damageMult?: LevelValue; move?: LevelValue; lifesteal?: LevelValue; dmgShare?: LevelValue; hpShare?: number; hp?: LevelValue; dmg?: LevelValue; heal?: LevelValue; healAllies?: boolean; armor?: LevelValue; bastion?: boolean;
  radius?: number; amount?: LevelValue; duration?: LevelValue; distance?: LevelValue; width?: number;
  count?: LevelValue; spread?: number; speed?: number; range?: number; pierce?: boolean; hitRadius?: number; explodeRadius?: number;
  tick?: number; perTick?: boolean; perSecond?: boolean; slow?: LevelValue; slowDuration?: number; followCaster?: boolean; atCaster?: boolean;
  delay?: number; effects?: EffectDef[]; splash?: LevelValue; splashRadius?: number;
}
export interface Talent { name: string; mods?: ItemMods; ability?: { key: Ability['key']; damage?: number; cooldown?: number } }
export type Element = 'freeze' | 'ice' | 'fire' | 'poison';
export interface HeroDef {
  element?: Element;
  name: string; primary: StatKey; base: Record<StatKey, number>; growth: Record<StatKey, number>;
  baseHp: number; baseMana: number; baseDamage: number; attackInterval: number; range: number;
  moveSpeed: number; baseArmor: number; skillOrder: Ability['key'][]; abilities: Ability[];
  /** Melee splash: each attack also hits enemies within `radius` of the target for `share` of the damage. */
  cleave?: { radius: number; share: number };
  /** Spec 07/08: one choice of two per tier, tiers at stats.talentLevels. */
  talents?: [Talent, Talent][];
  /** Item build order used by simulator bots. */
  botBuild?: string[];
  /** Final items simulator bots aim for; each is expanded through its recipe tree (spec 07 §2). */
  botGoals?: string[];
}
export type ItemMods = Partial<Record<'damage' | 'armor' | 'str' | 'agi' | 'int' | 'hpRegen' | 'manaRegen' | 'moveSpeed'
  | 'crit' | 'critMultSet' | 'lifesteal' | 'spellVamp' | 'spellPower' | 'cdr' | 'attackSpeed' | 'bastionArmorAura' | 'splash' | 'splashRadius' | 'bash', number>>;
export interface ItemDef {
  element?: Element;
  id: string; name: string; price?: number; shop: string; unique?: boolean; consumable?: boolean; stack?: number;
  recipe?: { components: string[]; cost: number }; mods?: ItemMods; use?: unknown;
  /** 1 basic, 2 composite, 3 legendary (spec 07 §2). */
  tier?: number;
  /** Sold only from this chapter (map) on; default 1. */
  chapter?: number;
  /** Upgrade by buying the recipe again at the shop (spec 07 §2). */
  levels?: { max: number; upgradeCost: number[]; perLevel: ItemMods };
  /** Active use: same effect library as abilities. */
  active?: { cooldown: number; target: 'self' | 'direction' | 'cluster'; damage?: number[]; effects: EffectDef[] };
}
export interface StrategyDef {
  id: string; group: 'baseline' | 'pure' | 'mixed' | 'best';
  weights?: Record<'xp' | 'stats' | 'items' | 'bastion', number>; random?: boolean; shopEvery?: number;
}

export const heroes = heroesJson as unknown as Record<string, HeroDef>;
export const stats = statsJson;
export const items = itemsJson as ItemDef[];
export const bastion = bastionJson;
export const waves = wavesJson;
export const sim = simJson;
export const strategies = strategiesJson as StrategyDef[];
export interface EnemyDef {
  name: string; hpMult: number; dmgMult: number; armor: number; speed: number; range: number; attackInterval: number;
  radius: number; rewardMult: number; fromWave: number; weight: number; projectileSpeed?: number; buildingsOnly?: boolean; boss?: number; siege?: boolean; element?: Element; maxPerWave?: number; maxGrowEvery?: number;
  slowResist?: number; slowMult?: number; skillArmorPierce?: number; abilities?: EnemyAbility[];
}
export type EnemyAbility =
  | { type: 'heal_allies'; every: number; radius: number; share: number }
  | { type: 'fireball'; every: number; range: number; radius: number; damage: number }
  | { type: 'explode'; radius: number; damage: number; onDeathHeroShare: number }
  | { type: 'stomp'; every: number; radius: number; stun: number; damageMult: number }
  | { type: 'summon'; every: number; unit: string; count: number }
  | { type: 'spit'; every: number; range: number; slow: number; dps: number; duration: number }
  | { type: 'fire_ring'; every: number; radius: number; damageMult: number }
  | { type: 'summon_at_hp'; hp: number; unit: string; count: number; elite?: boolean }
  | { type: 'enrage'; hp: number; attackSpeed: number }
  | { type: 'leap'; every: number; range: number; minRange: number; damageMult: number }
  | { type: 'harden'; every: number; armor: number; duration: number }
  | { type: 'marked_strike'; every: number; range: number; radius: number; windup: number; damageMult: number; slow?: number };
export type Island = {x:number;y:number;rx:number;ry:number};
export type Bridge = {from:number[];to:number[];width:number};
export type MapDef = typeof mapJson & {islands?:Island[];bridges?:Bridge[];water?:{level:number;color:number};crystals?:{x:number;y:number;r:number}[];farmPosition?:{x:number;y:number};trainingArena?:'ice'|'rift'|'iron'};
export const map: MapDef = mapJson;
/** The academy is its own bounded, obstacle-free court. Off-court bookkeeping
 * landmarks are never rendered or targeted. One dummy road supports enemy spawning. */
export function academyCourt(stage:number):MapDef{
  const trainingArena=stage===3?'ice':stage===6?'rift':'iron',size=48,away=size*3;
  return {...map,size,trainingArena,plazaRadius:0,shops:[],gateOrder:[],gates:[{id:'practice',road:[[0,0],[0,1]]}],
    heroSpawn:{x:-3,y:0},bastion:{...map.bastion,x:away,y:away},
    fountain:{...map.fountain,x:away,y:-away},camp:{...map.camp,x:-away,y:away}};
}
export const academyCourtPalette = {
 ice:{ground:0x485f78,tiles:0x60778c,inlay:0x9bd1e2,wall:0x8eafc2,outer:0x253b50,badge:0xb9ecff},
 rift:{ground:0x4a3c56,tiles:0x655369,inlay:0xc79eea,wall:0x8e779d,outer:0x2d263e,badge:0xebbcff},
 iron:{ground:0x61564a,tiles:0x7b6c59,inlay:0xd5b77e,wall:0xa29b87,outer:0x35302a,badge:0xffd68b}
} as const;
export const sunkenKeep: MapDef = map6Json as MapDef;
export const crystalPass: MapDef = map7Json as MapDef;
/** Campaign chapters (maps): the hero carries over from one to the next; waves continue from waveOffset + 1. */
export interface ChapterDef { id: number; name: string; map: string; theme: 'meadow' | 'winter' | 'ash' | 'swamp' | 'desert'; waveOffset: number; onHit?: { slow: number; t: number; name: string }; storm?: { every: number; duration: number; enemySpeed: number; bastionSlow: number; name: string }; hpGrowth?: number; dmgGrowth?: number;
  /** Enemy strength and rewards of the whole chapter relative to the first. */
  hpMult?: number; dmgMult?: number; armor?: number; goldMult?: number; xpMult?: number;
  /** The chapter's own Вестник: steps out on the chapter's last boss wave (with that wave's strength). */
  mainBoss?: string }
export const chapters = chaptersJson as ChapterDef[];
/** Story line (spec/09-story.md): a scene is a list of [speaker, line]. */
export type StoryLine = [string, string];
export interface StoryDef { speakers: Record<string, { name: string; role: string }>; prologue: StoryLine[]; chapters: Record<string, { intro: StoryLine[]; boss: string; win: StoryLine[] }>; final: string; epilogue: StoryLine[]; endless: string; heroes: Record<string, string> }
export const story = storyJson as unknown as StoryDef;
export const maps: Record<string, MapDef> = { map: mapJson, map2: map2Json as MapDef, map3: map3Json as MapDef, map4: map4Json as MapDef, map5: map5Json as MapDef, map6: sunkenKeep, map7: crystalPass };
export const enemies = enemiesJson as Record<string, EnemyDef>;
export const combat = combatJson;
export interface DifficultyDef { name: string; enemyHp: number; enemyDmg: number; gold: number; waveInterval: number; extraEliteEvery?: number; bastionHp?: number }
export const legacyDifficulty = difficultyJson as Record<string, DifficultyDef>;
export const difficulty: Record<string, DifficultyDef> = campaignDifficulty;

export interface Content {
  economy: EconomyConfig; heroes: Record<string, HeroDef>; stats: typeof statsJson; items: ItemDef[];
  bastion: typeof bastionJson; waves: typeof wavesJson; sim: typeof simJson; strategies: StrategyDef[];
  map: MapDef; enemies: Record<string, EnemyDef>; combat: typeof combatJson; difficulty: Record<string, DifficultyDef>;
}
export const content: Content = { economy, heroes, stats, items, bastion, waves, sim, strategies, map, enemies, combat, difficulty };
export const expeditionHeroes = tunedExpeditionHeroes(heroes);
export const expeditionHeroesV2 = tunedExpeditionHeroesV2(expeditionHeroes);
export const expeditionHeroesV3 = tunedExpeditionHeroesV3(expeditionHeroesV2);
export const expeditionHeroesV4 = tunedExpeditionHeroesV4(expeditionHeroesV3);
export const expeditionHeroesV5 = tunedExpeditionHeroesV5(expeditionHeroesV4);
export const expeditionHeroesV6=tunedExpeditionHeroesV6(expeditionHeroesV5);
export const expeditionHeroesV7=tunedExpeditionHeroesV7(expeditionHeroesV6);
export const expeditionHeroesV8=tunedExpeditionHeroesV8(expeditionHeroesV7);
export const expeditionHeroesLera=tunedLeraKit(expeditionHeroesV8);
export const expeditionHeroesFrost=tunedFrostKit(expeditionHeroesV8);
export const expeditionHeroesAssassin=tunedAssassinKit(expeditionHeroesV8);
export const expeditionHeroesArcherHard=tunedArcherKit(expeditionHeroesV8,false);
export const expeditionHeroesArcherHell=tunedArcherKit(expeditionHeroesV8,true);
export const campaignHeroes = tunedCampaignHeroes(heroes);
export const campaignHeroesV4=campaignV4Heroes(campaignHeroes);

/** Content checks that run in tests and CI (spec 04 §7, «Схемы»). */
export function validateContent(c: Content = content): string[] {
  const errs: string[] = [];
  const ids = new Set(c.items.map(i => i.id));
  if (c.items.length < 20) errs.push(`expected at least 20 items, got ${c.items.length}`);
  for (const it of c.items) {
    if (!it.recipe && it.price == null) errs.push(`${it.id}: no price and no recipe`);
    for (const comp of it.recipe?.components ?? []) if (!ids.has(comp)) errs.push(`${it.id}: unknown component ${comp}`);
    if (it.levels && it.levels.upgradeCost.length !== it.levels.max - 1) errs.push(`${it.id}: upgradeCost needs max-1 values`);
    // Recipe trees go up in tiers: a component is always of a lower tier than the item it builds (spec 07 §2).
    for (const comp of it.recipe?.components ?? []) { const ct = c.items.find(x => x.id === comp)?.tier ?? 1; if (ct >= (it.tier ?? 2)) errs.push(`${it.id}: component ${comp} is not of a lower tier`); }
  }
  for (const [id, h] of Object.entries(c.heroes)) {
    if (h.abilities.length !== 4) errs.push(`${id}: needs 4 abilities`);
    for (const a of h.abilities) {
      const n = a.kind === 'ultimate' ? 5 : 10;
      if (a.maxLevel !== n) errs.push(`${id}.${a.key}: maxLevel must be ${n}`);
      if (a.passiveMods && a.passiveMods.length !== n) errs.push(`${id}.${a.key}: passiveMods must have ${n} values`);
      for (const arr of [a.cooldown, a.damage, a.mana, a.attackDpsMult, a.critChance, a.critMult, a.ricochetBounces, a.ricochetShare, a.stunChance, a.bonusVsStunned])
        if (arr && arr.length !== n) errs.push(`${id}.${a.key}: per-level array must have ${n} values`);
    }
  }
  for (const w of Object.keys(c.waves.bosses))
    if (!Object.values(c.enemies).some(e => e.boss === Number(w))) errs.push(`no boss enemy for wave ${w}`);
  for (const g of c.map.gateOrder) if (!c.map.gates.some(x => x.id === g)) errs.push(`gateOrder: unknown gate ${g}`);
  for (const [id, h] of Object.entries(c.heroes))
    if (h.talents && h.talents.length !== c.stats.talentLevels.length) errs.push(`${id}: needs ${c.stats.talentLevels.length} talent tiers`);
  return errs;
}

export { BOSS_VARIANT_IDS, pickBossVariant } from './bossRoster';

export {crystalHeroPressure,CRYSTAL_HERO_FACTORS,sairaSoloPressure,alchemistSoloPressure,leraSoloPressure,expeditionCurvePressure,hellSoloFactor,EXPEDITION_HELL_SOLO_FACTORS,regionalSoloFactor,heroBalanceSoloFactor,regionalV25Factor,regionalV27Factor,EXPEDITION_HARD_V27,EXPEDITION_REGION_V25,EXPEDITION_REGIONAL_SOLO_FACTORS,regionalHellCurve,EXPEDITION_HELL_REGIONAL_PEAK,expeditionGroupPressure,expeditionGroupFactors,EXPEDITION_GROUP_PEAK,EXPEDITION_CURVE_PEAK,EXPEDITION_ROUTE_PRESSURE,EXPEDITION_FINAL_STAGES,EXPEDITION_FINAL_BASTION_DAMAGE} from './expeditionCurve';

export {HUNT_BOSS_IDS,HUNT_BOSS_NAMES,HUNT_REPLACEMENTS,huntBossRoster,huntReplacement,type HuntBossId} from './huntBosses';
export {CRYSTAL_WARDEN_IDS,CRYSTAL_WARDEN_NAMES,CRYSTAL_WARDEN_REPLACEMENT,crystalWardenRoster,crystalWardenReplacement,crystalWardenPressure,crystalWardenBossScale,type CrystalWardenId} from './crystalWardens';
