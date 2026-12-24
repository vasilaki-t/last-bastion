// Deterministic game simulation (spec 04 §4). Fixed tick, seeded RNG, driven only by commands.
// Stage 1 scope: map and roads, waves, enemies, Bastion, hero with auto-attack, damage/armor/crit,
// deaths, gold and XP, respawn, win/loss. Abilities, items and shops come in stage 2.
import { content as defaultContent, chapters, maps, farm, BOSS_VARIANT_IDS,CRYSTAL_WARDEN_IDS,crystalWardenRoster,crystalWardenReplacement,crystalWardenPressure,crystalWardenBossScale,HUNT_BOSS_IDS,huntBossRoster,huntReplacement, pickBossVariant, expeditionDifficulty, expeditionHeroes, expeditionHeroesV2, expeditionHeroesV3, expeditionHeroesV4, expeditionHeroesV5, expeditionHeroesV6, expeditionHeroesV7, expeditionHeroesV8, expeditionHeroesLera, expeditionHeroesFrost, expeditionHeroesAssassin, expeditionHeroesArcherHard, expeditionHeroesArcherHell, crystalHeroPressure, sairaSoloPressure,leraSoloPressure, alchemistSoloPressure, expeditionCurvePressure, hellSoloFactor, regionalSoloFactor, heroBalanceSoloFactor, regionalV25Factor, regionalV27Factor, regionalHellCurve, expeditionGroupPressure, EXPEDITION_FINAL_STAGES, EXPEDITION_FINAL_BASTION_DAMAGE, campaignHeroes, campaignHeroesV4, campaignV4Pressure,campaignV5Pressure,campaignV6Pressure, newDifficultyId, type ChapterDef, type Ability, type Content, type EffectDef, type EnemyDef, type LevelValue } from '@lb/content';
import * as E from '@lb/economy';
import { BOOTS,addXp, heroStats, learn, newHero, pickTalent, pointToStat, talentAbilityMods, type HeroState, type Stats } from './progression';
import type { StatKey, ItemDef } from '@lb/content';
import { chapterEquipment,expeditionGearPaths,readEquipmentStyle,type EquipmentStyle } from './itemRoutes';
import {reforgeFamily,reforgeRank,reforgeEligible,reforgeCap,reforgeCost,reforgeInvestment,reforgeMods} from './reforge';
import { islandRoute, landAt, landCrossing, obstacles, type Obstacle } from './props';
import {terrainPath} from './terrainPath';
import { applyBoons, boonCount, rollBoons } from './boons';
import { CAPACITY, FLAG, Grid, KIND, TEAM, World, makeRng, type Rng } from './world';
import type { EnemyAbility } from '@lb/content';
import {EXPEDITION_WAVES,readExpedition,type ExpeditionRun} from './expedition';
import {evaluateContract,contractTier,partyContract,GARRISON_GUARDS,INTERCEPTOR_REQUIRED,INTERCEPTOR_SHARE,PARTY_WAVE_CREDIT,PARTY_BOSS_SHARE,type PartyFacts,type ContractProgress} from './expeditionContracts';
import {expeditionRouteChapter} from './expeditionRoutes';
import {BattleReview} from './battleReview';
import {SkillReview} from './skillReview';
import {frontierOrder,frontierGate,FIELD_WORK_COST,FIELD_WORK_COUNT,FIELD_WORK_SLOW,FIELD_WORK_SECONDS,type WaveObjective} from './frontierOrders';
import {emptyFeatFacts,type HeroFeatFacts} from './heroFeats';
import {reconPoints,RECON_RADIUS,RECON_SECONDS,type ReconStatus} from './recon';

/** p: the co-op player who issued it (0 = the first/only player). */
export interface Carry { heroClass: string; hero: Omit<HeroState, 'def'>; gold: number; bastionDamage?: number; bastion?: Record<string, number>; autoRepair?: boolean; autoGear?:AutoGearConfig }
/** Optional deterministic quartermaster: only player-owned gold, real shop purchases. */
export type AutoGearConfig={style:EquipmentStyle;reserve:0|1|2};
export const AUTO_GEAR_INTERVAL=2;
export function readAutoGear(v:unknown):AutoGearConfig|null{
  if(!v||typeof v!=='object'||Array.isArray(v))return null;
  const x=v as Record<string,unknown>,style=readEquipmentStyle(x.style);
  return style&&(x.reserve===0||x.reserve===1||x.reserve===2)?{style,reserve:x.reserve}:null;
}
export type AutoGearChoice={item:ItemDef;cost:number;kind:'goal'|'component'|'upgrade'|'reforge';keep:string[]};
const structuredCloneLite = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export type Command = CommandBody & { p?: number };
type CommandBody =
  | { t: 'move'; dx: number; dy: number } // joystick / WASD vector; (0, 0) stops
  | { t: 'moveTo'; x: number; y: number } // click or tap on the ground
  | { t: 'attack'; target: number } // click or tap on an enemy
  | { t: 'callWave' }
  | { t: 'speed'; v: number } // co-op: shared game speed (1-3), same tick on every page
  | { t: 'cast'; key: SkillKey; x?: number; y?: number } // x, y: aim point; omitted = auto-aim (GDD §5)
  | { t: 'learn'; key: SkillKey }
  | { t: 'pointToStat'; stat: StatKey } // spend a skill point on +2 to a stat
  | { t: 'talent'; tier: number; choice: 0 | 1 }
  | { t: 'buy'; plaza?: boolean; item: string; keep?:string[] } // equipment, recipe or consumable at the Forge / Arcane shop
  | { t: 'reforge'; plaza?: boolean; item:string }
  | { t: 'sell'; plaza?: boolean; slot: number }
  | { t: 'use'; slot: number }
  | {t:'rescue';target:number} | { t: 'returnScroll' } | {t:'manaDraught'} | { t: 'autoRepair'; on: boolean } | {t:'autoGear'; config:AutoGearConfig|null} | {t:'autoBuilder';on:boolean} | {t:'builderNext'} | { t: 'dodge' }
  | { t: 'toBackpack'; slot: number }
  | { t: 'fromBackpack'; slot: number }
  | { t: 'buyTome'; plaza?: boolean } // Altar of experience
  | { t: 'buyBook'; plaza?: boolean; id: string } // chapter 2+: great books (flat stats or whole levels)
  | { t: 'buyStat'; plaza?: boolean; stat: StatKey; amount?: number } // Training circle: a stat tome (+2 default, +5, +10, +100)
  | { t: 'bastion'; plaza?: boolean; upgrade: BastionUpgrade } // at the Bastion
  | { t: 'guard' } | {t:'holdPosition';on:boolean} | {t:'prepareGear';style:EquipmentStyle;reserve:0|1|2;cap:number}
  | { t: 'tower'; plaza?: boolean; kind: TowerKind } | { t: 'towerUp'; plaza?: boolean } // towers, bought at the Bastion
  | { t: 'fieldWork'; gate:number; wave:number }
  | { t: 'boon'; i: number }; // pick one of the offered «Дары»
export type TowerKind = 'arrow' | 'fire' | 'ice' | 'poison';
export type BastionUpgrade = 'hp' | 'armor' | 'dps' | 'repair';
export type ShopId = 'xp_altar' | 'training' | 'forge' | 'arcane' | 'bastion';
/** Hero inventory: active slots that give stats, plus a backpack whose items give none. */
export const ITEM_SLOTS = 9, PACK_SLOTS = 6;
export type BuyFail = 'tooFar' | 'gold' | 'slots' | 'unique' | 'boots' | 'components' | 'stack' | 'supply' | 'maxed' | 'tomeLimit' | 'full' | 'unknown';
export type SkillKey = 'Q' | 'W' | 'E' | 'R';

/** p: set on every event to the player whose context produced it (co-op: hero-specific events belong to that player). */
export type GameEvent = GameEventBody & { p?: number };
type GameEventBody =
  | { t: 'boonOffer'; options: string[] } | { t: 'boonPicked'; id: string } | { t: 'thunder'; x: number; y: number; r: number }
  | { t:'reconCaptured';gate:string;x:number;y:number;captured:number}
  | { t:'fieldWorkBuilt';gate:string;wave:number;cost:number } | {t:'fieldWorkTriggered';gate:string;wave:number;count:number}
  | { t: 'waveCleared'; wave: number }
  | { t: 'waveStarted'; wave: number; gates: string[]; boss?: string; affix?: string; objective?: WaveObjective; frontierGate?:string }
  | { t: 'speed'; v: number }
  | { t: 'attack'; source: number; target: number; ranged: boolean }
  | { t: 'damage'; target: number; amount: number; crit: boolean; source: number }
  | { t: 'death'; id: number; kind: number; type: string; x: number; y: number }
  | { t: 'gold'; amount: number; reason: 'kill' | 'boss' | 'wave' | 'interest' | 'earlyCall'; x?: number; y?: number }
  | { t: 'levelUp'; level: number; attributesRaised?: boolean }
  | { t: 'heroDied'; respawnIn: number; enemy?: string|null }
  | { t: 'bash'; target: number; x: number; y: number }
  | { t: 'campCleared'; gold: number; buff: number }
  | { t: 'campSpawned' }
  | { t: 'storm'; on: boolean }
  | { t: 'finalBattle'; bosses: string[] }
  | { t: 'bossAwake'; id: number }
  | { t: 'towerBuilt'; kind: TowerKind; x: number; y: number }
  | { t: 'elem'; target: number; el: number; x: number; y: number }
  | { t: 'hook'; x0: number; y0: number; x1: number; y1: number; target: number }
  | { t: 'adapt'; mult: number; delta: number; why: 'easy' | 'hard' }
  | { t: 'heroRespawned' }
  | {t:'rescueStarted'|'rescueCancelled'|'rescueFinished';helper:number;target:number}
  | {t:'partyBarrierGranted';sourcePlayer:number;targetPlayer:number;amount:number;seconds:number}
  | { t: 'dodged'; x: number; y: number }
  | { t: 'cast'; key: SkillKey; x: number; y: number }
  | { t: 'castFailed'; key: SkillKey; item?: string; reason: 'notLearned' | 'passive' | 'cooldown' | 'mana' | 'disabled'; blockedBy?: 'dead'|'stun'|'dash' }
  | { t: 'learned'; key: SkillKey; level: number }
  | { t: 'talentPicked'; tier: number; choice: number }
  | { t: 'bought'; what: string; cost: number }
  | { t: 'buyFailed'; what: string; reason: BuyFail }
  | {t:'gearPrepared';count:number;cost:number}
  | { t: 'sold'; item: string; gold: number }
  | { t: 'used'; item: string }
  | { t: 'returnStarted' } | { t: 'returnCancelled' } | { t: 'returnArrived'; x: number; y: number }
  | { t: 'autoRepaired'; cost: number; hp: number }
  | {t:'autoBuilt';kind:TowerKind|'upgrade';cost:number}
  | { t: 'upgraded'; item: string; level: number }
  | { t:'reforged'; item:string; rank:number; cost:number }
  | { t: 'chain'; from: number; x: number; y: number }
  | { t: 'splash'; x: number; y: number; r: number }
  | { t: 'enemyAbility'; id: number; ability: EnemyAbility['type']; x: number; y: number; r: number }
  | {t:'broodStart'|'broodInterrupted';id:number;x:number;y:number}
  | {t:'raidOpening';id:number;x:number;y:number}
  | { t: 'gameOver'; won: boolean; wave: number };

interface Ctx { a: Ability; level: number; x: number; y: number; dx: number; dy: number; quickTarget?:number }
type SkillBuff={t:number;attackSpeed:number;damage:number;move:number;armor:number;lifesteal:number;splash:number;splashR:number};
const emptySkillBuff=():SkillBuff=>({t:0,attackSpeed:0,damage:0,move:0,armor:0,lifesteal:0,splash:0,splashR:0});
interface Missile { x: number; y: number; vx: number; vy: number; left: number; dmg: number; hitR: number; pierce: boolean; explodeR: number; hit: Set<number>; slow?: number; slowT?: number }
interface Zone { x: number; y: number; r: number; pulses: number; tick: number; next: number; dmg: number; slow: number; slowT: number; follow: boolean; heal: number; healAllies?:boolean }
interface Delayed { t: number; effects: EffectDef[]; ctx: Ctx; landing?:boolean; landed?:boolean }
interface Dash { dx: number; dy: number; left: number; dmg: number; width: number; hit: Set<number>; avoid?: boolean }
const DASH_SPEED = 35;
export const PARTY_BARRIER_RADIUS=6,PARTY_BARRIER_SHARE=.35,PARTY_BARRIER_CAP=.18,PARTY_BARRIER_DURATION=4;
export function partyBarrierAbility(a:Ability|undefined):boolean{
  const hasShield=(list:EffectDef[]):boolean=>list.some(e=>e.type==='shield'||(e.type==='delayed'&&hasShield(e.effects??[])));
  return !!a&&String(a.key)!=='ITEM'&&hasShield(a.effects??[]);
}
export const RESCUE_SECONDS=3,RESCUE_RADIUS=4,RESCUE_HP=.4,RESCUE_RETRY=4;
export const DODGE_COOLDOWN = 8, DODGE_DISTANCE = 5.2;
const DODGE_SPEED = 28, DODGE_HOLD = 1.6;
/** Summoned unit kinds (index stored in world.type for rendering). */
/** Attack elements: 0 none, 1 freeze (chance to freeze), 2 ice (slow), 3 fire (burn), 4 poison (long poison). */
export const ELEMENTS = ['', 'freeze', 'ice', 'fire', 'poison'] as const;
export const DRAGON_DEPLOY_RANGE = 10;
export const RETURN_SCROLL = 'scroll_return', RETURN_CHANNEL = 1.5, RETURN_COOLDOWN = 15;
export const MANA_DRAUGHT='potion_mana', MANA_BELT_MAX=2, MANA_BELT_COOLDOWN=15, MANA_EXPEDITION_LIMIT=2;
export const AUTO_REPAIR_THRESHOLD = 0.65, AUTO_REPAIR_COOLDOWN = 3;
export const SUMMON_TYPES = ['skeleton', 'clone', 'wolf', 'turret', 'golem', 'treant', 'beast', 'drake', 'tower'];

interface Projectile { x: number; y: number; target: number; gen: number; dmg: number; speed: number; source: number; crit: boolean; bounces: number; share: number; hit: number[]; splash?: number; splashR?: number; bash?: boolean; arc?: { x0: number; y0: number; d0: number } }
// The brood boss is a visible, interruptible encounter rather than an endless spawn faucet.
export const RAID_OPENING_SECONDS=2.75, RAID_OPENING_DAMAGE=1.25;
/** One shared healing reserve per boss; elite auras cannot stack into immortality. */
export const RAID_HEAL_RESERVE=.18,RAID_HEAL_AURA_RATE=.0035,RAID_HEAL_PULSE=.04;
export const BROOD_WINDUP=1.8,BROOD_ENGAGE=18,BROOD_BREAK_SHARE=.03,BROOD_REWARDED_GROUPS=2;
type BroodState={children:{id:number;gen:number}[];rewarded:number;until:number;damage:number};
interface Spawn { contractWave?:number; at: number; type: number; gate: number; elite: boolean; screened?:1; af?: number; /** a chapter's own boss standing in for this boss slot (its strength) */ bossAs?: number }

export class Game {
  private readonly review=new BattleReview();
  private readonly skillReport=new SkillReview();
  skillUsage(player=this.cur){return this.skillReport.snapshot(player);}
  private readonly feats=Array.from({length:4},emptyFeatFacts);
  private readonly featBosses=Array.from({length:4},()=>new Set<string>());
  heroFeatFacts(player=this.cur):HeroFeatFacts{const f=this.feats[player]??emptyFeatFacts();return {...f,casts:{...f.casts}};}
  battleReview(){return this.review.snapshot();}
  readonly c: Content;
  readonly dt: number;
  readonly w = new World();
  private grid: Grid;
  private rng: Rng;
  private projectiles: Projectile[] = [];
  private queue: Spawn[] = [];
  private paidFieldWork:{wave:number;gate:number}|null=null;
  private cmds: Command[] = [];
  events: GameEvent[] = [];

  tick = 0;
  /** Shared game speed in co-op (changed by a command, so every page switches on the same tick). */
  speed = 1;
  state: 'playing' | 'won' | 'lost' = 'playing';
  wave = 0;
  /** Highest wave fully cleared, including when rebuilding from an old command log. */
  clearedWave = 0;
  /** Campaign chapter (map) and the last wave of this game (offset + waveCount). */
  readonly chapter: ChapterDef; readonly lastWave: number;
  nextWaveIn: number;
  gold: number;
  kills = 0;
  private contractDeaths=0;
  private contractCamps=0;
  private garrisonWaves=new Set<number>();
  private reconTicks=new Map<number,number>();
  private interceptorWaves=new Set<number>();
  private interceptorCredit=new Map<number,{gen:number;wave:number;share:number}>();
  interceptorTargets(){
    if(this.expedition?.contract!=='interceptor'||this.interceptorWaves.size>=INTERCEPTOR_REQUIRED)return [];
    const w=this.w,focused=this.focusedEnemy();
    return [...this.interceptorCredit.entries()].filter(([id,v])=>w.alive[id]&&w.gen[id]===v.gen&&!this.interceptorWaves.has(v.wave))
      .map(([id,v])=>({id,gen:v.gen,wave:v.wave,share:v.share,distance:w.dist(id,this.heroId)}))
      .sort((a,b)=>Number(b.id===focused)-Number(a.id===focused)||a.distance-b.distance||a.id-b.id);
  }
  private interceptorDamage(target:number,source:number,amount:number){
    if(this.expedition?.contract!=='interceptor'||source<0||!(amount>0))return;
    const w=this.w,entry=this.interceptorCredit.get(target);
    if(!entry||entry.gen!==w.gen[target]||this.interceptorWaves.has(entry.wave)||w.team[source]!==TEAM.defenders)return;
    if(w.kind[source]!==KIND.hero&&(w.kind[source]!==KIND.summon||this.guards.has(source)||this.towerKind.has(source)))return;
    const p=this.ownerOf(source),slot=p===this.cur?null:this.slots[p];
    const focus=p===this.cur?this.focus:Number(slot?.focus),gen=p===this.cur?this.focusGen:Number(slot?.focusGen);
    const hero=p===this.cur?this.heroId:Number(slot?.heroId);
    if(!w.alive[hero]||focus!==target||gen!==entry.gen)return;
    entry.share=Math.min(INTERCEPTOR_SHARE,entry.share+amount/Math.max(1,w.maxHp[target]));
  }
  private interceptorDefeated(id:number){
    const entry=this.interceptorCredit.get(id);if(!entry)return;
    this.interceptorCredit.delete(id);
    if(entry.gen===this.w.gen[id]&&entry.share+1e-9>=INTERCEPTOR_SHARE)this.interceptorWaves.add(entry.wave);
  }
  // Party-only objectives are derived from actual effective damage and support, not commands or proximity.
  private partyWaves:number[][]=Array.from({length:4},()=>Array(10).fill(0));
  private partyBossDamage=new Map<number,{gen:number;shares:number[]}>();
  private partyJointBosses=0;
  private partyCredit(p:number,amount:number){
    if(this.expedition?.contract!=='watch'||!(amount>0)||this.wave<1||this.wave>10||this.clearedWave>=this.wave)return;
    const row=this.partyWaves[p];if(row)row[this.wave-1]=Math.min(PARTY_WAVE_CREDIT,row[this.wave-1]+amount);
  }
  private partyDamage(target:number,source:number,amount:number){
    if(!partyContract(this.expedition?.contract)||!(amount>0)||source<0)return;
    const w=this.w;
    if(w.kind[target]!==KIND.enemy||(w.flags[target]&(FLAG.neutral|FLAG.broodNoReward))||
       w.team[source]!==TEAM.defenders||(w.kind[source]!==KIND.hero&&w.kind[source]!==KIND.summon))return;
    const p=this.ownerOf(source);
    if(p>=this.playerCount)return;
    this.partyCredit(p,amount);
    if(this.expedition?.contract!=='raid'||!(w.flags[target]&FLAG.boss))return;
    let entry=this.partyBossDamage.get(target);
    if(!entry||entry.gen!==w.gen[target]){entry={gen:w.gen[target],shares:Array(this.playerCount).fill(0)};this.partyBossDamage.set(target,entry);}
    entry.shares[p]=Math.min(PARTY_BOSS_SHARE,entry.shares[p]+amount/Math.max(1,w.maxHp[target]));
  }
  private partyDefeated(id:number){
    const entry=this.partyBossDamage.get(id);if(!entry)return;
    this.partyBossDamage.delete(id);
    if(entry.gen===this.w.gen[id]&&entry.shares.every(v=>v>=PARTY_BOSS_SHARE))this.partyJointBosses++;
  }
  private partyFacts():PartyFacts|undefined{
    if(!partyContract(this.expedition?.contract))return;
    const live=[...this.partyBossDamage.entries()].filter(([id,e])=>this.w.alive[id]&&this.w.gen[id]===e.gen);
    // Show the most advanced shared boss rather than whichever player is viewing.
    live.sort((a,b)=>Math.min(...b[1].shares)-Math.min(...a[1].shares)||a[0]-b[0]);
    return {players:this.playerCount,waves:this.partyWaves.slice(0,this.playerCount).map(row=>row.filter(n=>n>=PARTY_WAVE_CREDIT).length),jointBosses:this.partyJointBosses,...(this.expedition?.contract==='watch'?{waveCredit:this.partyWaves.slice(0,this.playerCount).map(row=>Math.floor(row[this.wave-1]??0))}:{}),...(live[0]?{boss:{id:live[0][0],gen:live[0][1].gen,shares:[...live[0][1].shares]}}:{})};
  }
  /** Current active, paid build, not purchased-and-sold items or backpack. */
  private contractBuildFacts(){
    const kinds=this.contractTowerKinds;
    const equipment=Array.from({length:this.playerCount},(_,p)=>{
      const h=(p===this.cur?this.hero:this.slots[p]?.hero) as HeroState;
      const items=h.items.filter(id=>{const it=this.item(id);return it&&!it.consumable;});
      const refined=new Set(items.filter(id=>reforgeEligible(this.item(id))&&reforgeRank(this.c.items,h.reforges,id)>0).map(id=>reforgeFamily(this.c.items,id)));
      return {items:items.length,reforged:refined.size};
    });
    return {towerKinds:kinds.size,towerLevel:this.towerLevel,player:this.cur,equipment};
  }
  reconStatus():ReconStatus[]{
    if(this.expedition?.contract!=='recon')return [];
    const needed=Math.ceil(RECON_SECONDS/this.dt);
    return reconPoints(this.c.map).map(p=>{const ticks=this.reconTicks.get(p.gate)??0;return {...p,captured:ticks>=needed,progress:Math.min(1,ticks/needed)};});
  }
  get reconClosed(){return this.wave>=this.lastWave||this.finalStage>0;}
  private reconStep(){
    if(this.expedition?.contract!=='recon'||this.wave<=this.chapter.waveOffset||this.reconClosed||this.state!=='playing')return;
    const w=this.w,heroes=this.heroIds(),need=Math.ceil(RECON_SECONDS/this.dt);
    for(const point of reconPoints(this.c.map)){
      const before=this.reconTicks.get(point.gate)??0;if(before>=need)continue;
      const near=heroes.some(h=>w.alive[h]&&Math.hypot(w.x[h]-point.x,w.y[h]-point.y)<=RECON_RADIUS);
      const ticks=near?before+1:0;if(ticks)this.reconTicks.set(point.gate,ticks);else if(before)this.reconTicks.delete(point.gate);
      if(ticks===need)this.events.push({t:'reconCaptured',gate:point.id,x:point.x,y:point.y,captured:[...this.reconTicks.values()].filter(n=>n>=need).length});
    }
  }
  /** Computed from deterministic engine events, so replay restores challenge progress. */
  expeditionContract():ContractProgress|undefined {
    const id=this.expedition?.contract,tier=contractTier(this.difficultyId);
    if(!id||!tier)return;
    const b=this.bastionId;
    return evaluateContract(id,tier,{cleared:this.state==='won'?Math.max(this.clearedWave,this.wave-this.chapter.waveOffset):this.clearedWave,won:this.state==='won',lost:this.state==='lost',deaths:this.contractDeaths,camps:this.contractCamps,bastionHealth:Math.max(0,Math.min(1,this.w.hp[b]/this.w.maxHp[b])),...(partyContract(id)?{party:this.partyFacts()}: {}),...(id==='fortifier'||id==='arsenal'?{build:this.contractBuildFacts()}: {}),...(id==='recon'?{recon:{captured:this.reconStatus().filter(p=>p.captured).length,total:reconPoints(this.c.map).length,closed:this.reconClosed}}:{}),...(id==='interceptor'?{interceptor:{waves:[...this.interceptorWaves].sort((a,b)=>a-b)}}:{}),...(id==='siegeEconomy'?{siegeEconomy:{farmClosed:this.farmLocked,eligible:!this.c.map.islands}}:{}),...(id==='repairBudget'?{repairs:this.review.snapshot().repairCount}:{}),...(id==='stronghold'?{stronghold:{...this.bastionLevels}}:{}),...(id==='garrison'?{garrison:{guards:[...this.guards.keys()].filter(i=>this.w.alive[i]).length,waves:[...this.garrisonWaves].sort((a,b)=>a-b),remaining:Math.max(0,Math.min(10,this.lastWave)-this.wave)}}:{})});
  }

  private partyBarriers=new Map<number,{source:number;amount:number;end:number}>();
  private partyAbsorbed=Array(4).fill(0) as number[];
  partyProtected(player:number){return this.partyBond?Math.round(this.partyAbsorbed[player]??0):0;}
  get partyBond(){return this.expedition?.bond===1&&this.playerCount>1;}
  get groupCurve(){return this.expedition?.groupCurve===1&&!this.legacyBalance;}
  partyBarrier(player:number){
    const b=this.partyBarriers.get(player);
    return this.partyBond&&b&&b.end>this.tick&&b.amount>0?{source:b.source,amount:b.amount,seconds:(b.end-this.tick)*this.dt}:undefined;
  }
  private sharePartyBarrier(amount:number,duration:number){
    if(!this.partyBond||!(amount>0)||!(duration>0)||!this.w.alive[this.heroId])return;
    const w=this.w,h=this.heroId,ids=this.heroIds();
    // A fresh shield seeks the weakest ally who can actually benefit. No
    // stacking or weaker/equal refreshing; a second protector may cover the next ally.
    const choice=ids.map((id,p)=>({id,p,shield:Math.min(amount*PARTY_BARRIER_SHARE,w.maxHp[id]*PARTY_BARRIER_CAP)}))
      .filter(v=>v.p!==this.cur&&w.alive[v.id]&&w.dist(h,v.id)<=PARTY_BARRIER_RADIUS&&v.shield>(this.partyBarrier(v.p)?.amount??0)&&(!this.c.map.islands||landCrossing(this.c.map,w.x[h],w.y[h],w.x[v.id],w.y[v.id])))
      .sort((a,b)=>w.hp[a.id]/w.maxHp[a.id]-w.hp[b.id]/w.maxHp[b.id]||w.dist(h,a.id)-w.dist(h,b.id)||a.p-b.p)[0];
    if(!choice)return;
    const end=this.tick+Math.ceil(Math.min(duration,PARTY_BARRIER_DURATION)/this.dt);
    this.partyBarriers.set(choice.p,{source:this.cur,amount:choice.shield,end});
    this.events.push({t:'partyBarrierGranted',sourcePlayer:this.cur,targetPlayer:choice.p,amount:choice.shield,seconds:(end-this.tick)*this.dt});
  }
  private consumePartyBarrier(player:number,damage:number,source:number){
    if(!this.partyBond||damage<=0)return damage;
    const b=this.partyBarriers.get(player);if(!b||b.end<=this.tick||b.amount<=0)return damage;
    const used=Math.min(b.amount,damage);b.amount-=used;
    // Only real incoming wave damage counts for the Watch contract. Neutral
    // camp/farm, self/environment and uncredited brood never farm team seals.
    if(source>=0&&this.w.kind[source]===KIND.enemy&&!(this.w.flags[source]&(FLAG.neutral|FLAG.broodNoReward))){this.partyAbsorbed[b.source]+=used;this.partyCredit(b.source,used*2.5);}
    if(b.amount<=0)this.partyBarriers.delete(player);
    return damage-used;
  }

  private rescueChannels=new Map<number,{target:number;end:number}>();
  private rescueRetry=Array(4).fill(0) as number[];
  get partyRescue(){return this.expedition?.party===1&&this.playerCount>1;}
  private downTime(p:number){return p===this.cur?this.respawnIn:Number(this.slots[p]?.respawnIn??0);}
  fallenParty(){
    if(!this.partyRescue)return [];
    const w=this.w,ids=this.heroIds();
    return ids.flatMap((id,p)=>{
      if(w.alive[id])return [];
      const channel=[...this.rescueChannels].find(([,c])=>c.target===p);
      return [{player:p,id,x:w.x[id],y:w.y[id],seconds:Math.max(0,this.downTime(p)),helper:channel?.[0],progress:channel?Math.max(0,Math.min(1,1-(channel[1].end-this.tick)*this.dt/RESCUE_SECONDS)):0}];
    });
  }
  private rescueValid(helper:number,target:number){
    const ids=this.heroIds(),w=this.w,h=ids[helper],t=ids[target];
    return this.partyRescue&&this.state==='playing'&&h!==undefined&&t!==undefined&&h!==t&&!!w.alive[h]&&!w.alive[t]&&w.stun[h]<=0&&this.downTime(target)>0&&w.dist(h,t)<=RESCUE_RADIUS&&(!this.c.map.islands||landAt(this.c.map,w.x[t],w.y[t])&&landCrossing(this.c.map,w.x[h],w.y[h],w.x[t],w.y[t]));
  }
  rescueCooldown(){return this.partyRescue?Math.max(0,(this.rescueRetry[this.cur]-this.tick)*this.dt):0;}
  canRescue(target:number){return this.rescueCooldown()<=0&&this.rescueValid(this.cur,target)&&this.downTime(target)>RESCUE_SECONDS&&!this.dash&&![...this.rescueChannels.values()].some(c=>c.target===target);}
  private cancelRescue(p:number){const c=this.rescueChannels.get(p);if(!c)return;this.rescueChannels.delete(p);this.rescueRetry[p]=this.tick+Math.ceil(RESCUE_RETRY/this.dt);this.events.push({t:'rescueCancelled',helper:p,target:c.target});}
  private startRescue(target:number){
    if(!this.canRescue(target))return;
    this.cancelRescue(this.cur);if(this.returnAt)this.cancelReturn();
    this.heroMove={dx:0,dy:0};this.heroMoveTo=null;this.bridgeRoute=[];this.anchor=null;this.focus=-1;
    this.rescueChannels.set(this.cur,{target,end:this.tick+Math.ceil(RESCUE_SECONDS/this.dt)});
    this.events.push({t:'rescueStarted',helper:this.cur,target});
  }
  private rescueStep(){
    if(!this.partyRescue)return;
    const back=this.cur;
    for(const [helper,c] of [...this.rescueChannels].sort((a,b)=>a[0]-b[0])){
      this.view(helper);
      if(!this.rescueValid(helper,c.target)){this.cancelRescue(helper);continue;}
      if(this.tick<c.end)continue;
      this.rescueChannels.delete(helper);this.view(c.target);
      const w=this.w,h=this.heroId;w.alive[h]=1;w.hp[h]=w.maxHp[h]*RESCUE_HP;this.respawnIn=0;
      this.heroMove={dx:0,dy:0};this.heroMoveTo=null;this.bridgeRoute=[];this.anchor=null;this.focus=-1;this.dash=null;
      this.burnT[h]=0;this.poisonT[h]=0;this.heroDots=[];w.stun[h]=w.slowT[h]=0;this.returnAt=0;
      this.events.push({t:'heroRespawned'},{t:'rescueFinished',helper,target:c.target});
    }
    this.view(back);
  }

  readonly enemyTypes: string[];
  hero!: HeroState;
  heroId!: number;
  readonly bastionId: number;
  stats!: Stats;
  private heroMove = { dx: 0, dy: 0 };
  private heroMoveTo: { x: number; y: number } | null = null;
  private focus = -1; private focusGen = 0;
  /** Where the player left the hero (joystick released / walk finished): auto-combat stays near it and returns to it. */
  private anchor: { x: number; y: number } | null = null;
  respawnIn = 0;
  private roads: [number, number][][];
  mana = 0;
  tomesThisWave = 0;
  bastionLevels: Record<'hp' | 'armor' | 'dps', number> = { hp: 0, armor: 0, dps: 0 };
  holdPosition=false;
  private manaBought=0;
  private hots: { hp: number; mana: number; t: number }[] = []; // potions: heal over time
  autoRepair = false;
  autoGear:AutoGearConfig|null=null;
  private autoGearAt=0;
  returnAt = 0;
  private autoRepairAt = 0;
  private repairWave=-1;private repairUses=0;
  mobilityThroughTick = -1;
  furyT = 0; // Scroll of fury buff
  itemCds: Record<string, number> = {};
  // 07-B hero effects
  stealthT = 0; empowerT = 0; empowerMult = 1; shield = 0; shieldT = 0; invulnT = 0; invulnBastion = false;
  /** Timed self-buff (07-D): extra attack speed, damage multiplier, move speed, armor, lifesteal. */
  buff = emptySkillBuff();
  private skillBuffs:Partial<Record<SkillKey,SkillBuff>>={};
  private summonLife = new Float32Array(CAPACITY);
  private vuln = new Float32Array(CAPACITY); private vulnT = new Float32Array(CAPACITY);
  private armorDown = new Float32Array(CAPACITY); private armorDownT = new Float32Array(CAPACITY);
  private heroDots: { dps: number; t: number }[] = [];
  /** Per-enemy ability state: timers per ability, one-shot triggers fired, elite aura index (-1 = none). */
  private ext: ({ t: number[]; fired: boolean[]; aura: number; hard: number; hardArmor: number; marks?: Record<number, { x: number; y: number; t: number; threatened?:boolean }>; raidOpeningUntil?:number;raidHealUsed?:number;raidAuraTick?:number;raidAuraUsed?:number;raidShield?:{dx:number;dy:number};brood?:Record<number,BroodState> } | undefined)[] = [];
  private auraSpd = new Float32Array(CAPACITY);
  private auraArm = new Float32Array(CAPACITY);
  cds: Record<SkillKey, number> = { Q: 0, W: 0, E: 0, R: 0 };
  facing = { x: 0, y: -1 };
  private dash: Dash | null = null;
  private dodgeAt = 0;
  private escapeHoldUntil=0;
  get dodgeCooldown() { return Math.max(0,this.dodgeAt-this.tick)*this.dt; }
  canDodge() { return this.state==='playing' && !!this.w.alive[this.heroId] && this.w.stun[this.heroId]<=0 && !this.dash && this.dodgeAt<=this.tick; }
  private missiles: Missile[] = [];
  private zones: Zone[] = [];
  private delayed: Delayed[] = [];

  readonly endless: boolean;
  readonly diff: import('@lb/content').DifficultyDef;
  readonly difficultyId: string;
  readonly legacyBalance: boolean;
  // ---------- co-op: per-player state swapped in and out of these fields ----------
  private static readonly PF = ['hero', 'heroId', 'stats', 'heroMove', 'heroMoveTo', 'bridgeRoute', 'terrainSample', 'anchor', 'focus', 'focusGen', 'respawnIn', 'mana', 'tomesThisWave', 'manaBought', 'holdPosition', 'hots', 'furyT', 'itemCds', 'autoRepair', 'autoGear', 'autoGearAt', 'returnAt',
    'stealthT', 'campBuffT', 'empowerT', 'empowerMult', 'shield', 'shieldT', 'invulnT', 'invulnBastion', 'buff', 'skillBuffs', 'heroDots', 'cds', 'facing', 'dash', 'dodgeAt', 'escapeHoldUntil', 'missiles', 'zones', 'delayed', 'gold', 'boonOffer', 'thunderN'] as const;
  private slots: Record<string, unknown>[] = [];
  /** Player whose state is in the fields right now (0 in single player). */
  cur = 0;
  private owner = new Int8Array(CAPACITY);
  private evTag = 0;
  get playerCount() { return Math.max(1, this.slots.length); }
  private saveSlot(p: number) { const o = this.slots[p] ?? (this.slots[p] = {}); for (const k of Game.PF) o[k] = (this as unknown as Record<string, unknown>)[k]; }
  private loadSlot(p: number) { const o = this.slots[p]; for (const k of Game.PF) (this as unknown as Record<string, unknown>)[k] = o[k]; }
  private tagEvents() { if (this.evTag > this.events.length) this.evTag = 0; for (let i = this.evTag; i < this.events.length; i++) if (this.events[i].p === undefined) this.events[i].p = this.cur; this.evTag = this.events.length; }
  /** Puts player p's state into the fields (read the HUD after `view(me)`). */
  view(p: number) { if (p === this.cur || !this.slots[p]) return; this.tagEvents(); this.saveSlot(this.cur); this.loadSlot(p); this.cur = p; }
  /** Player who owns a hero or summon (0 otherwise). */
  ownerOf(id: number) { return this.owner[id] ?? 0; }
  /** Hero entity ids of all players. */
  heroIds(): number[] { if (this.slots.length <= 1) return [this.heroId]; this.saveSlot(this.cur); return this.slots.map(o => o.heroId as number); }
  heroClassOf(p: number): string { const hs = (p === this.cur ? this.hero : this.slots[p]?.hero) as HeroState | undefined; return hs ? Object.keys(this.c.heroes).find(k => this.c.heroes[k] === hs.def) ?? '' : ''; }
  /** The player whose living hero is nearest to entity i (enemy logic then sees that hero as "the hero"). */
  private nearestPlayer(i: number) {
    if (this.slots.length <= 1) return 0;
    const w = this.w; let best = this.cur, bd = Infinity;
    for (let p = 0; p < this.slots.length; p++) { const h = (p === this.cur ? this.heroId : this.slots[p].heroId) as number; if (!w.alive[h]) continue; const d = (w.x[h] - w.x[i]) ** 2 + (w.y[h] - w.y[i]) ** 2; if (d < bd) { bd = d; best = p; } }
    return best;
  }
  private freshPlayer(c: Content) {
    Object.assign(this, { heroMove: { dx: 0, dy: 0 }, heroMoveTo: null, bridgeRoute: [], terrainSample: null, anchor: null, focus: -1, focusGen: 0, respawnIn: 0, mana: 0, tomesThisWave: 0, manaBought:0,holdPosition:false, hots: [], furyT: 0, itemCds: {}, autoRepair: false, autoGear:null, autoGearAt:0, returnAt: 0,
      stealthT: 0, campBuffT: 0, empowerT: 0, empowerMult: 1, shield: 0, shieldT: 0, invulnT: 0, invulnBastion: false, buff: { t: 0, attackSpeed: 0, damage: 0, move: 0, armor: 0, lifesteal: 0, splash: 0, splashR: 0 },
      skillBuffs:{}, heroDots: [], cds: { Q: 0, W: 0, E: 0, R: 0 }, facing: { x: 0, y: -1 }, dash: null, dodgeAt:0, escapeHoldUntil:0, missiles: [], zones: [], delayed: [], gold: c.waves.startGold, boonOffer: null, thunderN: 0 });
  }

  readonly expedition: ExpeditionRun | undefined;
  readonly expeditionHeroTuning: boolean;
  readonly campaignHeroTuning: boolean;
  readonly campaignDifficultyRevision:boolean;
  readonly campaignSoloV5:boolean;
  readonly campaignSoloV6:boolean;
  readonly classicCoopAura37:boolean;
  readonly academy: boolean;
  readonly titanPractice:boolean;
  constructor(readonly seed: number, heroClass: string, c: Content = defaultContent, opts: { autoLearn?: boolean; endless?: boolean; difficulty?: string; coop?: string[]; chapter?: number; carry?: Carry[]; adaptive?: boolean; waves?: number; mobilityThroughTick?: number; expedition?: ExpeditionRun; legacyBalance?: boolean; expeditionHeroTuning?: boolean; campaignHeroTuning?:boolean; campaignDifficultyRevision?:boolean; campaignSoloV5?:boolean; campaignSoloV6?:boolean; classicCoopAura37?:boolean; academy?:boolean; titanPractice?:boolean; storyMap?: Content['map'] } = {}) {
    this.expedition = readExpedition(opts.expedition, opts.coop?.length || 1);
    if(this.expedition?.alchemistCurve===1&&heroClass!=='alchemist')delete this.expedition.alchemistCurve;
    if(this.expedition?.leraKit===1&&heroClass!=='lera')delete this.expedition.leraKit;
    if(this.expedition?.frostKit===1&&heroClass!=='frostwitch')delete this.expedition.frostKit;
    if(this.expedition?.assassinKit===1&&heroClass!=='assassin')delete this.expedition.assassinKit;
    if(this.expedition?.archerKit===1&&(heroClass!=='archer'||opts.legacyBalance===true||opts.expeditionHeroTuning===false||c.heroes!==defaultContent.heroes||!(opts.difficulty==='hard'&&this.expedition.heroBalance===5&&this.expedition.regionalBalance===1||opts.difficulty==='hell'&&this.expedition.heroBalance===4&&this.expedition.hellBalance===1)))delete this.expedition.archerKit;
    this.academy=opts.academy===true&&!this.expedition&&!opts.coop?.length;
    this.titanPractice=this.academy&&opts.titanPractice===true;
    this.legacyBalance = opts.legacyBalance === true;
    this.expeditionHeroTuning = !!this.expedition && !this.legacyBalance && opts.expeditionHeroTuning!==false && c.heroes===defaultContent.heroes;
    this.campaignHeroTuning=!this.expedition&&!this.legacyBalance&&!opts.endless&&!opts.storyMap
      &&(opts.waves??c.economy.waveCount)>=10&&opts.campaignHeroTuning!==false&&c.heroes===defaultContent.heroes;
    this.campaignDifficultyRevision=this.campaignHeroTuning&&opts.campaignDifficultyRevision===true&&c.difficulty===defaultContent.difficulty;
    this.campaignSoloV5=this.campaignDifficultyRevision&&opts.campaignSoloV5===true&&!opts.coop?.length&&!opts.adaptive&&!this.academy;
    this.campaignSoloV6=this.campaignSoloV5&&opts.campaignSoloV6===true&&newDifficultyId(opts.difficulty)!=='easy';
    this.classicCoopAura37=opts.classicCoopAura37===true&&this.campaignDifficultyRevision&&!opts.expedition&&!this.expedition&&!this.academy&&!opts.storyMap&&!opts.endless&&!opts.adaptive&&opts.waves===50&&[2,3,4].includes(opts.coop?.length??0);
    if(this.expeditionHeroTuning) c={...c,heroes:this.expedition?.archerKit===1?(opts.difficulty==='hell'?expeditionHeroesArcherHell:expeditionHeroesArcherHard):this.expedition?.assassinKit===1?expeditionHeroesAssassin:this.expedition?.frostKit===1?expeditionHeroesFrost:this.expedition?.leraKit===1?expeditionHeroesLera:(this.expedition?.heroBalance===4||this.expedition?.heroBalance===5)?expeditionHeroesV8:(this.expedition?.heroBalance===2||this.expedition?.heroBalance===3)?expeditionHeroesV7:this.expedition?.heroBalance===1?expeditionHeroesV6:this.expedition?.soloBalance===2?expeditionHeroesV5:this.expedition?.soloBalance===1?expeditionHeroesV4:this.raidRoles?expeditionHeroesV3:this.expedition?.balance===2?expeditionHeroesV2:expeditionHeroes};
    else if(this.campaignHeroTuning)c={...c,heroes:this.campaignDifficultyRevision?campaignHeroesV4:campaignHeroes};
    if(this.expedition?.bossHunt===1||this.titanPractice)c={...c,enemies:{...c.enemies,...huntBossRoster(c.enemies)}};
    if(this.expedition?.crystalWardens===1)c={...c,enemies:{...c.enemies,...crystalWardenRoster(c.enemies)}};
    if (this.expedition) opts = { ...opts, chapter:1, carry:undefined, waves:EXPEDITION_WAVES, endless:false, adaptive:false };
    this.mobilityThroughTick = opts.mobilityThroughTick ?? -1;
    this.chapter = this.expedition?expeditionRouteChapter(this.expedition.route):(chapters.find(x => x.id === (opts.chapter ?? 1)) ?? chapters[0]);
    if(opts.storyMap&&!this.expedition)c={...c,map:opts.storyMap};
    else if (this.chapter.map !== 'map') c = { ...c, map: maps[this.chapter.map] ?? c.map };
    this.c = c;
    this.wave = this.chapter.waveOffset; this.lastWave = this.chapter.waveOffset + Math.max(5, Math.round(opts.waves ?? c.economy.waveCount)); // the player picks how many waves
    this.dt = 1 / c.combat.tickRate;
    this.endless = !!opts.endless; this.adaptive = !!opts.adaptive;
    const ds = this.expedition && !this.legacyBalance && c.difficulty === defaultContent.difficulty ? expeditionDifficulty : c.difficulty;
    const requested = this.legacyBalance ? (opts.difficulty ?? 'normal') : newDifficultyId(opts.difficulty);
    this.difficultyId = Object.hasOwn(ds, requested) ? requested : 'normal';
    const base=(ds as Content['difficulty'])[this.difficultyId];
    if(this.campaignDifficultyRevision){
      const pressure=()=>(this.campaignSoloV6?campaignV6Pressure:this.campaignSoloV5?campaignV5Pressure:campaignV4Pressure)(base,this.difficultyId,this.wave-this.chapter.waveOffset,this.lastWave-this.chapter.waveOffset);
      this.diff={...base,get enemyHp(){return pressure().enemyHp;},get enemyDmg(){return pressure().enemyDmg;}};
    }else if(this.expedition?.curve===1&&!this.legacyBalance){
      const groupSize=opts.coop?.length??1;
      const originalPressure=()=>this.groupCurve?expeditionGroupPressure(base,this.difficultyId,this.wave,this.expedition?.route,groupSize,this.raidSupport,this.raidRoles,this.raidGear):expeditionCurvePressure(base,this.difficultyId,this.wave,this.expedition?.route,this.raidSupport,this.raidRoles,this.raidGear,this.expedition?.heroBalance===5?regionalV27Factor(this.expedition?.route,this.difficultyId):(this.expedition?.heroBalance===3||this.expedition?.heroBalance===4)?regionalV25Factor(this.expedition?.route,this.difficultyId):this.expedition?.heroBalance!==undefined?heroBalanceSoloFactor(this.expedition?.route,this.difficultyId):this.hellBalance?hellSoloFactor(this.expedition?.route):this.regionalBalance?regionalSoloFactor(this.expedition?.route,this.difficultyId):undefined,this.regionalHell||this.hellBalance&&this.expedition?.route==='swamp');
      const pressure=()=>{const raw0=originalPressure(),raw=this.expedition?.crystalWardens===1?crystalWardenPressure(raw0,this.difficultyId,this.wave,heroClass):raw0,p=this.expedition?.route==='crystal'&&this.expeditionHeroTuning&&!this.groupCurve&&(this.expedition.heroBalance===4||this.expedition.heroBalance===5)?crystalHeroPressure(raw,heroClass,this.wave):raw;if(this.expedition?.leraKit===1&&this.expeditionHeroTuning&&!this.groupCurve)return leraSoloPressure(p,this.difficultyId,this.wave);if(heroClass==='saira'&&this.expeditionHeroTuning&&!this.groupCurve&&(this.expedition?.heroBalance===4||this.expedition?.heroBalance===5))return sairaSoloPressure(p,this.difficultyId,this.wave);return this.expedition?.alchemistCurve===1&&this.expeditionHeroTuning&&!this.groupCurve?alchemistSoloPressure(p,this.difficultyId,this.wave):p;};
      this.diff={...base,get enemyHp(){return pressure().enemyHp;},get enemyDmg(){return pressure().enemyDmg;}};
    }else this.diff=base;
    this.rng = makeRng(seed);
    this.grid = new Grid(c.map.size, c.combat.gridCell);
    this.enemyTypes = Object.keys(c.enemies);
    this.roads = c.map.gates.map(g => g.road as [number, number][]);
    this.nextWaveIn = c.combat.firstWaveDelay;
    this.buildObstacles();
    this.gold = c.waves.startGold;

    const w = this.w, m = c.map;
    const b = this.bastionId = w.spawn();
    w.kind[b] = KIND.bastion; w.team[b] = TEAM.defenders;
    w.x[b] = m.bastion.x; w.y[b] = m.bastion.y; w.r[b] = m.bastion.radius;
    // Scale base durability with chapter damage, independently of paid upgrades.
    w.maxHp[b] = w.hp[b] = c.bastion.hp * (this.diff.bastionHp ?? 1) * (this.chapter.dmgMult ?? 1); w.armor[b] = c.bastion.armor;
    w.atkInt[b] = m.bastion.attackInterval; w.dmg[b] = c.bastion.dps * m.bastion.attackInterval;
    w.range[b] = m.bastion.attackRange; w.speed[b] = 0;

    // Co-op: opts.coop lists every player's hero (player 0 first); enemies get tougher per extra player.
    const classes = opts.coop?.length ? opts.coop : [heroClass];
    this.coopHp = 1 + c.combat.coopHpPerPlayer * (classes.length - 1);
    classes.forEach((cls, p) => {
      if (p > 0) { this.saveSlot(p - 1); this.freshPlayer(c); }
      const def = c.heroes[cls];
      if (!def) throw new Error(`unknown hero ${cls}`);
      this.hero = newHero(def, c, opts.autoLearn ?? false);
      const cr = opts.carry?.[p]; if (cr && cr.heroClass === cls) { Object.assign(this.hero, structuredCloneLite(cr.hero)); this.gold = cr.gold; this.autoRepair = cr.autoRepair ?? false; this.autoGear=readAutoGear(cr.autoGear); }
      if (this.expedition) this.hero.bookStats = { ...this.expedition.bonus[p] };
      const h = this.heroId = w.spawn(); this.owner[h] = p;
      w.kind[h] = KIND.hero; w.team[h] = TEAM.defenders; w.r[h] = c.combat.heroRadius;
      w.x[h] = m.heroSpawn.x + (p ? (p % 2 ? 2.4 : -2.4) * Math.ceil(p / 2) : 0); w.y[h] = m.heroSpawn.y;
      w.projSpeed[h] = def.range > 3 ? c.combat.heroProjectileSpeed : 0;
      this.syncHero(true);
      this.mana = this.stats.maxMana;
      this.cur = p;
    });
    if (classes.length > 1) { this.saveSlot(this.cur); this.loadSlot(0); this.cur = 0; }
    // The Bastion keeps its upgrades from the previous chapter.
    const bl = opts.carry?.[0]?.bastion;
    if (bl) { const cb = c.bastion; for (const u of ['hp', 'armor', 'dps'] as const) this.bastionLevels[u] = bl[u] ?? 0;
      w.maxHp[b] += this.bastionLevels.hp * cb.hp * cb.upgrades.hp;
      w.hp[b] = Math.max(1, w.maxHp[b] - Math.max(0, opts.carry?.[0]?.bastionDamage ?? 0));
      w.armor[b] = cb.armor + this.bastionLevels.armor * cb.upgrades.armor; w.dmg[b] = cb.dps * (1 + this.bastionLevels.dps * cb.upgrades.dps) * m.bastion.attackInterval; }
  }
  private coopHp = 1;
  // ---------- neutral camp ----------
  // Guards stand at the map's camp clearing and fight only heroes who come close; clearing the camp pays gold and
  // grants «Сила рощи» (+25% damage, +20% attack speed for 60 s). The camp refills two minutes later.
  campBuffT = 0;
  // ---------- «Дары» (boons) ----------
  /** Three boon ids waiting for this player's pick (null when none), and the hero's attack count for «Громовой удар». */
  boonOffer: string[] | null = null; thunderN = 0;
  private boonN(id: string) { return boonCount(this.hero.boons, id); }
  /** A boon summed over every player (team-wide effects: Bastion repair, towers). */
  private teamBoon(id: string) {
    if (this.slots.length <= 1) return this.boonN(id);
    this.saveSlot(this.cur); let n = 0; for (const o of this.slots) n += boonCount((o.hero as HeroState).boons, id); return n;
  }
  private offerBoons() {
    const back = this.cur, n = this.slots.length > 1 ? this.slots.length : 1;
    for (let p = 0; p < n; p++) {
      this.view(p);
      const opts = rollBoons(this.hero.boons, this.rng); if (!opts.length) continue;
      if (this.hero.autoLearn) this.pickBoon(opts, 0); // bots and simulators take the first one
      else { this.boonOffer = opts; this.events.push({ t: 'boonOffer', options: opts }); }
    }
    this.view(back);
  }
  private pickBoon(opts: string[], i: number) {
    const id = opts[i]; if (!id) return;
    (this.hero.boons ??= []).push(id); this.boonOffer = null;
    this.syncHero(false); this.refreshTowers();
    this.events.push({ t: 'boonPicked', id });
  }
  /** Attack element of every unit (index into ELEMENTS) and the damage-over-time it carries. */
  readonly elemOf = new Int8Array(CAPACITY);
  private burnDps = new Float32Array(CAPACITY); private burnT = new Float32Array(CAPACITY);
  private poisonDps = new Float32Array(CAPACITY); private poisonT = new Float32Array(CAPACITY);
  burning(i: number) { return this.burnT[i] > 0; } poisoned(i: number) { return this.poisonT[i] > 0; }
  /** A basic hit (melee or projectile) carries its source's element onto the target. */
  private onHitElement(src: number, t: number, dmg: number) {
    const w = this.w, el = src >= 0 ? this.elemOf[src] : 0;
    if (!el || !w.alive[t] || w.kind[t] === KIND.bastion) return;
    if (el === 1) { if (this.rng() < 0.2) { this.applyStun(t, 0.6); this.events.push({ t: 'elem', target: t, el, x: w.x[t], y: w.y[t] }); } return; }
    if (el === 2) this.applySlow(t, 0.3, 1.5);
    else if (el === 3) { this.burnDps[t] = Math.max(this.burnT[t] > 0 ? this.burnDps[t] : 0, dmg * 0.2); this.burnT[t] = 3; }
    else if (el === 4) { this.poisonDps[t] = Math.max(this.poisonT[t] > 0 ? this.poisonDps[t] : 0, dmg * 0.12); this.poisonT[t] = 5; }
    this.events.push({ t: 'elem', target: t, el, x: w.x[t], y: w.y[t] });
  }
  /** Burn and poison tick on everyone (heroes too), whatever the source. */
  private dotStep() {
    const w = this.w, dt = this.dt;
    for (let i = 0; i < w.n; i++) {
      if (!w.alive[i] || (this.burnT[i] <= 0 && this.poisonT[i] <= 0)) continue;
      let d = 0;
      if (this.burnT[i] > 0) { d += this.burnDps[i] * dt; this.burnT[i] -= dt; }
      if (this.poisonT[i] > 0) { d += this.poisonDps[i] * dt; this.poisonT[i] -= dt; }
      if (w.kind[i] === KIND.hero && i !== this.heroId) { const back = this.cur; this.view(this.owner[i]); this.damage(i, d, -1); this.view(back); }
      else this.damage(i, d, -1);
    }
  }
  private clearElem(i: number) { this.elemOf[i] = 0; this.burnT[i] = 0; this.poisonT[i] = 0; }
  /** Sandstorm (chapters with `storm`): seconds left of the current storm, and until the next one. */
  stormT = 0; private stormNext = -1;
  private stormStep() {
    const st = this.chapter.storm; if (!st || this.wave <= this.chapter.waveOffset) return;
    if (this.stormNext < 0) this.stormNext = st.every;
    if (this.stormT > 0) { if ((this.stormT -= this.dt) <= 0) { this.stormT = 0; this.events.push({ t: 'storm', on: false }); } return; }
    if ((this.stormNext -= this.dt) <= 0) { this.stormNext = st.every; this.stormT = st.duration; this.events.push({ t: 'storm', on: true }); }
  }
  /** Index of the wave affix each enemy spawned with (-1: none), for the renderer. */
  readonly affixOf = new Int8Array(CAPACITY).fill(-1);
  private campT = 0; private campHome = new Map<number, { x: number; y: number }>();
  static readonly CAMP_BUFF = 60; static readonly CAMP_RESPAWN = 120;
  get camp() { return this.c.map.trainingArena?undefined:(this.c.map as { camp?: { x: number; y: number; radius: number } }).camp; }
  campAlive() { let k = 0; for (const id of this.campHome.keys()) if (this.w.alive[id]) k++; return k; }
  readonly farmHome = new Map<number, { x: number; y: number }>();
  farmCooldown = 0;
  farmClears = 0;
  farmThroughTick = -1;
  private farmClosed = false;
  get farmLocked() { return this.expedition?.contract==='siegeEconomy'||this.academy || !!this.c.map.islands || this.finalStage > 0 && this.tick > this.farmThroughTick; }
  previousThroughTick = -1;
  // Replay commands from pre-objective saves with their original gold and spawn rules.
  classicThroughTick = -1;
  soloGuardThroughTick = -1;
  itemTradeThroughTick = -1;
  private get farmDelay() {
    return this.tick <= this.previousThroughTick ? 120 : this.tick <= this.soloGuardThroughTick ? 4 : farm.respawnSeconds;
  }
  onFarm(h = this.heroId) {
    if(this.sunkenRouted)return false;
    return !!this.w.alive[h] && Math.hypot(this.w.x[h] - this.farm.x, this.w.y[h] - this.farm.y) <= farm.radius + 3;
  }
  private farmActive() {
    return this.playerCount > 1 ? this.heroIds().some(h => this.onFarm(h)) : this.onFarm();
  }
  get farm() { return this.c.map.farmPosition??farm.positions[this.chapter.map as keyof typeof farm.positions]??farm.positions.map; }
  get farmGold() {
    const classic = this.farmClears && this.tick > this.previousThroughTick ? 2 : 35;
    const reward = farm.gold + Math.floor(farm.goldPerDoubling * Math.log2(1 + this.farmClears));
    return (this.tick <= this.classicThroughTick ? classic : reward) * (this.chapter.goldMult ?? 1);
  }
  private farmStep() {
    if (this.farmLocked) { this.closeFarm(); return; }
    if (this.farmHome.size || this.tick <= this.legacyThroughTick) return;
    const old = this.tick <= this.previousThroughTick;
    if (!old && !this.farmActive()) return;
    if (!old) this.farmCooldown = Math.min(this.farmCooldown, this.farmDelay);
    if (this.farmCooldown > 0) {
      this.farmCooldown = Math.max(0, this.farmCooldown - this.dt);
      if (this.farmCooldown > 1e-8) return;
      this.farmCooldown = 0;
    }
    const cp = this.farm, w = this.w;
    if (old && !this.farmActive()) return;
    const difficulty = old ? 1 : 1 + this.farmClears * 0.25;
    const type = this.enemyTypes.indexOf('raider');
    for (let k = 0; k < farm.count; k++) {
      const a = k * 2 * Math.PI / farm.count;
      const home = { x: cp.x + 2 * Math.cos(a), y: cp.y + 2 * Math.sin(a) };
      this.spawnEnemy({ at: 0, type, gate: 0, elite: false }, home);
      const id = this.lastSpawned;
      w.flags[id] |= FLAG.neutral;
      w.maxHp[id] = w.hp[id] = farm.hp * difficulty;
      w.dmg[id] = farm.damage * difficulty; w.armor[id] = 0;
      w.gold[id] = this.farmGold; w.xp[id] = 0;
      this.farmHome.set(id, home);
    }
  }
  private closeFarm() {
    if (!this.farmLocked || this.farmClosed) return;
    this.farmClosed = true;
    for (const id of this.farmHome.keys()) if (this.w.alive[id]) this.w.remove(id);
    this.farmHome.clear();
    this.farmCooldown = 0;
    const previous = this.cur, { x, y } = this.c.map.heroSpawn;
    for (let p = 0; p < this.playerCount; p++) {
      this.view(p);
      const h = this.heroId;
      if (!this.onFarm(h)) continue;
      this.w.x[h] = x + (p ? (p % 2 ? 2.4 : -2.4) * Math.ceil(p / 2) : 0);
      this.w.y[h] = y;
      this.heroMove = { dx:0, dy:0 }; this.heroMoveTo = null; this.focus = -1; this.dash = null;
      this.anchor = { x:this.w.x[h], y };
      if (this.returnAt) this.cancelReturn();
    }
    this.view(previous);
  }
  private campStep() {
    const cp = this.camp; if (this.c.map.islands || !cp || this.campHome.size) return;
    if ((this.campT -= this.dt) > 0) return;
    const types = ['raider', 'raider', 'plate'];
    types.forEach((tp, k) => {
      const t = this.enemyTypes.indexOf(tp); if (t < 0) return;
      const save = this.wave; this.wave = Math.max(1, this.wave + 2); // guards are a little ahead of the waves
      this.spawnEnemy({ at: 0, type: t, gate: 0, elite: true }); this.wave = save;
      const id = this.lastSpawned, w = this.w, a = k / types.length * Math.PI * 2;
      const hx = cp.x + Math.cos(a) * 2.6, hy = cp.y + Math.sin(a) * 2.6;
      w.x[id] = hx; w.y[id] = hy; w.flags[id] |= FLAG.neutral; w.gold[id] = Math.round(w.gold[id] * 1.5);
      this.campHome.set(id, { x: hx, y: hy });
    });
    this.events.push({ t: 'campSpawned' });
  }
  /** A camp guard: fights heroes near the camp, never follows far, walks home and heals when nobody is there. */
  private neutralUpdate(id: number) {
    const w = this.w, field = this.farmHome.get(id);
    if (field && this.tick > this.previousThroughTick && !this.farmActive()) {
      w.setTarget(id, -1); return;
    }
    const cp = field ? this.farm : this.camp!, home = field ?? this.campHome.get(id)!;
    w.atkCd[id] -= this.dt;
    if (w.slowT[id] > 0) w.slowT[id] -= this.dt;
    if (w.stun[id] > 0) { w.stun[id] -= this.dt; return; }
    const reach = field ? farm.radius : this.camp!.radius + 4;
    let t = w.validTarget(id);
    if (t >= 0 && (w.kind[t] !== KIND.hero || this.heroHidden(t) || Math.hypot(w.x[t] - cp.x, w.y[t] - cp.y) > reach + 3)) t = -1;
    if (t < 0) { t = this.nearest(id, reach + 4, TEAM.defenders, j => w.kind[j] === KIND.hero && !this.heroHidden(j) && Math.hypot(w.x[j] - cp.x, w.y[j] - cp.y) <= reach); w.setTarget(id, t); }
    if (t >= 0) {
      if (w.gap(id, t) <= w.range[id]) { if (w.atkCd[id] <= 0) this.attack(id, t); }
      else this.moveToward(id, w.x[t], w.y[t], w.speed[id]);
      return;
    }
    if (this.moveToward(id, home.x, home.y, w.speed[id]) < 0.4) w.hp[id] = Math.min(w.maxHp[id], w.hp[id] + w.maxHp[id] * 0.1 * this.dt); // rest heals
  }
  // ---------- adaptive difficulty ----------
  // After each wave the game looks at how it went (Bastion damage, hero deaths, enemies still alive when the
  // next wave comes, how quickly the wave was cleared) and nudges the strength of the next waves: enemy health
  // and damage times `adapt`, within [ADAPT_MIN, ADAPT_MAX]. Derived from the simulation only, so co-op stays in step.
  readonly adaptive: boolean;
  /** Current enemy strength factor from adaptive difficulty (1 = as designed). */
  adapt = 1;
  static readonly ADAPT_MIN = 0.7; static readonly ADAPT_MAX = 2.5;
  private waveBastionHp = -1; private waveDeaths = 0; private waveSize = 0; private waveSpawnedTick = -1; private waveClearTick = -1;
  private adaptAfterWave() {
    const w = this.w, b = this.bastionId, alive = this.enemyCountAlive() + this.queue.length;
    if (this.waveBastionHp < 0) return;
    const lost = Math.max(0, this.waveBastionHp - w.hp[b]) / w.maxHp[b];
    const span = Math.max(1, this.diff.waveInterval / this.dt), clear = this.waveClearTick >= 0 ? (this.waveClearTick - Math.max(0, this.waveSpawnedTick)) / span : 1; // after the last enemy came
    // Danger: heavy Bastion damage (a little chip damage is normal), a Bastion below half, hero deaths, a big leftover
    // crowd. Ease: a clean wave, the sooner cleared the easier. Neither: drift back towards the designed strength.
    const frac = w.hp[b] / w.maxHp[b], size = Math.max(1, this.waveSize);
    const danger = Math.max(0, lost - 0.08) * 4 + Math.max(0, 0.5 - frac) * 2 + 0.4 * Math.min(2, this.waveDeaths) + (alive > size * 0.3 ? 0.3 : 0);
    // Doing well: no deaths, the wall barely scratched, (almost) nothing left over — faster clears push harder.
    const good = this.waveDeaths === 0 && lost < 0.05 && alive <= size * 0.1;
    const ease = good ? 0.04 + 0.06 * Math.max(0, 1 - clear) : 0;
    const delta = danger > 0.02 ? -0.08 * Math.min(1.5, danger) : ease > 0 && this.wave >= 2 ? ease : 0;
    if (Math.abs(delta) < 0.005) return;
    this.shiftAdapt(delta, false);
  }
  /** Changes the strength factor; `now` also rescales the enemies already on the map (relief in a crisis). */
  private shiftAdapt(delta: number, now: boolean) {
    const before = this.adapt;
    this.adapt = Math.min(Game.ADAPT_MAX, Math.max(Game.ADAPT_MIN, this.adapt + delta));
    if (this.adapt === before) return;
    if (now) { const k = this.adapt / before, w = this.w; for (let i = 0; i < w.n; i++) if (w.alive[i] && w.kind[i] === KIND.enemy) { w.hp[i] *= k; w.maxHp[i] *= k; w.dmg[i] *= k; } }
    this.events.push({ t: 'adapt', mult: this.adapt, delta: this.adapt - before, why: delta < 0 ? 'hard' : 'easy' });
  }
  private crisisHp = -1;
  /** Every 2 s during a wave: a Bastion below 60% that is losing health fast gets help at once. */
  private adaptCrisis() {
    if (this.tick % 40 !== 0) return;
    const w = this.w, b = this.bastionId, hp = w.hp[b], max = w.maxHp[b];
    if (this.crisisHp >= 0 && hp / max < 0.6 && (this.crisisHp - hp) / max > 0.03) this.shiftAdapt(-0.05, true);
    this.crisisHp = hp;
  }
  /** Static obstacles in 8 m buckets (key: cx * 1000 + cy). */
  private bridgeRoute:{x:number;y:number}[]=[];
  /** Older command logs replay their original direct movement through the saved tick. */
  campaignTerrainThroughTick=-1;
  get sunkenRouted(){return this.expedition?.route==='sunken'&&!!this.c.map.islands;}
  get terrainRouted(){
    return this.sunkenRouted||!this.c.map.islands && (!!this.expedition?.route ||
      (!this.expedition && this.lastWave-this.chapter.waveOffset>=10 && this.tick>this.campaignTerrainThroughTick));
  }
  private terrainSample:{x:number;y:number;tick:number}|null=null;
  /** A read-only copy for a route drawn on the story minimap. */
  /** The explicitly selected enemy, never an automatically acquired or recycled entity. */
  focusedEnemy():number {
    const i=this.focus,w=this.w;
    return i>=0&&w.alive[this.heroId]&&w.alive[i]&&w.gen[i]===this.focusGen&&w.team[i]===TEAM.enemies?i:-1;
  }
  displayedHeroRoute():ReadonlyArray<{x:number;y:number}>{
    return this.heroMoveTo?[this.heroMoveTo,...this.bridgeRoute].map(p=>({...p})):[];
  }
  /** Local story navigation; player movement, targeting and dodge can cancel the guided route. */
  guideSoloPath(points:ReadonlyArray<{x:number;y:number}>){
    if(this.playerCount!==1||this.state!=='playing'||!this.w.alive[this.heroId]||!points.length)return;
    this.cancelReturn();
    this.heroMove={dx:0,dy:0};this.focus=-1;this.anchor=null;
    this.bridgeRoute=points.map(p=>({...p}));
    this.heroMoveTo=this.bridgeRoute.shift()??null;
  }
  private obs = new Map<number, Obstacle[]>();
  private buildObstacles() {
    for (const o of obstacles(this.c.map)) {
      for (let cx = Math.floor((o.x - o.r) / 8); cx <= Math.floor((o.x + o.r) / 8); cx++) for (let cy = Math.floor((o.y - o.r) / 8); cy <= Math.floor((o.y + o.r) / 8); cy++) {
        const k = cx * 1000 + cy; let l = this.obs.get(k); if (!l) this.obs.set(k, l = []); if (!l.includes(o)) l.push(o);
      }
    }
  }
  /** Push a moving unit out of walls, houses and trees (heroes also out of the Bastion's outer wall). */
  private unblock(i: number) {
    const w = this.w, l = this.obs.get(Math.floor(w.x[i] / 8) * 1000 + Math.floor(w.y[i] / 8)); if (!l) return;
    const hero = w.kind[i] === KIND.hero || w.kind[i] === KIND.summon;
    for (const o of l) {
      if (o.heroOnly && !hero) continue;
      const dx = w.x[i] - o.x, dy = w.y[i] - o.y, rr = o.r + w.r[i], d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 1e-3; w.x[i] = o.x + (d2 ? dx / d : 1) * rr; w.y[i] = o.y + (d2 ? dy / d : 0) * rr;
    }
  }
  /** Everything a player takes to the next chapter: the hero's growth, items and gold (one entry per player). */
  carryOut(): Carry[] {
    const me = this.cur, n = this.slots.length > 1 ? this.slots.length : 1, out: Carry[] = [];
    for (let p = 0; p < n; p++) { this.view(p); const { def: _d, ...hero } = this.hero; out.push({ heroClass: this.heroClassOf(p), hero: structuredCloneLite(hero), gold: Math.floor(this.gold), bastionDamage: this.w.maxHp[this.bastionId] - this.w.hp[this.bastionId], bastion: { ...this.bastionLevels }, autoRepair: this.autoRepair,...(this.autoGear?{autoGear:{...this.autoGear}}:{}) }); }
    this.view(me); return out;
  }

  push(cmd: Command) { this.cmds.push(cmd); }

  /** Advances the simulation by one fixed tick. */
  step() {
    if (this.state !== 'playing') return;
    this.tick++;
    if (this.tick === this.soloGuardThroughTick + 1) {
      // Upgrade a carried defender once, retaining its fraction of remaining health.
      for (const id of this.guards.keys()) {
        this.w.maxHp[id] *= 2.5; this.w.hp[id] *= 2.5; this.w.dmg[id] /= 3;
      }
      this.farmCooldown = 0;
    }
    this.grid.rebuild(this.w); // first, so commands (casts) see this tick's positions
    this.evTag = this.events.length;
    const n = this.slots.length > 1 ? this.slots.length : 1, me = this.cur;
    if (this.tick === this.mobilityThroughTick + 1) for (let p = 0; p < n; p++) { this.view(p); this.syncHero(false); }
    const banks:{h:number;x:number;y:number;gen:number}[]|null=this.c.map.islands?[]:null;
    if(banks)for(let h=0;h<this.w.n;h++)if(this.w.alive[h]&&(this.w.kind[h]===KIND.hero||this.w.kind[h]===KIND.enemy)){
      banks.push({h,x:this.w.x[h],y:this.w.y[h],gen:this.w.gen[h]});
    }
    this.applyCommands();
    this.view(0); if(!this.academy){this.waves(); this.campStep(); this.farmStep(); this.stormStep();}
    for (let p = 0; p < n; p++) { this.view(p); this.heroUpdate(); }
    this.view(0);
    if (this.waitingBosses.size) {
      const heroes = this.heroIds();
      for (const id of this.waitingBosses) {
        if (!this.w.alive[id]) { this.waitingBosses.delete(id); continue; }
        if (heroes.some(h => this.w.alive[h] && this.w.gap(h, id) <= this.c.combat.enemyAggroRadius)) {
          this.awakenFinalBoss(id);
          this.waitingBosses.delete(id);
          this.events.push({ t: 'bossAwake', id });
        }
      }
    }
    this.dotStep();
    this.view(0); this.eliteAuras();
    for (let i = 0; i < this.w.n; i++) {
      if (!this.w.alive[i]) continue;
      if (this.w.kind[i] === KIND.enemy) { this.view(this.nearestPlayer(i)); if (this.w.flags[i] & FLAG.neutral) this.neutralUpdate(i); else this.enemyUpdate(i); }
      else if (this.w.kind[i] === KIND.summon) { this.view(this.owner[i]); this.summonUpdate(i); }
      else if (this.w.kind[i] === KIND.bastion && !this.academy) { this.view(0); this.bastionUpdate(i); }
    }
    this.separate();
    if(banks)for(const {h,x,y,gen} of banks)if(this.w.alive[h]&&this.w.gen[h]===gen){
      const w=this.w,nx=w.x[h],ny=w.y[h],map=this.c.map;
      // Permit respawn/return to its reserved start; ordinary motion must remain on dry land.
      const spawn=map.heroSpawn;
      if(w.kind[h]===KIND.hero&&Math.hypot(nx-spawn.x,ny-spawn.y)<1)continue;
      if(!landCrossing(map,x,y,nx,ny)){
        if(landCrossing(map,x,y,nx,y))w.y[h]=y;
        else if(landCrossing(map,x,y,x,ny))w.x[h]=x;
        else {w.x[h]=x;w.y[h]=y;}
      }
    }
    if(banks)for(let h=0;h<this.w.n;h++)if(this.w.alive[h]&&this.w.kind[h]===KIND.enemy&&!landAt(this.c.map,this.w.x[h],this.w.y[h])){
      const w=this.w,x=w.x[h],y=w.y[h];
      let dry=false;
      for(let r=.5;r<=6&&!dry;r+=.5)for(let a=0;a<12&&!dry;a++){
        const tx=x+Math.cos(a*Math.PI/6)*r,ty=y+Math.sin(a*Math.PI/6)*r;
        if(landAt(this.c.map,tx,ty)){w.x[h]=tx;w.y[h]=ty;dry=true;}
      }
      if(!dry)w.remove(h);
    }
    this.updateProjectiles();
    for (let p = 0; p < n; p++) { this.view(p); this.updateSkills(); }
    this.tryAutoRepair();
    this.tryAutoBuilder();
    this.tryAutoGear();
    this.rescueStep();
    this.reconStep();
    this.checkEnd();
    this.view(me); this.tagEvents();
  }
  /** Runs n ticks; returns and clears the events produced. */
  run(n: number): GameEvent[] { for (let i = 0; i < n && this.state === 'playing'; i++) this.step(); const e = this.events; this.events = []; return e; }

  enemyCountAlive() { let k = 0; for (let i = 0; i < this.w.n; i++) if (this.w.alive[i] && this.w.kind[i] === KIND.enemy && !(this.w.flags[i] & FLAG.neutral)) k++; return k; }

  /** FNV-1a over positions, health and economy: equal for equal seed + commands (spec 04 §7). */
  stateHash(): string {
    let h = 0x811c9dc5;
    const mix = (v: number) => { h ^= v & 0xffff; h = Math.imul(h, 0x01000193); h ^= v >>> 16; h = Math.imul(h, 0x01000193); };
    const f = new Float32Array(1), u = new Uint32Array(f.buffer);
    const put = (x: number) => { f[0] = x; mix(u[0]); };
    for (let i = 0; i < this.w.n; i++) if (this.w.alive[i]) { mix(i); put(this.w.x[i]); put(this.w.y[i]); put(this.w.hp[i]); }
    const mixReforges=(hero:HeroState)=>{
      if(!hero.reforges)return;
      for(const [id,rank] of Object.entries(hero.reforges).sort(([a],[b])=>a<b?-1:a>b?1:0)){
        if(!rank)continue;for(let j=0;j<id.length;j++)mix(id.charCodeAt(j));mix(rank);
      }
    };
    const mixGear=(cfg:AutoGearConfig|null,at:number)=>{if(!cfg)return;mix(40217);mix(['balanced','assault','guardian'].indexOf(cfg.style));mix(cfg.reserve);mix(at);};
    if (this.slots.length > 1) { this.saveSlot(this.cur); for (const o of this.slots) { mixGear(o.autoGear as AutoGearConfig|null,o.autoGearAt as number);mixReforges(o.hero as HeroState);put(o.gold as number); mix((o.hero as HeroState).level); mix((o.hero as HeroState).boons?.length ?? 0); } } // every player, whoever is viewing
    else { mixGear(this.autoGear,this.autoGearAt);mixReforges(this.hero);put(this.gold); mix(this.hero.level); mix(this.hero.boons?.length ?? 0); }
    for(let i=0;i<this.w.n;i++)if(this.w.alive[i]&&this.ext[i]?.brood){
      mix(42109);mix(i);for(const st of Object.values(this.ext[i]!.brood!)){mix(st.until);put(st.damage);mix(st.rewarded);for(const child of this.liveBrood(st)){mix(child.id);mix(child.gen);}}
    }
    if(this.raidTactics){mix(190722);for(let i=0;i<this.w.n;i++)if(this.raidBoss(i)){
      const e=this.ext[i];if(!e)continue;mix(i);mix(this.w.gen[i]);for(const t of e.t)put(t);mix(e.raidOpeningUntil??0);
      if(e.raidShield){put(e.raidShield.dx);put(e.raidShield.dy);}
      for(const [k,m] of Object.entries(e.marks??{})){mix(Number(k));put(m.x);put(m.y);put(m.t);mix(m.threatened?1:0);}
    }}
    if(this.raidAim){mix(22122607);const states=this.slots.length>1?this.slots:[{escapeHoldUntil:this.escapeHoldUntil,delayed:this.delayed,dash:this.dash}];for(const st of states){mix(st.escapeHoldUntil as number);const dash=st.dash as Dash|null;mix(dash?1:0);if(dash){put(dash.dx);put(dash.dy);put(dash.left);for(const id of dash.hit)mix(id);}for(const d of st.delayed as Delayed[])if(d.landing){put(d.ctx.x);put(d.ctx.y);put(d.t);mix(d.landed?1:0);}}}
    if(partyContract(this.expedition?.contract)){
      mix(22122608);mix(this.partyJointBosses);
      for(const row of this.partyWaves.slice(0,this.playerCount))for(const credit of row)put(credit);
      for(const [id,e] of [...this.partyBossDamage.entries()].sort((a,b)=>a[0]-b[0])){mix(id);mix(e.gen);for(const share of e.shares)put(share);}
    }
    if(this.expedition?.contract==='recon'){mix(23122608);for(const [gate,ticks] of [...this.reconTicks].sort((a,b)=>a[0]-b[0])){mix(gate);mix(ticks);}}
    if(this.expedition?.contract==='interceptor'){mix(23122707);for(const wave of [...this.interceptorWaves].sort((a,b)=>a-b))mix(wave);for(const [id,e] of [...this.interceptorCredit].sort((a,b)=>a[0]-b[0])){mix(id);mix(e.gen);mix(e.wave);put(e.share);}for(const s of this.queue)if(s.contractWave!==undefined){mix(s.type);mix(s.gate);mix(s.contractWave);put(s.at);}}
    if(this.groupCurve){mix(22122611);mix(this.playerCount);}
    if(this.holdPosition){mix(23122625);}
    if(this.manaBelt){mix(23122623);mix(this.manaDraughts());put(this.itemCds[MANA_DRAUGHT]??0);put(this.mana);if(this.manaBeltLimited){mix(23122624);mix(this.manaBought);}}
    if(this.scrollBelt){mix(22122614);for(const o of this.slots.length>1?this.slots:[{hero:this.hero}])mix((o.hero as HeroState).stacks[RETURN_SCROLL]??0);}
    if(this.autoBuilderOwner!==null){mix(22122613);mix(this.autoBuilderOwner);mix(this.autoBuilderAt);for(const type of ['ice','fire','arrow','poison'] as const)mix(this.contractTowerKinds.has(type)?1:0);}
    if(this.partyBond){mix(22122610);for(const amount of this.partyAbsorbed.slice(0,this.playerCount))put(amount);for(const [p,b] of [...this.partyBarriers.entries()].sort((a,b)=>a[0]-b[0]))if(b.end>this.tick&&b.amount>0){mix(p);mix(b.source);put(b.amount);mix(b.end);}}
    if(this.partyRescue){
      mix(22122609);for(const retry of this.rescueRetry.slice(0,this.playerCount))mix(retry);
      for(const [p,id] of this.heroIds().entries())if(!this.w.alive[id]){mix(p);put(this.w.x[id]);put(this.w.y[id]);put(this.downTime(p));}
      for(const [p,c] of [...this.rescueChannels].sort((a,b)=>a[0]-b[0])){mix(p);mix(c.target);mix(c.end);}
    }
    if(this.raidGear)mix(22122606);if(this.expedition?.soloBalance===1)mix(22122611);if(this.expedition?.soloBalance===2)mix(23122601);if(this.expedition?.heroBalance===1)mix(23122621);if(this.expedition?.heroBalance===2)mix(23122626);if(this.expedition?.heroBalance===3)mix(23122627);if(this.expedition?.heroBalance===4)mix(23122628);if(this.expedition?.heroBalance===5)mix(23122629);if(this.expedition?.leraKit===1)mix(23122724);if(this.expedition?.frostKit===1)mix(23122725);if(this.expedition?.assassinKit===1)mix(23122727);if(this.expedition?.archerKit===1)mix(23122728);if(this.expedition?.alchemistCurve===1)mix(23122630);if(this.regionalHell)mix(23122602);if(this.expedition?.friendChallenge===1)mix(23122603);if(this.expedition?.friendChallenge===2)mix(23122622);if(this.expedition?.frontierOrders===1)mix(23122604);if(this.regionalBalance)mix(23122606);if(this.hellBalance)mix(23122607);if(this.expedition?.bossHunt===1)mix(23122609);if(this.expedition?.crystalWardens===1)mix(23122631);if(this.expedition?.fieldWorks===1){mix(23122605);if(this.paidFieldWork){mix(this.paidFieldWork.wave);mix(this.paidFieldWork.gate);}for(const [i,s] of this.queue.entries())if(s.screened===1){mix(i);mix(s.gate);put(s.at);}for(let i=0;i<this.w.n;i++)if(this.w.alive[i]&&this.w.kind[i]===KIND.enemy&&this.w.slowT[i]>0){mix(i);put(this.w.slowT[i]);put(this.w.slow[i]);}}
    if(this.raidRoles){mix(22122605);const states=this.slots.length>1?this.slots.map(o=>o.skillBuffs as Game['skillBuffs']):[this.skillBuffs];for(const buffs of states)for(const k of ['Q','W','E','R'] as SkillKey[]){const b=buffs[k];mix(b?1:0);if(b)for(const v of Object.values(b))put(v);}}
    if(this.raidSupport){mix(20122026);for(let id=0;id<this.w.n;id++)if(this.raidBoss(id)){const e=this.ext[id];mix(id);put(e?.raidHealUsed??0);mix(e?.raidAuraTick??0);put(e?.raidAuraUsed??0);}}
    if(this.expedition?.curve===1){mix(22122026);for(const row of this.finalBossRoster){mix(row.id);mix(row.gen);mix(row.awakened??0);}}
    if(this.campaignDifficultyRevision){mix(40261222);mix(this.repairWave);mix(this.repairUses);}
    if(this.campaignSoloV5)mix(50261224);
    if(this.campaignSoloV6)mix(60261224);
    if(this.classicCoopAura37){mix(37261224);put(this.w.armor[this.bastionId]);}
    mix(this.wave); mix(this.tick); put(this.adapt);
    return (h >>> 0).toString(16);
  }

  // ---------- commands ----------
  private applyCommands() {
    for (const c of this.cmds) {
      if(this.academy&&!['move','moveTo','attack','cast','dodge'].includes(c.t))continue;
      if(this.storyIntroWait&&(c.t==='moveTo'||c.t==='attack'||c.t==='cast'||c.t==='dodge'||(c.t==='move'&&!!(c.dx||c.dy))))this.storyIntroWait=undefined;
      this.view(c.p ?? 0);
      if(c.t==='rescue'){this.startRescue(c.target);continue;}
      if(c.t==='holdPosition'){
        if(!c.on){this.holdPosition=false;continue;}
        if(!this.canHoldPosition())continue;
        this.holdPosition=true;this.heroMove={dx:0,dy:0};this.heroMoveTo=null;this.bridgeRoute=[];this.focus=-1;this.focusGen=0;
        const h=this.heroId;this.anchor={x:this.w.x[h],y:this.w.y[h]};this.w.setTarget(h,-1);continue;
      }
      if(c.t==='moveTo'||c.t==='move'&&!!(c.dx||c.dy)||c.t==='attack'&&this.w.alive[c.target]&&this.w.team[c.target]===TEAM.enemies||c.t==='returnScroll')this.holdPosition=false;
      if(this.rescueChannels.has(this.cur)&&(c.t==='moveTo'||c.t==='attack'||c.t==='cast'||c.t==='dodge'||c.t==='returnScroll'||c.t==='use'||c.t==='move'&&!!(c.dx||c.dy)))this.cancelRescue(this.cur);
      if (this.returnAt && (c.t === 'moveTo' || c.t === 'attack' || c.t === 'cast' || (c.t === 'move' && (c.dx || c.dy)))) this.cancelReturn();
      if (c.t === 'move') { this.heroMove = { dx: c.dx, dy: c.dy }; if (c.dx || c.dy) { this.heroMoveTo = null; this.bridgeRoute=[]; this.focus = -1; } }
      else if (c.t === 'moveTo') {
        if(this.c.map.islands&&!this.sunkenRouted){this.bridgeRoute=islandRoute(this.c.map,this.w.x[this.heroId],this.w.y[this.heroId],c.x,c.y);this.heroMoveTo=this.bridgeRoute.shift()??null;}
        else if(this.terrainRouted){this.bridgeRoute=terrainPath(this.c.map,{x:this.w.x[this.heroId],y:this.w.y[this.heroId]},{x:c.x,y:c.y},this.w.r[this.heroId],this.sunkenRouted);this.heroMoveTo=this.bridgeRoute.shift()??(this.sunkenRouted?null:{x:c.x,y:c.y});}
        else {this.bridgeRoute=[];this.heroMoveTo={x:c.x,y:c.y};}
        this.focus=-1;
      }
      else if (c.t === 'attack') {
        if (this.w.alive[c.target] && this.w.team[c.target] === TEAM.enemies) {
          const gen=this.w.gen[c.target];
          // Repeated taps on the same enemy must not restart an island crossing.
          if((!this.c.map.islands&&!this.terrainRouted)||this.focus!==c.target||this.focusGen!==gen){
            this.heroMoveTo=null;this.bridgeRoute=[];
          }
          this.focus=c.target;this.focusGen=gen;
        }
      }
      else if (c.t === 'callWave' && (this.endless || this.wave < this.lastWave) && !this.waveHold()) {
        const bonus = E.earlyCallBonus(this.nextWaveIn, this.c.economy);
        if (bonus) { this.gold += bonus; this.events.push({ t: 'gold', amount: bonus, reason: 'earlyCall' }); }
        this.nextWaveIn = 0;
      }
      else if (c.t === 'speed') { this.speed = Math.max(1, Math.min(3, Math.round(c.v))); this.events.push({ t: 'speed', v: this.speed }); }
      else if (c.t === 'cast') this.cast(c.key, c.x, c.y);
      else if (c.t === 'talent') { if (pickTalent(this.hero, c.tier, c.choice, this.c)) { this.syncHero(false); this.events.push({ t: 'talentPicked', tier: c.tier, choice: c.choice }); } }
      else if (c.t === 'pointToStat') { if (pointToStat(this.hero, c.stat, this.c)) this.syncHero(false); }
      else if (c.t === 'buy') this.buy(c.item, c.plaza,c.keep);
      else if(c.t==='reforge')this.reforge(c.item,c.plaza);
      else if(c.t==='prepareGear')this.prepareFinalGear(c.style,c.reserve,c.cap);
      else if (c.t === 'sell') this.sell(c.slot, c.plaza);
      else if (c.t === 'use') this.use(c.slot);
      else if (c.t === 'returnScroll') this.startReturn();
      else if(c.t==='manaDraught')this.drinkManaDraught();
      else if (c.t === 'dodge') this.startDodge();
      else if (c.t === 'autoRepair' && typeof c.on === 'boolean' && (!c.on || this.atShop('bastion', true))) this.autoRepair = c.on;
      else if(c.t==='builderNext')this.executeBuilderPlan(false);
      else if(c.t==='autoBuilder'&&typeof c.on==='boolean'){
        if(!c.on&&this.autoBuilderOwner===this.cur)this.autoBuilderOwner=null;
        else if(c.on&&this.autoBuilderOwner===null&&this.atShop('bastion',true)&&this.expedition?.contract==='fortifier'&&!this.builderComplete){this.autoBuilderOwner=this.cur;this.autoBuilderAt=this.tick;}
      }
      else if(c.t==='autoGear'){
        const cfg=readAutoGear(c.config);
        if(c.config===null||cfg){this.autoGear=cfg;this.autoGearAt=this.tick;}
      }
      else if (c.t === 'toBackpack') this.toBackpack(c.slot);
      else if (c.t === 'fromBackpack') this.fromBackpack(c.slot);
      else if (c.t === 'buyTome') this.buyTome(c.plaza);
      else if (c.t === 'buyBook') this.buyBook(c.id, c.plaza);
      else if (c.t === 'buyStat') this.buyStat(c.stat, c.amount, c.plaza);
      else if (c.t === 'bastion') this.upgradeBastion(c.upgrade, c.plaza);
      else if (c.t === 'guard') this.buyGuard();
      else if (c.t === 'tower') this.buildTower(c.kind, c.plaza);
      else if (c.t === 'towerUp') this.upgradeTowers(c.plaza);
      else if(c.t==='fieldWork')this.buyFieldWork(c.gate,c.wave);
      else if (c.t === 'boon') { if (this.boonOffer) this.pickBoon(this.boonOffer, c.i); }
      else if (c.t === 'learn') { if (learn(this.hero, c.key, this.c)) this.events.push({ t: 'learned', key: c.key, level: this.hero.skills[c.key] }); }
    }
    this.cmds.length = 0;
  }

  // ---------- waves (GDD §6) ----------
  // Preserve old deterministic command logs through their recorded ticks, and
  // leave bespoke five-wave story battles, tuned expeditions and endless mode alone.
  campaignPacingThroughTick=-1;
  get campaignWavePacing(){
    return !this.expedition&&!this.endless&&this.lastWave-this.chapter.waveOffset>=10&&this.tick>this.campaignPacingThroughTick;
  }
  /** A new wave can begin only once its predecessor has really entered the map.
   * Boss waves must be completely cleared; higher difficulties permit a bounded tail of ordinary enemies.
   */
  waveHold(alive?:number):{reason:'deploying'|'boss'|'crowd';remaining:number;allowed:number}|null{
    if(!this.campaignWavePacing||this.wave<=this.chapter.waveOffset||this.wave>=this.lastWave||this.state!=='playing')return null;
    if(this.queue.length)return {reason:'deploying',remaining:this.queue.length,allowed:0};
    const count=alive??this.enemyCountAlive();
    if(!count)return null;
    if(E.isBossWave(this.wave,this.c.economy))return {reason:'boss',remaining:count,allowed:0};
    for(let i=0;i<this.w.n;i++)if(this.w.alive[i]&&this.w.kind[i]===KIND.enemy&&(this.w.flags[i]&FLAG.boss)&&!(this.w.flags[i]&FLAG.neutral))return {reason:'boss',remaining:count,allowed:0};
    const [max,ratio]=this.difficultyId==='easy'?[0,0]:this.difficultyId==='normal'?[8,.15]:this.difficultyId==='hard'?[12,.25]:[20,.35];
    const allowed=max?Math.min(max,Math.max(1,Math.floor(this.waveSize*ratio))):0;
    return count>allowed?{reason:'crowd',remaining:count-allowed,allowed}:null;
  }
  private waves() {
    const c = this.c;
    if (this.adaptive && this.wave > this.chapter.waveOffset) this.adaptCrisis();
    { const b = this.bastionId, w = this.w; if (w.alive[b] && w.hp[b] < w.maxHp[b]) { const k = this.teamBoon('mason'); if (k) w.hp[b] = Math.min(w.maxHp[b], w.hp[b] + w.maxHp[b] * 0.0025 * k * this.dt); } }
    const pending = this.endless || this.wave < this.lastWave;
    const called = this.nextWaveIn === 0;
    if (pending && !called) this.nextWaveIn -= this.dt;
    if (!this.queue.length) {
      if (this.waveSpawnedTick < 0) this.waveSpawnedTick = this.tick;
      if (this.waveClearTick < 0 && this.waveBastionHp >= 0 && this.enemyCountAlive() === 0) {
        this.waveClearTick = this.tick;
        this.clearedWave = Math.max(this.clearedWave, this.wave - this.chapter.waveOffset);
        this.events.push({ t: 'waveCleared', wave: this.clearedWave });

        // Grant the opening shopping window once on clear. An explicit call wins.
        if (pending && !called)
          this.nextWaveIn = Math.max(this.nextWaveIn, c.combat.firstWaveDelay);
        if (this.wave > this.chapter.waveOffset && E.isBossWave(this.wave, c.economy) && this.finalStage === 0) this.offerBoons();
      }
    }
    if (pending && this.nextWaveIn <= 1e-8) {
      // Keep the automatic timer distinct from an explicit early-call (exactly zero).
      // The regular clear event can still award its full preparation window.
      if(this.waveHold())this.nextWaveIn=this.dt;
      else this.startWave();
    }
    if (!this.queue.length) return;
    for (const s of this.queue) s.at -= this.dt;
    let alive = this.enemyCountAlive();
    while (this.queue.length && this.queue[0].at <= 0 && alive < c.combat.maxEnemiesOnMap) { this.spawnEnemy(this.queue.shift()!); alive++; }
  }
  private waveObjective(w: number): 'rush' | 'siege' | undefined {
    if (this.tick <= this.classicThroughTick || E.isBossWave(w, this.c.economy)) return undefined;
    const slot = (w - this.chapter.waveOffset) % 5, late = this.chapter.id % 2 === 0;
    const available = (id: string) => this.enemyTypes.includes(id) && this.c.enemies[id].fromWave <= w;
    return slot === (late ? 4 : 3) && available('hound') ? 'rush'
      : slot === (late ? 2 : 1) && available('catapult') ? 'siege' : undefined;
  }
  frontierWaveOrder(wave=this.wave+1){
    if(this.state!=='playing'||this.expedition?.frontierOrders!==1||E.isBossWave(wave,this.c.economy)||wave>this.lastWave)return;
    const order=frontierOrder(this.expedition.route,wave);if(!order||!this.c.enemies[order.enemy]||this.c.enemies[order.enemy].fromWave>wave)return;
    const gate=frontierGate(this.seed,wave,this.waveOpenGateIndices(wave));if(gate===undefined)return;
    return {...order,gate,gateId:this.c.map.gates[gate].id};
  }
  fieldWorkForecast(){
    const wave=this.wave+1;
    if(this.expedition?.fieldWorks!==1||this.state!=='playing'||wave<3||wave>this.lastWave||E.isBossWave(wave,this.c.economy))return;
    const gates=this.waveOpenGateIndices(wave);
    return {wave,gates,paid:this.paidFieldWork?.wave===wave?this.paidFieldWork.gate:null,cost:FIELD_WORK_COST,affordable:this.gold>=FIELD_WORK_COST};
  }
  private buyFieldWork(gate:number,wave:number){
    const f=this.fieldWorkForecast();
    if(!f||wave!==f.wave||f.paid!==null||!f.affordable||!Number.isInteger(gate)||!f.gates.includes(gate))return;
    this.gold-=FIELD_WORK_COST;this.paidFieldWork={wave,gate};this.events.push({t:'fieldWorkBuilt',wave,gate:this.c.map.gates[gate].id,cost:FIELD_WORK_COST});
  }
  nextWaveObjective(): WaveObjective | undefined {
    return this.state === 'playing' && (this.endless || this.wave < this.lastWave)
      ? this.frontierWaveOrder()?.formation??this.waveObjective(this.wave + 1) : undefined;
  }
  private waveOpenGateIndices(wave:number):number[]{
    const dirs=[...this.c.waves.directions].reverse().find(d=>wave>=d.fromWave);
    return dirs?this.c.map.gateOrder.slice(0,dirs.count).map(id=>this.c.map.gates.findIndex(g=>g.id===id)):[];
  }
  /** Read-only lane forecast. The next wave's open gates are fixed by the same
   * rule used to spawn it. Only the current wave's already queued foes are counted. */
  laneForecast():{id:string;next:boolean;queued:number}[]{
    const next=new Set(this.state==='playing'&&(this.endless||this.wave<this.lastWave)?this.waveOpenGateIndices(this.wave+1):[]);
    const counts=this.c.map.gates.map(()=>0);for(const s of this.queue)if(s.gate>=0&&s.gate<counts.length)counts[s.gate]++;
    return this.c.map.gates.map((g,i)=>({id:g.id,next:next.has(i),queued:counts[i]}));
  }
  private startWave() {
    const c = this.c, ec = c.economy;
    const me = this.cur, n = this.slots.length > 1 ? this.slots.length : 1;
    for (let p = 0; p < n; p++) { // every player: interest on savings, then the wave bonus; tome limit resets
      this.view(p);
      if (this.wave > this.chapter.waveOffset) {
        const i = E.interest(this.gold, this.wave, ec), b = Math.round(E.waveBonus(this.wave, ec) * (this.chapter.goldMult ?? 1));
        this.gold += i + b;
        if (i) this.events.push({ t: 'gold', amount: i, reason: 'interest' });
        this.events.push({ t: 'gold', amount: b, reason: 'wave' });
      }
      this.tomesThisWave = 0;
    }
    this.view(me);
    if (this.adaptive) this.adaptAfterWave();
    this.waveBastionHp = this.w.hp[this.bastionId]; this.waveDeaths = 0; this.waveSpawnedTick = -1; this.waveClearTick = -1;
    const w = ++this.wave;
    this.nextWaveIn = w < this.lastWave || this.endless ? this.diff.waveInterval : Infinity;
    const open = this.waveOpenGateIndices(w), queueStart=this.queue.length;
    const pool = this.enemyTypes.map((id, i) => ({ i, d: c.enemies[id] })).filter(e => !e.d.boss && e.d.fromWave <= w);
    const total = pool.reduce((a, e) => a + e.d.weight, 0);
    const ee = this.diff.extraEliteEvery;
    // Wave affix (from waveAffixFrom, not on boss waves): one twist for the whole wave, e.g. faster or golden.
    const affs = (c.combat as { waveAffixes?: { id: string; elite?: boolean; count?: number }[] }).waveAffixes ?? [];
    let af = -1;
    // Keep bosses, unit unlocks and size budgets intact. Stagger the objectives across maps.
    const available = (id: string) => pool.find(e => this.enemyTypes[e.i] === id);
    const hound = available('hound'), siege = available('catapult'), raider = available('raider');
    const order=this.frontierWaveOrder(w),objective = order?.formation??this.waveObjective(w);
    if (!objective && affs.length && w >= ((c.combat as { waveAffixFrom?: number }).waveAffixFrom ?? 5) && !E.isBossWave(w, ec) && this.rng() < ((c.combat as { waveAffixChance?: number }).waveAffixChance ?? 0.4)) af = Math.floor(this.rng() * affs.length);
    const A = af >= 0 ? affs[af] : null;
    const elite = E.isElite(w, ec) || (!!ee && w % ee === 0 && !E.isBossWave(w, ec)) || !!A?.elite, perGate = new Map<number, number>();
    const pushSpawn = (type: number,preferred?:number) => {
      const drawn = open[Math.floor(this.rng() * open.length)],gate=preferred??drawn;
      const k = perGate.get(gate) ?? 0; perGate.set(gate, k + 1);
      this.queue.push({ at: k * c.combat.spawnStagger, type, gate, elite, af,...(this.expedition?.contract==='interceptor'?{contractWave:w-this.chapter.waveOffset}:{}) });
    };
    const capped = new Map<number, number>(); // types with a per-wave limit (catapults): how many so far
    for (let k = 0, n = Math.round(E.enemyCount(w, ec) * (A?.count ?? 1)); k < n; k++) {
      let r = this.rng() * total, pick = pool[0];
      for (const e of pool) { r -= e.d.weight; if (r <= 0) { pick = e; break; } }
      // Replace, never append. The existing cap also applies to the guaranteed siege engine.
      if (!order&&objective === 'rush' && hound && k % 3 === 0) pick = hound;
      if (!order&&objective === 'siege') {
        if (k === 0 && siege) pick = siege;
        else if (k % 4 === 1 && raider) pick = raider;
      }
      const forced=order&&k<order.count?available(order.enemy):undefined;if(forced)pick=forced;
      if (pick.d.maxPerWave !== undefined) {
        const cap = pick.d.maxPerWave + Math.floor(Math.max(0, w - pick.d.fromWave) / (pick.d.maxGrowEvery ?? 1e9)), had = capped.get(pick.i) ?? 0;
        if (had >= cap) pick = pool[0]; else capped.set(pick.i, had + 1);
      }
      pushSpawn(pick.i,forced?order?.gate:undefined);
    }
    // The optional Interceptor always has at least two opportunities, even
    // on exceptionally unlucky seeds. Replace one ordinary unit; never add
    // enemies, change other contracts, or displace the forced formation.
    if(this.expedition?.contract==='interceptor'&&[6,9].includes(w-this.chapter.waveOffset)){
      const batch=this.queue.slice(queueStart),priority=(s:Spawn)=>{const d=c.enemies[this.enemyTypes[s.type]];return d.siege||d.abilities?.some(a=>a.type==='heal_allies');};
      const healer=available('healer');
      if(healer&&!batch.some(priority)){
        const replace=batch.slice(order?.count??0).reverse().find(s=>!c.enemies[this.enemyTypes[s.type]].boss);
        if(replace)replace.type=healer.i;
      }
    }
    // Boss waves; in endless mode bosses repeat in a cycle after the last campaign boss.
    const bossWaves = Object.keys(c.waves.bosses).map(Number).sort((a, b) => a - b), last = bossWaves[bossWaves.length - 1];
    const bw = w <= last ? (bossWaves.includes(w) ? w : E.isBossWave(w, ec) ? bossWaves.find(x => x > w) ?? -1 : -1) : E.isBossWave(w, ec) ? bossWaves[(Math.ceil(w / 10) - 1) % bossWaves.length] : -1; // endless: the cycle restarts
    let bossType = this.enemyTypes.findIndex(id => c.enemies[id].boss === bw && !BOSS_VARIANT_IDS.includes(id)&&!(HUNT_BOSS_IDS as readonly string[]).includes(id)&&!(CRYSTAL_WARDEN_IDS as readonly string[]).includes(id));
    if (bossType >= 0) {
      // Story: the chapter's own herald steps out on its last boss wave, with that wave's strength.
      let lastBoss = !this.endless && w <= this.lastWave;
      for (let x = w + 1; lastBoss && x <= this.lastWave; x++) if (E.isBossWave(x, ec)) lastBoss = false;
      const canonical = lastBoss && this.chapter.mainBoss && c.enemies[this.chapter.mainBoss] ? this.chapter.mainBoss : this.enemyTypes[bossType];
      const chosen = (this.expedition?.crystalWardens===1?crystalWardenReplacement(canonical,c.enemies):undefined)??(this.expedition?.bossHunt===1?huntReplacement(canonical,c.enemies):undefined)??pickBossVariant(canonical, this.chapter.id, w, false, this.seed, c.enemies);
      bossType = this.enemyTypes.indexOf(chosen);
      pushSpawn(bossType);
      if (c.enemies[chosen].boss !== bw) this.queue[this.queue.length - 1].bossAs = bw;
    }
    if(this.expedition?.fieldWorks===1&&this.paidFieldWork?.wave===w){
      const gate=this.paidFieldWork.gate;
      let count=0;for(const spawn of this.queue.slice(queueStart)){if(count>=FIELD_WORK_COUNT)break;if(spawn.gate!==gate||c.enemies[this.enemyTypes[spawn.type]].boss||spawn.bossAs!==undefined)continue;spawn.screened=1;count++;}
      this.paidFieldWork=null;this.events.push({t:'fieldWorkTriggered',wave:w,gate:c.map.gates[gate].id,count});
    }
    this.queue.sort((a, b) => a.at - b.at); this.waveSize = this.queue.length; this.refreshTowers();
    this.events.push({ t: 'waveStarted', wave: w, objective, gates: open.map(g => c.map.gates[g].id), boss: bossType >= 0 ? this.enemyTypes[bossType] : undefined, affix: A?.id,...(order?{frontierGate:order.gateId}:{}) });
    if(this.expedition?.contract==='garrison'&&w>=1&&w<=10&&[...this.guards.keys()].filter(id=>this.w.alive[id]).length>=GARRISON_GUARDS)this.garrisonWaves.add(w);
  }
  private spawnEnemy(s: Spawn, home?: { x: number; y: number }) {
    const c = this.c, ec = c.economy, w = this.w, wave = this.wave;
    const d: EnemyDef = c.enemies[this.enemyTypes[s.type]];
    const id = this.lastSpawned = w.spawn(), road = this.roads[s.gate];
    const bossN = s.bossAs ?? d.boss, boss = (c.waves.bosses as Record<string, { hp: number; xp: number }>)[String(bossN)];
    const slotDef = s.bossAs !== undefined ? Object.values(c.enemies).find(e => e.boss === s.bossAs) ?? d : d;
    w.kind[id] = KIND.enemy; w.team[id] = TEAM.enemies; w.type[id] = s.type; w.gate[id] = s.gate; w.wp[id] = 1;
    w.x[id] = home?.x ?? road[0][0] + (this.rng() - 0.5) * 2;
    w.y[id] = home?.y ?? road[0][1] + (this.rng() - 0.5) * 2;
    w.r[id] = d.radius; w.speed[id] = d.speed; w.range[id] = d.range; w.atkInt[id] = d.attackInterval; w.projSpeed[id] = d.projectileSpeed ?? 0;
    const eliteHp = s.elite ? ec.enemies.eliteHpMult : 1, eliteDmg = s.elite ? ec.enemies.eliteDmgMult : 1;
    // Beyond the campaign (endless mode) enemies grow faster; difficulty scales HP and damage.
    // Later chapters add their own growth over waves past the first campaign; endless growth only past this game's last wave.
    const ch = this.chapter, inCh = Math.max(0, Math.min(wave, this.lastWave) - ec.waveCount), over = Math.max(0, wave - this.lastWave);
    const dh = (ch.hpMult ?? 1) * this.diff.enemyHp * this.coopHp * (ch.hpGrowth ?? 1) ** inCh * ec.endless.extraHpGrowth ** over, dd = (ch.dmgMult ?? 1) * this.diff.enemyDmg * (ch.dmgGrowth ?? 1) ** inCh * ec.endless.extraDmgGrowth ** over;
    const bossScale = boss ? E.hpMult(wave, ec) / E.hpMult(bossN!, ec) : 1;
    w.maxHp[id] = w.hp[id] = (boss ? boss.hp * bossScale : c.waves.enemyBase.hp * d.hpMult * E.hpMult(wave, ec) * eliteHp) * dh;
    w.dmg[id] = c.waves.enemyBase.damage * d.dmgMult * E.dmgMult(wave, ec) * eliteDmg * dd;
    if (boss) { w.maxHp[id] = w.hp[id] = w.maxHp[id] * ((c.combat as { bossHpMult?: number }).bossHpMult ?? 1); w.dmg[id] *= (c.combat as { bossDmgMult?: number }).bossDmgMult ?? 1; }
    if(boss&&this.expedition?.bossHunt===1&&(HUNT_BOSS_IDS as readonly string[]).includes(this.enemyTypes[s.type])){const hard=this.difficultyId==='hard',route=this.expedition.route??'meadow',strong=hard&&(route==='desert'||route==='swamp');w.maxHp[id]=w.hp[id]=w.maxHp[id]*(hard?(strong?1.25:1.07):1.12);w.dmg[id]*=hard?(strong?1.15:1.04):1.07;}
    if(boss&&this.expedition?.crystalWardens===1&&(CRYSTAL_WARDEN_IDS as readonly string[]).includes(this.enemyTypes[s.type])){const scale=crystalWardenBossScale(this.difficultyId);w.maxHp[id]=w.hp[id]=w.maxHp[id]*scale[0];w.dmg[id]*=scale[1];}
    if (this.adapt !== 1) { w.maxHp[id] = w.hp[id] = w.maxHp[id] * this.adapt; w.dmg[id] *= this.adapt; }
    w.armor[id] = slotDef.armor + E.armorBonus(wave, ec) + (ch.armor ?? 0);
    w.flags[id] = (s.elite ? FLAG.elite : 0) | (boss ? FLAG.boss : 0) | (d.buildingsOnly ? FLAG.buildingsOnly : 0);
    w.gold[id] = Math.round((boss ? E.bossGold(bossN!, ec) : E.killGold(wave, d.rewardMult, s.elite, ec)) * this.diff.gold * (ch.goldMult ?? 1));
    w.xp[id] = Math.round((boss ? boss.xp : E.killXp(wave, s.elite, ec)) * (ch.xpMult ?? 1));
    if (this.adapt > 1) w.gold[id] = Math.round(w.gold[id] * this.adapt); // harder enemies (adaptive) pay more
    const A = s.af !== undefined && s.af >= 0 ? (c.combat as { waveAffixes?: { hp?: number; dmg?: number; speed?: number; armor?: number; gold?: number }[] }).waveAffixes?.[s.af] : undefined;
    this.affixOf[id] = A && !boss ? s.af! : -1;
    this.clearElem(id); this.elemOf[id] = d.element ? ELEMENTS.indexOf(d.element) : s.elite ? 1 + Math.floor(this.rng() * 4) : 0;
    if (A && !boss) { w.maxHp[id] = w.hp[id] = w.maxHp[id] * (A.hp ?? 1); w.dmg[id] *= A.dmg ?? 1; w.speed[id] *= A.speed ?? 1; w.armor[id] *= A.armor ?? 1; w.gold[id] = Math.round(w.gold[id] * (A.gold ?? 1)); }
    if(this.academy){w.gold[id]=0;w.xp[id]=0;}
    const ab = d.abilities ?? [];
    this.ext[id] = { t: ab.map(a => ('every' in a ? a.every * (0.5 + 0.5 * this.rng()) : 0)), fired: ab.map(() => false),
      aura: s.elite ? Math.floor(this.rng() * c.combat.eliteAuras.length) : -1, hard: 0, hardArmor: 0 };
    if(s.contractWave!==undefined&&!boss&&!home&&s.contractWave>=1&&s.contractWave<=10&&(d.siege||d.abilities?.some(a=>a.type==='heal_allies')||this.enemyRegenAura(id)))this.interceptorCredit.set(id,{gen:w.gen[id],wave:s.contractWave,share:0});
    if(s.screened===1&&this.expedition?.fieldWorks===1&&!boss&&!home)this.applySlow(id,FIELD_WORK_SLOW,FIELD_WORK_SECONDS);
  }
  /** Spawns a unit next to (x, y) that continues along the same road (boss summons). */
  private spawnBeside(type: string, x: number, y: number, gate: number, wp: number, elite: boolean) {
    const t = this.enemyTypes.indexOf(type);
    this.spawnEnemy({ at: 0, type: t, gate, elite });
    const id = this.lastSpawned, a = this.rng() * Math.PI * 2;
    this.w.x[id] = x + Math.cos(a) * 2.5; this.w.y[id] = y + Math.sin(a) * 2.5; this.w.wp[id] = wp;
    return id;
  }

  /** Read-only view of transient shapes for debug drawing (projectiles, skill missiles, zones). */
  private shapesCache: { tick: number; v: ReturnType<Game['buildShapes']> } | null = null;
  /** Shapes for renderers; rebuilt once per tick (render frames between ticks reuse it — fewer allocations). */
  debugShapes() {
    if (!this.shapesCache || this.shapesCache.tick !== this.tick) this.shapesCache = { tick: this.tick, v: this.buildShapes() };
    return this.shapesCache.v;
  }
  private buildShapes() {
    return {
      projectiles: this.projectiles.map(p => ({ x: p.x, y: p.y, h: p.arc ? 1.6 + Math.sin(Math.min(1, Math.hypot(p.x - p.arc.x0, p.y - p.arc.y0) / p.arc.d0) * Math.PI) * p.arc.d0 * 0.35 : -1 })),
      missiles: this.missiles.map(m => ({ x: m.x, y: m.y, r: m.explodeR ? 0.5 : 0.25 })),
      zones: this.zones.map(z => ({ x: z.x, y: z.y, r: z.r })),
      delayed: this.delayed.map(d => {
        const cast=d.ctx.a.effects?.find(e=>e.type==='delayed'&&e.effects===d.effects);
        const duration=cast?.delay??0;
        const radius=d.effects.reduce((max,e)=>(e.type==='damage_area'||e.type==='stun_area'||e.type==='slow_area'||e.type==='zone')?
          Math.max(max,e.radius??0):max,0);
        return {x:d.ctx.x,y:d.ctx.y,t:d.t,radius,progress:duration>0?Math.max(0,Math.min(1,1-d.t/duration)):null};
      }),
    };
  }
  /** Read-only: area attacks of bosses that are about to go off (stomp, fire ring), for on-ground warnings.
   *  k grows 0 → 1 over the last `lead` seconds; 1 = ready (a stomp waits for the hero to come in range). */
  telegraphs(lead = 1.2): { x: number; y: number; r: number; k: number }[] {
    const out: { x: number; y: number; r: number; k: number }[] = [], w = this.w;
    const echo=this.storyCaptainEcho;
    if(echo?.mark&&w.alive[echo.id]&&echo.gen===w.gen[echo.id]){
      const {x,y,r,until,duration}=echo.mark;
      out.push({x,y,r,k:Math.max(0,Math.min(.999,1-(until-this.tick)/duration))});
    }
    for (let i = 0; i < w.n; i++) {
      const e = this.ext[i]; if (!e || !w.alive[i] || w.kind[i] !== KIND.enemy) continue;
      const list = this.c.enemies[this.enemyTypes[w.type[i]]]?.abilities ?? [];
      list.forEach((a, k) => {
        const titan=this.storyTitan;
        if(this.raidBoss(i)&&(a.type==='stomp'||a.type==='fire_ring')){
          const mark=e.marks?.[k],windup=a.type==='stomp'?1.45:1.65;
          if(mark)out.push({x:mark.x,y:mark.y,r:a.radius,k:Math.max(0,Math.min(1,1-mark.t/windup))});
        }else if(a.type==='stomp'&&titan?.id===i&&titan.gen===w.gen[i]){
          const mark=e.marks?.[k];
          if(mark)out.push({x:mark.x,y:mark.y,r:a.radius,k:Math.max(0,Math.min(1,1-mark.t/titan.windup))});
        }else if(a.type==='fire_ring'&&this.storyRift?.id===i&&this.storyRift.gen===w.gen[i]){
          const mark=e.marks?.[k];
          if(mark)out.push({x:mark.x,y:mark.y,r:a.radius,k:Math.max(0,Math.min(1,1-mark.t/this.storyRift.windup))});
        }else if ((a.type === 'stomp' || a.type === 'fire_ring') && e.t[k] < lead) out.push({ x: w.x[i], y: w.y[i], r: a.radius, k: Math.min(1, 1 - e.t[k] / lead) });
        if (a.type === 'marked_strike') {
          const mark = e.marks?.[k];
          if (mark) out.push({ x: mark.x, y: mark.y, r: a.radius, k: Math.max(0, Math.min(1, 1 - mark.t / a.windup)) });
        }
      });
    }
    return out;
  }
  /** Revision only for newly created permanent expeditions; old saved replays keep legacy rules. */
  get raidTactics(){return this.expedition?.tactics===1||this.titanPractice;}
  get raidSupport(){return this.expedition?.support===1||this.titanPractice;}
  get raidRoles(){return this.expedition?.roles===1||this.titanPractice;}
  get raidGear(){return this.expedition?.gear===1;}
  get raidAim(){return this.expedition?.aim===1||this.titanPractice;}
  get escapeHoldSeconds(){return this.raidAim?Math.max(0,this.escapeHoldUntil-this.tick)*this.dt:0;}
  private raidBoss(id:number){return this.raidTactics&&!!(this.w.flags[id]&FLAG.boss)&&!!this.w.alive[id];}
  raidBossStatus(id:number){
    if(!this.raidBoss(id))return null;
    const w=this.w,e=this.ext[id];if(!e)return null;
    const abilities=this.enemyDef(id).abilities??[];
    const warnings=Object.entries(e.marks??{}).flatMap(([k,mark])=>{
      const a=abilities[Number(k)];return a&&(a.type==='stomp'||a.type==='fire_ring'||a.type==='marked_strike')?[{x:mark.x,y:mark.y,r:a.radius,seconds:Math.max(0,mark.t),type:a.type}]:[];
    });
    const shield=e.hard>0&&e.raidShield?{x:w.x[id],y:w.y[id],dx:e.raidShield.dx,dy:e.raidShield.dy,seconds:e.hard,rear:!!w.alive[this.heroId]&&this.siegeFromRear(id,this.heroId,e.raidShield)}:null;
    return {warnings,opening:Math.max(0,((e.raidOpeningUntil??0)-this.tick)*this.dt),shield};
  }
  raidPanels(){
    const out:{x:number;y:number;dx:number;dy:number;seconds:number;rear:boolean}[]=[];
    if(!this.raidTactics)return out;
    for(let id=0;id<this.w.n;id++)if(this.raidBoss(id)){const shield=this.raidBossStatus(id)?.shield;if(shield)out.push(shield);}
    return out;
  }
  private raidOpen(id:number){
    const e=this.ext[id];if(!e||!this.raidBoss(id))return;
    e.raidOpeningUntil=this.tick+Math.ceil(RAID_OPENING_SECONDS/this.dt);
    this.events.push({t:'raidOpening',id,x:this.w.x[id],y:this.w.y[id]});
  }
  private raidWarningForHero(h:number){
    if(!this.raidTactics)return false;
    const w=this.w;
    for(let id=0;id<w.n;id++)if(this.raidBoss(id)){
      const warnings=this.raidBossStatus(id)?.warnings??[];
      for(const m of warnings){const d=Math.hypot(w.x[h]-m.x,w.y[h]-m.y);if(d>m.r+w.r[h]&&d<m.r+12)return true;}
    }
    return false;
  }
  /** Rebuilds the neighbour grid now (tools and tests that act outside step()). */
  refreshGrid() { this.grid.rebuild(this.w); }
  /** Test/tooling helper: puts an enemy of `type` at (x, y) with the current wave's stats. */
  spawnEnemyAt(type: string, x: number, y: number): number {
    const t = this.enemyTypes.indexOf(type);
    if (t < 0) throw new Error(`unknown enemy ${type}`);
    const wave = this.wave; if (!this.wave) this.wave = 1;
    this.spawnEnemy({ at: 0, type: t, gate: 0, elite: false });
    this.wave = wave;
    const last = this.lastSpawned; this.w.x[last] = x; this.w.y[last] = y; this.w.wp[last] = 99;
    return last;
  }
  private lastSpawned = -1;

  // ---------- units ----------
  private moveToward(id: number, tx: number, ty: number, speed: number): number {
    const w = this.w, dx = tx - w.x[id], dy = ty - w.y[id], d = Math.hypot(dx, dy);
    if (d < 1e-6) return 0;
    const s = Math.min(d, speed * this.dt);
    w.x[id] += dx / d * s; w.y[id] += dy / d * s;
    return d;
  }
  private nearest(id: number, radius: number, team: number, pred?: (j: number) => boolean): number {
    const w = this.w; let best = -1, bd = Infinity;
    this.grid.query(w.x[id], w.y[id], radius + 3, j => {
      if (!w.alive[j] || this.waitingBosses.has(j) || w.team[j] !== team || (pred && !pred(j))) return;
      const g = w.gap(id, j);
      if (g <= radius && g < bd) { bd = g; best = j; }
    });
    return best;
  }
  private attack(id: number, t: number) {
    const w = this.w;
    w.atkCd[id] = w.atkInt[id];
    let dmg = w.dmg[id], crit = false, bounces = 0, share = 0, spl = 0, splR = 0, bash = false;
    if (id === this.heroId) {
      const fury = this.furyT > 0 ? this.furyBuff() : null;
      if (fury) { dmg *= 1 + fury.damageMult; w.atkCd[id] = w.atkInt[id] / (1 + fury.attackSpeed); }
      if (this.empowerT > 0) { dmg *= this.empowerMult; this.empowerT = 0; }
      if (this.campBuffT > 0) { dmg *= 1.25; w.atkCd[id] /= 1.2; }
      if (this.buff.t > 0) { dmg *= 1 + this.buff.damage; w.atkCd[id] = w.atkCd[id] / (1 + this.buff.attackSpeed); }
      this.stealthT = 0; // attacking reveals the hero
      if (this.rng() < this.stats.crit) { dmg *= this.stats.critMult; crit = true; }
      bounces = this.stats.ricochetBounces; share = this.stats.ricochetShare;
      const bs = this.buff.t > 0 ? this.buff.splash : 0; spl = Math.min(0.9, this.stats.splash + bs); splR = Math.max(this.stats.splashRadius, this.buff.t > 0 ? this.buff.splashR : 0);
      const p = this.passive('stunChance');
      if (p && w.stun[t] > 0) dmg *= 1 + p.a.bonusVsStunned![p.level - 1];
      if (p && this.rng() < p.a.stunChance![p.level - 1]) this.applyStun(t, p.a.stunDuration ?? 0.6);
      if (this.stats.bash > 0 && this.rng() < this.stats.bash) { bash = true; dmg *= 1 + (this.c.stats.microBash?.bonus ?? 0.25); }
      const th = this.boonN('thunder');
      if (th && ++this.thunderN >= 5) { // «Громовой удар»: lightning around the target
        this.thunderN = 0; const tx = w.x[t], ty = w.y[t], r = 2.5, d = dmg * (0.6 + 0.3 * (th - 1));
        this.forEnemiesIn(tx, ty, r, j => { this.damage(j, d, id, false, 'proc'); });
        this.events.push({ t: 'thunder', x: tx, y: ty, r });
      }
    }
    const ranged = w.projSpeed[id] > 0;
    this.events.push({ t: 'attack', source: id, target: t, ranged });
    const siege = w.kind[id] === KIND.enemy && this.enemyDef(id).siege; // siege stones fly in a high arc (for the renderer)
    if (ranged) this.projectiles.push({ x: w.x[id], y: w.y[id], target: t, gen: w.gen[t], dmg, speed: w.projSpeed[id], source: id, crit, bounces, share, hit: [t], splash: spl, splashR: splR, bash, arc: siege ? { x0: w.x[id], y0: w.y[id], d0: Math.max(1, Math.hypot(w.x[t] - w.x[id], w.y[t] - w.y[id])) } : undefined });
    else {
      const tx = w.x[t], ty = w.y[t];
      this.damage(t, dmg, id, crit);
      if (bash) this.microBash(t);
      this.onHitElement(id, t, dmg);
      if (spl > 0 && splR > 0) { this.forEnemiesIn(tx, ty, splR, j => { if (j !== t) this.damage(j, dmg * spl, id); }); if (!this.hero.def.cleave || spl > this.hero.def.cleave.share) this.events.push({ t: 'splash', x: tx, y: ty, r: splR }); } // splash: cleave, items, buffs
    }
  }
  /** Scripted story sandbox overrides. Unset for all normal/campaign/co-op saves. */
  storyEnemyAbilityScale?: number;
  /** The guided opening's single guard waits until the player makes an intentional input. */
  storyIntroWait?:{id:number;gen:number};
  private introGuardWaiting(id:number){return this.storyIntroWait?.id===id&&this.storyIntroWait.gen===this.w.gen[id];}
  storyWard?: { id:number; gen:number; hpFloor:number };
  storyTitan?: { id:number; gen:number; until:number; windup:number };
  storySiege?: {id:number;gen:number;dx:number;dy:number};
  storyStorm?: {id:number;gen:number;strike?:{x:number;y:number;r:number;tick:number}};
  storyRift?: {id:number;gen:number;windup:number};
  storyBog?: {id:number;gen:number;snareUntil:number};
  storyRiftMark(){
    const r=this.storyRift,w=this.w;
    if(!r||!w.alive[r.id]||w.gen[r.id]!==r.gen)return null;
    const abilities=this.enemyDef(r.id).abilities??[],k=abilities.findIndex(a=>a.type==='fire_ring');
    const a=abilities[k],mark=this.ext[r.id]?.marks?.[k];
    return mark&&a?.type==='fire_ring'?{x:mark.x,y:mark.y,r:a.radius}:null;
  }
  storyCaptainEcho?: {id:number;gen:number;mark?:{x:number;y:number;r:number;until:number;duration:number};openingUntil:number};
  storyCaptainOpening(id:number){
    const echo=this.storyCaptainEcho;
    return echo?.id===id&&echo.gen===this.w.gen[id]&&this.w.alive[id]?Math.max(0,(echo.openingUntil-this.tick)*this.dt):0;
  }
  storyStormMark(){
    const s=this.storyStorm,w=this.w;
    if(!s||!w.alive[s.id]||s.gen!==w.gen[s.id])return null;
    const a=this.enemyDef(s.id).abilities?.findIndex(a=>a.type==='marked_strike')??-1;
    const mark=this.ext[s.id]?.marks?.[a];
    const ability=this.enemyDef(s.id).abilities?.[a];
    return mark&&ability?.type==='marked_strike'?{x:mark.x,y:mark.y,r:ability.radius}:null;
  }
  private siegeFromRear(id:number,source:number,direction:{dx:number;dy:number}){
    const w=this.w,x=w.x[source]-w.x[id],y=w.y[source]-w.y[id],r=Math.hypot(x,y);
    return r>.3&&(x*direction.dx+y*direction.dy)<-0.32*r;
  }
  storySiegePanel(id:number){
    const s=this.storySiege,w=this.w,e=this.ext[id];
    if(s?.id!==id||s.gen!==w.gen[id]||!w.alive[id]||!e||e.hard<=0)return null;
    return {x:w.x[id],y:w.y[id],dx:s.dx,dy:s.dy,seconds:e.hard,
      rear:!!w.alive[this.heroId]&&this.siegeFromRear(id,this.heroId,s)};
  }
  storyTitanOpening(id:number){
    const t=this.storyTitan;
    return t?.id===id&&this.w.alive[id]&&this.w.gen[id]===t.gen?Math.max(0,(t.until-this.tick)*this.dt):0;
  }
  /** Applies armor (GDD §4.1), lifesteal, and handles death. Returns damage dealt. */
  damage(t: number, raw: number, source: number, crit = false, skill: boolean | 'proc' = false): number {
    const w = this.w;
    if (!w.alive[t] || this.waitingBosses.has(t)) return 0;
    if(this.expedition?.curve===1&&t===this.bastionId&&this.finalStage&&this.finalBossRoster.some(m=>m.id===source&&this.finalBossAlive(m.id,m.gen)))raw*=EXPEDITION_FINAL_BASTION_DAMAGE;
    if (this.farmHome.has(t) && this.tick > this.previousThroughTick && !this.onFarm()) return 0;
    if (w.kind[t] === KIND.hero && t !== this.heroId) { const back = this.cur; this.view(this.owner[t]); const d = this.damage(t, raw, source, crit, skill); this.view(back); return d; }
    if (this.invulnT > 0 && (t === this.heroId || (t === this.bastionId && this.invulnBastion))) return 0;
    { const oh = this.chapter.onHit; if (oh && source >= 0 && w.kind[t] === KIND.hero && w.kind[source] === KIND.enemy) this.applySlow(t, oh.slow, oh.t); } // chapter flavour: chill / mire
    let armor = w.armor[t] + (w.kind[t] === KIND.enemy ? this.auraArm[t] - (this.armorDownT[t] > 0 ? this.armorDown[t] : 0) : 0) + (t === this.heroId && this.buff.t > 0 ? this.buff.armor : 0);
    const storySiege=this.storySiege;
    if(source===this.heroId&&storySiege?.id===t&&storySiege.gen===w.gen[t]&&this.siegeFromRear(t,source,storySiege))
      armor-=this.ext[t]?.hardArmor??0;
    const raidShield=this.raidBoss(t)?this.ext[t]?.raidShield:undefined;
    if(source>=0&&w.kind[source]===KIND.hero&&raidShield&&(this.ext[t]?.hard??0)>0&&this.siegeFromRear(t,source,raidShield))armor-=this.ext[t]?.hardArmor??0;
    if(source>=0&&w.kind[source]===KIND.hero&&this.raidBoss(t)&&(this.ext[t]?.raidOpeningUntil??0)>this.tick)raw*=RAID_OPENING_DAMAGE;
    if (w.kind[t] === KIND.enemy && this.vulnT[t] > 0) raw *= 1 + this.vuln[t];
    if(source===this.heroId&&this.storyTitanOpening(t)>0)raw*=1.3;
    if(source===this.heroId&&this.storyCaptainOpening(t)>0)raw*=1.25;
    if (skill && w.kind[t] === KIND.enemy) armor *= 1 - (this.c.enemies[this.enemyTypes[w.type[t]]].skillArmorPierce ?? 0);
    let dealt = raw * (1 - E.armorReduction(Math.max(armor, -10), this.c.economy));
    if (t === this.heroId && this.shieldT > 0 && this.shield > 0) { const a = Math.min(this.shield, dealt); this.shield -= a; dealt -= a; if(source>=0&&w.kind[source]===KIND.enemy&&!(w.flags[source]&FLAG.neutral)){this.feats[this.cur].shield+=Math.max(0,a);this.feats[this.cur].sustain+=Math.max(0,a);} }
    if(t===this.heroId)dealt=this.consumePartyBarrier(this.cur,dealt,source);
    const ward=this.storyWard;
    if(ward?.id===t&&ward.gen===w.gen[t])dealt=Math.min(dealt,Math.max(0,w.hp[t]-ward.hpFloor));
    const lost = Math.min(w.hp[t], dealt);
    // Capture the fatal source before callbacks/thorns can remove or recycle it.
    const fatalEnemy=t===this.heroId&&dealt>=w.hp[t]&&source>=0&&w.kind[source]===KIND.enemy?this.enemyTypes[w.type[source]]??null:null;
    if(t===this.bastionId)this.review.damage(this.wave,source>=0&&w.kind[source]===KIND.enemy?this.enemyTypes[w.type[source]]??null:null,lost);
    w.hp[t] -= dealt;
    if(source>=0&&lost>0&&w.kind[t]===KIND.enemy&&!(w.flags[t]&FLAG.neutral)&&(w.kind[source]===KIND.hero||w.kind[source]===KIND.summon)&&w.team[source]===TEAM.defenders){
      const f=this.feats[this.owner[source]];if(f){
        if(w.kind[source]===KIND.hero&&this.raidBoss(t)&&(this.ext[t]?.raidOpeningUntil??0)>this.tick){f.openingHits++;const seen=this.featBosses[this.owner[source]];if(seen.size<2)seen.add(t+':'+w.gen[t]);f.openingBosses=seen.size;}
        if(w.hp[t]<=0){
          if(w.kind[source]===KIND.hero){f.directKills++;if(skill===true)f.skillKills++;}
          else if(!this.guards.has(source)&&!this.towerKind.has(source))f.summonKills++;
          if(w.dist(t,this.bastionId)>=20)f.intercepts++;
        }
      }
    }
    this.partyDamage(t,source,lost);this.interceptorDamage(t,source,lost);
    if(w.hp[t]>0&&lost>0&&source>=0&&w.team[source]===TEAM.defenders&&this.ext[t]?.brood){
      const brood=this.ext[t]!.brood!;
      for(const [key,state] of Object.entries(brood))if(state.until){
        state.damage+=lost;
        if(state.damage>=Math.max(30,w.maxHp[t]*BROOD_BREAK_SHARE))this.interruptBrood(t,Number(key),state);
      }
    }
    if (t === this.heroId && dealt > 0 && this.returnAt) this.cancelReturn();
    if(t===this.heroId&&lost>0&&this.rescueChannels.has(this.cur))this.cancelRescue(this.cur);
    // Only ability hits leech health. Thorns and attack procs share skill armor rules.
    if (skill === true && lost > 0 && source === this.heroId && w.alive[source] && w.hp[source] > 0 &&
        w.kind[t] === KIND.enemy && this.stats.spellVamp > 0)
      {const before=w.hp[source];w.hp[source] = Math.min(w.maxHp[source], w.hp[source] + lost * this.stats.spellVamp);if(!(w.flags[t]&FLAG.neutral))this.feats[this.cur].sustain+=Math.max(0,w.hp[source]-before);}
    this.events.push({ t: 'damage', target: t, amount: dealt, crit, source });
    const ls = this.stats.lifesteal + (this.buff.t > 0 ? this.buff.lifesteal : 0);
    if (!skill && source === this.heroId && ls > 0 && w.alive[source])
      {const before=w.hp[source];w.hp[source] = Math.min(w.maxHp[source], w.hp[source] + dealt * ls);if(w.kind[t]===KIND.enemy&&!(w.flags[t]&FLAG.neutral))this.feats[this.cur].sustain+=Math.max(0,w.hp[source]-before);}
    if (t === this.heroId && source >= 0 && w.alive[source] && w.hp[source] > 0 && w.kind[source] === KIND.enemy && dealt > 0) { const k = this.boonN('thorns'); if (k) this.damage(source, dealt * 0.2 * k, t, false, 'proc'); } // «Шипы»
    if (w.hp[t] <= 0) this.die(t,fatalEnemy);
    else if (t === this.bastionId && dealt > 0) this.tryAutoRepair();
    return dealt;
  }
  private campCleared() {
    if(this.expedition?.contract)this.contractCamps++;
    this.campHome.clear();
    this.campT = Game.CAMP_RESPAWN;
    const gold = Math.round(E.waveBonus(Math.max(1, this.wave), this.c.economy) * 3 * (this.chapter.goldMult ?? 1));
    const back = this.cur, n = this.slots.length > 1 ? this.slots.length : 1;
    for (let p = 0; p < n; p++) { this.view(p); this.gold += gold; this.campBuffT = Game.CAMP_BUFF; } // the whole team shares it
    this.view(back);
    this.events.push({ t: 'campCleared', gold, buff: Game.CAMP_BUFF });
  }
  private die(id: number, enemy:string|null=null) {
    const w = this.w, c = this.c;
    w.hp[id] = 0;
    this.events.push({ t: 'death', id, kind: w.kind[id], type: w.kind[id] === KIND.enemy ? this.enemyTypes[w.type[id]] : '', x: w.x[id], y: w.y[id] });
    if (w.kind[id] === KIND.enemy) {
      this.partyDefeated(id);this.interceptorDefeated(id);
      // Eliminating a source in live healing range opens the supported boss
      // briefly; removing unrelated elites elsewhere grants no opening.
      if(this.raidSupport){
        const radius=this.supportSourceRadius(id);
        if(radius>0)for(let boss=0;boss<w.n;boss++)if(boss!==id&&this.raidBoss(boss)&&!this.waitingBosses.has(boss)&&w.dist(id,boss)<=radius&&(this.ext[boss]?.raidHealUsed??0)<w.maxHp[boss]*RAID_HEAL_RESERVE)this.raidOpen(boss);
      }
      const boom = this.enemyDef(id).abilities?.find(a => a.type === 'explode');
      if (boom && boom.type === 'explode') this.explode(id, boom, true);
      if(!(w.flags[id]&FLAG.broodNoReward))this.kills++;
      const gk = this.boonN('greed'); if (gk) w.gold[id] = Math.round(w.gold[id] * (1 + 0.15 * gk));
      this.gold += w.gold[id];
      this.events.push({ t: 'gold', amount: w.gold[id], reason: w.flags[id] & FLAG.boss ? 'boss' : 'kill', x: w.x[id], y: w.y[id] });
      const back = this.cur, n = this.slots.length > 1 ? this.slots.length : 1;
      for (let p = 0; p < n; p++) { // experience to every hero near the kill
        this.view(p); const h = this.heroId;
        if (w.alive[h] && w.dist(h, id) <= c.combat.xpShareRadius) {
          this.gainXp(w.xp[id] * (1 + 0.2 * this.boonN('wisdom')));
        }
      }
      this.view(back);
      if (this.farmHome.delete(id) && !this.farmHome.size) {
        this.farmClears++;
        this.farmCooldown = this.farmDelay;
      }
      if (this.campHome.has(id)) { this.campHome.delete(id); if (!this.campAlive()) this.campCleared(); }
      w.remove(id);
    } else if (w.kind[id] === KIND.summon) {
      this.guards.delete(id);
      if (this.towerKind.delete(id)) this.towerIds[this.towerIds.indexOf(id)] = -1;
      w.remove(id);
    } else if (w.kind[id] === KIND.hero) {
      if(this.expedition?.contract)this.contractDeaths++;
      this.partyBarriers.delete(this.cur);
      w.alive[id] = 0; // the hero id is never reused
      if (this.dash?.avoid||this.raidAim) this.dash=null;
      if(this.raidAim){this.delayed=this.delayed.filter(d=>!d.landing);this.escapeHoldUntil=0;}
      if(this.raidRoles){this.skillBuffs={};this.mergeSkillBuffs();}
      this.respawnIn = Math.min(c.combat.respawnCap, c.combat.respawnBase + c.combat.respawnPerLevel * this.hero.level) * 0.6 ** this.boonN('phoenix');
      this.events.push({ t: 'heroDied', respawnIn: this.respawnIn,enemy }); this.waveDeaths++;this.review.fall(this.wave,this.cur,enemy);
    } else if (w.kind[id] === KIND.bastion) {
      w.alive[id] = 0;
      this.state = 'lost';
      this.events.push({ t: 'gameOver', won: false, wave: this.wave });
    }
  }
  /** Old command logs must replay their original point awards up to the saved tick. */
  legacyThroughTick = -1;
  private gainXp(xp: number) {
    const h = this.hero, before = h.level, prior = h.masteryLevels ?? 0;
    if (!addXp(h, xp, this.c, this.tick <= this.legacyThroughTick)) return;
    this.syncHero(false);
    const raised = (h.masteryLevels ?? 0) - prior;
    for (let level = before + 1; level <= h.level; level++)
      this.events.push({ t: 'levelUp', level, attributesRaised: level > h.level - raised });
  }
  /** Copies derived hero stats into the world; on level-up the hero keeps the HP it had plus the gain. */
  syncHero(full: boolean) {
    const w = this.w, h = this.heroId, s = this.stats = applyBoons(heroStats(this.hero, this.c, this.tick <= this.mobilityThroughTick), this.hero.boons, this.c.stats.critCap), d = this.hero.def;
    const oldMax = w.maxHp[h];
    w.maxHp[h] = s.hp; w.hp[h] = full ? s.hp : Math.min(s.hp, w.hp[h] + Math.max(0, s.hp - oldMax));
    w.dmg[h] = s.damage; w.armor[h] = s.armor; w.range[h] = d.range;
    { let el = d.element; for (const id of this.hero.items) { const it = this.item(id); if (it?.element) el = it.element; } this.elemOf[h] = el ? ELEMENTS.indexOf(el) : 0; } // the last elemental item sets the hero's element
    w.atkInt[h] = s.interval / (1 + s.attackSpeed); w.speed[h] = s.moveSpeed;
    this.mana = Math.min(this.mana, s.maxMana);
  }

  private heroUpdate() {
    const w = this.w, h = this.heroId, c = this.c;
    if (!w.alive[h]) {
      if (this.state !== 'playing') return;
      this.respawnIn -= this.dt;
      if (this.respawnIn <= 0) {
        w.alive[h] = 1; w.hp[h] = w.maxHp[h]; w.x[h] = c.map.heroSpawn.x; w.y[h] = c.map.heroSpawn.y;
        this.heroMoveTo = null; this.anchor = null; this.focus = -1; this.holdPosition=false; this.burnT[h] = 0; this.poisonT[h] = 0; this.events.push({ t: 'heroRespawned' });
      }
      return;
    }
    const f = c.map.fountain, inFountain = !this.academy && Math.hypot(w.x[h] - f.x, w.y[h] - f.y) <= f.radius + 2; // stand at the basin's rim
    // At the fountain: a strong heal (a share of max health and mana per second) on top of boosted regeneration.
    const fh = inFountain ? (f.healPct ?? 0) : 0;
    w.hp[h] = Math.min(w.maxHp[h], w.hp[h] + (this.stats.hpRegen * (inFountain ? f.regenMult : 1) + w.maxHp[h] * fh) * this.dt);
    w.atkCd[h] -= this.dt;
    this.mana = Math.min(this.stats.maxMana, this.mana + (this.stats.manaRegen * (inFountain ? f.regenMult : 1) + this.stats.maxMana * fh) * this.dt);
    for (const o of this.hots) { const k = Math.min(this.dt, o.t) ; w.hp[h] = Math.min(w.maxHp[h], w.hp[h] + o.hp * k); this.mana = Math.min(this.stats.maxMana, this.mana + o.mana * k); o.t -= this.dt; }
    this.hots = this.hots.filter(o => o.t > 1e-9);
    if (this.furyT > 0) this.furyT -= this.dt;
    if (w.slowT[h] > 0) w.slowT[h] -= this.dt;
    for (const d of this.heroDots) { this.damage(h, d.dps * Math.min(this.dt, d.t), -1); d.t -= this.dt; }
    this.heroDots = this.heroDots.filter(d => d.t > 1e-9);
    if (!w.alive[h]) return;
    for (const k of ['Q', 'W', 'E', 'R'] as SkillKey[]) if (this.cds[k] > 0) this.cds[k] -= this.dt;
    for (const k in this.itemCds) if (this.itemCds[k] > 0) this.itemCds[k] -= this.dt;
    for (const k of ['stealthT', 'campBuffT', 'empowerT', 'shieldT', 'invulnT'] as const) if (this[k] > 0) this[k] -= this.dt;
    if(this.raidRoles){
      for(const key of Object.keys(this.skillBuffs) as SkillKey[]){const buff=this.skillBuffs[key]!;buff.t-=this.dt;if(buff.t<=1e-8)delete this.skillBuffs[key];}
      this.mergeSkillBuffs();
    }else if (this.buff.t > 0) this.buff.t -= this.dt;
    if (this.returnAt) {
      if (w.stun[h] > 0 || this.dash || !this.returnScrolls()) this.cancelReturn();
      else if (this.tick >= this.returnAt) this.finishReturn();
      else return;
    }
    if(this.rescueChannels.has(this.cur))return;
    const runSpeed = w.speed[h] + (this.buff.t > 0 ? this.buff.move : 0);
    if (this.dash) {
      if (this.dash.avoid && w.stun[h]>0) this.dash=null;
      else { this.dashStep(); return; }
    }
    if (w.stun[h] > 0) { w.stun[h] -= this.dt; return; }

    let { dx, dy } = this.heroMove, moving = false;
    // Collision or a moving enemy may push a hero off an otherwise valid detour.
    // Replan only when a real move order has made no progress for a full second.
    if(this.terrainRouted&&this.tick%20===0){
      const sample=this.terrainSample;this.terrainSample={x:w.x[h],y:w.y[h],tick:this.tick};
      if(!dx&&!dy&&this.heroMoveTo&&sample&&this.tick-sample.tick===20&&Math.hypot(w.x[h]-sample.x,w.y[h]-sample.y)<.25){
        const goal=this.bridgeRoute[this.bridgeRoute.length-1]??this.heroMoveTo;
        const path=terrainPath(c.map,{x:w.x[h],y:w.y[h]},goal,w.r[h],this.sunkenRouted);
        if(path.length){this.bridgeRoute=path;this.heroMoveTo=this.bridgeRoute.shift()!;}
      }
    }
    const l = Math.hypot(dx, dy);
    if (l > 0) {
      if (l > 1) { dx /= l; dy /= l; }
      const hs = runSpeed * (w.slowT[h] > 0 ? 1 - w.slow[h] : 1);
      w.x[h] += dx * hs * this.dt; w.y[h] += dy * hs * this.dt; moving = true;
      const fl = Math.hypot(dx, dy); this.facing = { x: dx / fl, y: dy / fl };
    } else if (this.heroMoveTo) {
      if (this.moveToward(h, this.heroMoveTo.x, this.heroMoveTo.y, runSpeed) < 0.2) this.heroMoveTo = this.bridgeRoute.shift()??null; else moving = true;
    }
    if (moving) this.anchor = null; else if (!this.anchor) this.anchor = { x: w.x[h], y: w.y[h] };
    // GDD §5: a standing hero fights what comes near the spot where it was left (anchor): it steps out at most
    // range + heroLeash from that spot, and walks back once nothing is left there. A tapped target is chased anyway.
    const a = this.anchor, leash = w.range[h] + (c.combat.heroLeash ?? 6);
    const nearAnchor = (e: number) =>
      !this.introGuardWaiting(e) &&
      (!this.farmHome.has(e) || this.tick <= this.previousThroughTick || this.onFarm(h)) &&
      (moving || !a || Math.hypot(w.x[e] - a.x, w.y[e] - a.y) - w.r[e] <= leash);
    let t = this.focus >= 0 && w.alive[this.focus] && w.gen[this.focus] === this.focusGen ? this.focus : -1;
    // Don't auto-chase back into the mark immediately after a dodge. Explicit targets still work.
    const holdAfterDodge = t < 0 && (this.dodgeCooldown > DODGE_COOLDOWN - DODGE_HOLD||this.raidAim&&this.escapeHoldUntil>this.tick);
    const riftWarning=t<0?this.storyRiftMark():null;
    const holdOutsideRift=!!riftWarning&&Math.hypot(w.x[h]-riftWarning.x,w.y[h]-riftWarning.y)>riftWarning.r+w.r[h];
    if (t < 0) {
      if(this.focus>=0&&(c.map.islands||this.terrainRouted)){this.heroMoveTo=null;this.bridgeRoute=[];}
      this.focus = -1;
      const look = (this.holdPosition || moving || holdAfterDodge || holdOutsideRift || this.raidWarningForHero(h)) ? w.range[h] : w.range[h] + c.combat.heroChaseExtra;
      t = w.validTarget(h);
      if (t >= 0 && (w.gap(h, t) > look || !nearAnchor(t))) t = -1;
      if (t < 0) {
        t = this.nearest(h, look, TEAM.enemies, nearAnchor);
        w.setTarget(h, t);
      }
    }
    if (t < 0) { // nothing to fight here: go back to the spot
      if (!this.holdPosition && !moving && a && Math.hypot(w.x[h] - a.x, w.y[h] - a.y) > 0.6) this.moveToward(h, a.x, a.y, runSpeed);
      return;
    }
    const islandFocus=this.focus===t&&!!c.map.islands&&!this.sunkenRouted;
    const terrainFocus=this.focus===t&&this.terrainRouted;
    if (!this.waitingBosses.has(t) && w.gap(h, t) <= w.range[h]) {
      if(islandFocus||terrainFocus){this.heroMoveTo=null;this.bridgeRoute=[];}
      if (w.atkCd[h] <= 0) this.attack(h, t);
    } else if (!moving && !holdAfterDodge && !this.holdPosition) {
      if(islandFocus&&!landCrossing(c.map,w.x[h],w.y[h],w.x[t],w.y[t])){
        if(!this.heroMoveTo){
          this.bridgeRoute=islandRoute(c.map,w.x[h],w.y[h],w.x[t],w.y[t]);
          this.heroMoveTo=this.bridgeRoute.shift()??null;
        }
      }else if(terrainFocus){
        if(this.tick%20===0){
          this.bridgeRoute=terrainPath(c.map,{x:w.x[h],y:w.y[h]},{x:w.x[t],y:w.y[t]},w.r[h],this.sunkenRouted);
          if(this.bridgeRoute.length>1||(this.bridgeRoute.length===1&&Math.hypot(this.bridgeRoute[0].x-w.x[t],this.bridgeRoute[0].y-w.y[t])>.1))this.heroMoveTo=this.bridgeRoute.shift()??null;else{this.bridgeRoute=[];if(!this.expedition)this.heroMoveTo=null;}
        }
        if(!this.heroMoveTo)this.moveToward(h,w.x[t],w.y[t],runSpeed);
      }else this.moveToward(h,w.x[t],w.y[t],runSpeed);
    }
  }

  private enemyUpdate(id: number) {
    if (this.waitingBosses.has(id)||this.introGuardWaiting(id)) return;
    const w = this.w, c = this.c, b = this.bastionId;
    w.atkCd[id] -= this.dt;
    if (w.slowT[id] > 0) w.slowT[id] -= this.dt;
    if (w.stun[id] > 0) {
      const brood=this.ext[id]?.brood;
      if(brood)for(const [key,state] of Object.entries(brood))if(state.until)this.interruptBrood(id,Number(key),state);
      w.stun[id] -= this.dt; return;
    }
    const def = this.enemyDef(id);
    if (def.abilities) { this.enemyAbilities(id, def.abilities); if (!w.alive[id]) return; }
    if(this.ext[id]?.brood&&Object.values(this.ext[id]!.brood!).some(x=>x.until))return;
    if(this.raidBoss(id)&&Object.keys(this.ext[id]?.marks??{}).length)return;
    if(this.storyTitan?.id===id&&this.storyTitan.gen===w.gen[id]&&
      (Object.keys(this.ext[id]?.marks??{}).length||this.storyTitanOpening(id)>0))return;
    if(this.storyRift?.id===id&&this.storyRift.gen===w.gen[id]&&this.storyRiftMark())return;
    let slow = w.slowT[id] > 0 ? w.slow[id] : 0;
    if (slow < (def.slowResist ?? 0)) slow = 0;
    slow *= def.slowMult ?? 1;
    const sp = w.speed[id] * (1 - slow) * (1 + this.auraSpd[id]) * (this.stormT > 0 ? this.chapter.storm!.enemySpeed : 1);
    const buildingsOnly = (w.flags[id] & FLAG.buildingsOnly) !== 0;
    const court=!!c.map.trainingArena, aggro=court?c.map.size*1.5:c.combat.enemyAggroRadius;
    let t = w.validTarget(id);
    if(court&&t===b)t=-1;
    if (t >= 0 && t !== b && w.gap(id, t) > aggro + 3) t = -1; // lost the hero
    if (t >= 0 && w.kind[t] === KIND.hero && this.heroHidden(t)) t = -1; // the hero vanished
    // Heroes come first: an enemy busy with the Bastion or a summon turns on any hero (any player's) within reach;
    // the Bastion is hit only while no hero is near.
    if (!buildingsOnly && (t < 0 || w.kind[t] !== KIND.hero)) {
      const hh = this.nearest(id, aggro, TEAM.defenders, j => w.kind[j] === KIND.hero && !this.heroHidden(j));
      if (hh >= 0) { t = hh; w.setTarget(id, t); }
      else if (t === b) t = -1; // reconsider summons before keeping the wall
    }
    if (this.vulnT[id] > 0) this.vulnT[id] -= this.dt;
    if (this.armorDownT[id] > 0) this.armorDownT[id] -= this.dt;
    if (t < 0) {
      if (!buildingsOnly) t = this.nearest(id, aggro, TEAM.defenders, j => w.kind[j] === KIND.summon);
      if (!court&&t < 0 && w.gap(id, b) <= w.range[id] + 1) t = b;
      w.setTarget(id, t);
    }
    const braced=this.storySiege?.id===id&&this.storySiege.gen===w.gen[id]&&(this.ext[id]?.hard??0)>0;
    if (t >= 0) {
      if (w.gap(id, t) <= w.range[id]) { if (w.atkCd[id] <= 0) this.attack(id, t); }
      else if(!braced)this.moveToward(id, w.x[t], w.y[t], sp);
      return;
    }
    if(braced||court)return;
    const road = this.roads[w.gate[id]], p = road?.[w.wp[id]];
    if (p) { if (this.moveToward(id, p[0], p[1], sp) < 1) w.wp[id]++; }
    else if(!this.c.map.islands) this.moveToward(id, w.x[b], w.y[b], sp);
  }

  /** A stealthed hero (of whichever player) cannot be picked as a target. */
  private heroHidden(j: number) {
    if (j === this.heroId) return this.stealthT > 0;
    const o = this.slots[this.owner[j]] as { stealthT?: number } | undefined;
    return (o?.stealthT ?? 0) > 0;
  }
  private bastionUpdate(id: number) {
    const w = this.w, h = this.heroId;
    let aura = w.alive[h] && w.dist(h, id) - w.r[id] <= 8 ? this.stats.bastionArmorAura : 0;
    // Only negotiated classic 50-wave rule 37 shares the strongest living nearby aura.
    if(this.classicCoopAura37){this.saveSlot(this.cur);for(const slot of this.slots){
      const hero=slot.heroId as number;
      if(w.alive[hero]&&w.dist(hero,id)-w.r[id]<=8) aura=Math.max(aura,(slot.stats as typeof this.stats).bastionArmorAura);
    }}
    w.armor[id] = this.c.bastion.armor + this.bastionLevels.armor * this.c.bastion.upgrades.armor + aura;
    w.atkCd[id] -= this.stormT > 0 ? this.dt / this.chapter.storm!.bastionSlow : this.dt; // sand in the eyes of the archers
    if (w.atkCd[id] > 0) return;
    const t = this.nearest(id, w.range[id], TEAM.enemies);
    if (t >= 0) this.attack(id, t);
  }

  private separate() {
    const w = this.w, half = this.c.map.size / 2;
    for (let i = 0; i < w.n; i++) {
      if (!w.alive[i] || w.speed[i] === 0 || this.waitingBosses.has(i)) continue;
      this.grid.query(w.x[i], w.y[i], 3, j => {
        if (j <= i || !w.alive[j] || this.waitingBosses.has(j)) return;
        const dx = w.x[j] - w.x[i], dy = w.y[j] - w.y[i], rr = w.r[i] + w.r[j], d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 1e-8) return;
        const d = Math.sqrt(d2), push = (rr - d) / d;
        if (w.speed[j] === 0) { w.x[i] -= dx * push; w.y[i] -= dy * push; return; } // buildings do not move
        w.x[i] -= dx * push / 2; w.y[i] -= dy * push / 2; w.x[j] += dx * push / 2; w.y[j] += dy * push / 2;
      });
      this.unblock(i);
      w.x[i] = Math.max(-half, Math.min(half, w.x[i])); w.y[i] = Math.max(-half, Math.min(half, w.y[i]));
    }
  }

  private updateProjectiles() {
    const w = this.w, keep: Projectile[] = [];
    for (const p of this.projectiles) {
      const t = p.target;
      if (!w.alive[t] || w.gen[t] !== p.gen) continue;
      const dx = w.x[t] - p.x, dy = w.y[t] - p.y, d = Math.hypot(dx, dy), s = p.speed * this.dt;
      if (d > s + w.r[t]) { p.x += dx / d * s; p.y += dy / d * s; keep.push(p); continue; }
      if (this.slots.length > 1) this.view(w.team[p.source] === TEAM.defenders && w.kind[p.source] !== KIND.bastion ? this.owner[p.source] : this.nearestPlayer(t)); // credit the shooter's player
      const tx = w.x[t], ty = w.y[t];
      this.damage(t, p.dmg, p.source, p.crit);
      if (p.bash) this.microBash(t);
      if (w.alive[p.source]) this.onHitElement(p.source, t, p.dmg);
      if (p.splash && p.splashR) { const sp = p.splash; this.forEnemiesIn(tx, ty, p.splashR, j => { if (j !== t) this.damage(j, p.dmg * sp, p.source); }); this.events.push({ t: 'splash', x: tx, y: ty, r: p.splashR }); }
      if (p.bounces > 0) { // archer «Рикошет»: bounce to the nearest enemy not hit yet, within 6 m
        let best = -1, bd = 6;
        this.grid.query(tx, ty, 6, j => {
          if (!w.alive[j] || w.team[j] !== TEAM.enemies || p.hit.includes(j)) return;
          const dd = Math.hypot(w.x[j] - tx, w.y[j] - ty);
          if (dd < bd) { bd = dd; best = j; }
        });
        if (best >= 0) keep.push({ ...p, x: tx, y: ty, target: best, gen: w.gen[best], dmg: p.dmg * p.share, crit: false, bounces: p.bounces - 1, hit: [...p.hit, best], splash: 0, splashR: 0, bash: false });
      }
    }
    this.projectiles = keep;
  }

  // ---------- abilities (spec 04 §4: abilities are data + an effect library) ----------
  ability(key: SkillKey): Ability | undefined { return this.hero.def.abilities.find(a => a.key === key); }
  manaCost(key: SkillKey): number { const a = this.ability(key), l = this.hero.skills[key] ?? 0; return a?.mana && l ? a.mana[l - 1] : 0; }
  /** Cooldown of the next cast, with the current gear and talent bonuses. */
  skillCooldown(key: SkillKey): number { const a=this.ability(key),level=this.hero.skills[key]??0;return a?.cooldown && level ? a.cooldown[level-1] * (1-this.stats.cdr) * Math.max(0.2,1+talentAbilityMods(this.hero,key).cooldown) : 0; }
  /** Temporary control effects shared by all active skills, in cast priority order. */
  skillDisabledReason(): 'dead'|'stun'|'dash'|null { const w=this.w,h=this.heroId;return !w.alive[h]?'dead':w.stun[h]>0?'stun':this.dash?'dash':null; }
  canCast(key: SkillKey): boolean {
    const a = this.ability(key), l = this.hero.skills[key] ?? 0;
    return !!a?.effects && l > 0 && this.cds[key] <= 0 && this.mana >= this.manaCost(key) && this.w.alive[this.heroId] === 1 && this.w.stun[this.heroId] <= 0 && !this.dash;
  }
  private passive(field: 'stunChance') { const a = this.hero.def.abilities.find(x => x[field]); const level = a ? this.hero.skills[a.key] ?? 0 : 0; return a && level ? { a, level } : null; }
  private lv(v: LevelValue | undefined, ctx: Ctx): number {
    if (v === undefined) return 0;
    if (v === 'damage') return ctx.a.damage![ctx.level - 1];
    return Array.isArray(v) ? v[ctx.level - 1] : v;
  }
  /** Micro-bash: a very short stun that halts the target's step and swing. */
  private microBash(t: number) {
    const w = this.w; if (!w.alive[t]) return;
    this.applyStun(t, this.c.stats.microBash?.stun ?? 0.15);
    this.events.push({ t: 'bash', target: t, x: w.x[t], y: w.y[t] });
  }
  applyStun(id: number, d: number) { const w = this.w; w.stun[id] = Math.max(w.stun[id], w.flags[id] & FLAG.boss ? d * this.c.combat.bossStunMult : d); }
  private applySlow(id: number, amount: number, d: number) { const w = this.w; if (amount >= w.slow[id] || w.slowT[id] <= 0) { w.slow[id] = amount; w.slowT[id] = Math.max(w.slowT[id], d); } }
  private forEnemiesIn(x: number, y: number, r: number, fn: (id: number) => void) {
    const w = this.w;
    this.grid.query(x, y, r + 3, j => { if (w.alive[j] && !this.waitingBosses.has(j) && w.team[j] === TEAM.enemies && Math.hypot(w.x[j] - x, w.y[j] - y) <= r + w.r[j]) fn(j); });
  }
  private bestCluster(range: number): { x: number; y: number } | null {
    const w = this.w, h = this.heroId; let best = -1, bs = 0;
    this.grid.query(w.x[h], w.y[h], range + 3, i => {
      if (!w.alive[i] || w.team[i] !== TEAM.enemies || w.dist(h, i) > range || this.raidAim&&this.waitingBosses.has(i)) return;
      let s = w.flags[i] & FLAG.boss ? 4 : 1;
      this.grid.query(w.x[i], w.y[i], 4, j => { if (j !== i && w.alive[j] && w.team[j] === TEAM.enemies && w.dist(i, j) <= 4 && (!this.raidAim||!this.waitingBosses.has(j))) s++; });
      if (s > bs) { bs = s; best = i; }
    });
    return best >= 0 ? { x: w.x[best], y: w.y[best] } : null;
  }
  cast(key: SkillKey, ax?: number, ay?: number): boolean {
    const a = this.ability(key), level = this.hero.skills[key] ?? 0, w = this.w, h = this.heroId;
    const fail = (reason: 'notLearned' | 'passive' | 'cooldown' | 'mana' | 'disabled') => { this.skillReport.failed(this.cur,key,reason);this.events.push({ t: 'castFailed', key, reason,...(reason==='disabled'?{blockedBy:this.skillDisabledReason()??undefined}:{}) }); return false; };
    if (a && !a.effects) return fail('passive');
    if (!a?.effects || !level) return fail('notLearned');
    if (!w.alive[h] || w.stun[h] > 0 || this.dash) return fail('disabled');
    if (this.cds[key] > 0) return fail('cooldown');
    if (this.mana < this.manaCost(key)) return fail('mana');
    const hx = w.x[h], hy = w.y[h];
    let x = hx, y = hy, dx = this.facing.x, dy = this.facing.y,quickTarget:number|undefined;
    const quick=ax===undefined||ay===undefined,escapeSkill=this.raidAim&&quick&&a.botUse==='escape'&&a.effects.some(e=>e.type==='blink'||e.type==='dash');
    const escapeThreat=escapeSkill?this.nearest(h,a.target==='away'?8:12,TEAM.enemies):-1;
    const escape=escapeSkill&&(a.target==='away'||escapeThreat>=0);
    const aimAt = (tx: number, ty: number) => { const l = Math.hypot(tx - hx, ty - hy); if (l > 1e-3) { dx = (tx - hx) / l; dy = (ty - hy) / l; } };
    if (a.target === 'direction') {
      if (ax !== undefined && ay !== undefined) aimAt(ax, ay);
      else if(escape){const t=escapeThreat;if(t>=0)aimAt(2*hx-w.x[t],2*hy-w.y[t]);}
      else { const t=this.raidAim?this.selectedSkillTarget(12):this.nearest(h,12,TEAM.enemies);if(t>=0){aimAt(w.x[t],w.y[t]);if(this.raidAim&&t===this.focusedEnemy())quickTarget=t;} }
    } else if (a.target === 'away') {
      const t = this.nearest(h, 8, TEAM.enemies);
      if (t >= 0) aimAt(2 * hx - w.x[t], 2 * hy - w.y[t]); else { dx = -dx; dy = -dy; }
    } else if (a.id === 'lera_drake' && Number.isFinite(ax) && Number.isFinite(ay)) {
      // Only explicit aimed casts change position; existing replays and quick casts stay unchanged.
      const tx = ax! - hx, ty = ay! - hy;
      const k = Math.min(1, DRAGON_DEPLOY_RANGE / (Math.hypot(tx, ty) || 1));
      const half = this.c.map.size / 2 - 2;
      x = Math.max(-half, Math.min(half, hx + tx * k));
      y = Math.max(-half, Math.min(half, hy + ty * k));
    } else if (a.target === 'cluster') {
      const range = a.range ?? 12;
      const target=this.raidAim?this.focusedEnemy():-1;
      const selected=target>=0&&!this.waitingBosses.has(target)&&w.dist(h,target)<=range?{x:w.x[target],y:w.y[target]}:null;
      const p = ax !== undefined && ay !== undefined ? { x: ax, y: ay } : selected??this.bestCluster(range)??{ x: hx + dx * 4, y: hy + dy * 4 };
      const l = Math.hypot(p.x - hx, p.y - hy), k = l > range ? range / l : 1;
      x = hx + (p.x - hx) * k; y = hy + (p.y - hy) * k;
    }
    if(escape){this.focus=-1;this.focusGen=0;this.heroMoveTo=null;this.bridgeRoute=[];this.anchor=null;w.setTarget(h,-1);this.escapeHoldUntil=this.tick+Math.ceil(1.1/this.dt);}
    this.skillReport.cast(this.cur,key,this.manaCost(key));
    this.mana -= this.manaCost(key);
    this.cds[key] = this.skillCooldown(key);
    this.facing = { x: dx, y: dy };
    this.events.push({ t: 'cast', key, x, y });if(this.wave>this.chapter.waveOffset)this.feats[this.cur].casts[key]++;
    this.runEffects(a.effects, { a, level, x, y, dx, dy,...(quickTarget!==undefined?{quickTarget}:{}) });
    return true;
  }
  private runEffects(effects: EffectDef[], ctx: Ctx) {
    // Spell power × talent bonus for this ability (applies to every damage effect, whatever its amount source).
    const w = this.w, h = this.heroId, sp = this.stats.spellPower * (1 + talentAbilityMods(this.hero, ctx.a.key).damage);
    for (const e of effects) {
      const self = ctx.a.target === 'self';
      const cx = self ? w.x[h] : ctx.x, cy = self ? w.y[h] : ctx.y;
      switch (e.type) {
        case 'damage_area': { const d = this.lv(e.amount, ctx) * sp; this.forEnemiesIn(cx, cy, e.radius!, j => this.damage(j, d, h, false, true)); break; }
        case 'stun_area': { const d = this.lv(e.duration, ctx); this.forEnemiesIn(cx, cy, e.radius!, j => this.applyStun(j, d)); break; }
        case 'slow_area': { if(this.raidAim&&ctx.a.id==='vera_wake'&&this.dash){this.queueLanding([e],ctx,0);break;}const a = this.lv(e.amount, ctx), d = this.lv(e.duration, ctx); this.forEnemiesIn(cx, cy, e.radius!, j => this.applySlow(j, a, d)); break; }
        case 'hook': { // chain hook: the first enemy along the line is hit, dragged up to the hero and stunned
          const len = this.lv(e.distance, ctx), wd = e.width ?? 0.8, hx = w.x[h], hy = w.y[h];
          let best = -1, bt = Infinity;
          for (let i = 0; i < w.n; i++) {
            if (!w.alive[i] || w.team[i] !== TEAM.enemies || w.kind[i] === KIND.bastion) continue;
            const rx = w.x[i] - hx, ry = w.y[i] - hy, along = rx * ctx.dx + ry * ctx.dy;
            if (along <= 0 || along > len + w.r[i]) continue;
            if (Math.abs(rx * ctx.dy - ry * ctx.dx) > wd + w.r[i] || along >= bt) continue;
            bt = along; best = i;
          }
          const ex = best >= 0 ? w.x[best] : hx + ctx.dx * len, ey = best >= 0 ? w.y[best] : hy + ctx.dy * len;
          this.events.push({ t: 'hook', x0: hx, y0: hy, x1: ex, y1: ey, target: best });
          if (best < 0) break;
          this.damage(best, this.lv(e.amount, ctx) * sp, h, false, true);
          if (!w.alive[best]) break;
          if (!(w.flags[best] & FLAG.boss)) { const k = w.r[h] + w.r[best] + 0.2; w.x[best] = hx + ctx.dx * k; w.y[best] = hy + ctx.dy * k; }
          this.applyStun(best, this.lv(e.duration, ctx) || 0.6);
          if (w.team[best] === TEAM.enemies) w.setTarget(h, best);
          break;
        }
        case 'dash': {
          let distance=this.lv(e.distance,ctx);
          if(this.raidAim&&ctx.quickTarget!==undefined&&w.alive[ctx.quickTarget]&&!this.waitingBosses.has(ctx.quickTarget)){
            // Tap attacks close the gap, while a dragged/manual cast keeps its
            // full travel range and can deliberately pass behind the enemy.
            distance=Math.min(distance,Math.max(.6,w.gap(h,ctx.quickTarget)+.25));
          }
          this.anchor=null;this.dash={dx:ctx.dx,dy:ctx.dy,left:distance,dmg:this.lv(e.amount,ctx)*sp,width:e.width??1,hit:new Set()};this.heroMoveTo=null;
          if(this.raidAim)this.bridgeRoute=[];
          break;
        }
        case 'blink': { this.anchor = null; // the new spot becomes the hero's post
          const half = this.c.map.size / 2 - 1, d = this.lv(e.distance, ctx);
          w.x[h] = Math.max(-half, Math.min(half, w.x[h] + ctx.dx * d)); w.y[h] = Math.max(-half, Math.min(half, w.y[h] + ctx.dy * d));
          this.heroMoveTo = null; break;
        }
        case 'projectiles': {
          const n = this.lv(e.count, ctx), spread = (e.spread ?? 0) * Math.PI / 180, base = Math.atan2(ctx.dy, ctx.dx), d = this.lv(e.amount, ctx) * sp;
          for (let i = 0; i < n; i++) {
            const ang = n > 1 ? base - spread / 2 + spread * i / (n - 1) : base;
            this.missiles.push({ x: w.x[h], y: w.y[h], vx: Math.cos(ang) * e.speed!, vy: Math.sin(ang) * e.speed!, left: e.range!, dmg: d, hitR: e.hitRadius ?? 0.5, pierce: !!e.pierce, explodeR: e.explodeRadius ?? 0, hit: new Set(), slow: e.slow ? this.lv(e.slow, ctx) : 0, slowT: e.slowDuration ?? 0 });
          }
          break;
        }
        case 'zone': {
          const at = e.atCaster || e.followCaster || self, amount = this.lv(e.amount, ctx) * sp, tick = e.tick ?? 0.5;
          // A whole number of pulses (duration / tick), so float drift never adds an extra one.
          this.zones.push({ x: at ? w.x[h] : ctx.x, y: at ? w.y[h] : ctx.y, r: e.radius!, pulses: Math.max(1, Math.round(this.lv(e.duration, ctx) / tick)), tick, next: 0,
            dmg: e.perSecond ? amount * tick : amount, slow: this.lv(e.slow, ctx), slowT: e.slowDuration ?? tick, follow: !!e.followCaster, heal: this.lv(e.heal, ctx) * tick, healAllies:e.healAllies });
          break;
        }
        case 'heal_self': this.healHero(this.lv(e.amount, ctx)); break;
        case 'empower_attack': this.empowerMult = this.lv(e.amount, ctx); this.empowerT = this.lv(e.duration, ctx); break;
        case 'stealth': this.stealthT = this.lv(e.duration, ctx); for (let j = 0; j < w.n; j++) if (w.alive[j] && w.kind[j] === KIND.enemy && w.target[j] === h) w.setTarget(j, -1); break;
        case 'shield': this.shield = this.lv(e.amount, ctx) * sp; this.shieldT = this.lv(e.duration, ctx); if(this.partyBond&&partyBarrierAbility(ctx.a))this.sharePartyBarrier(this.shield,this.shieldT); break;
        case 'invulnerable': this.invulnT = this.lv(e.duration, ctx); this.invulnBastion = !!e.bastion; break;
        case 'mark': {
          const t = this.selectedSkillTarget(e.range ?? 8);
          if (t >= 0) { this.vuln[t] = this.lv(e.amount, ctx); this.vulnT[t] = this.lv(e.duration, ctx); }
          break;
        }
        case 'curse': { const a = this.lv(e.armor, ctx), d = this.lv(e.duration, ctx); this.forEnemiesIn(cx, cy, e.radius!, j => { this.armorDown[j] = a; this.armorDownT[j] = d; }); break; }
        case 'summon': {
          const n = this.lv(e.count, ctx), life = this.lv(e.duration, ctx);
          for (let i = 0; i < n; i++) {
            const id = w.spawn(), ang = (i / n) * Math.PI * 2;
            const unit = e.unit ?? 'skeleton', clone = unit === 'clone';
            w.kind[id] = KIND.summon; w.team[id] = TEAM.defenders; w.type[id] = SUMMON_TYPES.indexOf(unit); this.owner[id] = this.cur;
            const atPoint = e.atPoint || (unit === 'drake' && ctx.a.id === 'lera_drake');
            const sx = atPoint ? ctx.x : w.x[h], sy = atPoint ? ctx.y : w.y[h];
            w.x[id] = sx + Math.cos(ang) * 1.5; w.y[id] = sy + Math.sin(ang) * 1.5;
            w.r[id] = clone ? w.r[h] : e.radius ?? 0.55; w.speed[id] = clone ? w.speed[h] : e.speed ?? 4.5;
            w.range[id] = clone ? w.range[h] : e.range ?? 1.5; w.atkInt[id] = clone ? w.atkInt[h] : e.tick ?? 1.1;
            w.projSpeed[id] = clone ? w.projSpeed[h] : (e.range ?? 1.5) > 3 ? 20 : 0;
            w.maxHp[id] = w.hp[id] = clone ? w.maxHp[h] * (e.hpShare ?? 0.5) : this.lv(e.hp, ctx) * sp;
            w.dmg[id] = clone ? w.dmg[h] * this.lv(e.dmgShare, ctx) : this.lv(e.dmg, ctx) * sp;
            w.armor[id] = clone ? w.armor[h] : this.lv(e.armor, ctx) || 2;
            this.summonLife[id] = life; this.clearElem(id); this.elemOf[id] = clone ? this.elemOf[h] : e.element ? ELEMENTS.indexOf(e.element) : 0;
          }
          break;
        }
        case 'buff': {
          const b = this.raidRoles?emptySkillBuff():this.buff, d = this.lv(e.duration, ctx);
          b.t = Math.max(b.t, d); b.attackSpeed = this.lv(e.attackSpeed, ctx); b.damage = this.lv(e.damageMult, ctx);
          b.move = this.lv(e.move, ctx); b.armor = this.lv(e.armor, ctx); b.lifesteal = this.lv(e.lifesteal, ctx);
          b.splash = this.lv(e.splash, ctx); b.splashR = e.splashRadius ?? 0;
          if(this.raidRoles){this.skillBuffs[ctx.a.key]=b;this.mergeSkillBuffs();}
          break;
        }
        case 'chain': { // lightning that jumps from enemy to enemy, losing 12% per jump
          let t = this.selectedSkillTarget(e.range ?? 10), d = this.lv(e.amount, ctx) * sp;
          const hitSet = new Set<number>(), n = this.lv(e.count, ctx);
          for (let k = 0; k < n && t >= 0; k++) {
            hitSet.add(t); const tx = w.x[t], ty = w.y[t];
            this.events.push({ t: 'chain', from: k === 0 ? h : -1, x: tx, y: ty });
            this.damage(t, d, h, false, true); d *= 0.88;
            let best = -1, bd = e.radius ?? 6;
            this.forEnemiesIn(tx, ty, e.radius ?? 6, j => { if (hitSet.has(j)) return; const dd = Math.hypot(w.x[j] - tx, w.y[j] - ty); if (dd < bd) { bd = dd; best = j; } });
            t = best;
          }
          break;
        }
        case 'heal_bastion': { const b = this.bastionId,before=w.hp[b]; w.hp[b] = Math.min(w.maxHp[b], w.hp[b] + this.lv(e.amount, ctx)); this.partyCredit(this.cur,(w.hp[b]-before)*2.5);if(this.wave>this.chapter.waveOffset)this.feats[this.cur].wallHeal+=Math.max(0,w.hp[b]-before); break; }
        case 'delayed': if(this.raidAim&&ctx.a.id==='berserk_leap'&&this.dash)this.queueLanding(e.effects!,ctx,e.delay!);
          else this.delayed.push({ t:e.delay!,effects:e.effects!,ctx:{...ctx,a:{...ctx.a,target:'cluster'}}});break;
      }
    }
  }
  private queueLanding(effects:EffectDef[],ctx:Ctx,t:number){
    const dash=this.dash!,w=this.w,h=this.heroId,half=this.c.map.size/2-1;
    this.delayed.push({t,effects,landing:true,landed:false,ctx:{...ctx,a:{...ctx.a,target:'cluster'},
      x:Math.max(-half,Math.min(half,w.x[h]+dash.dx*dash.left)),y:Math.max(-half,Math.min(half,w.y[h]+dash.dy*dash.left))}});
  }
  private mergeSkillBuffs(){
    const result=emptySkillBuff();
    for(const b of Object.values(this.skillBuffs))if(b.t>0)for(const key of Object.keys(result) as (keyof SkillBuff)[])result[key]=Math.max(result[key],b[key]);
    this.buff=result;
  }
  activeSkillBuffs():{key:SkillKey;seconds:number}[]{return this.raidRoles?(Object.keys(this.skillBuffs) as SkillKey[]).map(key=>({key,seconds:this.skillBuffs[key]!.t})):[];}
  /** Pure query for player UI: skills made solely of targeted marks/lightning
   * have no effect at all without an eligible initial enemy. Do not alter
   * historical command processing, casts, or bot simulations. */
  skillTargetRequirement(key:SkillKey):{range:number;target:number}|null{
    const effects=this.ability(key)?.effects;
    if(!effects?.length||effects.some(e=>e.type!=='mark'&&e.type!=='chain'))return null;
    const range=Math.max(...effects.map(e=>e.range??(e.type==='mark'?8:10)));
    return {range,target:this.selectedSkillTarget(range)};
  }
  private selectedSkillTarget(range:number){
    const h=this.heroId,t=this.focusedEnemy();
    return this.raidRoles&&t>=0&&!this.waitingBosses.has(t)&&this.w.gap(h,t)<=range?t:this.nearest(h,range,TEAM.enemies);
  }
  private healHero(v: number) { const w = this.w, h = this.heroId,before=w.hp[h]; w.hp[h] = Math.min(w.maxHp[h], w.hp[h] + v);if(this.wave>this.chapter.waveOffset&&!this.onFarm())this.feats[this.cur].sustain+=Math.max(0,w.hp[h]-before); }
  /** Dodge is deliberate displacement, not damage or immunity. */
  private startDodge() {
    if (!this.canDodge()) return;
    const h=this.heroId, w=this.w, m=this.heroMove;
    const goal=this.heroMoveTo;
    let dx=m.dx,dy=m.dy;
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.hypot(dx,dy)<.05) {
      dx=goal?goal.x-w.x[h]:this.facing.x; dy=goal?goal.y-w.y[h]:this.facing.y;
    }
    const n=Math.hypot(dx,dy);
    if(!Number.isFinite(n)||n<.05)return;
    if(this.returnAt)this.cancelReturn();
    this.heroMoveTo=null;this.anchor=null;this.focus=-1;
    this.facing={x:dx/n,y:dy/n};
    this.dash={dx:dx/n,dy:dy/n,left:DODGE_DISTANCE,dmg:0,width:0,hit:new Set(),avoid:true};
    this.dodgeAt=this.tick+Math.ceil(DODGE_COOLDOWN/this.dt);
    this.events.push({t:'dodged',x:w.x[h],y:w.y[h]});
  }
  private dodgeBlocked(x:number,y:number,h:number) {
    const w=this.w, r=w.r[h], half=this.c.map.size/2-1;
    if(Math.abs(x)>half || Math.abs(y)>half)return true;
    // Query all cells touched by the hero, including the neighboring side of a wall.
    for(let cx=Math.floor((x-r)/8);cx<=Math.floor((x+r)/8);cx++)
      for(let cy=Math.floor((y-r)/8);cy<=Math.floor((y+r)/8);cy++)
        for(const o of this.obs.get(cx*1000+cy)??[]){
          const d=(x-o.x)**2+(y-o.y)**2;
          if(d<(o.r+r)**2 && d<(w.x[h]-o.x)**2+(w.y[h]-o.y)**2)return true;
        }
    return false;
  }
  private dashStep() {
    const w = this.w, h = this.heroId, d = this.dash!, half = this.c.map.size / 2 - 1;
    const s = Math.min(d.left, (d.avoid ? DODGE_SPEED : DASH_SPEED) * this.dt);
    if (d.avoid) {
      // Small substeps keep the roll from tunneling across thin scenery.
      const n=Math.ceil(s/.35), dx=d.dx*s/n, dy=d.dy*s/n;
      for(let i=0;i<n;i++){
        const x=w.x[h]+dx,y=w.y[h]+dy;
        if(this.dodgeBlocked(x,y,h)){this.dash=null;return;}
        w.x[h]=x;w.y[h]=y;
      }
      d.left-=s;if(d.left<=1e-6)this.dash=null;return;
    }
    w.x[h] = Math.max(-half, Math.min(half, w.x[h] + d.dx * s)); w.y[h] = Math.max(-half, Math.min(half, w.y[h] + d.dy * s));
    d.left -= s;
    if (d.dmg > 0) this.forEnemiesIn(w.x[h], w.y[h], d.width, j => { if (!d.hit.has(j)) { d.hit.add(j); this.damage(j, d.dmg, h, false, true); } });
    if (d.left <= 1e-6){
      this.dash=null;
      if(this.raidAim)for(const pending of this.delayed)if(pending.landing&&!pending.landed){pending.ctx.x=w.x[h];pending.ctx.y=w.y[h];pending.landed=true;}
    }
  }
  private updateSkills() {
    const w = this.w, h = this.heroId;
    const keepM: Missile[] = [];
    for (const m of this.missiles) {
      const sx = m.vx * this.dt, sy = m.vy * this.dt; m.x += sx; m.y += sy; m.left -= Math.hypot(sx, sy);
      let done = m.left <= 0, hitAny = false;
      this.forEnemiesIn(m.x, m.y, m.hitR, j => {
        if (done || m.hit.has(j)) return;
        m.hit.add(j); hitAny = true;
        if (!m.explodeR) { this.damage(j, m.dmg, h, false, true); if (m.slow && w.alive[j]) this.applySlow(j, m.slow, m.slowT!); if (!m.pierce) done = true; }
      });
      if (m.explodeR && (hitAny || done)) { const d = m.dmg; this.forEnemiesIn(m.x, m.y, m.explodeR, j => this.damage(j, d, h, false, true)); done = true; }
      if (!done) keepM.push(m);
    }
    this.missiles = keepM;
    for (const z of this.zones) {
      if (z.follow) { z.x = w.x[h]; z.y = w.y[h]; }
      z.next -= this.dt;
      if (z.next <= 0 && z.pulses > 0) {
        z.next += z.tick; z.pulses--;
        this.forEnemiesIn(z.x, z.y, z.r, j => { if (z.dmg) this.damage(j, z.dmg, h, false, true); if (z.slow) this.applySlow(j, z.slow, z.slowT); });
        if (z.heal && w.alive[h] && Math.hypot(w.x[h] - z.x, w.y[h] - z.y) <= z.r) this.healHero(z.heal);
        if(z.healAllies && z.heal>0 && this.playerCount>1){
          for(const ally of this.heroIds()){
            if(ally===h || !w.alive[ally] || Math.hypot(w.x[ally]-z.x,w.y[ally]-z.y)>z.r)continue;
            const before=w.hp[ally];w.hp[ally]=Math.min(w.maxHp[ally],w.hp[ally]+z.heal*.6);
            this.partyCredit(this.cur,(w.hp[ally]-before)*2.5);this.feats[this.cur].sustain+=Math.max(0,w.hp[ally]-before);
          }
        }
      }
    }
    this.zones = this.zones.filter(z => z.pulses > 0);
    for (const d of this.delayed) d.t -= this.dt;
    const ready=(d:Delayed)=>d.t<=0&&(!d.landing||d.landed);
    const due=this.delayed.filter(ready);this.delayed=this.delayed.filter(d=>!ready(d));
    for(const d of due)if(!d.landing||w.alive[h])this.runEffects(d.effects,d.ctx);
  }

  // ---------- enemy abilities (spec 02 §2–3) ----------
  private enemyDef(id: number) { return this.c.enemies[this.enemyTypes[this.w.type[id]]]; }
  private abilityWaveScale() { let m = 1; for (const s of this.c.combat.enemyAbilityScale) if (this.wave >= s.fromWave) m = s.mult; return m; }
  private abilityScale() { return this.abilityWaveScale() * (this.storyEnemyAbilityScale ?? this.chapter.dmgMult ?? 1) * this.adapt; }
  // Healing already scales with the target's actual maximum HP. Reapplying the
  // chapter damage multiplier turned 8% into up to 1040% at the late-game gates.
  campaignHealingThroughTick=-1;
  private healCredits=new Map<number,{gen:number;tick:number;credit:number}>();
  get campaignHealingBalanced(){
    return !this.expedition&&this.lastWave-this.chapter.waveOffset>=10&&this.chapter.id>=2&&this.storyEnemyAbilityScale===undefined&&this.tick>this.campaignHealingThroughTick;
  }
  /** Regen aura is a real behavior, not an inferred enemy class. */
  enemyRegenAura(id:number){const e=this.ext[id];return this.raidSupport&&!!this.w.alive[id]&&this.w.kind[id]===KIND.enemy&&!!e&&e.aura>=0&&!!(this.c.combat.eliteAuras[e.aura] as {regen?:number}).regen;}
  private supportSourceRadius(id:number){
    const w=this.w;if(!w.alive[id]||w.kind[id]!==KIND.enemy||(w.flags[id]&FLAG.neutral)||this.waitingBosses.has(id))return 0;
    const aura=this.enemyRegenAura(id)?this.c.combat.eliteAuraRadius:0;
    const heals=(this.enemyDef(id).abilities??[]).filter(a=>a.type==='heal_allies').map(a=>a.radius);
    return Math.max(aura,...heals,0);
  }
  /** Actual support enemies in range, sorted by travel cost, with the shared
   * reserve visible. Dead or recycled IDs can never be selected by the UI. */
  raidHealingStatus(boss:number){
    if(!this.raidSupport||!this.raidBoss(boss)||this.waitingBosses.has(boss))return null;
    const w=this.w,e=this.ext[boss];if(!e)return null;
    const cap=w.maxHp[boss]*RAID_HEAL_RESERVE,remaining=Math.max(0,cap-(e.raidHealUsed??0));
    const sources:{id:number;gen:number;aura:boolean;distance:number}[]=[];
    for(let id=0;id<w.n;id++)if(id!==boss){const r=this.supportSourceRadius(id);if(r>0&&w.dist(boss,id)<=r)sources.push({id,gen:w.gen[id],aura:this.enemyRegenAura(id),distance:Math.max(0,w.gap(this.heroId,id))});}
    sources.sort((a,b)=>a.distance-b.distance||a.id-b.id);
    return {sources,remaining,cap,regenPerSecond:sources.some(s=>s.aura)&&remaining>0?w.maxHp[boss]*RAID_HEAL_AURA_RATE:0};
  }
  private healRaidBoss(id:number,amount:number,aura:boolean){
    const w=this.w,e=this.ext[id];if(!e||!this.raidBoss(id)||this.waitingBosses.has(id))return false;
    const max=w.maxHp[id],missing=max-w.hp[id],reserve=Math.max(0,max*RAID_HEAL_RESERVE-(e.raidHealUsed??0));
    if(missing<=0||reserve<=0)return false;
    if(e.raidAuraTick!==this.tick){e.raidAuraTick=this.tick;e.raidAuraUsed=0;}
    const cap=aura?Math.max(0,max*RAID_HEAL_AURA_RATE*this.dt-(e.raidAuraUsed??0)):max*RAID_HEAL_PULSE;
    const applied=Math.min(missing,reserve,cap,Math.max(0,amount));
    if(applied<=1e-6)return false;
    const before=w.hp[id];w.hp[id]=Math.min(max,before+applied);
    const actual=w.hp[id]-before;
    e.raidHealUsed=(e.raidHealUsed??0)+actual;if(aura)e.raidAuraUsed=(e.raidAuraUsed??0)+actual;
    return actual>0;
  }
  private healEnemy(id:number,share:number,legacyScale:number):boolean{
    const w=this.w,missing=w.maxHp[id]-w.hp[id];
    if(missing<=0)return false;
    if(this.raidSupport&&this.raidBoss(id))return this.healRaidBoss(id,w.maxHp[id]*share*legacyScale,false);
    if(!this.campaignHealingBalanced){w.hp[id]=Math.min(w.maxHp[id],w.hp[id]+w.maxHp[id]*share*legacyScale);return true;}
    // Separate healers remain useful, but their total percentage cannot grow without limit.
    const cap=this.difficultyId==='easy'?.20:this.difficultyId==='hard'?.28:this.difficultyId==='hell'||this.difficultyId==='nightmare'?.32:.24;
    const old=this.healCredits.get(id);
    const credit=old?.gen===w.gen[id]?Math.min(cap,old.credit+Math.max(0,this.tick-old.tick)*this.dt*cap/4):cap;
    const fraction=Math.min(credit,missing/w.maxHp[id],.20,share*this.abilityWaveScale()*this.adapt);
    this.healCredits.set(id,{gen:w.gen[id],tick:this.tick,credit:Math.max(0,credit-fraction)});
    if(fraction<=1e-7)return false;
    w.hp[id]=Math.min(w.maxHp[id],w.hp[id]+w.maxHp[id]*fraction);return true;
  }
  private eliteAuras() {
    const w = this.w, c = this.c.combat;
    this.auraSpd.fill(0, 0, w.n); this.auraArm.fill(0, 0, w.n);
    for (let i = 0; i < w.n; i++) {
      const e = this.ext[i];
      if (!w.alive[i] || w.kind[i] !== KIND.enemy || !e || e.aura < 0) continue;
      const a = c.eliteAuras[e.aura] as { speed?: number; armor?: number; regen?: number };
      this.grid.query(w.x[i], w.y[i], c.eliteAuraRadius + 3, j => {
        if (!w.alive[j] || w.kind[j] !== KIND.enemy || w.dist(i, j) > c.eliteAuraRadius) return;
        if (a.speed) this.auraSpd[j] = Math.max(this.auraSpd[j], a.speed);
        if (a.armor) this.auraArm[j] = Math.max(this.auraArm[j], a.armor);
        if(a.regen){if(this.raidSupport&&this.raidBoss(j))this.healRaidBoss(j,w.maxHp[j]*a.regen*this.dt,true);
          else w.hp[j]=Math.min(w.maxHp[j],w.hp[j]+w.maxHp[j]*a.regen*this.dt);}

      });
    }
  }
  private defendersIn(x: number, y: number, r: number, fn: (id: number) => void) {
    const w = this.w;
    this.grid.query(x, y, r + 6, j => { if (w.alive[j] && w.team[j] === TEAM.defenders && Math.hypot(w.x[j] - x, w.y[j] - y) - w.r[j] <= r) fn(j); });
  }
  private explode(id: number, a: Extract<EnemyAbility, { type: 'explode' }>, killed: boolean) {
    const w = this.w, dmg = a.damage * E.dmgMult(Math.max(1, this.wave), this.c.economy) * this.abilityScale();
    this.events.push({ t: 'enemyAbility', id, ability: 'explode', x: w.x[id], y: w.y[id], r: a.radius });
    this.defendersIn(w.x[id], w.y[id], a.radius, j => {
      if (w.kind[j] === KIND.bastion) this.damage(j, dmg, id);
      else if (w.kind[j] === KIND.hero && killed) this.damage(j, dmg * a.onDeathHeroShare, id);
    });
  }
  campaignBroodThroughTick=-1;
  get campaignBroodBalanced(){
    return !this.expedition&&!this.endless&&!this.legacyBalance&&this.lastWave-this.chapter.waveOffset>=10&&this.tick>this.campaignBroodThroughTick;
  }
  private liveBrood(state:BroodState){
    return state.children.filter(x=>this.w.alive[x.id]&&this.w.gen[x.id]===x.gen&&this.w.kind[x.id]===KIND.enemy);
  }
  /** Inspect a summoning boss without modifying the simulation. */
  bossBroodStatus(id:number){
    const w=this.w;
    if(!(this.campaignBroodBalanced||this.raidTactics)||!w.alive[id]||w.kind[id]!==KIND.enemy||!(w.flags[id]&FLAG.boss))return null;
    const list=this.enemyDef(id).abilities??[],key=list.findIndex(a=>a.type==='summon');
    if(key<0)return null;const a=list[key];if(a.type!=='summon')return null;
    const st=this.ext[id]?.brood?.[key];
    return {id,gen:w.gen[id],x:w.x[id],y:w.y[id],alive:st?this.liveBrood(st).length:0,cap:a.count,
      seconds:st?.until?Math.max(0,(st.until-this.tick)*this.dt):0,
      needed:st?.until?Math.max(0,Math.ceil(Math.max(30,w.maxHp[id]*BROOD_BREAK_SHARE)-st.damage)):0};
  }
  broodChannels(){
    const out:{x:number;y:number;r:number;k:number}[]=[];
    for(let id=0;id<this.w.n;id++){
      if(!this.ext[id]?.brood||!this.w.alive[id])continue;
      const st=this.bossBroodStatus(id);
      if(st&&st.seconds>0)out.push({x:st.x,y:st.y,r:this.w.r[id]+1.5,k:Math.min(1,Math.max(0,1-st.seconds/BROOD_WINDUP))});
    }
    return out;
  }
  private interruptBrood(id:number,key:number,st:BroodState){
    if(!st.until)return;
    st.until=0;st.damage=0;
    const a=this.enemyDef(id).abilities?.[key],e=this.ext[id];
    if(e&&a?.type==='summon')e.t[key]=a.every;
    this.events.push({t:'broodInterrupted',id,x:this.w.x[id],y:this.w.y[id]});
    if(this.raidBoss(id))this.raidOpen(id);
  }
  private stepBrood(id:number,key:number,a:Extract<EnemyAbility,{type:'summon'}>){
    const w=this.w,e=this.ext[id]!,brood=e.brood??={},st=brood[key]??=( {children:[],rewarded:0,until:0,damage:0} );
    st.children=this.liveBrood(st);
    if(st.until){
      if(this.tick<st.until)return;
      st.until=0;st.damage=0;e.t[key]=a.every;
      const n=Math.max(0,Math.min(a.count-st.children.length,this.c.combat.maxEnemiesOnMap-this.enemyCountAlive()));
      if(n)this.events.push({t:'enemyAbility',id,ability:'summon',x:w.x[id],y:w.y[id],r:3});
      for(let i=0;i<n;i++){
        const child=this.spawnBeside(a.unit,w.x[id],w.y[id],w.gate[id],w.wp[id],false);
        st.children.push({id:child,gen:w.gen[child]});
        if(st.rewarded<a.count*BROOD_REWARDED_GROUPS)st.rewarded++;
        else {w.gold[child]=0;w.xp[child]=0;w.flags[child]|=FLAG.broodNoReward;}
      }
      return;
    }
    e.t[key]-=this.dt;if(e.t[key]>0)return;
    if(st.children.length>=a.count){e.t[key]=1;return;}
    if(w.gap(id,this.bastionId)>BROOD_ENGAGE&&!this.heroIds().some(h=>w.alive[h]&&w.gap(id,h)<=BROOD_ENGAGE))return;
    st.until=this.tick+Math.ceil(BROOD_WINDUP/this.dt);st.damage=0;
    this.events.push({t:'broodStart',id,x:w.x[id],y:w.y[id]});
  }
  private enemyAbilities(id: number, list: EnemyAbility[]) {
    const w = this.w, h = this.heroId, e = this.ext[id]!, scale = this.abilityScale(), x = w.x[id], y = w.y[id];
    const heroIn = (r: number) => w.alive[h] && !this.heroHidden(h) && w.gap(id, h) <= r;
    if (e.hard > 0 && (e.hard -= this.dt) <= 0) { w.armor[id] -= e.hardArmor; e.hardArmor = 0;e.raidShield=undefined; } // shield wall ends
    const raid=this.raidBoss(id);
    let channel=raid?(Object.entries(e.brood??{}).find(([,s])=>s.until>0)?.[0]??Object.keys(e.marks??{})[0]):undefined;
    let channelKey=channel===undefined?undefined:Number(channel);
    list.forEach((a, k) => {
      if(raid&&channelKey!==undefined&&channelKey!==k)return;
      if(a.type==='summon'&&(this.campaignBroodBalanced||raid)&&(w.flags[id]&FLAG.boss)){this.stepBrood(id,k,a);if(raid&&e.brood?.[k]?.until)channelKey=k;return;}
      if(raid&&(a.type==='stomp'||a.type==='fire_ring')){
        const marks=e.marks??={},mark=marks[k];
        if(!mark){
          e.t[k]-=this.dt;if(e.t[k]>0)return;
          const inside=(j:number)=>Math.hypot(w.x[j]-x,w.y[j]-y)-w.r[j]<=a.radius;
          const threatened=this.heroIds().some(j=>w.alive[j]&&!this.heroHidden(j)&&inside(j));
          if(!threatened&&(a.type!=='fire_ring'||!inside(this.bastionId)))return;
          marks[k]={x,y,t:a.type==='stomp'?1.45:1.65,threatened};channelKey=k;return;
        }
        mark.t-=this.dt;if(mark.t>0)return;
        delete marks[k];e.t[k]=a.every;
        this.events.push({t:'enemyAbility',id,ability:a.type,x:mark.x,y:mark.y,r:a.radius});
        let hitHero=false;
        this.defendersIn(mark.x,mark.y,a.radius,j=>{
          if(a.type==='stomp'&&w.kind[j]!==KIND.hero)return;
          if(w.kind[j]===KIND.hero)hitHero=true;
          this.damage(j,w.dmg[id]*a.damageMult,id);
          if(a.type==='stomp'&&w.alive[j])w.stun[j]=Math.max(w.stun[j],a.stun);
        });
        if(mark.threatened&&!hitHero)this.raidOpen(id);
        return;
      }
      const rift=this.storyRift;
      if(a.type==='fire_ring'&&rift?.id===id&&rift.gen===w.gen[id]){
        const mark=e.marks?.[k];
        if(!mark){
          e.t[k]-=this.dt;
          if(e.t[k]<=0&&(heroIn(a.radius)||w.gap(id,this.bastionId)<=a.radius))(e.marks??={})[k]={x,y,t:rift.windup};
          return;
        }
        mark.t-=this.dt;
        if(mark.t>0)return;
        delete e.marks![k];e.t[k]=a.every;
        this.events.push({t:'enemyAbility',id,ability:'fire_ring',x:mark.x,y:mark.y,r:a.radius});
        this.defendersIn(mark.x,mark.y,a.radius,j=>this.damage(j,w.dmg[id]*a.damageMult,id));
        return;
      }
      const titan=this.storyTitan;
      if(a.type==='stomp'&&titan?.id===id&&titan.gen===w.gen[id]){
        const mark=e.marks?.[k];
        if(!mark){
          e.t[k]-=this.dt;
          if(e.t[k]<=0&&heroIn(a.radius+0.5))(e.marks??={})[k]={x,y,t:titan.windup};
          return;
        }
        mark.t-=this.dt;
        if(mark.t>0)return;
        delete e.marks![k];
        e.t[k]=a.every;
        this.events.push({t:'enemyAbility',id,ability:'stomp',x:mark.x,y:mark.y,r:a.radius});
        if(w.alive[h]&&!this.heroHidden(h)){
          if(Math.hypot(w.x[h]-mark.x,w.y[h]-mark.y)<=a.radius+w.r[h]){
            this.damage(h,w.dmg[id]*a.damageMult,id);
            if(w.alive[h])w.stun[h]=Math.max(w.stun[h],a.stun);
          }else titan.until=this.tick+Math.ceil(2.75/this.dt);
        }
        return;
      }
      if ('every' in a) { e.t[k] -= this.dt; if (e.t[k] > 0) return; }
      const fire = (r: number) => { if ('every' in a) e.t[k] = a.every; this.events.push({ t: 'enemyAbility', id, ability: a.type, x, y, r }); };
      switch (a.type) {
        case 'heal_allies': {
          let any = false;
          this.grid.query(x,y,a.radius+3,j=>{if(w.alive[j]&&w.kind[j]===KIND.enemy&&w.dist(id,j)<=a.radius&&this.healEnemy(j,a.share,scale))any=true;});
          if (any) fire(a.radius); break;
        }
        case 'fireball': {
          const t = heroIn(a.range) ? h : w.gap(id, this.bastionId) <= a.range ? this.bastionId : -1;
          if (t < 0) break;
          const tx = w.x[t], ty = w.y[t], d = a.damage * E.dmgMult(Math.max(1, this.wave), this.c.economy) * scale;
          fire(a.radius); this.defendersIn(tx, ty, a.radius, j => this.damage(j, d, id));
          break;
        }
        case 'explode':
          if (w.gap(id, this.bastionId) <= a.radius) { this.explode(id, a, false); w.remove(id); }
          break;
        case 'stomp':
          if (!heroIn(a.radius)) break;
          fire(a.radius); this.damage(h, w.dmg[id] * a.damageMult, id); if (w.alive[h]) w.stun[h] = Math.max(w.stun[h], a.stun);
          break;
        case 'summon':
          fire(3); for (let i = 0; i < a.count; i++) this.spawnBeside(a.unit, x, y, w.gate[id], w.wp[id], false);
          break;
        case 'spit':
          if (!heroIn(a.range)) break;
          fire(1); w.slow[h] = Math.max(w.slowT[h] > 0 ? w.slow[h] : 0, a.slow); w.slowT[h] = Math.max(w.slowT[h], a.duration);
          this.heroDots.push({ dps: a.dps * E.dmgMult(Math.max(1, this.wave), this.c.economy) * scale, t: a.duration });
          break;
        case 'fire_ring':
          if (!heroIn(a.radius) && w.gap(id, this.bastionId) > a.radius) break;
          fire(a.radius); { const d = w.dmg[id] * a.damageMult; this.defendersIn(x, y, a.radius, j => this.damage(j, d, id)); }
          break;
        case 'summon_at_hp':
          if (e.fired[k] || w.hp[id] > w.maxHp[id] * a.hp) break;
          e.fired[k] = true; fire(4); for (let i = 0; i < a.count; i++) this.spawnBeside(a.unit, x, y, w.gate[id], w.wp[id], !!a.elite);
          break;
        case 'enrage':
          if (e.fired[k] || w.hp[id] > w.maxHp[id] * a.hp) break;
          e.fired[k] = true; w.atkInt[id] /= 1 + a.attackSpeed; fire(2);
          break;
        case 'leap': { // pounce on the hero from a distance and bite
          if (!w.alive[h] || this.stealthT > 0) break;
          const gap = w.gap(id, h); if (gap > a.range || gap < a.minRange) break;
          const dx = x - w.x[h], dy = y - w.y[h], l = Math.hypot(dx, dy) || 1, d = w.r[id] + w.r[h] + 0.3;
          w.x[id] = w.x[h] + dx / l * d; w.y[id] = w.y[h] + dy / l * d;
          fire(1.5); w.setTarget(id, h); this.damage(h, w.dmg[id] * a.damageMult, id);
          break;
        }
        case 'marked_strike': { // Mark a fixed point; moving out avoids the entire hit.
          const marks = e.marks ?? (e.marks = {}), mark = marks[k];
          if (!mark) {
            let target = -1, best = a.range;
            for (const hero of this.heroIds()) {
              if (!w.alive[hero] || this.heroHidden(hero)) continue;
              const gap = w.gap(id, hero);
              if (gap <= best) { target = hero; best = gap; }
            }
            if (target >= 0) {marks[k] = { x: w.x[target], y: w.y[target], t: a.windup };if(raid)channelKey=k;}
            break;
          }
          mark.t -= this.dt;
          if (mark.t > 0) break;
          delete marks[k]; e.t[k] = a.every;
          this.events.push({ t: 'enemyAbility', id, ability: a.type, x: mark.x, y: mark.y, r: a.radius });
          const storm=this.storyStorm;
          if(storm?.id===id&&storm.gen===w.gen[id])storm.strike={x:mark.x,y:mark.y,r:a.radius,tick:this.tick};
          const bog=this.storyBog;
          if(bog?.id===id&&bog.gen===w.gen[id]&&w.alive[h]&&Math.hypot(w.x[h]-mark.x,w.y[h]-mark.y)>a.radius+w.r[h]){
            this.forEnemiesIn(mark.x,mark.y,a.radius,j=>{
              if(this.enemyTypes[w.type[j]]!=='hound'||(w.flags[j]&FLAG.neutral))return;
              this.applySlow(j,.50,3);
              bog.snareUntil=this.tick+Math.ceil(3/this.dt);
            });
          }
          let hitHero=false;
          this.defendersIn(mark.x, mark.y, a.radius, j => {
            if (w.kind[j] !== KIND.hero) return;
            hitHero=true;this.damage(j, w.dmg[id] * a.damageMult, id);
            if (a.slow && w.alive[j]) {
              w.slow[j] = Math.max(w.slowT[j] > 0 ? w.slow[j] : 0, a.slow);
              w.slowT[j] = Math.max(w.slowT[j], 2);
            }
          });
          if(raid&&!hitHero)this.raidOpen(id);
          break;
        }
        case 'harden': // shield wall: brief armor boost while fighting
          if (e.hard > 0 || w.validTarget(id) < 0) break;
          {
            const siege=this.storySiege,story=siege?.id===id&&siege.gen===w.gen[id];
            if(story){
              const target=w.validTarget(id),dx=w.x[target]-x,dy=w.y[target]-y,length=Math.hypot(dx,dy);
              siege.dx=length>0.01?dx/length:1;siege.dy=length>0.01?dy/length:0;
            }
            if(raid){const target=w.validTarget(id),dx=w.x[target]-x,dy=w.y[target]-y,length=Math.hypot(dx,dy);e.raidShield={dx:length>.01?dx/length:1,dy:length>.01?dy/length:0};}
            e.hard=story?4:a.duration;e.hardArmor=story?20:a.armor;
            w.armor[id]+=e.hardArmor;fire(1.5);
          }
          break;
      }
    });
  }

  readonly guardLimit = 3;
  readonly guards = new Map<number, number>(); // entity -> post around the wall
  private guardPost(slot: number) {
    const angle = slot * 2 * Math.PI / this.guardLimit, b = this.bastionId;
    return { x: this.w.x[b] + 7 * Math.sin(angle), y: this.w.y[b] - 7 * Math.cos(angle) };
  }
  guardPrice() { return Math.round(650 * (this.chapter.goldMult ?? 1)); }
  private buyGuard() {
    if (!this.atShop('bastion', true)) return this.failBuy('guard', 'tooFar');
    const legacy = this.tick <= this.soloGuardThroughTick;
    if (this.guards.size >= (legacy ? 1 : this.guardLimit)) return this.failBuy('guard', 'maxed');
    if (!this.pay('guard', this.guardPrice())) return false;
    const w = this.w, b = this.bastionId, id = w.spawn();
    let slot = 0;
    while ([...this.guards.values()].includes(slot)) slot++;
    this.guards.set(id, slot);
    const post = this.guardPost(slot);
    w.kind[id] = KIND.summon; w.team[id] = TEAM.defenders; w.type[id] = SUMMON_TYPES.indexOf('golem');
    this.owner[id] = this.cur; this.summonLife[id] = Infinity; this.clearElem(id); this.elemOf[id] = 0;
    w.x[id] = post.x; w.y[id] = post.y; w.r[id] = 0.85;
    w.maxHp[id] = w.hp[id] = w.maxHp[b] * (legacy ? 0.18 : 0.45); w.armor[id] = this.c.bastion.armor;
    w.speed[id] = 4; w.range[id] = 2; w.atkInt[id] = 1.2;
    w.dmg[id] = this.c.waves.enemyBase.hp * E.hpMult(Math.max(1, this.wave), this.c.economy) * (this.chapter.hpMult ?? 1) * (legacy ? 0.3 : 0.1);
  }
  private guardUpdate(id: number) {
    const w = this.w, b = this.bastionId;
    const t = this.nearest(id, 32, TEAM.enemies, j => !(w.flags[j] & FLAG.neutral) && w.dist(b, j) <= 15);
    w.setTarget(id, t);
    if (t >= 0 && w.gap(id, t) <= w.range[id]) {
      if (w.atkCd[id] <= 0) this.attack(id, t);
      return;
    }
    // Walk around the wall when the target is on the opposite side.
    const post = this.guardPost(this.guards.get(id)!);
    const x = t >= 0 ? w.x[t] : post.x, y = t >= 0 ? w.y[t] : post.y;
    const a = Math.atan2(w.y[id] - w.y[b], w.x[id] - w.x[b]);
    const d = Math.atan2(y - w.y[b], x - w.x[b]) - a;
    const delta = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(delta) > 0.65) {
      const next = a + Math.sign(delta) * 0.6;
      this.moveToward(id, w.x[b] + 7 * Math.cos(next), w.y[b] + 7 * Math.sin(next), w.speed[id]);
    } else this.moveToward(id, x, y, w.speed[id]);
  }

  /** Summoned allies (clones, skeletons): fight enemies near them, otherwise follow the hero; expire. */
  private summonUpdate(id: number) {
    const w = this.w, h = this.heroId;
    this.summonLife[id] -= this.dt;
    if (this.summonLife[id] <= 0) { w.remove(id); return; }
    w.atkCd[id] -= this.dt;
    if (w.stun[id] > 0) { w.stun[id] -= this.dt; return; }
    let t = w.validTarget(id);
    if (this.guards.has(id)) return this.guardUpdate(id);
    const look = Math.max(8, w.range[id]);
    if (t < 0 || w.gap(id, t) > look + 1) { t = this.nearest(id, look, TEAM.enemies); w.setTarget(id, t); }
    if (t >= 0) {
      if (w.gap(id, t) <= w.range[id]) { if (w.atkCd[id] <= 0) this.attack(id, t); }
      else this.moveToward(id, w.x[t], w.y[t], w.speed[id]);
    } else if (w.alive[h] && w.dist(id, h) > 4) this.moveToward(id, w.x[h], w.y[h], w.speed[id]);
  }
  /** The enemy currently under the Assassin's mark, or -1 (for rendering). */
  /** Current max mana (for the HUD). */
  maxMana() { return this.stats.maxMana; }
  markedEnemy() { for (let i = 0; i < this.w.n; i++) if (this.w.alive[i] && this.w.kind[i] === KIND.enemy && this.vulnT[i] > 0) return i; return -1; }
  summonCount() { let k = 0; for (let i = 0; i < this.w.n; i++) if (this.w.alive[i] && this.w.kind[i] === KIND.summon) k++; return k; }

  // ---------- shops and inventory (GDD §7, spec 02 §4–5) ----------
  /** The shop the hero stands at, or null. Shops open within their radius (4 m); the Bastion within map.bastion.shopRadius of its wall. */
  nearShop(): ShopId | null {
    const w = this.w, h = this.heroId;
    if (!w.alive[h]) return null;
    for (const s of this.c.map.shops) if (Math.hypot(w.x[h] - s.x, w.y[h] - s.y) <= s.radius) return s.id as ShopId;
    if (w.gap(h, this.bastionId) <= this.c.map.bastion.shopRadius) return 'bastion';
    return null;
  }
  inPlaza() {
    const { w, heroId: h } = this, { bastion, plazaRadius } = this.c.map;
    return !!w.alive[h] && Math.hypot(w.x[h] - bastion.x, w.y[h] - bastion.y) <= plazaRadius;
  }
  /** Supply delivery is available only in the quiet interval between final
   * encounters. No shopping through an active fight or a mob left behind. */
  raidSupplyWindow(){
    const w=this.w;
    if(!this.raidGear||this.state!=='playing'||!w.alive[this.heroId]||!this.finalStage||!this.finalBossTotal)return false;
    const live=this.finalBossMarkers().filter(m=>m.alive);
    if(!live.length||live.some(m=>!this.waitingBosses.has(m.id)))return false;
    for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy&&!(w.flags[i]&FLAG.neutral)&&!this.waitingBosses.has(i))return false;
    return true;
  }
  gearSupplyOpen(){return this.inPlaza()||this.raidSupplyWindow();}
  atShop(id: string, plaza = false) {
    if(plaza&&(id==='forge'||id==='arcane')&&this.raidSupplyWindow())return true;
    return this.nearShop() === id || (plaza && this.inPlaza() &&
      (id === 'bastion' || id === 'forge' || (this.tick > this.previousThroughTick && this.c.map.shops.some(s => s.id === id))));
  }
  /** Story revisits earlier maps without locking previously unlocked shop items. */
  storyShopChapter?:number;
  get shopChapter(){return this.storyShopChapter??this.chapter.id;}
  /** The intended nine-slot loadout; never changes prices, equipment, or a replay. */
  equipmentStyle:EquipmentStyle='balanced';
  equipmentRoute(): ItemDef[] {
    if(this.raidGear){const paths=expeditionGearPaths(this.c.items,this.heroClassOf(this.cur),this.equipmentStyle);if(paths.length)return paths.map(p=>p[p.length-1]);}
    return chapterEquipment(this.c.items, this.heroClassOf(this.cur), this.shopChapter,this.equipmentStyle);
  }
  /** Show hero goals and affordable steps toward them, not unrelated newest-chapter gear. */
  recommendations(shop: string, actionableFirst = false): ItemDef[] {
    const route = this.equipmentRoute(), routeIds = new Set(route.map(i => i.id));
    const owned = new Set([...this.hero.items, ...this.hero.backpack]);
    const primary = this.hero.def.primary;
    const affinity = (i: ItemDef) => {
      const mods = i.mods ?? {};
      const traits = primary === 'int' ? ['spellPower', 'manaRegen', 'cdr', 'spellVamp']
        : primary === 'agi' ? ['attackSpeed', 'crit', 'damage', 'moveSpeed'] : ['armor', 'hpRegen', 'damage', 'lifesteal'];
      return (primary in mods ? 4 : 0) + traits.filter(k => k in mods).length;
    };
    const parts = new Map<string, number>();
    function walk(id: string, index: number, game: Game) {
      for (const c of game.item(id)?.recipe?.components ?? []) {
        if ((parts.get(c) ?? Infinity) <= index) continue;
        parts.set(c,index);
        walk(c,index,game);
      }
    }
    route.forEach((i,index)=>{ if (!owned.has(i.id)) walk(i.id,index,this); });
    const rank = (i: ItemDef) => {
      const goal = route.findIndex(x => x.id === i.id);
      return goal >= 0 ? goal : parts.has(i.id) ? 10 + parts.get(i.id)! : 30;
    };
    const candidates = this.c.items.filter(i => i.shop === shop && !i.consumable && !owned.has(i.id) && (i.chapter ?? 1) <= this.shopChapter)
      .sort((a, b) => rank(a)-rank(b) || affinity(b)-affinity(a) || (b.tier ?? 1)-(a.tier ?? 1));
    if (!actionableFirst) return candidates.slice(0,9);
    // Reserve equipped route pieces. A chapter step may consume its old version, but
    // a quick recommendation must not cannibalize another already-equipped route goal.
    const actionable = candidates.flatMap(i => {
      const plan = this.recipePlan(i,this.equipmentStyle==='balanced'?[]:[...routeIds]);
      const freed = plan.use.filter(x => this.hero.items.includes(x)).length;
      const fits = this.hero.items.length - freed < ITEM_SLOTS;
      const safe = plan.use.every(id => !routeIds.has(id));
      return fits && safe && this.gold>=plan.cost ? [{ item:i, ready:!!i.recipe && plan.use.length>0 }] : [];
    }).sort((a,b)=>Number(b.ready)-Number(a.ready)).slice(0,3).map(x=>x.item);
    const nextGoal = candidates.find(i => routeIds.has(i.id) && i.chapter === this.shopChapter);
    const first = [...new Map([...actionable, ...(nextGoal ? [nextGoal] : [])].map(i=>[i.id,i])).values()];
    const promoted = new Set(first.map(i=>i.id));
    return [...first,...candidates.filter(i=>!promoted.has(i.id))].slice(0,9);
  }
  item(id: string): ItemDef | undefined { return this.c.items.find(i => i.id === id); }
  itemPrice(it: ItemDef) { return it.recipe ? it.recipe.cost : it.price!; }
  private pay(what: string, cost: number): boolean {
    if (this.gold < cost) { this.events.push({ t: 'buyFailed', what, reason: 'gold' }); return false; }
    this.gold -= cost; this.events.push({ t: 'bought', what, cost }); return true;
  }
  private failBuy(what: string, reason: BuyFail) { this.events.push({ t: 'buyFailed', what, reason }); return false; }
  buy(id: string, plaza = false, keep:readonly string[]=[]): boolean {
    const it = this.item(id), h = this.hero;
    if (!it || (it.chapter ?? 1) > this.shopChapter) return this.failBuy(id, 'unknown');
    if (!this.atShop(it.shop, plaza)) return this.failBuy(id, 'tooFar');
    if(id===MANA_DRAUGHT&&this.manaBelt){
      // Restock only at the actual Arcane shop or plaza, never remote raid delivery.
      if(!this.inPlaza()&&this.nearShop()!==it.shop)return this.failBuy(id,'tooFar');
      if(this.manaDraughtAllowance()===0)return this.failBuy(id,'supply');
      if(this.manaDraughts()>=MANA_BELT_MAX)return this.failBuy(id,'stack');
      if(!this.pay(id,it.price!))return false;
      h.stacks[id]=this.manaDraughts()+1;if(this.manaBeltLimited)this.manaBought++;return true;
    }
    if(id===RETURN_SCROLL&&this.scrollBelt){
      const count=this.returnScrolls();
      if(count>=(it.stack??1))return this.failBuy(id,'stack');
      if(!this.pay(id,it.price!))return false;
      h.stacks[id]=count+1;return true;
    }
    if (it.levels && this.owned(id)) { // buying an owned upgradable item again upgrades it
      const lv = h.itemLevels[id] ?? 1;
      if (lv >= it.levels.max) return this.failBuy(id, 'maxed');
      if (!this.pay(id + '+', it.levels.upgradeCost[lv - 1])) return false;
      h.itemLevels[id] = lv + 1; this.events.push({ t: 'upgraded', item: id, level: lv + 1 });
      this.syncHero(false); return true;
    }
    if (it.unique && this.owned(id)) return this.failBuy(id, 'unique');
    if (it.consumable && h.items.includes(id)) {
      if ((h.stacks[id] ?? 0) >= (it.stack ?? 1)) return this.failBuy(id, 'stack');
      if (!this.pay(id, it.price!)) return false;
      h.stacks[id]++; return true;
    }
    // A recipe item can be bought outright: owned parts of its tree are used up, the missing ones are paid for
    // in the same purchase (same total as buying them one by one).
    const plan = it.recipe ? this.recipePlan(it,keep) : { cost: this.itemPrice(it), use: [] as string[] };
    if(this.raidGear&&BOOTS.has(id)){
      const remaining=[...h.items,...h.backpack];for(const part of plan.use){const i=remaining.indexOf(part);if(i>=0)remaining.splice(i,1);}
      if(remaining.some(x=>BOOTS.has(x)))return this.failBuy(id,'boots');
    }
    const freed = plan.use.filter(x => h.items.includes(x)).length;
    const toBackpack = !it.recipe && !it.consumable && h.items.length >= ITEM_SLOTS && h.backpack.length < PACK_SLOTS;
    if (h.items.length - freed >= ITEM_SLOTS && !toBackpack) return this.failBuy(id, 'slots');
    if (!this.pay(id, plan.cost)) return false;
    for (const x of plan.use) { const i = h.items.indexOf(x); if (i >= 0) h.items.splice(i, 1); else h.backpack.splice(h.backpack.indexOf(x), 1); if (!this.owned(x)) delete h.itemLevels[x]; }
    if (this.tick > this.itemTradeThroughTick && !this.owned(id)) delete h.itemLevels[id];
    (toBackpack ? h.backpack : h.items).push(id);
    if (it.consumable) h.stacks[id] = 1;
    this.syncHero(false);
    return true;
  }
  reforgeInfo(id:string){
    const item=this.item(id);if(!reforgeEligible(item))return null;
    const rank=reforgeRank(this.c.items,this.hero.reforges,id),cap=reforgeCap(this.shopChapter);
    const cost=rank<cap?reforgeCost(this.c.items,id,rank+1):null;
    return {item,rank,cap,cost,bonus:reforgeMods(item,rank),next:reforgeMods(item,1)};
  }
  /** Reforge an equipped family; no equipment is removed, and no other family gains a rank. */
  reforge(id:string,plaza=false):boolean{
    const info=this.reforgeInfo(id),h=this.hero;
    if(!info||!h.items.includes(id))return this.failBuy('reforge:'+id,'unknown');
    if(!this.atShop(info.item.shop,plaza))return this.failBuy('reforge:'+id,'tooFar');
    if(info.cost===null)return this.failBuy('reforge:'+id,'maxed');
    if(!this.pay('reforge:'+id,info.cost))return false;
    h.reforges={...h.reforges,[reforgeFamily(this.c.items,id)]:info.rank+1};
    this.events.push({t:'reforged',item:id,rank:info.rank+1,cost:info.cost});
    this.syncHero(false);return true;
  }
  private familyCount(id:string){const root=reforgeFamily(this.c.items,id);return [...this.hero.items,...this.hero.backpack].filter(x=>reforgeFamily(this.c.items,x)===root).length;}
  /** Full value of a fresh item, including the complete recipe tree. */
  itemValue(it: ItemDef): number {
    return it.recipe ? it.recipe.cost + it.recipe.components.reduce((sum, id) => sum + this.itemValue(this.item(id)!), 0) : it.price!;
  }
  sellPrice(slot: number): number {
    const h = this.hero, id = h.items[slot], it = id ? this.item(id) : undefined;
    if (!it) return 0;
    const lv = h.itemLevels[id] ?? 1;
    const upgrades = this.tick > this.itemTradeThroughTick ? it.levels?.upgradeCost.slice(0, lv - 1).reduce((a, b) => a + b, 0) ?? 0 : 0;
    const reforged=reforgeRank(this.c.items,h.reforges,id);
    const investment=reforged&&this.familyCount(id)===1?reforgeInvestment(this.c.items,id,reforged):0;
    return Math.floor((this.itemValue(it) + upgrades + investment) * (it.consumable ? h.stacks[id] : 1) * 0.5);
  }
  /** Sells for 50% of the full item and paid levels, only at a shop. */
  sell(slot: number, plaza = false): boolean {
    const h = this.hero, id = h.items[slot], it = id ? this.item(id) : undefined;
    if (!it) return false;
    if (!this.atShop('forge', plaza) && (!this.nearShop() || this.nearShop() === 'bastion')) return this.failBuy(id, 'tooFar');
    const gold = this.sellPrice(slot);
    h.items.splice(slot, 1); delete h.stacks[id];
    if(h.reforges&&!this.familyCount(id))delete h.reforges[reforgeFamily(this.c.items,id)];
    if (this.tick > this.itemTradeThroughTick && !this.owned(id)) delete h.itemLevels[id];
    this.gold += gold; this.events.push({ t: 'sold', item: id, gold });
    this.syncHero(false);
    return true;
  }
  /** Price of a recipe item bought now: its recipe cost plus every missing part of its tree; owned parts are used up. */
  recipePlan(it: ItemDef,keep:readonly string[]=[]): { cost: number; use: string[] } {
    const protectedIds=new Set(Array.isArray(keep)?keep.slice(0,ITEM_SLOTS+PACK_SLOTS).filter(id=>typeof id==='string'):[]);
    const family=reforgeFamily(this.c.items,it.id);
    const pool = [...this.hero.items, ...this.hero.backpack].filter(id=>!protectedIds.has(id)&&(!reforgeRank(this.c.items,this.hero.reforges,id)||reforgeFamily(this.c.items,id)===family)), use: string[] = [];
    const part = (cid: string): number => {
      const i = pool.indexOf(cid); if (i >= 0) { pool.splice(i, 1); use.push(cid); return 0; }
      const c = this.item(cid)!; return c.recipe ? c.recipe.cost + c.recipe.components.reduce((a, x) => a + part(x), 0) : c.price!;
    };
    const cost = it.recipe ? it.recipe.cost + it.recipe.components.reduce((a, x) => a + part(x), 0) : this.itemPrice(it);
    return { cost, use };
  }
  private owned(id: string) { return this.hero.items.includes(id) || this.hero.backpack.includes(id); }
  private hasComponents(list: string[]) {
    const pool = [...this.hero.items, ...this.hero.backpack];
    return list.every(x => { const i = pool.indexOf(x); if (i < 0) return false; pool.splice(i, 1); return true; });
  }
  toBackpack(slot: number): boolean {
    const h = this.hero, id = h.items[slot];
    if (!id || h.backpack.length >= PACK_SLOTS) return false;
    h.items.splice(slot, 1); h.backpack.push(id); this.syncHero(false); return true;
  }
  fromBackpack(slot: number): boolean {
    const h = this.hero, id = h.backpack[slot];
    if (!id || h.items.length >= ITEM_SLOTS) return false;
    h.backpack.splice(slot, 1); h.items.push(id); this.syncHero(false); return true;
  }
  /** Active item use: the item's effects run through the ability effect library. */
  private activate(id: string): boolean {
    const it = this.item(id)!, act = it.active!, w = this.w, h = this.heroId;
    if (!w.alive[h] || w.stun[h] > 0 || this.dash) return false;
    if ((this.itemCds[id] ?? 0) > 0) { this.events.push({ t: 'castFailed', key: 'Q', item: id, reason: 'cooldown' }); return false; }
    this.itemCds[id] = act.cooldown;
    const a = { key: 'Q' as const, id, kind: 'active' as const, maxLevel: 1, cooldown: [act.cooldown], damage: act.damage, target: act.target, effects: act.effects };
    const t = act.target === 'cluster' ? (this.bestCluster(12) ?? { x: w.x[h], y: w.y[h] }) : { x: w.x[h], y: w.y[h] };
    let dx = this.facing.x, dy = this.facing.y;
    if (act.target === 'direction') { const e = this.nearest(h, 12, TEAM.enemies); if (e >= 0) { const l = Math.hypot(w.x[e] - w.x[h], w.y[e] - w.y[h]) || 1; dx = (w.x[e] - w.x[h]) / l; dy = (w.y[e] - w.y[h]) / l; } }
    this.events.push({ t: 'used', item: id });
    this.runEffects(act.effects, { a: { ...a, key: 'ITEM' as never }, level: 1, x: t.x, y: t.y, dx, dy });
    if (it.consumable) { // e.g. the fire bomb: active effect, then one charge is used up
      const h = this.hero, slot = h.items.indexOf(id);
      if (--h.stacks[id] <= 0 && slot >= 0) { h.items.splice(slot, 1); delete h.stacks[id];
    if(h.reforges&&!this.familyCount(id))delete h.reforges[reforgeFamily(this.c.items,id)]; }
    }
    return true;
  }
  use(slot: number): boolean {
    const h = this.hero, id = h.items[slot], it = id ? this.item(id) : undefined, w = this.w;
    if (id === RETURN_SCROLL) return this.startReturn();
    if (it?.active) return this.activate(id);
    if (!it?.consumable || !w.alive[this.heroId]) return false;
    const u = it.use as { healOverTime?: number; manaOverTime?: number; duration: number; buff?: { damageMult: number; attackSpeed: number } };
    if (u.healOverTime || u.manaOverTime) this.hots.push({ hp: (u.healOverTime ?? 0) / u.duration, mana: (u.manaOverTime ?? 0) / u.duration, t: u.duration });
    if (u.buff) this.furyT = u.duration;
    if (--h.stacks[id] <= 0) { h.items.splice(slot, 1); delete h.stacks[id];
    if(h.reforges&&!this.familyCount(id))delete h.reforges[reforgeFamily(this.c.items,id)]; }
    this.events.push({ t: 'used', item: id });
    return true;
  }
  get hellBalance(){return this.expedition?.hellBalance===1&&!this.legacyBalance&&this.difficultyId==='hell';}
  get regionalBalance(){return this.expedition?.regionalBalance===1&&!this.legacyBalance&&['easy','normal','hard'].includes(this.difficultyId);}
  get regionalHell(){return this.expedition?.hellCurve===1&&!this.legacyBalance&&regionalHellCurve(this.expedition.route,this.difficultyId);}
  canHoldPosition(){return !!this.expedition&&this.expedition.friendChallenge===undefined&&this.playerCount===1&&!this.academy&&this.state==='playing'&&!!this.w.alive[this.heroId]&&!this.returnAt;}
  get manaBelt(){return this.expedition?.manaBelt===1||this.expedition?.manaBelt===2;}
  get manaBeltLimited(){return this.expedition?.manaBelt===2;}
  manaDraughtAllowance():number|null{return this.manaBeltLimited?Math.max(0,MANA_EXPEDITION_LIMIT-this.manaBought):null;}
  manaDraughts(){return this.manaBelt?this.hero.stacks[MANA_DRAUGHT]??0:0;}
  canDrinkManaDraught(){return this.manaBelt&&this.state==='playing'&&!!this.w.alive[this.heroId]&&this.manaDraughts()>0&&this.mana<this.maxMana()*.85&&(this.itemCds[MANA_DRAUGHT]??0)<=0&&!this.returnAt;}
  private drinkManaDraught(){
    if(!this.canDrinkManaDraught())return false;
    const it=this.item(MANA_DRAUGHT)!,u=it.use as {manaOverTime:number;duration:number};
    this.hots.push({hp:0,mana:u.manaOverTime/u.duration,t:u.duration});
    this.itemCds[MANA_DRAUGHT]=MANA_BELT_COOLDOWN;
    if(--this.hero.stacks[MANA_DRAUGHT]<=0)delete this.hero.stacks[MANA_DRAUGHT];
    this.events.push({t:'used',item:MANA_DRAUGHT});return true;
  }
  get scrollBelt(){return this.expedition?.scrollBelt===1;}
  returnScrolls() { return this.scrollBelt||this.hero.items.includes(RETURN_SCROLL) ? this.hero.stacks[RETURN_SCROLL] ?? 0 : 0; }
  canReturnScroll(): boolean {
    const h=this.heroId;
    return this.state==='playing'&&!!this.w.alive[h]&&this.w.stun[h]<=0&&!this.dash&&!this.returnAt&&this.returnScrolls()>0&&!this.inPlaza()&&(this.itemCds[RETURN_SCROLL]??0)<=0;
  }
  private startReturn(): boolean {
    if (!this.canReturnScroll()) return false;
    this.heroMove = { dx: 0, dy: 0 }; this.heroMoveTo = this.anchor = null; this.focus = -1;
    this.returnAt = this.tick + Math.ceil(RETURN_CHANNEL / this.dt);
    this.events.push({ t: 'returnStarted' });
    return true;
  }
  private cancelReturn() {
    this.returnAt = 0;
    this.events.push({ t: 'returnCancelled' });
  }
  private finishReturn() {
    const { x, y } = this.c.map.heroSpawn;
    const h = this.heroId, { w, hero } = this;
    w.x[h] = x + (this.cur ? (this.cur % 2 ? 2.4 : -2.4) * Math.ceil(this.cur / 2) : 0); w.y[h] = y;
    this.returnAt = 0; this.anchor = { x: w.x[h], y };
    this.itemCds[RETURN_SCROLL] = RETURN_COOLDOWN;
    if (--hero.stacks[RETURN_SCROLL] <= 0) {
      const slot=hero.items.indexOf(RETURN_SCROLL);if(slot>=0)hero.items.splice(slot,1);
      delete hero.stacks[RETURN_SCROLL];
    }
    this.events.push({ t: 'used', item: RETURN_SCROLL }, { t: 'returnArrived', x: w.x[h], y });
  }
  furyBuff() { return (this.item('scroll_fury')!.use as { buff: { damageMult: number; attackSpeed: number } }).buff; }
  tomePrice() { return E.tomePrice(this.hero.level, this.c.economy); }
  buyTome(plaza = false): boolean {
    if (!this.atShop('xp_altar', plaza)) return this.failBuy('tome', 'tooFar');
    if (this.tomesThisWave >= this.c.economy.shops.tome.maxPerWave) return this.failBuy('tome', 'tomeLimit');
    if (this.hero.level >= this.c.stats.maxLevel) return this.failBuy('tome', 'maxed');
    const xp = E.tomeXp(this.hero.level, this.c.economy);
    if (!this.pay('tome', this.tomePrice())) return false;
    this.tomesThisWave++;
    this.gainXp(xp);
    return true;
  }
  /** Great books of later chapters: fixed price that grows per purchase of the same book. */
  books() { return this.c.economy.shops.books.filter(b => b.chapter <= this.shopChapter); }
  bookPrice(id: string) { const b = this.c.economy.shops.books.find(x => x.id === id); return b ? Math.round(b.price * b.growth ** (this.hero.books?.[id] ?? 0)) : 0; }
  buyBook(id: string, plaza = false): boolean {
    const b = this.books().find(x => x.id === id), h = this.hero;
    if (!b) return this.failBuy(id, 'unknown');
    if (!this.atShop(b.levels ? 'xp_altar' : 'training', plaza)) return this.failBuy(id, 'tooFar');
    if (b.levels && h.level >= this.c.stats.maxLevel) return this.failBuy(id, 'maxed');
    if (!this.pay(id, this.bookPrice(id))) return false;
    h.books = { ...h.books, [id]: (h.books?.[id] ?? 0) + 1 };
    if (b.stats) { const bs = { ...h.bookStats }; for (const [k, v] of Object.entries(b.stats)) bs[k as StatKey] = (bs[k as StatKey] ?? 0) + (v as number); h.bookStats = bs; this.syncHero(false); }
    if (b.levels) {
      let xp = 0; for (let k = 0; k < b.levels; k++) xp += E.xpToNext(Math.min(this.c.stats.maxLevel, h.level + k), this.c.economy);
      this.gainXp(xp);
    }
    return true;
  }
  statPrice(stat: StatKey, amount = this.c.economy.shops.stat.amount) {
    return amount === this.c.economy.shops.stat.amount ? E.statPrice(this.hero.statBuys[stat], this.c.economy) : E.statTomePrice(this.hero.statBuys[stat], amount, this.c.economy);
  }
  buyStat(stat: StatKey, amount = this.c.economy.shops.stat.amount, plaza = false): boolean {
    const st = this.c.economy.shops.stat;
    if (amount !== st.amount && !st.tomes.some(t => t.amount === amount)) return this.failBuy('stat_' + stat, 'unknown');
    if (!this.atShop('training', plaza)) return this.failBuy('stat_' + stat, 'tooFar');
    if (!this.pay('stat_' + stat, this.statPrice(stat, amount))) return false;
    this.hero.statBuys[stat] += amount / st.amount; this.syncHero(false);
    return true;
  }
  bastionPrice(u: BastionUpgrade): number | null {
    if(u!=='repair')return E.bastionUpgradePrice(this.bastionLevels[u],this.c.economy);
    const base=E.repairPrice(Math.max(1,this.wave),this.c.economy);
    if(!this.campaignDifficultyRevision)return base;
    // Later chapter gold inflates substantially. Scale gently, and charge a visible
    // escalating price for repeated emergency repairs in one wave (manual or automatic).
    return Math.round(base*Math.pow(this.chapter.goldMult??1,.30)*Math.min(10,1+.30*this.repairsThisWave));
  }
  upgradeBastion(u: BastionUpgrade, plaza = false): boolean {
    const what = 'bastion_' + u, w = this.w, b = this.bastionId, cb = this.c.bastion;
    if (!this.atShop('bastion', plaza)) return this.failBuy(what, 'tooFar');
    const price = this.bastionPrice(u);
    if (price == null) return this.failBuy(what, 'maxed');
    if (u === 'repair' && w.hp[b] >= w.maxHp[b]) return this.failBuy(what, 'full');
    if (!this.pay(what, price)) return false;
    if (u === 'repair') { this.repairBastion(price,false); return true; }
    this.bastionLevels[u]++;
    if (u === 'hp') { const add = cb.hp * cb.upgrades.hp; w.maxHp[b] += add; w.hp[b] += add; }
    if (u === 'armor') w.armor[b] = cb.armor + this.bastionLevels.armor * cb.upgrades.armor;
    if (u === 'dps') w.dmg[b] = cb.dps * (1 + this.bastionLevels.dps * cb.upgrades.dps) * this.c.map.bastion.attackInterval;
    return true;
  }

  get repairsThisWave(){return this.repairWave===this.wave?this.repairUses:0;}
  private repairBastion(cost:number,automatic:boolean) {
    if(this.campaignDifficultyRevision){
      if(this.repairWave!==this.wave){this.repairWave=this.wave;this.repairUses=0;}
      this.repairUses++;
    }
    const b = this.bastionId, { w } = this;
    const before=w.hp[b];w.hp[b] = Math.min(w.maxHp[b], w.hp[b] + w.maxHp[b] * this.c.economy.shops.bastion.repairShare);
    this.partyCredit(this.cur,(w.hp[b]-before)*2.5);
    this.review.repair(cost,w.hp[b]-before,automatic);
  }
  /** Read-only status of the shared repair timer and the active player's buying power. */
  autoRepairStatus() {
    const cost=this.bastionPrice('repair')!;
    return {cost, shortfall:Math.max(0,Math.ceil(cost-this.gold)), cooldown:Math.max(0,Math.ceil((this.autoRepairAt-this.tick)*this.dt)), enabled:this.autoRepair};
  }
  private tryAutoRepair() {
    const b = this.bastionId, { w } = this;
    if (this.tick < this.autoRepairAt || !w.alive[b] || w.hp[b] <= 0 || w.hp[b] > w.maxHp[b] * AUTO_REPAIR_THRESHOLD) return;
    const back = this.cur, cost = this.bastionPrice('repair')!;
    for (let p = 0; p < this.playerCount; p++) {
      this.view(p);
      if (!this.autoRepair || this.gold < cost) continue;
      this.gold -= cost;
      this.repairBastion(cost,true);
      this.autoRepairAt = this.tick + Math.ceil(AUTO_REPAIR_COOLDOWN / this.dt);
      this.events.push({ t: 'autoRepaired', cost, hp: Math.ceil(100 * w.hp[b] / w.maxHp[b]) });
      break;
    }
    this.view(back);
  }

  /** Quote a real purchase toward the chosen loadout, including a repair reserve.
   * No selling, no backpack stuffing, no duplicate purchases, no unrelated gear.
   * Protected final goals, unrelated active items and paid upgrades are never consumed.
   */
  expeditionGearSlots(style:EquipmentStyle=this.equipmentStyle){
    const h=this.hero,paths=expeditionGearPaths(this.c.items,this.heroClassOf(this.cur),style);
    return paths.map(path=>{
      const index=path.reduce((n,i,k)=>h.items.includes(i.id)?k:n,-1);
      const packed=index<0?path.reduce((n,i,k)=>h.backpack.includes(i.id)?k:n,-1):-1;
      return {path,index,packed,current:index>=0?path[index]:undefined,next:index+1<path.length?path[index+1]:undefined};
    });
  }
  /** Quote a single real purchase, protecting every other equipped/packed item.
   * First fill all nine cheap paths. Then upgrade each slot in-place; no sales,
   * no free items or duplicated boots. A full manual inventory is respected. */
  expeditionGearQuote(style:EquipmentStyle=this.equipmentStyle,reserveCount:0|1|2=1):{reserve:number;budget:number;choice:AutoGearChoice|null}{
    return this.planExpeditionGear(style,reserveCount,false);
  }
  /** Read-only forecast at the base. Does not authorize a remote purchase. */
  expeditionGearPreview(style:EquipmentStyle=this.equipmentStyle,reserveCount:0|1|2=1):{reserve:number;budget:number;choice:AutoGearChoice|null}{
    return this.planExpeditionGear(style,reserveCount,true);
  }
  private planExpeditionGear(style:EquipmentStyle,reserveCount:0|1|2,preview:boolean):{reserve:number;budget:number;choice:AutoGearChoice|null}{
    const reserve=this.gearReserve(reserveCount),budget=Math.max(0,Math.floor(this.gold-reserve)),empty={reserve,budget,choice:null};
    if(!this.raidGear||this.state!=='playing'||(preview?!this.w.alive[this.heroId]:!this.gearSupplyOpen()))return empty;
    const h=this.hero,slots=this.expeditionGearSlots(style),owned=[...h.items,...h.backpack];
    const shopAvailable=(id:string)=>preview?(id==='forge'||this.c.map.shops.some(s=>s.id===id)):this.atShop(id,true);
    const safe=(item:ItemDef,old?:ItemDef):AutoGearChoice|null=>{
      if(this.owned(item.id)||!shopAvailable(item.shop))return null;
      const keep=[...new Set(owned.filter(id=>id!==old?.id))];
      const plan=this.recipePlan(item,keep);
      if(plan.cost<=0||!Number.isFinite(plan.cost)||plan.cost>budget)return null;
      if(old?(plan.use.length!==1||plan.use[0]!==old.id||!h.items.includes(old.id)):plan.use.length>0||h.items.length>=ITEM_SLOTS)return null;
      if(old&&((h.itemLevels[old.id]??1)>1||reforgeRank(this.c.items,h.reforges,old.id)>0))return null;
      if(BOOTS.has(item.id)&&owned.some(id=>BOOTS.has(id)&&id!==old?.id))return null;
      return {item,cost:plan.cost,kind:old?'goal':'component',keep};
    };
    if(h.items.length<ITEM_SLOTS){
      for(const slot of slots)if(slot.index<0&&slot.packed<0){const choice=safe(slot.path[0]);if(choice)return {reserve,budget,choice};}
      // Keep saving for the remaining starters rather than consuming one of
      // their slots on an expensive goal; no new gear is added to a full pack.
      if(slots.some(slot=>slot.index<0&&slot.packed<0))return empty;
    }
    for(const slot of [...slots].sort((a,b)=>a.index-b.index)){
      if(!slot.current||!slot.next)continue;
      const choice=safe(slot.next,slot.current);if(choice)return {reserve,budget,choice};
    }
    for(const slot of slots)if(slot.current&&!slot.next&&shopAvailable(slot.current.shop)){
      const item=slot.current,r=this.reforgeInfo(item.id);
      if(r&&r.cost!==null&&r.cost>0&&r.cost<=budget)return {reserve,budget,choice:{item,cost:r.cost,kind:'reforge',keep:[]}};
      const lv=h.itemLevels[item.id]??1,cost=item.levels?.upgradeCost[lv-1];
      if(item.levels&&lv<item.levels.max&&cost&&cost<=budget)return {reserve,budget,choice:{item,cost,kind:'upgrade',keep:[]}};
    }
    return empty;
  }
  autoGearQuote():{reserve:number;budget:number;choice:AutoGearChoice|null} {
    const cfg=this.autoGear;if(cfg&&this.raidGear)return this.expeditionGearQuote(cfg.style,cfg.reserve);
    const reserve=cfg?cfg.reserve*this.bastionPrice('repair')!:0,budget=Math.max(0,Math.floor(this.gold-reserve));
    if(!cfg||this.state!=='playing'||!this.inPlaza())return {reserve,budget,choice:null};
    const h=this.hero,route=chapterEquipment(this.c.items,this.heroClassOf(this.cur),this.shopChapter,cfg.style),keep=route.map(i=>i.id);
    const wanted=new Set(keep),owned=new Set([...h.items,...h.backpack]);
    const missing=route.filter(i=>!owned.has(i.id));
    const safe=(it:ItemDef,kind:AutoGearChoice['kind']):AutoGearChoice|null=>{
      if(it.consumable||owned.has(it.id)||(it.chapter??1)>this.shopChapter||!this.atShop(it.shop,true))return null;
      const plan=this.recipePlan(it,keep),freed=plan.use.filter(id=>h.items.includes(id)).length;
      if(!Number.isFinite(plan.cost)||plan.cost<=0||plan.cost>budget||h.items.length-freed>=ITEM_SLOTS)return null;
      if(plan.use.some(id=>wanted.has(id)||this.item(id)?.consumable||(this.item(id)?.active&&!it.active&&reforgeFamily(this.c.items,id)!==reforgeFamily(this.c.items,it.id))||(h.itemLevels[id]??1)>1))return null;
      if(BOOTS.has(it.id)&&h.items.some(id=>BOOTS.has(id)&&!plan.use.includes(id)))return null;
      // A standard item with no role/stats is not an automatic component worth occupying a slot.
      if(kind==='component'&&!it.mods&&!it.active)return null;
      return {item:it,cost:plan.cost,kind,keep};
    };
    // Prefer full, immediately usable goals in route order. Buying a full recipe pays only missing parts.
    for(const goal of missing){const choice=safe(goal,'goal');if(choice)return {reserve,budget,choice};}
    // Early progress: buy pieces for one still-missing goal, not a pile of random sidegrades.
    // Keep spare space for the late recipe to assemble the nine-piece set.
    if(h.items.length<ITEM_SLOTS-2){
      for(const goal of missing){
        const seen=new Set<string>();
        const parts=(id:string):AutoGearChoice|null=>{
          if(seen.has(id)||owned.has(id)||wanted.has(id))return null;seen.add(id);
          const it=this.item(id);if(!it)return null;
          const choice=it.active&&!goal.active&&reforgeFamily(this.c.items,it.id)!==reforgeFamily(this.c.items,goal.id)?null:safe(it,'component');if(choice)return choice;
          for(const child of it.recipe?.components??[]){const q=parts(child);if(q)return q;}
          return null;
        };
        for(const id of goal.recipe?.components??[]){const choice=parts(id);if(choice)return {reserve,budget,choice};}
      }
    }
    // Upgrade completed loadout, or improve worn goals when manual gear fills all slots.
    if(!missing.length||h.items.length===ITEM_SLOTS){
      // Reforging carries into a later chapter's version. Don't spend on temporary item
      // levels which the next recipe would have to destroy; only level terminal items.
      for(const it of route){
        if(!h.items.includes(it.id)||!this.atShop(it.shop,true))continue;
        const r=this.reforgeInfo(it.id);
        if(r&&r.cost!==null&&r.cost>0&&r.cost<=budget)return {reserve,budget,choice:{item:it,cost:r.cost,kind:'reforge',keep}};
      }
      for(const it of route){
        if(!it.levels||!h.items.includes(it.id)||!this.atShop(it.shop,true))continue;
        if(this.c.items.some(x=>(x.chapter??1)>this.shopChapter&&x.recipe?.components.length===1&&x.recipe.components[0]===it.id))continue;
        const lv=h.itemLevels[it.id]??1,cost=it.levels.upgradeCost[lv-1];
        if(lv<it.levels.max&&Number.isFinite(cost)&&cost>0&&cost<=budget)return {reserve,budget,choice:{item:it,cost,kind:'upgrade',keep}};
      }
    }
    return {reserve,budget,choice:null};
  }
  /** An explicit solo purchase batch, only between sleeping final portals.
   * Uses the same protected-slot quotes and actual costs as the quartermaster. */
  prepareFinalGear(style:EquipmentStyle,reserve:0|1|2,cap:number){
    if(this.playerCount!==1||this.expedition?.friendChallenge!==undefined||!this.raidSupplyWindow()||!['balanced','assault','guardian'].includes(style)||![0,1,2].includes(reserve)||!Number.isSafeInteger(cap)||cap<0)return {count:0,cost:0};
    let count=0,cost=0;
    while(count<64&&this.raidSupplyWindow()){
      const choice=this.expeditionGearQuote(style,reserve).choice;
      if(!choice||choice.cost>cap-cost)break;
      const before=this.gold;
      const ok=choice.kind==='reforge'?this.reforge(choice.item.id,true):this.buy(choice.item.id,true,choice.keep);
      const paid=before-this.gold;if(!ok||paid<=0)break;
      count++;cost+=paid;
    }
    if(count)this.events.push({t:'gearPrepared',count,cost});
    return {count,cost};
  }
  private tryAutoGear(){
    if(this.state!=='playing'||(!this.autoGear&&!this.slots.some(o=>o.autoGear)))return;
    const back=this.cur;
    for(let p=0;p<this.playerCount;p++){
      this.view(p);
      if(!this.autoGear||this.tick<this.autoGearAt||!(this.raidGear?this.gearSupplyOpen():this.inPlaza()))continue;
      this.autoGearAt=this.tick+Math.ceil(AUTO_GEAR_INTERVAL/this.dt);
      const choice=this.autoGearQuote().choice;
      if(choice){if(choice.kind==='reforge')this.reforge(choice.item.id,true);else this.buy(choice.item.id,true,choice.keep);}
    }
    this.view(back);
  }

  // ---------- towers (bought at the Bastion) ----------
  // Up to four towers stand on the plaza between the roads and the shops; each fires an element. Their damage follows
  // the waves (a share of a common enemy's health per shot), so they stay useful on every map.
  static readonly TOWER_MAX = 4; static readonly TOWER_LEVEL_MAX = 5;
  static readonly TOWER_ELEM: Record<TowerKind, number> = { arrow: 0, fire: 3, ice: 2, poison: 4 };
  private contractTowerKinds=new Set<TowerKind>();
  /** One explicitly volunteering player funds the shared construction objective.
   * It buys at the normal shop price, after emergency repairs, then releases the reserve. */
  autoBuilderOwner:number|null=null;
  private autoBuilderAt=0;
  get builderComplete(){return this.contractTowerKinds.size>=2&&this.towerLevel>=1;}
  builderPlan():{kind:TowerKind|'upgrade';cost:number}|null{
    if(this.expedition?.contract!=='fortifier'||this.builderComplete)return null;
    if(this.contractTowerKinds.size>=2&&this.towersAlive()>0){
      const cost=this.towerUpPrice();return cost===null?null:{kind:'upgrade',cost};
    }
    const cost=this.towerPrice();if(cost===null)return null;
    const kinds:TowerKind[]=['ice','fire','arrow','poison'];
    return {kind:kinds.find(k=>!this.contractTowerKinds.has(k))??'ice',cost};
  }
  get builderStartWave(){return this.playerCount===1?4:3;}
  get builderMinimumGear(){return this.playerCount===1?6:3;}
  builderEligible(){return this.wave>=this.builderStartWave&&this.hero.items.filter(id=>{const item=this.item(id);return item&&!item.consumable;}).length>=this.builderMinimumGear;}
  autoBuilderReserve(){return this.autoBuilderOwner===this.cur&&this.builderEligible()?this.builderPlan()?.cost??0:0;}
  gearReserve(count:0|1|2){const building=this.autoBuilderReserve();return building+Math.max(count,building?1:0)*this.bastionPrice('repair')!;}
  builderStatus(){
    const plan=this.builderPlan(),repair=Math.max(1,this.autoGear?.reserve??1)*this.bastionPrice('repair')!;
    return {owner:this.autoBuilderOwner,complete:this.builderComplete,eligible:this.builderEligible(),plan,repair,shortfall:plan?Math.max(0,Math.ceil(plan.cost+repair-this.gold)):0,atShop:this.atShop('bastion',true)};
  }
  private executeBuilderPlan(automatic:boolean){
    const status=this.builderStatus();
    if(!status.atShop||!status.plan||status.shortfall>0||!this.w.alive[this.heroId]||this.state!=='playing')return false;
    const {kind,cost}=status.plan;
    const ok=kind==='upgrade'?this.upgradeTowers(true):this.buildTower(kind,true);
    if(ok&&automatic)this.events.push({t:'autoBuilt',kind,cost});
    if(ok&&this.builderComplete)this.autoBuilderOwner=null;
    return ok;
  }
  private tryAutoBuilder(){
    const owner=this.autoBuilderOwner;if(owner===null)return;
    if(this.builderComplete||this.state!=='playing'){this.autoBuilderOwner=null;return;}
    if(this.tick<this.autoBuilderAt)return;
    const before=this.cur;this.view(owner);
    if(this.builderEligible()&&this.executeBuilderPlan(true))this.autoBuilderAt=this.tick+Math.ceil(1/this.dt);
    this.view(before);
  }

  towerIds: number[] = []; towerLevel = 0; readonly towerKind = new Map<number, TowerKind>();
  towerSlots() { return [0, 1, 2, 3].map(k => { const a = Math.PI / 8 + k * Math.PI / 2, r = this.c.map.plazaRadius - 2.5; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; }); }
  towersAlive() { return this.towerIds.filter(id => id >= 0 && this.w.alive[id] && this.w.kind[id] === KIND.summon).length; }
  towerPrice(): number | null { const n = this.towersAlive(); return n >= Game.TOWER_MAX ? null : Math.round((500 + 350 * n) * (this.chapter.goldMult ?? 1)); }
  towerUpPrice(): number | null { return this.towerLevel >= Game.TOWER_LEVEL_MAX ? null : Math.round(800 * (this.towerLevel + 1) * (this.chapter.goldMult ?? 1)); }
  private buildTower(kind: TowerKind, plaza = false): boolean {
    if (!this.atShop('bastion', plaza)) return this.failBuy('tower', 'tooFar');
    const price = this.towerPrice(); if (price == null) return this.failBuy('tower', 'maxed');
    const slots = this.towerSlots(), free = slots.findIndex((_, k) => { const id = this.towerIds[k]; return id === undefined || id < 0 || !this.w.alive[id] || this.w.kind[id] !== KIND.summon; });
    if (free < 0) return this.failBuy('tower', 'maxed');
    if (!this.pay('tower_' + kind, price)) return false;
    const w = this.w, id = w.spawn();
    w.kind[id] = KIND.summon; w.team[id] = TEAM.defenders; w.type[id] = SUMMON_TYPES.indexOf('tower'); this.owner[id] = this.cur;
    w.x[id] = slots[free].x; w.y[id] = slots[free].y; w.r[id] = 1.1; w.speed[id] = 0; w.range[id] = 11; w.projSpeed[id] = 22;
    w.atkInt[id] = kind === 'ice' ? 1.2 : kind === 'arrow' ? 0.8 : 1.0;
    this.summonLife[id] = Infinity; this.clearElem(id); this.elemOf[id] = Game.TOWER_ELEM[kind];
    this.towerIds[free] = id; this.towerKind.set(id, kind); if(this.expedition?.contract==='fortifier')this.contractTowerKinds.add(kind);
    this.refreshTowers(); w.hp[id] = w.maxHp[id];
    this.events.push({ t: 'towerBuilt', kind, x: w.x[id], y: w.y[id] });
    return true;
  }
  private upgradeTowers(plaza = false): boolean {
    if (!this.atShop('bastion', plaza)) return this.failBuy('towerUp', 'tooFar');
    const price = this.towerUpPrice(); if (price == null) return this.failBuy('towerUp', 'maxed');
    if (!this.pay('towerUp', price)) return false;
    this.towerLevel++; this.refreshTowers(); return true;
  }
  /** Tower damage and toughness for the current wave and level (called on build, upgrade and each wave). */
  private refreshTowers() {
    const w = this.w, c = this.c, ec = c.economy, wave = Math.max(1, this.wave);
    const common = c.waves.enemyBase.hp * E.hpMult(wave, ec) * (this.chapter.hpMult ?? 1) * this.diff.enemyHp, lvl = 1 + 0.4 * this.towerLevel;
    for (const id of this.towerIds) {
      if (id === undefined || id < 0 || !w.alive[id] || w.kind[id] !== KIND.summon) continue;
      const kind = this.towerKind.get(id) ?? 'arrow', share = kind === 'arrow' ? 0.07 : kind === 'fire' ? 0.065 : kind === 'poison' ? 0.06 : 0.05;
      const tb = this.teamBoon('towers'); w.dmg[id] = common * share * lvl * (1 + 0.25 * tb);
      w.atkInt[id] = (kind === 'ice' ? 1.2 : kind === 'arrow' ? 0.8 : 1.0) / (1 + 0.15 * tb);
      const hp = w.maxHp[this.bastionId] * 0.35 * (1 + 0.3 * this.towerLevel), frac = w.maxHp[id] > 0 ? w.hp[id] / w.maxHp[id] : 1;
      w.maxHp[id] = hp; w.hp[id] = hp * frac; w.armor[id] = w.armor[this.bastionId];
    }
  }
  // ---------- final battle ----------
  // After the last wave a boss steps out of every portal, each tougher than the hero; the game is won only when all fall.
  readonly waitingBosses = new Set<number>();
  private finalBossRoster: {id:number;gen:number;awakened?:number}[]=[];
  get finalBossTotal() { return this.finalBossRoster.length; }
  finalBossAlive(id:number,gen:number) { return !!this.w.alive[id] && this.w.gen[id]===gen; }
  finalBossMarkers() { return this.finalBossRoster.map(({id,gen,awakened},i)=>({id,number:i+1,alive:this.finalBossAlive(id,gen),...(awakened?{awakened}:{})})); }
  get finalAwakened(){return this.finalBossRoster.filter(m=>!!m.awakened).length;}
  /** Rank by activation (not portal index), so the player chooses their order. */
  private awakenFinalBoss(id:number){
    if(this.expedition?.curve!==1)return;
    const row=this.finalBossRoster.find(m=>m.id===id&&this.finalBossAlive(m.id,m.gen));
    if(!row||row.awakened)return;
    const rank=Math.min(EXPEDITION_FINAL_STAGES.length,this.finalAwakened+1);
    row.awakened=rank;
    const s=EXPEDITION_FINAL_STAGES[rank-1],w=this.w;
    w.maxHp[id]*=s.hp;w.hp[id]=w.maxHp[id];w.dmg[id]*=s.damage;
  }
  finalStage = 0; // 0 not yet, 1 bosses on the field
  private startFinal() {
    const c = this.c, w = this.w, h = this.heroId;
    const bosses = Object.entries(c.enemies).filter(([id, d]) => d.boss && !BOSS_VARIANT_IDS.includes(id)&&!(HUNT_BOSS_IDS as readonly string[]).includes(id)&&!(CRYSTAL_WARDEN_IDS as readonly string[]).includes(id)).sort((a, b) => a[1].boss! - b[1].boss!).map(([id]) => id);
    const heroDps = w.dmg[h] / Math.max(0.2, w.atkInt[h]), names: string[] = [];
    c.map.gates.forEach((_, gi) => {
      const canonical = bosses[(bosses.length - c.map.gates.length + gi + bosses.length) % bosses.length];
      const variant = this.legacyBalance ? canonical : (this.expedition?.crystalWardens===1?crystalWardenReplacement(canonical,c.enemies):undefined)??(this.expedition?.bossHunt===1?huntReplacement(canonical,c.enemies):undefined)??pickBossVariant(canonical,this.chapter.id,this.wave,true,this.seed,c.enemies);
      const type = names.includes(variant) ? canonical : variant;
      this.spawnEnemy({ at:0, type:this.enemyTypes.indexOf(type), gate:gi, elite:false, bossAs:type===canonical?undefined:c.enemies[canonical].boss });
      const id = this.lastSpawned;
      this.finalBossRoster.push({id,gen:w.gen[id]});
      if (this.tick > this.soloGuardThroughTick) this.waitingBosses.add(id);
      // Tougher than the hero: at least a minute of the hero's own damage to bring down, hits that hurt.
      const hp = this.expedition?.curve===1?w.maxHp[id]*2.5:Math.max(w.maxHp[id] * 2.5, heroDps * 60), dmg = this.expedition?.curve===1?w.dmg[id]*1.5:Math.max(w.dmg[id] * 1.5, w.maxHp[h] * 0.08);
      w.maxHp[id] = w.hp[id] = hp; w.dmg[id] = dmg; w.gold[id] *= 3; names.push(type);
    });
    this.finalStage = 1;
    this.closeFarm();
    this.events.push({ t: 'finalBattle', bosses: names });
  }
  private checkEnd() {
    if (this.state !== 'playing') return;
    if (!this.endless && this.wave >= this.lastWave && !this.queue.length && this.enemyCountAlive() === 0) {
      if (this.finalStage === 0) { this.startFinal(); return; }
      this.state = 'won';
      this.events.push({ t: 'gameOver', won: true, wave: this.wave });
    }
  }
}
