import {drawClassicFarm2d,classicFarmCaption} from './classicFarmArt';
import {forgottenMenuPreview} from './forgottenMenuPreview';
import {installForgottenPortableSave} from './forgottenPortableSaveView';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../../core/src/forgottenWorldSave';
import {installForgottenLands} from './forgottenLandsView';
import {FORGOTTEN_SAVE_KEY} from '../../core/src/forgottenLands';
import {realmRoster,ROSTER_FILTERS,type RosterFilter} from './realmRoster';
import {COMPANION_RECORD_KEY,companionRecordId,companionResult,readCompanionRecords,mergeCompanionRecords,compareCompanion} from './companionRecords';
import {newCompanionTraining,companionCommands,recommendedCompanion,type CompanionOrder,type CompanionPlan} from './companionTraining';
import {STORY_SNAPSHOTS_KEY,readStoryEntries,emptyStoryEntries,captureStoryEntry,storyReplayBase} from './storySnapshots';
import {STORY_ROSTER_KEY,readStoryRoster,storyForHero,persistStorySelection,reconcileIdleStory,rosterWithActive,emptyStoryRoster} from './storyRoster';
import {storyChallengePlan,type StoryChallengeGoal} from './storyChallenge';
import {STORY_CAMPAIGN_RECORD_KEY,campaignRecordId,readCampaignRecords,improveCampaignRecord,campaignStageRecords,campaignCleanCount} from './campaignRecords';
import {storyControlAction,sameStoryAction,type StoryControl,type StoryAction} from './storyControl';
import {contractFollowup,contractNext,guardReadiness,type ContractNext} from './contractGuide';
import {DefenseReturnIntent,defenseCanReturn,defenseThreat, finaleWallThreats,type DefenseThreat,type DefenseRef} from './emergencyDefense';
import {academyTargets,liveAcademyTarget,type AcademyTarget} from './academyTargets';
import {REGIONAL_TIERS,regionalTier as parseRegionalTier,regionalScaling,type RegionalTier} from './regionalChallengeBalance';
import {bossPracticeTarget,type BossPracticeTarget} from './bossPractice';
import {REGIONAL_ACADEMY_KEY,REGIONAL_BOSSES,CRYSTAL_TRIAL_BOSSES,isCrystalTrial,crystalRegionalCollection,regionalTrialScaling,regionalBoss,regionalId,regionalName,regionalCheckpoint,regionalRecords,regionalWin,regionalCollection,regionalRoster,nextRegionalMedal,type RegionalBoss,type RegionalRecords} from './regionalAcademy';
import {PREP_KEY,manualPrep,recommendedPrep,readPrep,prepStyle,prepCommands,type ExpeditionPrep} from './expeditionPrep';
import {GRAND_KEY,GRAND_LEGS,emptyGrand,grandHero,grandChoices,grandContract,grandDifficulty,readGrand,startGrand,bindGrand,bindGrandReplay,advanceGrand,grandRecord,grandResultFromGame,preferredGrand} from './grandJourney';
import {finaleTargets} from './finaleTargets';
import {finaleManaRecovery,finaleThreatRank} from './finaleRecovery';
import {finaleScout} from './finaleScout';
import {exportBackup,readBackup,planBackup,applyBackup,BACKUP_MAX_BYTES} from './profileBackup';
import {FL_ADVENTURE_LEDGER_KEY} from '../../core/src/forgottenAdventureLedger';
import {ACADEMY_KEY,ACADEMY_OLD_KEY,ACADEMY_V2_KEY,academyHistory,ACADEMY_LIMIT,ACADEMY_HEROES,ACADEMY_BOSSES,academyCheckpoint,academyId,academyStage,academyWin,readAcademy,type AcademyBoss,type AcademyRecords} from './academy';
import {TITAN_ACADEMY_KEY,titanTrialId,titanTrialRecord,titanTrialWin,titanCheckpoint,type TitanRecords} from './titanAcademy';
import {TITAN_GAUNTLET_KEY,TITAN_GAUNTLET_ACTIVE_KEY,GAUNTLET_ORDER,GAUNTLET_FULL,GAUNTLET_HP_REST,GAUNTLET_MANA_REST,readGauntlet,gauntletRecords,mergeGauntletRecords,gauntletUnlocked,startGauntlet,nextGauntletBoss,restGauntlet,advanceGauntlet,betterGauntlet,type GauntletRun,type GauntletRecords,type GauntletRest} from './titanGauntlet';
import {GAUNTLET_SHARE_PARAM,gauntletShareLink,parseGauntletShare,parseGauntletShareInput,compareGauntletShare,type GauntletShare} from './titanGauntletShare';
import {adventureGuide,type AdventureGoal} from './adventureGuide';
import {AUTO_DEFENSE_KEY,defenseAssistAllowed,defenseAssistCommand} from './defenseAssist';
import {AUTO_BOON_KEY,chooseBoon,type BoonReason,type BoonRecommendation} from './boonGuide';
import {AUTO_TRAIN_KEY,nextTrainingCommand,storyGrowthOpportunity} from './trainingGuide';
import {AUTO_SCROLL_KEY,autoScrollEligible,scrollSupplyCommand} from './scrollSupply';
import {AUTO_MANA_KEY,autoManaEligible,manaSupplyCommand} from './manaSupply';
import {BossProgressTracker} from './bossProgress';
import {planPermanentStats} from './permanentAllocation';
import {purchaseStatDelta,purchasePreview,itemLevelMods,equippedItemContribution} from './purchasePreview';
import {HERO_LEAGUE_TRIALS,heroLeagueTrial,heroLeagueMedal,heroLeagueProgress} from './heroLeague';
import {trophyMastery} from './titanTrophies';
import {titanHuntPlan,huntPotential,bestHuntRoute,nextTitanEncounter} from './titanHuntPlan';
import {guildJourney} from './guildJourney';
import {expeditionInsights,journalRetryPlan,type JournalScope} from './journalInsights';
import {GUILD_PATROL_KEY,guildPatrolLegs,readGuildPatrol,startGuildPatrol,bindGuildPatrol,guildPatrolLeg,guildPatrolAvailable,advanceGuildPatrol,resetGuildPatrol,guildTeamOK,replaceGuildPatrolHero,type GuildPatrol,type GuildPatrolSeries} from './guildPatrol';
import {recommendGuildTeam,guildHeroReadiness} from './guildPatrolPlan';
import {expeditionMapArt} from './expeditionMap';
import {BastionTempo} from './bastionTempo';
import {HeroTempo} from './heroTempo';
import {AttackTempo,overlappingWarning} from './attackTempo';
import {heroDangerCue,type HeroDangerCue} from './heroDangerCue';
import {OpeningTempo} from './openingTempo';
import {SafeTempoResume} from './safeTempoResume';
import {RepairActivation} from './repairActivation';
import {gearSupplySnapshot,gearSupplyMatches,gearSupplyScrollAvailable,packedGearOffer,packedGearMatches} from './gearSupplyReturn';
import {restoreCombatFocus,inventoryTouchMatches,blockCombatShortcut,ITEM_HOTKEYS,itemHotkeySlot} from './combatInput';
import {BastionDamageWindow} from './bastionDamage';
import {bastionHpQuote} from './bastionHpQuote';
declare const __BUILD__: string;
// Browser game entry point; WebGL with an illustrated tactical fallback.
import { ui } from './uiIcons';
import { drawUnit2d, drawShop2d, drawGate2d, heroArtSize, localHeroPaintIndex } from './battleArt2d';
import {drawClassicShopLabel} from './classicShopLabel';
import { drawStoryGround, drawStoryObstacles, drawFountain2d, drawIslandArt2d } from './storyTerrain2d';
import {laneSnapshot,laneActionKey,laneActionMatches,canReturnToLane,LaneReturnIntent} from './laneDispatch';
import {FarmWatchIntent,farmWatchEligible,farmDefenseDestination,type FarmReturnPlan} from './farmWatch';
import { enemyPriority,reconMarkerHalf,minimapContactPick,type EnemyPriority } from './enemyPriority';
import { drawEnemyPriority } from './enemyPriorityArt';
import { localWave, waveCash } from './waveFeedback';
import { storyObjectivePath } from './storyPath';
import { storyMapPoint,storyMarkerRadius,minimapShopHalf,minimapShopPick } from './storyMinimap';
import { groundTapGoal,fieldTapAt,fieldTapTargetLive,type FieldTap } from './groundTap';
import { directionalImpact, aimOutline, aimTarget, storyClusterRadius, storyDirection, type AimDirection } from './storyAim';
import { STORY_REPLAY_RECORD_KEY, improveReplayRecord, readReplayRecords, replayRecordId, type ReplayScore } from './storyReplayRecords';
import { FROST_RECORD_KEY, readFrostRecords, improveFrostRecord } from './frostRecord';
import { sunkenKeepBriefing } from './sunkenKeepBriefing';
import { fifthMapBriefing,fifthMapChapter } from './fifthMapBriefing';
import {marchDef,marchChoice,marchAid} from './fifthMarches';
import { fifthEnding } from './fifthEnding';
import { FIFTH_KEY, FIFTH_BONUSES, FIFTH_TOTAL, keepEncounters, CAPTURE_RADIUS, BOSS_WARD_RADIUS, INTERCEPT_RADIUS, INTERCEPT_GOLD, ESCORT_SHORT_SPEED, ESCORT_SHELTER_SPEED, ESCORT_SHELTER_HEAL, SUNKEN_STAGE, SUNKEN_NAME, FifthBattle, fifthMission, fifthReplayCheckpoint, fifthReplayChoices, fifthReplayFollowups, fifthReplayWithChoice, lastConvoyAid, hasFourthBeacon, FOURTH_BEACON_STAGE, openedCaptainWard, forgeArmoryAid, ARMORY_ARMOR_REDUCTION, FORGE_ARMORY_STAGE, oasisWaterAid, RESERVE_WATER_STAGE, REFUGE_HEAL_SHARE, RESERVE_WATER_HEAL_EXTRA, HIDDEN_ANCHOR_STAGE, brokeSiegeReserve, SIEGE_RESERVE_STAGE, roadHomeScouts, BROKEN_AMBUSH_STAGE, suppliesGold, readFifth, stages, type FifthCheckpoint, type Marker } from './fifthStrike';
import { installLocalization, displayLocale, t } from './localization';
import { installTacticSchool } from './tacticSchoolView';
import { installFriendlyDuel } from './friendlyDuelView';
import { installArena } from './arenaView';
import { fitsStoryRole, pickQuickBuy, pickStoryCrossShop, pickStoryWornUpgrade, nextQuickBuy, pickLoadoutBuy, pickPassPrep, type QuickBuyChoice } from './quickBuy';
import { EXPEDITION_KEY, ASCENT, emptyExpedition, heroBuild, points, freePoints, parseExpedition, changeStat, changeEquipmentStyle, LOADOUT_SLOTS, saveHeroLoadout, applyHeroLoadout, type LoadoutSlot, awardExpedition, awardContract, regionalContractEligible,regionalContractCount,regionalContractTotal, awardRouteVictory,realmWorldProgress,mergeExpedition,awardHeroFeats,heroFeatMastery,awardCodex,awardTitanTrophies } from './expeditionProfile';
import {codexEntries,codexRole,codexAdvice,codexRoster} from './enemyCodex';
import { ARENA_KEY, ARENA_HEROES, ARENA_CUPS, MASTERY_UNLOCK, readArena } from './arena';
import { PROFILE_KEY, CHAPTER_XP, MILESTONES, STORY_CHAPTER_ENDS, STORY_CHAPTER_XP, ACADEMY_BOSS_XP,TITAN_TRIAL_XP,TITAN_SEAL_XP, awardStory, awardCampaign, readProfile, mastery,journeyProgress,type JourneySources } from './mastery';
import { chapters, content, HUNT_REPLACEMENTS,HUNT_BOSS_IDS,HUNT_BOSS_NAMES,CRYSTAL_WARDEN_NAMES,CRYSTAL_WARDEN_REPLACEMENT,crystalWardenPressure,type HuntBossId, expeditionHeroes, expeditionHeroesV2, expeditionHeroesV3, expeditionHeroesV4, expeditionHeroesV5, expeditionHeroesV6, expeditionHeroesV7, expeditionHeroesV8, expeditionHeroesLera, expeditionHeroesFrost, expeditionHeroesAssassin, expeditionHeroesArcherHard, expeditionHeroesArcherHell, EXPEDITION_FINAL_STAGES, EXPEDITION_FINAL_BASTION_DAMAGE, crystalHeroPressure, sairaSoloPressure, alchemistSoloPressure, leraSoloPressure, expeditionCurvePressure, hellSoloFactor, regionalSoloFactor, heroBalanceSoloFactor, regionalV25Factor, regionalV27Factor, regionalHellCurve, expeditionGroupFactors, expeditionDifficulty, story, farm, academyCourtPalette, legacyDifficulty, WIN_TARGET, DIFFICULTY_IDS, type MapDef } from '@lb/content';
import { HERO_COL, Renderer3D, heroPreviews } from './renderer3d';
import { HERO_ART as LEGACY_HERO_ART } from './heroArt';
import { LATEST_HERO_ART } from './latestHeroArt';
const HERO_ART: Record<string,string>={...LEGACY_HERO_ART,...LATEST_HERO_ART};
import { ABILITY_ART } from './abilityArt';
import { itemIcon } from './itemIcons';
import { describeAbility,localizedAbility,combatAbility } from './abilityText';
import {REVIEW_SKILLS,type SkillUsageReview} from '../../core/src/skillReview';
import {strongestSkillIssue,blockedSkillSummary,previousSkillRun} from './skillCoach';
import {parseBuildCode,encodeBuildCode,buildCodeBudget,applyBuildCode} from './buildCode';

import { getRecord, submitRecord, syncRecords, reloadLocalRecords } from './records';
import { chapterEntry, chapterMatches, nextChapterCheckpoint, checkpointMeta, readChapterCheckpoint, writeChapterCheckpoint, clearChapterCheckpoint, type ChapterCheckpoint } from './campaignCheckpoint';
import { HISTORY_KEY, readHistory, appendRun, localRanking, balanceRankId, expeditionBalanceRankId, rankDifficultyName, classicCoopMode, runReviewForHistory, skillUsageForHistory, runGearForHistory, type RunEntry, type Mode } from './history';
import {readClassicLobbyPlan,classicAuraEligible,classicCoopRule,classicStartRuleValid,CLASSIC_COOP_AURA_RULE} from './classicLobby';
import {relayTransport,readRelayUrl,listRelayRooms,type ListedRelayRoom} from './relayTransport';
import { DELAY, Lockstep, claudeTransport, localTransport, p2pTransport, roomWhy, type NetPeer, type Start, type Transport } from './net';
import {FRIEND_CHALLENGE_KEY,parseChallenge,challengeCode,challengeRun,challengeSpecFromRun,parseChallengeResult,challengeResultCode,readChallengeRecords,recordChallenge,compareChallenge,LEAGUE_TRIALS,leagueTrial,leagueMedal,leagueProgress,leagueSpotlight,type FriendChallenge,type ChallengeScore} from './friendChallenge';
import { clearSave, legacyContent, persist, resume, savedRun, store, syncFromCloud, track, stopTracking, canPersistRun, type SaveMeta } from './save';
import { isMuted, setAudioPaused, setMuted, soundEvents, unlockAudio } from './sfx';
import { EQUIPMENT_STYLES,readEquipmentStyle,chapterEquipment,expeditionGearPaths,newHero,heroStats,reforgeFamily,type EquipmentStyle,type Stats, EXPEDITION_ROUTES,expeditionRouteChapter,routeInfo,routeUnlocked,type ExpeditionRouteId, CONTRACT_IDS,contractUnlocked,contractTier,contractSeals,partyContract,REPAIR_BUDGET,GARRISON_GUARDS,GARRISON_WAVES,STRONGHOLD_LEVELS,STRONGHOLD_TYPES,INTERCEPTOR_REQUIRED,PARTY_WAVES,PARTY_WAVE_CREDIT,PARTY_BOSSES,PARTY_BOSS_SHARE,partyBarrierAbility,PARTY_BARRIER_RADIUS,PARTY_BARRIER_DURATION,RESCUE_SECONDS,RESCUE_RADIUS,RESCUE_RETRY,WARDEN_HEALTH,type ContractId,type ContractProgress, Game, KIND, FLAG, housePos, obstacles, DRAGON_DEPLOY_RANGE, BOOTS, RETURN_SCROLL, RETURN_CHANNEL, RETURN_COOLDOWN, MANA_DRAUGHT,MANA_BELT_MAX,MANA_BELT_COOLDOWN, AUTO_REPAIR_THRESHOLD, AUTO_REPAIR_COOLDOWN, ITEM_SLOTS, PACK_SLOTS, canLearn, EXPEDITION_STAT_CAP, EXPEDITION_WAVES, STAT_KEYS, readBonus, readExpedition, skillsMaxed, canPickTalent, armorReduction, landAt, BOONS, boonDef, boonCount, type SkillKey, type GameEvent, type BastionUpgrade, type Command, type ShopId, type TowerKind, frontierOrder,FIELD_WORK_COST,FIELD_WORK_COUNT,FIELD_WORK_SLOW,FIELD_WORK_SECONDS,RECON_REQUIRED,RECON_SECONDS, type FrontierFormation,HERO_SIGNATURES,evaluateHeroFeats,type HeroFeatFacts,type FeatMetric } from '@lb/core';

const $ = (id: string) => document.getElementById(id)!;
const cv = $('cv') as HTMLCanvasElement, g2 = cv.getContext('2d')!;
const KEYS: SkillKey[] = ['Q', 'W', 'E', 'R'];
let storyAimRing:{game:Game;key:SkillKey;btn:HTMLElement;x:number;y:number;r:number;range:number;half?:number;cancel:boolean;direction?:AimDirection}|null=null;
let companionMatch:Game|null=null,companionOrder:CompanionOrder='defend';
const companionAllyPreferences=new Map<string,string>();
let game: Game | null = null, speed = 1, acc = 0, last = performance.now(), zoom = 1; // mobile starts with a tactical overview; pinch/zoom remains available
let float: { x: number; y: number; s: string; c: string; t: number; big?: boolean; tid?: number; n?: number }[] = [];
let fifth: FifthBattle | null = null;
let fifthBreak:{outcome:'won'|'lost'|'replay'; remaining:number|null}|null=null;
const run = { dmg: 0, gold: 0, start: 0, deaths: 0 };
let historyMemory:RunEntry[] = [];
function saveJournal(entry:RunEntry) {
  try { const saved=readHistory(store().getItem(HISTORY_KEY)); historyMemory=appendRun(saved.concat(historyMemory.filter(x=>!saved.some(y=>y.id===x.id))),entry); store().setItem(HISTORY_KEY,JSON.stringify({version:1,runs:historyMemory})); }
  catch { historyMemory=appendRun(historyMemory,entry); }
}
let rings: { x: number; y: number; r: number; t: number; c: string }[] = [];
let bolts: { x1: number; y1: number; x2: number; y2: number; t: number }[] = []; let boltFrom = { x: 0, y: 0 };
type HeldFieldTap={game:Game;tap:FieldTap};
let joy: { intent?:HeldFieldTap;id: number; ox: number; oy: number; x: number; y: number; t0?: number; far?: boolean } | null = null;
const keys: Record<string, boolean> = {};
let dpr = 1, W = 0, H = 0;
function resize() { dpr = Math.min(matchMedia('(pointer: coarse)').matches ? 1.5 : 2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; } // phones: a lighter overlay (it is redrawn every frame)
addEventListener('resize', resize); resize();
// 3D view by default; the top-down scheme stays available for checking mechanics.
let r3d: Renderer3D | null = null, view3d = true, rendererOffline = false, renderedGame:Game|null=null;
try { r3d = new Renderer3D(document.body); } catch (error) {
  view3d = false;
  console.warn('3D unavailable; using the illustrated 2D renderer.', error);
}
(window as unknown as { __r3d?: unknown; __g?: () => unknown }).__r3d = r3d; (window as unknown as { __g?: () => unknown }).__g = () => game; (window as unknown as { __net?: () => unknown }).__net = () => net; if (r3d) { r3d.zoom = zoom; r3d.resize(); }
addEventListener('resize', () => r3d?.resize());
function setView(v: boolean) {
  const available=!!r3d&&!rendererOffline;
  const next=v&&available;if(next!==view3d){r3d?.resetPresentation(game);renderedGame=null;}view3d=next;
  if(r3d)r3d.canvas.style.display=view3d?'block':'none';
  cv.classList.toggle('overlay',view3d);
  document.body.dataset.renderer=view3d?'3d':'2d';
  const button=$('view') as HTMLButtonElement;
  button.disabled=!available;
  button.textContent=view3d?t('Схема'):available?'3D':'2D';
}
r3d?.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();rendererOffline=true;setView(false);});
r3d?.canvas.addEventListener('webglcontextrestored',()=>{rendererOffline=false;setView(false);});

// ---------- start ----------
const ROLE: Record<string, [string, string]> = {
  saira:['Лунная фехтовальщица','Дуги клинка, парирование, отскок с лечением и движущийся танец луны.'],
  alchemist:['Алхимик','Метает колбы, ослабляет броню врагов, лечит и прикрывает союзников.'],
  vera:['Курьер рубежа','Рывки сквозь строй и щит, чтобы пережить ответ.'], sokol:['Стрелок каменоломен','Рикошеты по врагам в группе и отскок назад.'], niva:['Хранительница сада','Замедляет волны, лечится в роще и укрепляет Бастион.'],
  ravna: ['Дозорная', 'Держит узкие проходы, замедляет волны и защищается щитом.'],
  mirra: ['Грозомерка', 'Цепные разряды и зоны контроля; опасна на расстоянии.'],
  lera: ['Повелительница драконов', 'Огненное дыхание веером, призыв дракончиков, драконья стая.'], roma: ['Громила с крюком', 'Якорный крюк подтягивает врага, удар по палубе, якорная мельница.'], lancer: ['Копейщик', 'Выпад копьём, вихрь, небесное копьё с неба.'], frostwitch: ['Ледяная ведьма', 'Ледяные осколки, заморозка, ледяной щит, вьюга.'], stoneguard: ['Каменный страж', 'Сотрясение, каменная кожа, голем, землетрясение.'],
  warrior: ['Воин', 'Ближний бой, рассечение, оглушения, рывок в толпу.'], archer: ['Лучник', 'Дальний бой, рикошеты и ливень стрел.'],
  mage: ['Маг', 'Огненные шары, ледяная нова, метеор.'], assassin: ['Ассасин', 'Удар в спину, метка смерти, невидимость, клоны.'],
  paladin: ['Паладин', 'Щит веры, освящённая земля, неуязвимость Бастиона.'], necromancer: ['Некромант', 'Армия скелетов, проклятие, костяное копьё.'],
  berserk: ['Берсерк', 'Вихрь секир, вампиризм, прыжок, неистовство.'], shaman: ['Шаманка бурь', 'Цепная молния, тотем лечения, духи-волки, шторм.'],
  engineer: ['Инженер', 'Турели, мины, ремонт Бастиона, механический голем.'], druid: ['Друид', 'Корни, рой ос, облик медведя, древесные стражи.'],
  huntress: ['Охотница', 'Ручной зверь, ловчая сеть, метка добычи, стая.'], chronist: ['Хронист', 'Замедление и остановка времени, откат, ускорение.'] };
const previews: Record<string, string> = { ...heroPreviews(), ...HERO_ART };
const storyMastery=(p:FifthCheckpoint|null,showReward=false)=>{
  const profile=readProfile(store().getItem(PROFILE_KEY));if(!p)return profile;
  const award=awardStory(profile,p.hero,p.stage);
  if(award.earned)try{
    store().setItem(PROFILE_KEY,JSON.stringify(award.profile));
    if(showReward){const reward=F(`Путь героя: +${award.earned} ОМ`,`Hero journey: +${award.earned} MP`);fifthNotice+=' '+reward;tip(reward,3);}
  }catch{/* storage denied; do not promise durable progress */}
  return award.profile;
};
const readMastery = () => storyMastery(readFifth(store().getItem(FIFTH_KEY)));
let titanMemory:TitanRecords={},academyStorageFailed=false,regionalMemory:RegionalRecords={};
const readJourneySources=():JourneySources=>({
  academy:readAcademy(store().getItem(ACADEMY_KEY)),previousAcademy:academyHistory(readAcademy(store().getItem(ACADEMY_OLD_KEY)),readAcademy(store().getItem(ACADEMY_V2_KEY))),
  titans:readTitanCurrent(),regional:readRegionalCurrent(),expedition:parseExpedition(store().getItem(EXPEDITION_KEY))??emptyExpedition()
});
const sharedHeroXp=(id:string)=>journeyProgress(readMastery(),id,readJourneySources()).shared;
installArena($('arena'), $('arenaBtn') as HTMLButtonElement, $('start'), previews, sharedHeroXp, renderMastery,
  (hero, opponent, won, id)=>saveJournal({id,hero,difficulty:'arena',mode:'arena',chapter:0,wave:opponent,level:0,kills:0,won,at:Date.now(),seconds:0}));
installFriendlyDuel($('friendlyDuel'),$('friendlyBtn') as HTMLButtonElement,$('start'),previews);
const refreshTacticLaunch=installTacticSchool($('tacticSchool'),$('tacticBtn') as HTMLButtonElement,$('start'),previews);
(window as unknown as { __previews?: typeof heroPreviews }).__previews = heroPreviews; // debug: large hero renders (reference sheets)
(window as unknown as { __ref?: unknown }).__ref = { itemIcon, content, abil: () => ({ ICON, ABIL_ICON, names, describeAbility }) }; // debug: item reference sheets
$('heroes').innerHTML = Object.entries(content.heroes).map(([id, h]) =>
  `<button data-h="${id}">${previews[id] ? `<img src="${previews[id]}" alt="">` : ''}<span>${h.name}<br><small class="${h.primary}">${ROLE[id]?.[0] ?? id}</small><em>${ROLE[id]?.[1] ?? ''}</em><i class="rec" data-rec="${id}"></i><i class="masteryBadge" data-mastery="${id}"></i></span></button>`).join('');
type ClassicHeroFilter='all'|'str'|'agi'|'int';
let classicHeroFilter:ClassicHeroFilter='all';
const classicHeroFilterLabels=()=>({all:F('Все','All'),str:F('Сила','Strength'),agi:F('Ловкость','Agility'),int:F('Интеллект','Intelligence')});
function renderClassicHeroFilter(){
 const labels=classicHeroFilterLabels();let shown=0;
 for(const b of Array.from($('heroes').querySelectorAll<HTMLButtonElement>('[data-h]'))){
  const primary=content.heroes[b.dataset.h!]?.primary;b.hidden=classicHeroFilter!=='all'&&primary!==classicHeroFilter;
  if(!b.hidden)shown++;if(primary)b.title=F('Основная характеристика: ','Primary attribute: ')+labels[primary];
 }
 for(const b of Array.from($('heroClassFilters').querySelectorAll<HTMLButtonElement>('[data-hero-class-filter]'))){
  const key=b.dataset.heroClassFilter as ClassicHeroFilter;
  const count=Object.values(content.heroes).filter(h=>key==='all'||h.primary===key).length;
  b.textContent=labels[key]+' · '+count;b.setAttribute('aria-pressed',String(key===classicHeroFilter));
 }
 $('heroClassFilters').setAttribute('aria-label',F('Фильтр по основной характеристике','Filter heroes by primary attribute'));
 $('heroClassCount').textContent=F('Показано героев: ','Heroes shown: ')+shown+'/'+Object.keys(content.heroes).length;
}
$('heroClassFilters').addEventListener('click',e=>{
 const key=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-hero-class-filter]')?.dataset.heroClassFilter;
 if(key==='all'||key==='str'||key==='agi'||key==='int'){classicHeroFilter=key;renderClassicHeroFilter();}
});
addEventListener('lb-language-change',renderClassicHeroFilter);
renderClassicHeroFilter();
const masterySelect=$('masteryHero') as HTMLSelectElement;
masterySelect.innerHTML=Object.entries(content.heroes).map(([id,h])=>`<option value="${id}">${h.name}</option>`).join('');
function renderGuildJourney(data:ReturnType<typeof guildJourney>){
 const panel=$('guildJourney'),next=data.goals.find(g=>!g.complete),text=(id:string,value:string)=>{$(id).textContent=value;};
 text('guildTitle',F('Гильдия героев','Hero guild')+' · '+data.completed+'/'+data.goals.length);
 text('guildStats',F(`Героев с достижениями: ${data.active}/${data.roster.length} · всего ${data.total} ОМ`,`Heroes with achievements: ${data.active}/${data.roster.length} · total ${data.total} MP`));
 const rule=(g:typeof data.goals[number])=>g.id==='schools'?F('Сила, ловкость, интеллект: по герою с 100 ОМ','Strength, agility, intellect: one hero at 100 MP each'):F(`${g.target} героев с ${g.threshold} ОМ`,`${g.target} heroes at ${g.threshold} MP`);
 $('guildGoals').innerHTML=data.goals.map(g=>`<article data-guild-goal="${g.id}" data-complete="${g.complete}"><b>${g.complete?'✓ ':''}${F(g.ru,g.en)} · ${g.count}/${g.target}</b><small>${rule(g)}</small><progress max="${g.target}" value="${g.count}"></progress></article>`).join('');
 const candidate=(id:string,detail:string)=>`<button type="button" data-guild-hero="${id}"><img alt="" src="${previews[id]}"><span><b>${escapeHtml(t(content.heroes[id].name))}</b><small>${escapeHtml(detail)}</small></span></button>`;
 text('guildNextTitle',next?F('Ближайшие герои для цели: ','Closest heroes for: ')+F(next.ru,next.en):F('Все знаки гильдии получены!','All guild badges earned!'));
 $('guildNext').innerHTML=(next?.candidates??[]).map(c=>candidate(c.id,F(`Осталось ${c.remaining} ОМ`,`${c.remaining} MP left`))).join('');
 text('guildRosterTitle',F('Все герои','All heroes')+' · '+data.roster.length);
 const ranks=[F('Новобранец','Recruit'),F('Дозорный','Warden'),F('Защитник','Defender'),F('Ветеран','Veteran'),F('Хранитель','Guardian'),F('Легенда','Legend')];
 $('guildRoster').innerHTML=data.roster.slice().sort((a,b)=>b.xp-a.xp||a.id.localeCompare(b.id)).map(h=>candidate(h.id,ranks[h.level-1]+' · '+h.xp+F(' ОМ',' MP'))).join('');
 text('guildPatrolLaunch',F('Играть в Дозор гильдии','Play Guild Patrol'));
 $('guildPatrolLaunch').onclick=()=>{openRealm();$('guildPatrol').scrollIntoView({block:'start'});};
 text('guildInfo',F('Знаки гильдии открываются за достижения разных героев. Это постоянная коллекция, а не боевой бонус.','Guild badges unlock through achievements across different heroes. These are permanent milestones, not combat bonuses.'));
 panel.onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-guild-hero]');if(!b?.dataset.guildHero)return;masterySelect.value=b.dataset.guildHero;renderMastery();$('masteryDetail').scrollIntoView({block:'nearest'});};
}
function regionalTitle(rank:number){return rank===4?F('Легенда регионов','Regional legend'):rank===3?F('Чемпион регионов','Regional champion'):rank===2?F('Ветеран регионов','Regional veteran'):rank===1?F('Дозорный регионов','Regional sentinel'):F('Путь претендента','Contender path');}
function renderMastery() {
  dispatchEvent(new Event('lb-adventure-refresh'));
  refreshGrandLaunch();refreshTacticLaunch();
  $('profileBackupTitle').textContent=F('Резервная копия профиля','Profile backup');
  $('profileBackupHint').textContent=F('Скачай файл, чтобы переносить прогресс, рекорды, повторы дуэлей, отметки Школы тактики, рубежи Великого похода, постоянных героев и контрольные точки всех героев и исходное снаряжение этапов между устройствами. Альбом приключений Забытых земель (памятные медали и лучшие результаты) тоже входит в копию. Сам мир Забытых земель, активная оборона и незавершённый поход остаются в этом браузере. Это не облачная синхронизация.','Download a file to move progress, records, duel replays, Tactical School marks, Grand Expedition frontiers, permanent heroes and all heroes’ story checkpoints and original mission gear across devices. The Forgotten Lands adventure album (commemorative medals and best records) is included. The Forgotten Lands world itself, active defense and unfinished expeditions stay in this browser. This is not cloud sync.');
  $('profileExport').textContent=F('Скачать профиль','Download profile');
  $('profileImportBtn').textContent=F('Восстановить профиль','Restore profile');
  const profile=readMastery(),sources=readJourneySources(),arena=readArena(store().getItem(ARENA_KEY),id=>journeyProgress(profile,id,sources).shared),id=masterySelect.value,m=mastery(profile,arena,id,sources);
  renderGuildJourney(guildJourney(profile,arena,sources));
  let trained=0;
  for(const badge of Array.from(document.querySelectorAll<HTMLElement>('#heroes [data-mastery]'))) {
    const x=mastery(profile,arena,badge.dataset.mastery!,sources);
    if(x.xp) trained++;
    badge.textContent=x.xp?`${x.rank} · ${x.xp} ОМ`:'';
  }
  $('masteryCount').textContent=trained?`· героев с прогрессом: ${trained}`:'';
  const marks=profile.campaign[id]??{};
  const map=chapters.find(c=>!marks[c.id]?.won)??chapters.find(c=>(marks[c.id]?.wave??0)<50);
  const nextWave=map&&MILESTONES.find(([wave])=>(marks[map.id]?.wave??0)<wave);
  const goal=!map?'Все цели кампании выполнены.':nextWave?`${map.name}: очистить ${nextWave[0]}-ю волну (+${nextWave[1]} ОМ)`:`${map.name}: победить боссов главы (+${CHAPTER_XP} ОМ)`;
  const b=m.next?`До «${m.next[1]}»: ${m.next[0]-m.xp} ОМ`:'Высший ранг';
  const arenaHero=Object.prototype.hasOwnProperty.call(ARENA_HEROES,id);
  const style=arenaHero?`<small>${m.xp>=MASTERY_UNLOCK?'Второй стиль на арене открыт.':`Второй стиль на арене через ${MASTERY_UNLOCK-m.xp} ОМ.`}</small>`:'';
  const row=(key:string,title:string,score:number,detail:string,label:string,disabled=false)=>
    `<button type="button" class="journeySource" data-journey="${key}" ${disabled?'disabled':''}><span><b>${title}</b><small>${detail}</small></span><span><strong>${score} ${F('ОМ','MP')}</strong><small>${label}</small></span></button>`;
  const challenge=storyChallengePlan(id,storyForHero(store(),id),savedCampaignRecords(),savedReplayRecords(),readStoryEntries(store().getItem(STORY_SNAPSHOTS_KEY))??emptyStoryEntries());
  const storyGoal=m.storyChapters>=STORY_CHAPTER_ENDS.length?F('Все главы пройдены','All chapters complete'):F(`Следующая глава +${STORY_CHAPTER_XP} ОМ`,`Next chapter +${STORY_CHAPTER_XP} MP`);
  const academyGoal=m.academyCleared>=3?F('Знак мастера получен','Master seal earned'):F(`Победи нового босса +${ACADEMY_BOSS_XP} ОМ`,`Beat a new boss +${ACADEMY_BOSS_XP} MP`);
  const titanGoal=m.titansCleared===HUNT_BOSS_IDS.length?F('Знак охотника получен','Hunter seal earned'):m.titansCleared===HUNT_BOSS_IDS.length-1?F(`Последний титан +${TITAN_TRIAL_XP+TITAN_SEAL_XP} ОМ`,`Final Titan +${TITAN_TRIAL_XP+TITAN_SEAL_XP} MP`):F(`Новый титан +${TITAN_TRIAL_XP} ОМ`,`New Titan +${TITAN_TRIAL_XP} MP`);
  const routeGoal=(m.routeCount>=EXPEDITION_ROUTES.length?F('Все маршруты пройдены','All routes cleared'):F('Новый маршрут или уровень контракта','New route or contract tier'))+F(' · подвиги ',' · feats ')+heroFeatMastery(heroBuild(loadExpedition(),id))/20+'/8'+F(' · трофеи ',' · trophies ')+m.trophyCount+'/5';
  const ar=arenaHero?arena.heroes[id as keyof typeof arena.heroes]:null;
  const regional=readRegionalCurrent(),collection=regionalCollection(regional,id),roster=regionalRoster(regional),crystal=crystalRegionalCollection(regional,id);
  const crystalGoal=crystal.next?F('Следующая цель: ','Next goal: ')+t(regionalName(crystal.next.boss).ru)+' · '+regionalTierLabel(crystal.next.tier):F('Печать кристаллов получена','Crystal seal earned');
  $('masteryDetail').innerHTML=`<b>${m.rank} · ${m.xp} ${F('ОМ','MP')}</b><progress aria-label="${F('До следующего ранга','Until next rank')}" max="${m.next?m.next[0]-m.floor:1}" value="${m.next?m.xp-m.floor:1}"></progress><small>${b}</small>
    <div class="journeySources">${row('campaign',F('Оборона Бастиона','Bastion defense'),m.campaign,goal,F('К герою','Hero'))}
    ${row('story',F('Сюжет · ','Story · ')+m.storyChapters+'/7',m.story,storyGoal,F('К главам','Chapters'))}
    <button type="button" class="journeySource" data-journey="story-challenge" ${challenge.next?`data-stage="${challenge.next.stage}" data-choice="${challenge.next.choice}"`:'disabled'}><span><b>${F('Испытания сюжета','Story challenges')}</b><small>${F('Без падений в кампании: ','Flawless campaign: ')}${challenge.cleanOriginal}/${FIFTH_TOTAL} · ${F('повторы: ','replays: ')}${challenge.cleanReplays}</small><small>${challenge.next?escapeHtml(storyChallengeLabel(challenge.next)):challenge.available?F('Все доступные варианты пройдены без падений','All available variants cleared flawlessly'):F('Нужна контрольная точка этого героя','This hero needs a story checkpoint')}</small></span><span><strong>${challenge.covered}/${challenge.available}</strong><small>${F('вариантов','variants')}</small></span></button>
    ${row('academy',F('Академия · ','Academy · ')+m.academyCleared+'/3',m.academy,academyGoal,F('К боссам','Bosses'))}
    ${row('titans',F('Академия титанов · ','Titan Academy · ')+m.titansCleared+'/5',m.titans,titanGoal,F('К титанам','Titans'))}
    <button class="journeySource" type="button" data-journey="regional"><span><b>${F('Региональная арена','Regional arena')} · ${regionalTitle(collection.rank)}</b><small>${F('Коллекция всех героев: ','Roster collection: ')}${roster.stars}/${Object.keys(content.heroes).length*32} ★</small></span><span><strong>${collection.stars}/32 ★</strong><small>${F('К испытаниям','Trials')}</small></span></button>
    ${row('crystal',F('Хрустальные хранители · ','Crystal Wardens · ')+m.crystalStars+'/16 ★',m.crystal,crystalGoal,F('К хранителям','Wardens'))}
    ${row('expedition',F('Походы · ','Expeditions · ')+m.routeCount+'/'+EXPEDITION_ROUTES.length,m.expedition,routeGoal,F('К походам','Routes'))}
    ${row('arena',F('Арена','Arena'),m.duel,ar?F(`Победы: ${ar.wins} · Кубки: ${ARENA_CUPS.filter(c=>ar.cups?.[c.id]).length}/${ARENA_CUPS.length}`,`Wins: ${ar.wins} · Cups: ${ARENA_CUPS.filter(c=>ar.cups?.[c.id]).length}/${ARENA_CUPS.length}`):F('Этот герой пока не участвует','This hero does not duel yet'),F('К дуэлям','Duels'),!arenaHero)}</div>
    <small>${F('Новые результаты открывают ранги и стили на арене. Повтор одной главы, босса или уже полученного ранга контракта не удваивает награду.','New feats unlock ranks and arena styles. Repeating a chapter, boss or already earned contract tier does not double the reward.')}</small>${style}`;
}
function earnMastery(g:Game,cleared:number,won=false) {
  if(companionMatch===g||fifth?.g===g || g.expedition || g.endless) return 0;
  const id=g.heroClassOf(net?me:0), {profile,earned}=awardCampaign(readMastery(),id,g.chapter.id,cleared,won);
  if(!earned) return 0;
  try { store().setItem(PROFILE_KEY,JSON.stringify(profile)); } catch { return 0; }
  masterySelect.value=id;
  renderMastery();
  return earned;
}
masterySelect.addEventListener('change',renderMastery);
$('masteryDetail').addEventListener('click',e=>{
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-journey]');if(!b||b.disabled)return;
  const id=masterySelect.value;
  switch(b.dataset.journey){
    case 'academy':openAcademy();academyPicker.value=id;renderAcademy();break;
    case 'titans':openAcademy();academyPicker.value=id;renderAcademy();($('academyTrials').querySelector<HTMLElement>('[data-titan][data-cleared="0"]')??$('academyTrials').querySelector<HTMLElement>('[data-titan]'))?.scrollIntoView({block:'nearest'});break;
    case 'crystal':openAcademy();academyPicker.value=id;selectedRegionalTier=crystalRegionalCollection(readRegionalCurrent(),id).next?.tier??'hell';renderAcademy();$('crystalAcademyHead').scrollIntoView({block:'start'});break;
    case 'regional':openAcademy();academyPicker.value=id;selectedRegionalTier=regionalCollection(readRegionalCurrent(),id).next?.tier??'hell';renderAcademy();$('regionalArenaHead').scrollIntoView({block:'start'});break;
    case 'expedition':realmHero.value=id;openRealm();break;
    case 'story-challenge':{
      const p=storyChallengePlan(id,storyForHero(store(),id),savedCampaignRecords(),savedReplayRecords(),readStoryEntries(store().getItem(STORY_SNAPSHOTS_KEY))??emptyStoryEntries()).next;
      if(!p||String(p.stage)!==b.dataset.stage||p.choice!==b.dataset.choice){renderMastery();break;}
      if(fifthMemory?.hero!==id){selectStoryHero(id);if(fifthMemory?.hero!==id)break;}
      fifthReplayReturn=null;runFifth(p.checkpoint,false,p.stage);break;
    }
    case 'story':selectStoryHero(id);break;
    case 'arena':$('arenaBtn').click();$('arena').querySelector<HTMLButtonElement>(`[data-ar="hero:${id}"]`)?.click();break;
    case 'campaign':{classicHeroFilter='all';renderClassicHeroFilter();const tag=$('heroes').querySelector<HTMLElement>(`button[data-h="${id}"]`);tag?.scrollIntoView({block:'center',behavior:'smooth'});tag?.focus({preventScroll:true});break;}
  }
});
addEventListener('storage',e=>{if(e.key===PROFILE_KEY||e.key===ARENA_KEY||e.key===ACADEMY_KEY||e.key===ACADEMY_OLD_KEY||e.key===ACADEMY_V2_KEY||e.key===TITAN_ACADEMY_KEY||e.key===REGIONAL_ACADEMY_KEY||e.key===EXPEDITION_KEY||e.key===FIFTH_KEY||e.key===STORY_ROSTER_KEY||e.key===STORY_CAMPAIGN_RECORD_KEY||e.key===STORY_REPLAY_RECORD_KEY||e.key===GRAND_KEY||e.key==='lb_tactical_school_v1')renderMastery();});
addEventListener('lb-menu-refresh',renderMastery);
renderMastery();
$('heroes').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  const endless=($('endless') as HTMLInputElement).checked;
  if((savedRun()||(!endless&&nextRun()))&&!confirm(F('Начать новую игру? Текущий незавершённый бой будет заменён.'+(!endless?' Контрольная точка кампании тоже заменится.':' Сохранённая глава кампании останется.'),'Start a new game? The unfinished battle will be replaced.'+(!endless?' The campaign checkpoint will also be replaced.':' The campaign checkpoint will stay.'))))return;
  classicHeroFilter='all';renderClassicHeroFilter();
  unlockAudio();
  run.dmg = 0; run.gold = 0; run.deaths = 0; run.start = performance.now();
  startRun({ seed: (Math.random() * 1e9) | 0, hero: b.dataset.h!, difficulty: ($('diff') as HTMLSelectElement).value, endless: ($('endless') as HTMLInputElement).checked, adaptive: adaptOn(), waves: wavesOn(),campaignSoloV5:true,campaignSoloV6:true });
  if (matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* not allowed here */ });
  if(game)beginTutorial(game);
});
function startRun(meta: SaveMeta,initial:Command[] = []) {
  game = new Game(meta.seed, meta.hero, meta.legacyBalance?legacyContent:undefined, { legacyBalance:meta.legacyBalance,campaignHeroTuning:meta.campaignHeroTuning,campaignDifficultyRevision:meta.campaignDifficultyRevision??true,campaignSoloV5:meta.campaignSoloV5===true,campaignSoloV6:meta.campaignSoloV6===true, difficulty: meta.difficulty, endless: meta.endless, chapter: meta.chapter, carry: meta.carry, adaptive: meta.adaptive, waves: meta.waves, expedition:meta.expedition }); float = [];
  track(game, meta);for(const cmd of initial)game.push(cmd);
  const cp=chapterEntry(game,meta);if(cp){rememberChapter(cp);if(!$('chapterStorageWarning').hidden)tip(F('Сохранение недоступно: не закрывайте вкладку.','Saving is unavailable: keep this tab open.'),7);}
  persist(true); // make a new chapter resumable before the first tick
  $('start').hidden = true; $('end').hidden = true; buildSkills(); setPaused(false);
  if(!game.expedition)storyOnStart(meta.chapter ?? 1, meta.hero, !!meta.endless);
  if (game.expedition) { beginTutorial(game); const c=game.expeditionContract();tip(game.expedition.friendChallenge!==undefined?F('Испытание друзей: равные условия, 10 волн, отдельный результат.','Friend challenge: equal conditions, 10 waves, separate result.'):c?contractName(c.id)+' · '+contractRule(c.id)+(c.id==='recon'?F('. Бирюзовые ромбы на карте — разведывательные посты.','. Cyan diamonds are survey posts.'):c.id==='scout'||c.id==='champion'?F('. Лагерь — золотое кольцо на карте.','. Camp: gold ring on the map.'):''):F('Поход: 10 волн. Постоянные очки останутся у героя.','Expedition: 10 waves. Permanent points stay with the hero.'),c||game.expedition.friendChallenge!==undefined?5:2.8); }
  if ((meta.chapter ?? 1) > 1) { tut.step = -1; banner(game.chapter.name); tip(`Новая карта: герой, предметы и золото с вами. В магазинах — ${game.chapter.id >= 5 ? 'солнечные' : game.chapter.id >= 4 ? 'первородные' : game.chapter.id >= 3 ? 'божественные' : 'мифические'} предметы и великие книги.${game.chapter.onHit ? ' ' + game.chapter.onHit.name : ''}`, 6); }
}
/** After a won chapter: the next map with the same hero, items, gold and Bastion upgrades. */
$('nextMap').onclick = () => {
  if (!game || game.state !== 'won') return;
  if (net) { doCoopNext(); return; }
  const g = game, diff = g.difficultyId;
  run.dmg = 0; run.gold = 0; run.deaths = 0; run.start = performance.now();
  startRun({ seed: (Math.random() * 1e9) | 0, hero: g.heroClassOf(0), difficulty: diff, legacyBalance:g.legacyBalance,campaignHeroTuning:g.campaignHeroTuning,campaignDifficultyRevision:g.campaignDifficultyRevision,campaignSoloV5:g.campaignSoloV5,campaignSoloV6:g.campaignSoloV6, endless: false, chapter: g.chapter.id + 1, carry: g.carryOut(), adaptive: g.adaptive, waves: g.lastWave - g.chapter.waveOffset });
};
const modeNames:Record<Mode,string>={solo:'Кампания',endless:'Бесконечный',coop:'Кооператив','coop-endless':'Кооп: бесконечный',arena:'Арена',expedition:'Поход','expedition-coop':'Поход с друзьями'};
const journalModeName=(mode:Mode)=>F(modeNames[mode],({solo:'Campaign',endless:'Endless',coop:'Cooperative','coop-endless':'Co-op endless',arena:'Arena',expedition:'Expedition','expedition-coop':'Shared expedition'} as Record<Mode,string>)[mode]);
function journalRuleName(key:string):string {
 const russian=rankDifficultyName(key);
 if(!russian||displayLocale()==='ru-RU')return russian;
 const [prefix,tier]=key.split('-'),label=({easy:'Easy',normal:'Normal',hard:'Hard',hell:'Hell'} as Record<string,string>)[tier??prefix];
 return label?label+' ('+(tier?'rules '+prefix:'legacy balance')+')':russian;
}
function selectValue(id:string) { return ($(id) as HTMLSelectElement).value; }
let rankMode=false;
const diffOptions=DIFFICULTY_IDS.map(id=>`<option value="${id}"${id==='normal'?' selected':''}>${content.difficulty[id].name}</option>`).join('');
$('journalDiff').innerHTML=DIFFICULTY_IDS.filter(id=>id!=='easy').map(id=>`<option value="${balanceRankId(id,false,true,true,true,true)}"${id==='normal'?' selected':''}>${rankDifficultyName(balanceRankId(id,false,true,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${balanceRankId(id,false,true,true,true)}">${rankDifficultyName(balanceRankId(id,false,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${balanceRankId(id,false,true,true)}">${rankDifficultyName(balanceRankId(id,false,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="coop37-${id}">${rankDifficultyName('coop37-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp30-${id}">${rankDifficultyName('exp30-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp31-${id}">${rankDifficultyName('exp31-'+id)}</option>`).join('')
    +(['hard','hell'] as const).map(id=>`<option value="exp33-${id}">${rankDifficultyName('exp33-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp32-${id}">${rankDifficultyName('exp32-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp29-${id}">${rankDifficultyName('exp29-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.filter(id=>id!=='hell').map(id=>`<option value="exp28-${id}">${rankDifficultyName('exp28-'+id)}</option>`).join('')
   +`<option value="exp27-hard">${rankDifficultyName('exp27-hard')}</option>`
   +DIFFICULTY_IDS.map(id=>`<option value="exp26-${id}">${rankDifficultyName('exp26-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp25-${id}">${rankDifficultyName('exp25-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp24-${id}">${rankDifficultyName('exp24-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp23-${id}">${rankDifficultyName('exp23-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp22-${id}">${rankDifficultyName('exp22-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp21-${id}">${rankDifficultyName('exp21-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp20-${id}">${rankDifficultyName('exp20-'+id)}</option>`).join('')
   +'<option value="exp19-hell">'+rankDifficultyName('exp19-hell')+'</option>'
   +DIFFICULTY_IDS.filter(id=>id!=='hell').map(id=>`<option value="exp18-${id}">${rankDifficultyName('exp18-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp17-${id}">${rankDifficultyName('exp17-'+id)}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="exp16-${id}">${rankDifficultyName('exp16-'+id)}</option>`).join('')
   +'<option value="exp15-hell">'+rankDifficultyName('exp15-hell')+'</option>'
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true,false,false,false,true,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true,false,false,false,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true,false,false,false,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true,false,false,false,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true,true,true,true,false,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true,true,true,true,false,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true,false,false,false,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true,false,false,false,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true,true,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true,true))}</option>`).join('')
   +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true,true))}</option>`).join('')
  +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id,true)}">${rankDifficultyName(expeditionBalanceRankId(id,true))}</option>`).join('')
  +DIFFICULTY_IDS.map(id=>`<option value="${expeditionBalanceRankId(id)}">${rankDifficultyName(expeditionBalanceRankId(id))}</option>`).join('')
  +DIFFICULTY_IDS.map(id=>`<option value="${balanceRankId(id,false,true)}">${rankDifficultyName(balanceRankId(id,false,true))}</option>`).join('')
  +DIFFICULTY_IDS.map(id=>`<option value="${balanceRankId(id,false)}">${rankDifficultyName(balanceRankId(id,false))}</option>`).join('')
  +Object.keys(legacyDifficulty).map(id=>`<option value="${id}">${rankDifficultyName(id)}</option>`).join('');
$('journalMap').innerHTML=chapters.map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('')+'<option value="6">Затопленная крепость</option><option value="7">Хрустальный перевал</option>';
function renderJournalInsights(rows:RunEntry[]){
 const panel=$('journalInsights'),scope=($('insightScope') as HTMLSelectElement).value as JournalScope,heroSelect=$('insightHeroFilter') as HTMLSelectElement,routeSelect=$('insightRouteFilter') as HTMLSelectElement;
 const selectedHero=heroSelect.value,selectedFilterRoute=routeSelect.value;
 const opt=(v:string,n:string)=>'<option value="'+escapeHtml(v)+'">'+escapeHtml(n)+'</option>';
 Hh('insightHeroFilter',opt('',F('Все герои','All heroes'))+Object.entries(content.heroes).map(([id,h])=>opt(id,t(h.name))).join(''));
 Hh('insightRouteFilter',opt('',F('Все земли','All regions'))+EXPEDITION_ROUTES.map(r=>opt(String(r.chapter),routeName(r.id))).join(''));
 heroSelect.value=Object.hasOwn(content.heroes,selectedHero)?selectedHero:'';routeSelect.value=EXPEDITION_ROUTES.some(r=>String(r.chapter)===selectedFilterRoute)?selectedFilterRoute:'';
 const x=expeditionInsights(rows,scope,{...(heroSelect.value?{hero:heroSelect.value}:{}),...(routeSelect.value?{chapter:Number(routeSelect.value)}:{})});
 T('insightHeroLabel',F('Герой','Hero'));T('insightRouteLabel',F('Карта','Region'));T('insightRecentTitle',F('Последние 5 походов в выборке','Latest 5 expeditions in this selection'));
 T('insightTitle',F('Мои походы: статистика','My expeditions: statistics'));
 T('insightScopeCurrent',F('Текущий баланс','Current balance'));T('insightScopeAll',F('Все версии','All versions'));
 T('insightIntro',F('Только завершённые одиночные походы этого профиля. Фильтры относятся к статистике, не к общему журналу.','Completed solo expeditions from this profile only. Filters affect these statistics, not the full journal.'));
 const pct=(won:number,played:number)=>played?Math.round(100*won/played)+'%':'—';
 const rate=(won:number,played:number)=>`<b>${pct(won,played)}</b><small>${won}/${played} ${F('побед','wins')}</small>`;
 $('insightRates').innerHTML=x.tiers.map(tier=>'<article data-insight-tier="'+tier.level+'"><span>'+escapeHtml(t(content.difficulty[tier.level].name))+'</span>'+rate(tier.wins,tier.played)+'<progress max="'+Math.max(1,tier.played)+'" value="'+tier.wins+'"></progress></article>').join('');
 T('insightTotal',x.played?F(`Всего: ${x.wins} из ${x.played} побед (${pct(x.wins,x.played)})`,`Total: ${x.wins} of ${x.played} wins (${pct(x.wins,x.played)})`):F('Пока нет завершённых походов в этой выборке.','No completed expeditions in this selection.'));
 const recent=$('insightRecent');recent.innerHTML=x.recent.length?x.recent.map((r,index)=>{
  const route=EXPEDITION_ROUTES.find(x=>x.chapter===r.chapter);
  const title=t(content.heroes[r.hero].name)+' · '+(route?routeName(route.id):F('Карта ','Map ')+r.chapter)+' · '+journalRuleName(r.difficulty);
  return '<article data-insight-result="'+(r.won?'win':'loss')+'"><b>'+escapeHtml(r.won?F('Победа','Victory'):F('Поражение','Defeat'))+' · '+F('волна ','wave ')+r.wave+'</b><small>'+escapeHtml(title)+' · '+escapeHtml(new Date(r.at).toLocaleDateString(displayLocale()))+'</small>'+(!savedRun(true)&&journalRetryPlan(r)&&routeUnlocked(journalRetryPlan(r)!.route,realmWorldProgress(loadExpedition()))?'<button type="button" data-insight-retry="'+index+'">'+F('Повторить по новым правилам','Revisit with current rules')+'</button>':'')+'</article>';
 }).join(''):'<small>'+F('Нет результатов по этим фильтрам.','No results for these filters.')+'</small>';
 recent.onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-insight-retry]');if(!b||savedRun(true))return;const r=x.recent[Number(b.dataset.insightRetry)],p=r&&journalRetryPlan(r);if(!p||!routeUnlocked(p.route,realmWorldProgress(loadExpedition())))return;
  journalClose();realmHero.value=p.hero;realmDiff.value=p.difficulty;selectedRoute=p.route;selectedContract=undefined;frontierPreference=false;huntPreference=false;try{store().setItem('lb_frontier_orders','0');store().setItem('lb_boss_hunt','0');}catch{}openRealm();$('realmWorld').setAttribute('open','');$('realmWorld').scrollIntoView({block:'start'});T('realmMsg',F('Герой, карта и сложность выбраны из истории. Новый поход — по текущим правилам.','Hero, map and difficulty selected from history. New run uses current rules.'));};
 T('insightHeroTitle',F('Результаты героев','Hero results'));
 $('insightHeroes').innerHTML=x.heroes.map(h=>'<div data-insight-hero="'+h.id+'"><span>'+escapeHtml(t(content.heroes[h.id].name))+'</span><small>'+h.wins+'/'+h.played+' · '+pct(h.wins,h.played)+' · '+F('волна ','wave ')+h.bestWave+'</small><button type="button" data-insight-open="'+h.id+'">'+F('К герою','Hero')+'</button></div>').join('');
 const enemy=x.threat&&codexRoster[x.threat.id];
 $('insightReview').innerHTML='<b>'+F('Разбор поражений','Loss review')+'</b><small>'+F(`Есть данные по ${x.reviewed} поражениям.`,`Review data for ${x.reviewed} losses.`)+'</small>'+(enemy&&x.threat?'<small>'+escapeHtml(t(enemy.name)+' · '+F(`чаще всего был главным источником урона стенам (${x.threat.count} боёв)`,`most frequent top source of wall damage (${x.threat.count} battles)`))+'</small>':'')+(x.worstWave?'<small>'+F('Чаще всего самая тяжёлая волна: ','Most frequent toughest wave: ')+(x.worstWave[0]||F('до первой','before the first'))+' · '+x.worstWave[1]+F(' боёв',' battles')+'</small>':'');
 panel.querySelector<HTMLElement>('#insightHeroes')!.onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-insight-open]');if(!b?.dataset.insightOpen)return;journalClose();realmHero.value=b.dataset.insightOpen;openRealm();};
}
function renderJournal(){
  let rows=historyMemory;
  try { const actual=readHistory(store().getItem(HISTORY_KEY));rows=[...actual,...historyMemory.filter(x=>!actual.some(y=>y.id===x.id))]; } catch { /* use current session */ }
  renderJournalInsights(rows);
  const mode=selectValue('journalMode') as Mode, arena=mode==='arena',groupMode=mode==='expedition-coop',expMode=groupMode||mode==='expedition';
  const diffSelect=$('journalDiff') as HTMLSelectElement;
  const mapSelect=$('journalMap') as HTMLSelectElement,extra=mapSelect.querySelector<HTMLOptionElement>('option[value="6"]')!,crystal=mapSelect.querySelector<HTMLOptionElement>('option[value="7"]')!;
  extra.textContent=F('Затопленная крепость','Sunken Keep');extra.hidden=extra.disabled=!expMode;crystal.textContent=F('Хрустальный перевал','Crystal Pass');crystal.hidden=crystal.disabled=!expMode;
  if(['6','7'].includes(mapSelect.value)&&!expMode)mapSelect.value='1';

  for(const o of Array.from(diffSelect.options)){const expedition=/^exp(?:[2-9]|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33)-/.test(o.value),groupOnly=/^exp(?:8|9|10|13)-/.test(o.value);o.hidden=o.disabled=/^coop37-/.test(o.value)&&mode!=='coop'||/^v[56]-/.test(o.value)&&mode!=='solo'||expedition&&!expMode||groupOnly&&!groupMode||/^exp(?:11|12|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33)-/.test(o.value)&&groupMode||o.value==='exp15-hell'&&!['1','4'].includes(mapSelect.value)||o.value.startsWith('exp29-')&&mapSelect.value!=='7';}
  if(diffSelect.selectedOptions[0]?.disabled){const id=diffSelect.value.replace(/^(coop37-|v[23456]-|exp(?:[2-9]|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33)-)/,'');diffSelect.value=expMode?expeditionBalanceRankId(id,true,true,true,true,true,groupMode,groupMode,groupMode,!groupMode,true,!groupMode,!groupMode&&['1','4'].includes(mapSelect.value),false,false,!groupMode&&id!=='hell',!groupMode&&id==='hell',false,!groupMode,!groupMode,!groupMode,!groupMode,!groupMode,!groupMode,!groupMode&&id==='hard'):balanceRankId(id,false,mode==='solo'||mode==='coop',mode==='solo'||mode==='coop',mode==='solo',mode==='solo');}
  for(const o of Array.from(diffSelect.options))o.textContent=journalRuleName(o.value);
  const diff=diffSelect.value,classicGroup=classicCoopMode(mode),teamRank=classicGroup||groupMode&&/^exp(?:10|13)-/.test(diff);
  $('journalTeamLabel').firstChild!.textContent=F('Отряд ','Party ');
  const team=$('journalTeam') as HTMLSelectElement;
  let legacy=team.querySelector<HTMLOptionElement>('option[value="legacy"]');
  if(!legacy){legacy=document.createElement('option');legacy.value='legacy';team.append(legacy);}
  legacy.hidden=legacy.disabled=!classicGroup;if(!classicGroup&&team.value==='legacy')team.value='2';
  for(const o of Array.from(team.options))o.textContent=o.value==='legacy'?F('Старые: размер неизвестен','Previous: size unknown'):F(o.value+' игрока',o.value+' players');
  const partySize=teamRank&&team.value!=='legacy'?Number(team.value) as 2|3|4:undefined;
  $('journalFilters').hidden=!rankMode;
  $('journalDiffLabel').hidden=$('journalMapLabel').hidden=arena;$('journalTeamLabel').hidden=!teamRank;
  $('journalRecent').setAttribute('aria-pressed',String(!rankMode));
  $('journalBest').setAttribute('aria-pressed',String(rankMode));
  const shown=rankMode ? localRanking(rows,{mode,chapter:arena?0:Number(selectValue('journalMap')),difficulty:arena?'arena':diff,...(partySize!==undefined?{partySize}:{})}) : rows.slice(0,35);
  $('journalRows').innerHTML=shown.length?shown.map((r,i)=>{
    const location=r.chapter===6?F('Затопленная крепость','Sunken Keep'):r.chapter===7?F('Хрустальный перевал','Crystal Pass'):t(chapters.find(c=>c.id===r.chapter)?.name??F('Дуэль','Duel')), difficulty=journalRuleName(r.difficulty);
    const name=escapeHtml(t(content.heroes[r.hero]?.name??r.hero)), score=(r.mode==='arena'?F('Дуэль ','Duel '):F('Волна ','Wave '))+r.wave;
    const defense=r.protected!==undefined?' <small class="journalContract">'+F('Защита союзников: ','Ally protection: ')+r.protected.toLocaleString(displayLocale())+'</small>':'';
    const contract=r.contract?' <small class="journalContract">'+escapeHtml(contractName(r.contract.id)+' · '+(r.contract.completed?F('выполнен','completed'):F('не выполнен','not completed')))+ '</small>':'';
    const review=r.review,fmt=(v:number)=>v.toLocaleString(displayLocale());
    const threat=review?.topEnemy?codexRoster[review.topEnemy.id]:undefined;
    const soloRow=r.mode==='solo'||r.mode==='endless'||r.mode==='expedition';
    const nextPractice=soloRow&&review?.lastFall?.player===0?bossPracticeTarget(r.hero,review.lastFall.enemy):null;
    const lastFall=review?.lastFall?fallReviewText(review.lastFall,!!r.partySize||r.mode==='coop'||r.mode==='coop-endless'||r.mode==='expedition-coop'):'';
    const waveText=review?.worstWave===0?F('до первой','before the first'):String(review?.worstWave??'—');
    const reviewHtml=review?'<details class="journalReview"><summary>'+escapeHtml(F('Разбор боя','Battle review')+(review.wallDamage>0?F(' · урон по стенам '+fmt(review.wallDamage),' · wall damage '+fmt(review.wallDamage)):''))+'</summary>'+(review.wallDamage>0?'<small>'+escapeHtml(F('Самая тяжёлая волна: ','Toughest wave: ')+waveText+' · '+fmt(review.worstWaveDamage))+'</small>':'')+(threat&&review.topEnemy?'<small>'+escapeHtml(F('Главная угроза: ','Main threat: ')+t(threat.name)+' · '+fmt(review.topEnemy.damage))+'</small>':'')+'<small>'+escapeHtml(F(`Ремонтов: ${review.repairCount} (авто: ${review.autoRepairs}) · ${fmt(review.repairGold)} золота`,`Repairs: ${review.repairCount} (auto: ${review.autoRepairs}) · ${fmt(review.repairGold)} gold`))+'</small><small>'+escapeHtml(F(`Восстановлено: ${fmt(review.repairHp)} HP · падений: ${review.falls}`,`Restored: ${fmt(review.repairHp)} HP · falls: ${review.falls}`))+'</small>'+(lastFall?'<small>'+escapeHtml(lastFall)+'</small>':'')+practicePrompt(nextPractice)+'</details>':'';
    const gear=r.gear,gearHtml=gear?'<details class="journalReview journalGear"><summary>'+escapeHtml(F('Экипировка к концу боя ','Final loadout ')+gear.items.length+'/'+ITEM_SLOTS+' · '+equipmentStyleName(gear.style))+'</summary>'+gear.items.map(it=>{const def=content.items.find(x=>x.id===it.id)!;return '<small data-journal-item="'+it.id+'" style="display:flex;align-items:center;gap:6px">'+itemIcon(it.id,def.tier)+escapeHtml(t(def.name)+(it.level>1?F(' · ур. ',' · Lv. ')+it.level:'')+(it.rank?F(' · закалка ',' · reforge ')+it.rank+'/5':''))+'</small>';}).join('')+'</details>':'';
    return '<div class="journalRow '+(r.won?'won':'')+'"><b>'+(rankMode?(i+1)+'. ':'')+name+'</b><span class="journalScore">'+score+(r.won?' ★':'')+'</span><small>'+journalModeName(r.mode)+' · '+location+(difficulty?' · '+difficulty:'')+(r.partySize?F(' · Отряд ',' · Party ')+r.partySize:classicCoopMode(r.mode)?F(' · Размер не записан',' · Size not recorded'):'')+'</small><small class="journalScore">'+new Date(r.at).toLocaleDateString(displayLocale())+'</small>'+contract+defense+reviewHtml+gearHtml+(r.skillUsage?skillReviewHtml(r.hero,r.skillUsage,false,previousSkillRun(rows,r)?.skillUsage):'')+'</div>';
  }).join(''):'<p class="legend">'+F('Здесь пока нет завершённых боёв в этой категории. Первый результат появится после игры.','No completed battles in this category yet. Your first result appears after playing.')+'</p>';
}
$('journalBtn').onclick=()=>{rankMode=false;renderJournal();$('journal').hidden=false;$('start').inert=true;$('journalClose').focus();};
const journalClose=()=>{$('journal').hidden=true;$('start').inert=false;$('journalBtn').focus();};
$('journalClose').onclick=journalClose;
$('insightScope').onchange=renderJournal;$('insightHeroFilter').onchange=renderJournal;$('insightRouteFilter').onchange=renderJournal;
$('journalRecent').onclick=()=>{rankMode=false;renderJournal();};
$('journalBest').onclick=()=>{rankMode=true;renderJournal();};
for(const id of ['journalMode','journalDiff','journalMap','journalTeam'])$(id).addEventListener('change',()=>{
  if(id==='journalMode'){
    const mode=selectValue('journalMode'),diff=$('journalDiff') as HTMLSelectElement;
    if(/^(coop37-|v[23456]-|exp(?:[2-9]|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33)-)/.test(diff.value)){const id=diff.value.replace(/^(coop37-|v[23456]-|exp(?:[2-9]|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33)-)/,'');diff.value=mode==='expedition'||mode==='expedition-coop'?expeditionBalanceRankId(id,true,true,true,true,true,mode==='expedition-coop',mode==='expedition-coop',mode==='expedition-coop',mode==='expedition',true,mode==='expedition',mode==='expedition'&&['1','4'].includes(selectValue('journalMap')),false,false,mode==='expedition'&&id!=='hell',mode==='expedition'&&id==='hell',false,mode==='expedition',mode==='expedition',mode==='expedition',mode==='expedition',mode==='expedition',mode==='expedition',mode==='expedition'&&id==='hard'):balanceRankId(id,false,mode==='solo'||mode==='coop',mode==='solo'||mode==='coop',mode==='solo',mode==='solo');}
  }renderJournal();
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('journal').hidden){e.preventDefault();e.stopImmediatePropagation();journalClose();}},{capture:true});
addEventListener('storage',e=>{if(e.key===HISTORY_KEY&&!$('journal').hidden)renderJournal();});
$('diff').innerHTML = diffOptions;
function describeDifficulty() {
  const id=DIFFICULTY_IDS.find(k=>k===selectValue('diff'))??'normal';
  $('diffTarget').textContent=adaptOn()?'Подстройка включена: фиксированный баланс не действует.':F(`Цель (не статистика): ${WIN_TARGET[id]}% побед.`,`Target, not measured: ${WIN_TARGET[id]}% wins.`);
}
$('diff').addEventListener('change',describeDifficulty);
/** Per-hero personal best for the chosen difficulty and mode, under each hero card. */
function renderRecords() {
  const diff = ($('diff') as HTMLSelectElement).value, endless = ($('endless') as HTMLInputElement).checked;
  document.querySelectorAll<HTMLElement>('#heroes .rec').forEach(el => {
    const revision=!endless&&wavesOn()>=10;
    const soloV5=revision&&!adaptOn();
    const soloV6=soloV5&&diff!=='easy';
    const id=el.dataset.rec!,current=balanceRankId(diff,false,revision,revision,soloV5,soloV6);
    const r=getRecord(id,current,endless,1);
    const prior=[...(soloV6?[balanceRankId(diff,false,revision,revision,true)]:[]),...(soloV5?[balanceRankId(diff,false,revision,revision)]:[]),balanceRankId(diff,false,revision),balanceRankId(diff,false),diff];
    const oldSolo=!r&&prior.map(key=>getRecord(id,key,endless,1)).find(Boolean);
    const mixed=[current,...prior].map(key=>getRecord(id,key,endless)).find(Boolean);
    const score=r?(r.won?F('★ Соло-победа · ур. ','★ Solo victory · Lv. ')+r.level:F('Соло-рекорд: волна ','Solo record: wave ')+r.wave):oldSolo?F('Старый соло-рекорд: волна ','Previous solo record: wave ')+oldSolo.wave:'';
    const archived=mixed?F('Старый общий рекорд: волна ','Previous mixed-mode record: wave ')+mixed.wave:'';
    el.textContent=[score,archived].filter(Boolean).join(' · ');
    el.classList.toggle('won', !!r?.won);
  });
}
$('diff').addEventListener('change', renderRecords); $('endless').addEventListener('change', renderRecords);
addEventListener('storage',e=>{if(e.key==='lb_records_v1'||e.key==='lb_records_scoped_v2')renderRecords();});
renderRecords(); void syncRecords().then(ch => { if (ch) renderRecords(); });
$('again').onclick = () => { if(game&&companionMatch===game){leaveCompanion(false);return;} if(game?.expedition?.friendChallenge!==undefined){const c=challengeSpecFromRun(game.seed,game.heroClassOf(0),game.difficultyId,game.expedition);clearSave(true,true);$('end').hidden=true;$('start').hidden=false;game=null;showResume();openFriendChallenge(c);return;} if(game?.expedition){const guild=earnGuildPatrol(game);if(guild.matched&&!guild.saved){renderGuildPatrolResult(guild);return;}} if(game?.expedition&&game.state==='won'){const r=earnGrand(game);if(r.matched&&!r.saved){renderGrandResult(r);return;}}const wasCoop = !!net, realm=!!game?.expedition,returnGrand=grandReturnGame===game,returnGuild=guildReturnGame===game; if(realm&&game){realmHero.value=game.heroClassOf(game.cur);realmDiff.value=game.difficultyId;selectedRoute=sunkenUnlockGame===game?'sunken':game.expedition?.route??'meadow';if(sunkenUnlockGame===game)($('realmWorld') as HTMLDetailsElement).open=true;showRealmTarget();} $('end').hidden = true; $('start').hidden = false; game = null; if (wasCoop) endCoop(); else { clearSave(realm); showResume(); } if(realm){if(returnGrand)selectedContract=undefined;openRealm();if(returnGrand)$('grandJourney').scrollIntoView({block:'start'});if(returnGuild)$('guildPatrol').scrollIntoView({block:'start'});} };
// ---------- save / resume ----------
setInterval(persist, 4000);
addEventListener('pagehide', () => persist(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(true); });
// A chapter checkpoint is kept after starting it; the active command log is saved separately.
let sessionChapter:ChapterCheckpoint|null=null;
function nextRun():ChapterCheckpoint|null{return sessionChapter??readChapterCheckpoint(store());}
function rememberChapter(cp:ChapterCheckpoint){sessionChapter=writeChapterCheckpoint(store(),cp)?null:cp;updateChapterStorageWarning();}
function forgetChapter(){sessionChapter=null;clearChapterCheckpoint(store());}
function startChapter(cp:ChapterCheckpoint){
  unlockAudio();run.dmg=0;run.gold=0;run.deaths=0;run.start=performance.now();
  startRun(checkpointMeta(cp,(Math.random()*1e9)|0,adaptOn(),wavesOn()));
}
function updateChapterStorageWarning(){
  $('chapterStorageWarning').hidden=canPersistRun()&&!sessionChapter;
}
function showNextRun() {
  updateChapterStorageWarning();
  const n=nextRun(), el=$('nextRun'),ch=n&&chapters.find(c=>c.id===n.chapter),d=savedRun();
  if(!n||!ch||(d?.compatible&&!d.endless&&d.hero===n.hero&&(d.chapter??1)===n.chapter&&d.difficulty===n.difficulty)){el.hidden=true;return;}
  el.hidden=false;
  el.innerHTML=`<button id="nextGo" class="go">${ui('play')}${escapeHtml(ch.name)}: ${n.phase==='retry'?F('повторить главу','retry chapter'):F('продолжить','continue')} · ${escapeHtml(content.heroes[n.hero]?.name??n.hero)} · ${F('ур.','Lv.')} ${n.level}</button><small>${F('Герой, экипировка и золото на входе в главу сохранены.','Hero, gear and gold at the chapter entrance are saved.')}</small>`;
  document.getElementById('nextGo')!.onclick=()=>{if(savedRun()&&!confirm(F('Начать с контрольной точки вместо незавершённого боя?','Start from the chapter checkpoint instead of the unfinished battle?')))return;startChapter(n);};
}
$('retryChapter').onclick=()=>{const cp=nextRun();if(game&&game.state==='lost'&&cp&&chapterMatches(cp,game))startChapter(cp);};
function showResume() {
  showNextRun();dispatchEvent(new Event('lb-menu-refresh'));
  const d = savedRun(), el = $('resume');
  if (!d) { el.hidden = true; return; }
  const name = content.heroes[d.hero]?.name ?? d.hero, diff = d.legacyBalance ? legacyDifficulty[d.difficulty]?.name ?? d.difficulty : content.difficulty[d.difficulty]?.name ?? legacyDifficulty[d.difficulty]?.name ?? d.difficulty;
  el.hidden = false;
  el.innerHTML = d.compatible
    ? `<button id="resumeGo" class="go">${ui('play')}Продолжить: ${name} · ур. ${d.level} · волна ${d.wave} · ${diff}${d.endless ? ' · бесконечный' : ''}</button><button id="resumeDel">Удалить</button>`
    : `<span>Сохранённый забег (${name}, волна ${d.wave}) сделан в прошлой версии игры — продолжить его нельзя.</span><button id="resumeDel">Убрать</button>`;
  const del = document.getElementById('resumeDel'); if (del) del.onclick = () => {
    // A stale menu (another tab, or a cloud refresh) must never delete a newer run.
    const displayed=JSON.stringify(d);
    const sameRun=()=>JSON.stringify(savedRun())===displayed;
    if(!sameRun()){showResume();return;}
    const prompt=F('Удалить сохранённый бой: ','Delete saved battle: ')+t(name)+F(' · волна ',' · wave ')+d.wave+'?\n'+
      F('Только этот бой. Сюжетные контрольные точки, постоянные герои, походы и Забытые земли сохранятся.','Only this battle. Story checkpoints, permanent heroes, expeditions and Forgotten Lands stay saved.');
    if(!confirm(prompt))return;
    if(!sameRun()){showResume();return;}
    clearSave();showResume();
  };
  const go = document.getElementById('resumeGo');
  if (go) go.onclick = async () => {
    unlockAudio(); go.setAttribute('disabled', ''); go.textContent = 'Загрузка… 0%';
    const g = await resume(k => { go.textContent = `Загрузка… ${Math.round(k * 100)}%`; });
    if (!g) { showResume(); return; }
    const cp=chapterEntry(g,d);if(cp)rememberChapter(cp);
    game = g; earnMastery(g,g.clearedWave); float = []; run.dmg = 0; run.gold = 0; run.deaths = 0; run.start = performance.now();
    $('start').hidden = true; $('end').hidden = true; buildSkills(); setPaused(true);
  };
}
showResume();
void syncFromCloud().then(took => { if (took && !game) showResume(); });

const ICON: Record<string, string> = {
  moonArc:'<path d="M3 19Q16 16 20 3Q19 15 10 21Z" fill="#7ed6ed" stroke="#c9f4ff" stroke-width="1.2"/><path d="M3 20l5-5" stroke="#f2dc91" stroke-width="2"/>',
  moonParry:'<path d="M12 2l9 5v6c0 5-5 8-9 10-4-2-9-5-9-10V7z" fill="#445a89" stroke="#d0e8ff" stroke-width="1.5"/><path d="M15 6a6 6 0 1 0 3 11 7 7 0 0 1-3-11z" fill="#9eeaff"/>',
  moonStep:'<path d="M2 15Q8 8 15 5L12 10h6l4 4-8-1-2 6-4-2 2-4z" fill="#9bd9f9" stroke="#dbedff"/><path d="M2 7h5M1 10h4" stroke="#8cb5ff" stroke-width="1.8"/>',
  moonDance:'<circle cx="12" cy="12" r="9" fill="#354e7a" stroke="#a6dfff" stroke-width="1.5"/><path d="M13 4a8 8 0 1 0 7 12 7 7 0 0 1-7-12z" fill="#c9efff"/><path d="M3 17l4-2m11-7 3-2" stroke="#e6d48b" stroke-width="1.5"/>',
  alchFlask:'<path d="M9 3h6m-5 0v7l-5 7a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-5-7V3" fill="#193c30" stroke="#e0c57a" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 15h10l2 4H5z" fill="#78eb79"/><circle cx="11" cy="15" r="1.4" fill="#f2ffb7"/><path d="M17 9l2-2m0 4 2-1" stroke="#aaff9c" stroke-width="1.5" stroke-linecap="round"/>',
  alchSeal:'<circle cx="12" cy="12" r="9" fill="#25352a" stroke="#b8ce75" stroke-width="1.5"/><path d="M12 4l6 4v7l-6 5-6-5V8z" fill="#6cbf45" stroke="#d3ff9e"/><path d="M8 10l4 3-2 4m4-9-2 5 5 1" fill="none" stroke="#17241b" stroke-width="2" stroke-linecap="round"/>',
  alchElixir:'<path d="M12 3c3 4 7 7 7 12a7 7 0 0 1-14 0c0-5 4-8 7-12z" fill="#388e64" stroke="#ddedaf" stroke-width="1.5"/><path d="M12 9v9m-4.5-4.5h9" stroke="#f3ffde" stroke-width="2.5" stroke-linecap="round"/><path d="M4 5v4M2 7h4m16 11v4m-2-2h4" stroke="#b0e6a9" stroke-width="1.5"/>',
  alchReaction:'<circle cx="12" cy="12" r="10" fill="#213723" stroke="#c9e694" stroke-width="1.5"/><path d="M12 3l2.4 5.8L21 8l-4.7 4.6 4 5.4-6.1-2L12 22l-2.2-6L3.7 18l4-5.4L3 8l6.6.8z" fill="#76db51" stroke="#dfff9e"/><circle cx="12" cy="12" r="3" fill="#ffec8b"/>',

  wing: '<path d="M12 13c-2-4-6-6-10-6 1 4 3 7 7 8M12 13c2-4 6-6 10-6-1 4-3 7-7 8M12 9v10"/>',
  chain: '<circle cx="12" cy="4" r="1.8"/><path d="M12 6v13M8 9h8M5 14a7 7 0 0 0 14 0M5 14l-2 1.5M19 14l2 1.5"/>',
  burst: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>', dash: '<path d="M3 12h12M11 6l6 6-6 6M20 5v14"/>', hammer: '<path d="M4 4h11v6H4zM9.5 10v11M15 7h5"/>',
  fan: '<path d="M4 20L11 4M4 20L20 13M4 20L17 7"/>', bounce: '<path d="M3 18l6-10 5 6 7-9"/><circle cx="21" cy="5" r="1.5"/>', roll: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/>',
  rain: '<path d="M6 3v8M12 2v9M18 3v8M3 16h18M7 22l2-4M15 22l2-4"/>', fire: '<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"/>',
  frost: '<path d="M12 2v20M3 7l18 10M21 7L3 17"/>', blink: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="3"/><path d="M8 16l2-2M12 12l2-2"/>',
  meteor: '<circle cx="15" cy="15" r="5"/><path d="M3 3l8 8M8 3l5 5M3 8l5 5"/>', dagger: '<path d="M14 3l7 7-9 9-3 1 1-3zM5 19l-2 2"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  smoke: '<path d="M4 16a4 4 0 0 1 4-4 5 5 0 0 1 9 0 3 3 0 0 1 0 6H6a2 2 0 0 1-2-2z"/>', clones: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 20c0-4 2-6 5-6s5 2 5 6M11 20c0-4 2-6 5-6s5 2 5 6"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>', aura: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', crown: '<path d="M3 18l2-10 5 5 2-7 2 7 5-5 2 10z"/>',
  skull: '<path d="M5 11a7 7 0 0 1 14 0v4h-3v4H8v-4H5z"/><circle cx="9" cy="11" r="1.5"/><circle cx="15" cy="11" r="1.5"/>', curse: '<path d="M12 2l3 7h7l-6 4 3 8-7-5-7 5 3-8-6-4h7z"/>',
  spear: '<path d="M3 21L19 5M15 3h6v6"/>', army: '<path d="M4 21v-8l3-3 3 3v8M14 21v-8l3-3 3 3v8"/>', counter: '<path d="M4 20L16 8M13 5l6 0 0 6M20 20L13 13M4 4l5 5M8 3L3 8"/>',
};
const BOSS_HINT: Record<string,string> = {
  ...Object.fromEntries(Object.entries(CRYSTAL_WARDEN_NAMES).map(([id,n])=>[id,n.hintRu])),
  iron_colossus:'Уходи от топота и бей после спада брони.',venom_broodmother:'Сначала лекари, затем босс. Береги массовые умения.',ember_judge:'Выходи из отмеченной зоны. В конце судья ускоряется.',rime_hunter:'Береги уворот от прыжка и устраняй стрелков.',void_oracle:'Уходи с метки. Уничтожай подкрепление.',
  siege_breaker: 'Выходите из красного круга. Бейте, когда спадёт броня.',
  bog_matron: 'Перехватывайте гончих и выходите из красных кругов.',
  storm_regent: 'Не стойте в красном круге. Под конец босс атакует быстрее.',
};
const TITAN_PREP_EN:Record<HuntBossId,string>={iron_colossus:'Move out of the stomp; strike when armor fades.',venom_broodmother:'Eliminate healers first; save area attacks.',ember_judge:'Leave marked zones; the Judge speeds up near defeat.',rime_hunter:'Save your dodge for the leap; eliminate crossbows.',void_oracle:'Leave the mark; eliminate reinforcements.'};
function upcomingTitan(g:Game){return g.state==='playing'&&!g.finalBossTotal&&g.expedition?.bossHunt===1?nextTitanEncounter(g.expedition.route??'meadow',g.wave):undefined;}
function titanPrepText(id:HuntBossId){const info=HUNT_BOSS_NAMES[id];return F('Титан: ','Titan: ')+F(info.ru,info.en);}
function bossHint(id:string){const w=CRYSTAL_WARDEN_NAMES[id as keyof typeof CRYSTAL_WARDEN_NAMES];return w?F(w.hintRu,w.hintEn):BOSS_HINT[id];}
function titanPrepHint(id:HuntBossId){return F(BOSS_HINT[id],TITAN_PREP_EN[id]);}
const ABIL_ICON: Record<string, string> = { saira_arc:'moonArc',saira_parry:'moonParry',saira_step:'moonStep',saira_moon:'moonDance', alchemist_flask:'alchFlask',alchemist_corrode:'alchSeal',alchemist_elixir:'alchElixir',alchemist_reaction:'alchReaction', vera_pierce:'dash', vera_crossguard:'shield', vera_stride:'wing', vera_wake:'burst', sokol_pin:'spear', sokol_roll:'blink', sokol_angle:'bounce', sokol_crossfire:'rain', niva_thorn:'spear', niva_grove:'sun', niva_bark:'shield', niva_seal:'aura', ravna_breaker: 'hammer', ravna_bulwark: 'shield', ravna_oath: 'shield', ravna_last_line: 'aura', mirra_sparks: 'bounce', mirra_field: 'aura', mirra_coil: 'burst', mirra_thunderhead: 'rain', lera_breath: 'fire', lera_drake: 'wing', lera_scales: 'shield', lera_flight: 'army', roma_hook: 'chain', roma_slam: 'hammer', roma_vest: 'shield', roma_mill: 'burst', lancer_lunge: 'spear', lancer_whirl: 'burst', lancer_stance: 'aura', lancer_skyspear: 'meteor', frost_shards: 'fan', frost_ring: 'frost', frost_armor: 'shield', frost_blizzard: 'rain', stone_slam: 'hammer', stone_skin: 'shield', stone_golem: 'army', stone_quake: 'burst', warrior_smash: 'burst', warrior_counter: 'counter', warrior_charge: 'dash', warrior_quake: 'hammer', archer_volley: 'fan', archer_ricochet: 'bounce', archer_leap: 'roll', archer_rain: 'rain',
  mage_fireball: 'fire', mage_nova: 'frost', mage_blink: 'blink', mage_meteor: 'meteor', assassin_backstab: 'dagger', assassin_mark: 'eye', assassin_shadowstep: 'smoke', assassin_clones: 'clones',
  paladin_shield: 'shield', paladin_consecrate: 'sun', paladin_aura: 'aura', paladin_intervention: 'crown', necro_raise: 'skull', necro_curse: 'curse', necro_spear: 'spear', necro_army: 'army',
  berserk_spin: 'burst', berserk_blood: 'fire', berserk_leap: 'dash', berserk_frenzy: 'counter', shaman_chain: 'bounce', shaman_totem: 'sun', shaman_wolves: 'army', shaman_storm: 'rain', engineer_turret: 'crown', engineer_mines: 'burst', engineer_repair: 'shield', engineer_golem: 'army', druid_roots: 'curse', druid_swarm: 'smoke', druid_bear: 'shield', druid_treant: 'army', huntress_beast: 'eye', huntress_net: 'frost', huntress_mark: 'eye', huntress_pack: 'army', chrono_slow: 'frost', chrono_rewind: 'roll', chrono_haste: 'dash', chrono_stop: 'aura' };
function buildSkills() {
  shopOpen = shopWant = null; shopKey = '';
  domLast.clear(); // fresh elements: forget cached values
  const g = game!;
  $('skills').innerHTML = KEYS.map((k, i) => { const a = g.ability(k)!; return `<button class="sk${a.effects ? '' : ' pass'}" id="sk${k}" title="${names[a.id] ?? a.id}">${ABILITY_ART[a.id] ? `<img class="ai" src="${ABILITY_ART[a.id]}" alt="" draggable="false">` : `<svg viewBox="0 0 24 24">${ICON[ABIL_ICON[a.id]] ?? ICON.burst}</svg>`}<b>${i + 1}</b><span class="nm">${names[a.id] ?? a.id}</span><span class="lv" id="lv${k}"></span><span class="cd" id="cd${k}"></span><span class="sk-mana" id="mana${k}"></span><span class="sk-buff" id="buff${k}"></span><span class="up" id="up${k}">+</span></button>`; }).join('');
  const cls = g.heroClassOf(g.cur) || 'warrior';
  $('portrait').style.background = `radial-gradient(circle at 35% 30%, #fff8, #${(HERO_COL[cls] ?? 0x5ab0ff).toString(16).padStart(6, '0')})`;
  const pv = previews[cls];
  if (pv) { const art = !!HERO_ART[cls]; $('portrait').style.backgroundImage = `url(${pv}), ${$('portrait').style.backgroundImage}`; $('portrait').style.backgroundSize = LATEST_HERO_ART[cls] ? 'cover, cover' : art ? '175%, cover' : '200%, cover'; $('portrait').style.backgroundPosition = art ? '50% 16%, center' : '50% 14%, center'; $('pInit').textContent = ''; }
  else $('pInit').textContent = g.hero.def.name[0];
  for (const k of KEYS) {
    const btn = $('sk' + k);
    let hold: { game: Game; id: number; timer: number; shown: boolean; sx: number; sy: number; aiming: boolean; ax: number; ay: number; cancel: boolean } | null = null;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      if(!game||game.state!=='playing'||combatModalOpen()||e.button!==0||hold)return;
      if ((e.target as HTMLElement).classList.contains('up')) { sendCmd({ t: 'learn', key: k }); return; }
      const placeDragon = game?.ability(k)?.id === 'lera_drake';
      const target=game?.ability(k)?.target;
      const aimable=target==='cluster'||target==='direction'||placeDragon;
      if (e.pointerType === 'mouse' && !aimable) { cast(k); return; }
      if (aimable) btn.setPointerCapture(e.pointerId);
      // Touch: quick tap casts on release, a long press (0.45 s) shows the description instead.
      // Drag away from the button (aimable skills): aim where the finger is; release casts there, back on the button cancels.
      const h = { game, id: e.pointerId, timer: 0, shown: false, sx: e.clientX, sy: e.clientY, aiming: false, ax: 0, ay: 0, cancel: false };
      h.timer = window.setTimeout(() => { if (!h.aiming&&game===h.game&&!combatModalOpen()) { h.shown = true; showAbilityInfo(k); } }, 450); hold = h;
    });
    btn.addEventListener('pointermove', e => {
      const h = hold, g = game; if (!h || h.id !== e.pointerId || !g || g!==h.game || combatModalOpen() || h.shown) return;
      const a = g.ability(k)!, aimable = a.target === 'direction' || a.target === 'cluster' || a.id === 'lera_drake';
      if (!aimable || !(g.hero.skills[k] ?? 0)) return;
      if (!h.aiming && Math.hypot(e.clientX - h.sx, e.clientY - h.sy) < 28) return;
      if (!h.aiming) { h.aiming = true; clearTimeout(h.timer); }
      const rc = btn.getBoundingClientRect();
      h.cancel = e.clientX >= rc.left && e.clientX <= rc.right && e.clientY >= rc.top && e.clientY <= rc.bottom;
      const level=g.hero.skills[k]??0;
      const p = toWorld(e.clientX, e.clientY), hx = g.w.x[g.heroId], hy = g.w.y[g.heroId], aim = aimInfo(a,level);
      const direction=storyDirection(a,level)??undefined;
      // Preserve the intended world location. Each preview frame and the actual cast
      // resolve the range from the hero's current position, even during movement.
      const range=direction?.range??aim.range,half=a.id==='lera_drake'?g.c.map.size/2-2:undefined;
      h.ax=p.x;h.ay=p.y;
      if(a.target!=='direction'||direction)storyAimRing={game:g,key:k,btn,x:p.x,y:p.y,r:aim.radius,range,half,cancel:h.cancel,direction};
      // Recognized previews are drawn on the projected ground plane every frame.
      // Keep the legacy marker only for an unsupported direction definition.
      if(a.target==='direction'&&!direction){const q=aimTarget({x:hx,y:hy},p,range,half);r3d?.showAim(hx,hy,q.x,q.y,aim.radius,true,h.cancel);}
      else r3d?.hideAim();
    });
    const end = (e: PointerEvent, ok: boolean) => {
      if (!hold || hold.id !== e.pointerId) return; clearTimeout(hold.timer);
      const h = hold; hold = null; if(storyAimRing?.btn===btn)storyAimRing=null; r3d?.hideAim();
      if (!ok || h.shown || game!==h.game || game.state!=='playing' || combatModalOpen()) return;
      if (h.aiming) { if (!h.cancel && game) { const a = game.ability(k)!; if (a.effects) sendCmd({ t: 'cast', key: k, x: h.ax, y: h.ay }); } else if (h.cancel) tip(F('Отменено','Cancelled'),1); return; }
      const rc=btn.getBoundingClientRect();
      if(e.clientX<rc.left||e.clientX>rc.right||e.clientY<rc.top||e.clientY>rc.bottom)return;
      cast(k);
    };
    btn.addEventListener('pointerup', e => end(e, true)); btn.addEventListener('pointercancel', e => end(e, false));
    btn.addEventListener('lostpointercapture',e=>end(e,false));
    btn.addEventListener('pointerleave', e => { if (hold && hold.id === e.pointerId && !btn.hasPointerCapture(e.pointerId)) { end(e,false); } });
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('mouseenter', () => { const g = game; if (g) btn.title = t(names[g.ability(k)!.id] ?? '') + ': ' + combatAbility(g,k)+partyShieldHint(g,k); });
  }
}
const names: Record<string, string> = {saira_arc:'Лунная дуга',saira_parry:'Парирование',saira_step:'Лунный шаг',saira_moon:'Танец луны',alchemist_flask:'Летучая колба',alchemist_corrode:'Разъедающая печать',alchemist_elixir:'Целебный эликсир',alchemist_reaction:'Цепная реакция', vera_pierce:'Прорыв', vera_crossguard:'Путевой щит', vera_stride:'Лёгкий шаг', vera_wake:'Сквозь строй', sokol_pin:'Меткий выстрел', sokol_roll:'Отскок', sokol_angle:'Угол рикошета', sokol_crossfire:'Перекрёстный обстрел', niva_thorn:'Терновый круг', niva_grove:'Целебная роща', niva_bark:'Живая крепь', niva_seal:'Печать корней', ravna_breaker: 'Раскол щитом', ravna_bulwark: 'Несгибаемая стойка', ravna_oath: 'Клятва дозорной', ravna_last_line: 'Последний рубеж', mirra_sparks: 'Скачущая искра', mirra_field: 'Поле разряда', mirra_coil: 'Медная катушка', mirra_thunderhead: 'Грозовой купол', lera_breath: 'Огненное дыхание', lera_drake: 'Дракончик', lera_scales: 'Драконья чешуя', lera_flight: 'Драконья стая', roma_hook: 'Якорный крюк', roma_slam: 'Удар по палубе', roma_vest: 'Тельняшка', roma_mill: 'Якорная мельница', lancer_lunge: 'Выпад', lancer_whirl: 'Вихрь копья', lancer_stance: 'Боевая стойка', lancer_skyspear: 'Небесное копьё', frost_shards: 'Ледяные осколки', frost_ring: 'Морозное кольцо', frost_armor: 'Ледяной щит', frost_blizzard: 'Вьюга', stone_slam: 'Сотрясение', stone_skin: 'Каменная кожа', stone_golem: 'Каменный голем', stone_quake: 'Землетрясение', warrior_smash: 'Удар щитом', warrior_counter: 'Ответный удар', warrior_charge: 'Рывок', warrior_quake: 'Землетрясение', archer_volley: 'Веер стрел', archer_ricochet: 'Рикошет', archer_leap: 'Отскок', archer_rain: 'Ливень стрел', mage_fireball: 'Огненный шар', mage_nova: 'Ледяная нова', mage_blink: 'Скачок', mage_meteor: 'Метеор', assassin_backstab: 'Удар в спину', assassin_mark: 'Метка смерти', assassin_shadowstep: 'Шаг тени', assassin_clones: 'Клоны', paladin_shield: 'Щит веры', paladin_consecrate: 'Освящённая земля', paladin_aura: 'Аура стойкости', paladin_intervention: 'Вмешательство', necro_raise: 'Поднять мёртвых', necro_curse: 'Проклятие', necro_spear: 'Костяное копьё', necro_army: 'Армия мёртвых', berserk_spin: 'Вихрь секир', berserk_blood: 'Жажда крови', berserk_leap: 'Прыжок', berserk_frenzy: 'Неистовство', shaman_chain: 'Цепная молния', shaman_totem: 'Тотем исцеления', shaman_wolves: 'Духи-волки', shaman_storm: 'Грозовой шторм', engineer_turret: 'Турель', engineer_mines: 'Мины', engineer_repair: 'Ремонт', engineer_golem: 'Голем', druid_roots: 'Корни', druid_swarm: 'Рой ос', druid_bear: 'Облик медведя', druid_treant: 'Древесные стражи', huntress_beast: 'Ручной зверь', huntress_net: 'Ловчая сеть', huntress_mark: 'Метка добычи', huntress_pack: 'Стая', chrono_slow: 'Замедление', chrono_rewind: 'Откат', chrono_haste: 'Ускорение', chrono_stop: 'Остановка времени' };
/** How far and how wide an aimable ability reaches (for the aim marker). */
function aimInfo(a: NonNullable<ReturnType<Game['ability']>>,level:number) {
  if (a.id === 'lera_drake') return { range: DRAGON_DEPLOY_RANGE, radius: 2 };
  const fx = (a.effects ?? []) as unknown as Record<string, unknown>[];
  const num = (v: unknown) => (Array.isArray(v) ? v[Math.max(0,level-1)] : v) as number;
  const proj = fx.find(f => f.type === 'projectiles'), area = fx.find(f => f.radius !== undefined && f.type !== 'projectiles');
  const range = a.target === 'cluster' ? (a.range ?? 12) : proj?.range !== undefined ? num(proj.range) : 10;
  const radius = area ? num(area.radius) : proj?.explodeRadius !== undefined ? num(proj.explodeRadius) : 1.2;
  return { range, radius:storyClusterRadius(a,level)??radius };
}
function cast(k: SkillKey) {
 const g=game;if(!g)return;const a=g.ability(k)!;
 if(!a.effects){tip(F('Пассивное умение — работает само','Passive ability — always active'));return;}
 const req=g.canCast(k)?g.skillTargetRequirement(k):null;
 if(req&&req.target<0){tip(F('Нет врага в радиусе '+req.range+' м. Мана сохранена.','No enemy within '+req.range+'m. Mana preserved.'),2);return;}
 sendCmd({t:'cast',key:k});
}
let bannerT = 0; function banner(s: string, sub = '', reward='',cleared=false,bossNotice=false) {
  const el=$('banner');el.classList.toggle('cleared',cleared);el.classList.toggle('bossNotice',bossNotice);
  el.innerHTML=s+(sub?`<small>${sub}</small>`:'')+(reward?`<small class="waveIncome">${escapeHtml(reward)}</small>`:'');
  el.style.opacity='1';bannerT=reward?3.2:2.2;
}
let curAffix = '';
function tipHtml(h: string, t = 2) { tip('', t); $('tip').innerHTML = h; }
let tipT = 0, tipKind:'route'|null=null;
function tip(s: string, t = 2, kind:'route'|null=null) { tipKind=kind; $('tip').textContent = s; $('tip').style.opacity = '1'; tipT = t; }
// A route warning has served its purpose once the requested shop actually opens.
function clearShopRouteTip(){if(tipKind!=='route')return;tipKind=null;tipT=0;$('tip').textContent='';$('tip').style.opacity='0';}
function partyShieldHint(g:Game,k:SkillKey){return g.partyBond&&partyBarrierAbility(g.ability(k))?F(' Отряд: 35% щита ближайшему подходящему союзнику с наименьшей долей ОЗ в 6 м (до 18% его макс. ОЗ, до 4 с). Не складывается.',' Party: grants 35% of shield to an eligible ally with lowest HP within 6m (up to 18% of their max HP, up to 4s). Does not stack.'):'';}
function showAbilityInfo(k:SkillKey){
  const g=game;if(!g)return;
  const a=g.ability(k)!,lv=g.hero.skills[k]??0;
  const aimed=lv>0&&a.effects&&(a.target==='cluster'||a.target==='direction'||a.id==='lera_drake');
  const quickHint=g.raidAim&&a.effects&&(a.target==='direction'||a.target==='away'||a.target==='cluster')?
    a.botUse==='escape'?F(' Быстрое нажатие отводит от ближайшей угрозы.',' Tap escapes the nearest threat.'):
    a.effects.some(e=>e.type==='dash')?F(' Нажатие — рывок к выбранному врагу без перелёта.',' Tap closes on your selected enemy without overshooting.'):
    F(' Нажатие выбирает указанную активную цель.',' Tap prefers your selected active target.'):'';
  const landingHint=g.raidAim&&(a.id==='berserk_leap'||a.id==='vera_wake')?F(' Эффект срабатывает в точке приземления.',' Impact occurs at the landing point.'):'';
  const text=`${t(names[a.id]??a.id)}${lv?F(' (ур. '+lv+')',' (rank '+lv+')'):F(' (не изучено)',' (not learned)')}: ${combatAbility(g,k)}`+quickHint+landingHint+partyShieldHint(g,k)+
    (aimed?F(' Перетащи кнопку на поле для прицеливания.',' Drag the button onto the field to aim.'):'');
  if(ABILITY_ART[a.id])tipHtml(`<img class="tai" src="${ABILITY_ART[a.id]}" alt="">${escapeHtml(text)}`,4.5);
  else tip(text,4.5);
}
$('wave').onclick = () => sendCmd({ t: 'callWave' });
$('spd').onclick = () => { if (net && game) { sendCmd({ t: 'speed', v: game.speed >= 3 ? 1 : game.speed + 1 }); return; } bastionTempo.dismiss();heroTempo.dismiss();attackTempo.dismiss();openingTempo.dismiss();safeTempoResume.dismiss();speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('spd').textContent = '×' + speed; };
function setZoom(z: number) { zoom = Math.max(0.3, Math.min(2.5, z)); if (r3d) { r3d.zoom = zoom; r3d.resize(); } }
$('zin').onclick = () => setZoom(zoom * 1.25); $('zout').onclick = () => setZoom(zoom / 1.25);
$('view').onclick = () => chooseRenderer(view3d?'2d':'3d');
// ---------- settings (remembered on this device) ----------
const settings = { view:'3d' as '3d'|'2d', q: 'auto' as 'auto' | 'low' | 'mid' | 'high', vib: true, nums: true, story: true, inv: !matchMedia('(pointer:coarse)').matches, mm: true, perf: false, smartSpeed:true,slowOpening:false,resumeSpeed:false };
try { Object.assign(settings, JSON.parse(localStorage.getItem('lb_settings') ?? '{}')); } catch { /* defaults */ }
let autoTrainPreference=false,autoTrainGame:Game|null=null,autoTrainTick=-1;
try{autoTrainPreference=store().getItem(AUTO_TRAIN_KEY)==='1';}catch{}
function writeAutoTrain(on:boolean){autoTrainPreference=on;try{store().setItem(AUTO_TRAIN_KEY,on?'1':'0');}catch{}}
function autoTrainAllowed(g:Game|null|undefined){return !!g?.expedition&&g.expedition.friendChallenge===undefined&&g.playerCount===1&&!net&&!g.academy;}
function pumpAutoTraining(){const g=game;if(!g||!autoTrainPreference||!autoTrainAllowed(g)||paused||tut.step>=0||g.state!=='playing')return;if(g===autoTrainGame&&g.tick===autoTrainTick)return;const cmd=nextTrainingCommand(g);if(!cmd)return;autoTrainGame=g;autoTrainTick=g.tick;sendCmd(cmd);}
let autoScrollPreference=false,autoScrollGame:Game|null=null,autoScrollTick=-1;
try{autoScrollPreference=store().getItem(AUTO_SCROLL_KEY)==='1';}catch{}
function writeAutoScroll(on:boolean){autoScrollPreference=on;try{store().setItem(AUTO_SCROLL_KEY,on?'1':'0');}catch{}}
function autoScrollAllowed(g:Game|null|undefined){return !net&&autoScrollEligible(g);}
function pumpAutoScroll(){const g=game;if(!g||!autoScrollPreference||!autoScrollAllowed(g)||paused||shopOpen||tut.step>=0||g.state!=='playing'||g===autoScrollGame&&g.tick===autoScrollTick)return;const cmd=scrollSupplyCommand(g);if(!cmd)return;autoScrollGame=g;autoScrollTick=g.tick;sendCmd(cmd);}
let autoManaPreference=false,autoManaGame:Game|null=null,autoManaTick=-1;
try{autoManaPreference=store().getItem(AUTO_MANA_KEY)==='1';}catch{}
function writeAutoMana(on:boolean){autoManaPreference=on;try{store().setItem(AUTO_MANA_KEY,on?'1':'0');}catch{}}
function autoManaAllowed(g:Game|null|undefined){return !net&&autoManaEligible(g);}
function pumpAutoMana(){const g=game;if(!g||!autoManaPreference||!autoManaAllowed(g)||paused||shopOpen||tut.step>=0||g.state!=='playing'||g===autoManaGame&&g.tick===autoManaTick||g===autoScrollGame&&g.tick===autoScrollTick)return;const cmd=manaSupplyCommand(g);if(!cmd)return;autoManaGame=g;autoManaTick=g.tick;sendCmd(cmd);}
let autoDefensePreference=false,autoDefenseGame:Game|null=null,autoDefenseTick=-1;
try{autoDefensePreference=store().getItem(AUTO_DEFENSE_KEY)==='1';}catch{}
function writeAutoDefense(on:boolean){autoDefensePreference=on;try{store().setItem(AUTO_DEFENSE_KEY,on?'1':'0');}catch{}}
function autoDefenseAllowed(g:Game|null|undefined){return !net&&defenseAssistAllowed(g);}
function pumpAutoDefense(){const g=game;if(!g||!autoDefensePreference||!autoDefenseAllowed(g)||paused||shopOpen||tut.step>=0||combatModalOpen()||g===autoDefenseGame&&g.tick===autoDefenseTick)return;const cmd=defenseAssistCommand(g);if(!cmd)return;autoDefenseGame=g;autoDefenseTick=g.tick;sendCmd(cmd);}
let autoBoonPreference=false;
try{autoBoonPreference=store().getItem(AUTO_BOON_KEY)==='1';}catch{}
function autoBoonAllowed(g:Game|null|undefined){return !!g?.expedition&&g.expedition.friendChallenge===undefined&&g.playerCount===1&&!net;}
function writeAutoBoon(on:boolean){autoBoonPreference=on;try{store().setItem(AUTO_BOON_KEY,on?'1':'0');}catch{}renderBoons();}
const saveSettings = () => { try { localStorage.setItem('lb_settings', JSON.stringify(settings)); } catch { /* ignore */ } };
function chooseRenderer(mode:'3d'|'2d'){if(mode==='3d'&&(!r3d||rendererOffline))return;settings.view=mode;setView(mode==='3d');saveSettings();}

/** Phone: the item bar and the minimap fold away behind two small buttons on the left edge. */
function applyPanels() { document.body.classList.toggle('noInv', !settings.inv); document.body.classList.toggle('noMm', !settings.mm); $('invTog').classList.toggle('on', settings.inv); $('mmTog').classList.toggle('on', settings.mm); }
$('invTog').onclick = () => { settings.inv = !settings.inv; saveSettings(); applyPanels(); };
$('mmTog').onclick = () => { settings.mm = !settings.mm; saveSettings(); applyPanels(); };
applyPanels();
r3d?.setQualityMode(settings.q);
function renderSettings() {
  T('setViewLabel',F('Режим графики','Graphics mode'));T('setViewHint',!r3d||rendererOffline?F('3D недоступно на устройстве, игра продолжится в 2D.','3D unavailable; the game continues in 2D.'):F('2D экономит заряд и подходит для слабых устройств.','2D saves battery and works well on slower devices.'));
  ($('setView').querySelector('[data-v="3d"]') as HTMLButtonElement).disabled=!r3d||rendererOffline;
  $('setInfo').textContent = r3d ? F('Сейчас: ','Current: ')+qualityLabel(r3d.quality)+' · '+(r3d.fps||'…')+F(' кадров/с',' fps') : '';
  const mark = (id: string, v: string) => { $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); };
  $('setGame').hidden = !game || game.state !== 'playing'; $('sgSpd').textContent = 'Скорость ' + $('spd').textContent; ($('sgWave') as HTMLButtonElement).disabled = !game || (!game.endless && game.wave >= game.lastWave) || !!game.waveHold();
  $('sgGear').textContent=game?.autoGear?F('Автосборка: вкл','Auto gear: on'):F('Автосборка: выкл','Auto gear: off');
  $('sgGear').setAttribute('aria-pressed',String(!!game?.autoGear));
  $('sgScroll').hidden=!autoScrollAllowed(game);$('sgScroll').textContent=autoScrollPreference?F('Автозапас ТП: вкл','Auto TP stock: on'):F('Автозапас ТП: выкл','Auto TP stock: off');$('sgScroll').setAttribute('aria-pressed',String(autoScrollPreference));
  $('sgDefense').hidden=!autoDefenseAllowed(game);$('sgDefense').textContent=autoDefensePreference?F('Автозащита: вкл','Auto defense: on'):F('Автозащита: выкл','Auto defense: off');$('sgDefense').setAttribute('aria-pressed',String(autoDefensePreference));
  $('sgMana').hidden=!autoManaAllowed(game);$('sgMana').textContent=autoManaPreference?F('Автозелья: вкл','Auto potions: on'):F('Автозелья: выкл','Auto potions: off');$('sgMana').setAttribute('aria-pressed',String(autoManaPreference));
  $('sgBoon').hidden=!autoBoonAllowed(game);$('sgBoon').textContent=autoBoonPreference?F('Автовыбор даров: вкл','Auto boons: on'):F('Автовыбор даров: выкл','Auto boons: off');$('sgBoon').setAttribute('aria-pressed',String(autoBoonPreference));
  $('sgTrain').hidden=!autoTrainAllowed(game);$('sgTrain').textContent=autoTrainPreference?F('Автоумения: вкл','Auto skills: on'):F('Автоумения: выкл','Auto skills: off');$('sgTrain').setAttribute('aria-pressed',String(autoTrainPreference));
  mark('setView',view3d?'3d':'2d');mark('setQ', settings.q); mark('setS', isMuted() ? '0' : '1'); $('setS').querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.v==='0')===isMuted()))); mark('setV', settings.vib ? '1' : '0'); mark('setN', settings.nums ? '1' : '0'); mark('setP', settings.perf ? '1' : '0'); mark('setStory', settings.story ? '1' : '0');mark('setTempo',settings.smartSpeed===true?'1':'0');mark('setOpeningTempo',settings.slowOpening===true?'1':'0');mark('setResumeTempo',settings.resumeSpeed===true?'1':'0'); renderStoryLog();
}
let pausedBySettings = false;
$('cfg').onclick = () => { renderSettings(); $('settings').hidden = false; if (game && !paused) { pausedBySettings = true; paused = true; setAudioPaused(true); } };
$('cfg2').onclick = () => { renderSettings(); $('settings').hidden = false; };
// Game controls inside Settings (on phones they are not on the screen).
$('sgWave').onclick = () => { $('wave').click(); $('setClose').click(); };
$('sgSpd').onclick = () => { $('spd').click(); renderSettings(); };
$('sgTrain').onclick=()=>{if(autoTrainAllowed(game)){writeAutoTrain(!autoTrainPreference);renderSettings();}};
$('sgScroll').onclick=()=>{if(autoScrollAllowed(game)){writeAutoScroll(!autoScrollPreference);renderSettings();}};
$('sgDefense').onclick=()=>{if(autoDefenseAllowed(game)){writeAutoDefense(!autoDefensePreference);renderSettings();}};
$('sgMana').onclick=()=>{if(autoManaAllowed(game)){writeAutoMana(!autoManaPreference);renderSettings();}};
$('sgBoon').onclick=()=>{if(autoBoonAllowed(game)){writeAutoBoon(!autoBoonPreference);renderSettings();}};
$('sgGear').onclick=()=>{if(game?.state==='playing'){sendCmd({t:'autoGear',config:game.autoGear?null:{style:game.equipmentStyle,reserve:1}});$('setClose').click();}};
$('sgZo').onclick = () => { $('zout').click(); }; $('sgZi').onclick = () => { $('zin').click(); };
// ---------- hero stats sheet (tap the portrait) ----------
let pausedByStats = false;
function renderStats() {
  const g = game; if (!g) return;
  const s = g.stats, w = g.w, h = g.heroId, prim = g.hero.def.primary, eco = g.c.economy;
  const armRed = Math.round(armorReduction(s.armor, eco) * 100), aps = (1 + s.attackSpeed) / s.interval;
  const f1 = (v: number) => (Math.round(v * 10) / 10).toLocaleString(displayLocale()), pc = (v: number) => Math.round(v * 100) + '%';
  const cell = (label: string, v: string, cls = '') => `<div class="${cls}"><b>${v}</b>${label}</div>`;
  const hid = g.heroClassOf(g.cur);
  $('stTitle').innerHTML = (HERO_ART[hid] ? `<img class="stArt" src="${HERO_ART[hid]}" alt="">` : '') + `<span>${g.hero.def.name} · ур. ${g.hero.level}<small>${ROLE[hid]?.[0] ?? ''}</small>${story.heroes[hid] ? `<em class="why">${story.heroes[hid]}</em>` : ''}</span>`;
  $('stGrid').innerHTML = '<h4>Атрибуты</h4>' +
    cell('Сила' + (prim === 'str' ? ' ★ основная' : ''), f1(s.str), prim === 'str' ? 'prim' : '') +
    cell('Ловкость' + (prim === 'agi' ? ' ★ основная' : ''), f1(s.agi), prim === 'agi' ? 'prim' : '') +
    cell('Интеллект' + (prim === 'int' ? ' ★ основная' : ''), f1(s.int), prim === 'int' ? 'prim' : '') +
    '<h4>Выживаемость</h4>' +
    cell('Здоровье', `${Math.ceil(w.hp[h])} / ${Math.ceil(w.maxHp[h])}`) + cell('Регенерация здоровья', f1(s.hpRegen) + '/с') +
    cell(`Броня · −${armRed}% урона`, f1(s.armor)) + cell('Вампиризм', pc(s.lifesteal)) + cell('Магический вампиризм', pc(s.spellVamp ?? 0)) +
    '<h4>Атака</h4>' +
    cell('Урон', f1(s.damage)) + cell('Атак в секунду', f1(aps)) + cell('Урон в секунду', f1(s.damage * aps * (1 + s.crit * (s.critMult - 1)))) +
    cell('Урон по площади', s.splash > 0 ? `${pc(s.splash)} · r${f1(s.splashRadius)}` : '—') + cell('Шанс крита', pc(s.crit)) + cell('Множитель крита', '×' + f1(s.critMult)) + cell('Дальность', f1(g.hero.def.range)) + cell('Стихия атаки', ['обычная', 'мороз — шанс заморозить', 'лёд — замедление', 'огонь — поджог', 'яд — долгий урон'][g.elemOf[h]] ?? 'обычная') +
    '<h4>Умения и прочее</h4>' +
    cell('Мана', `${Math.floor(g.mana)} / ${Math.floor(g.maxMana())}`) + cell('Регенерация маны', f1(s.manaRegen) + '/с') +
    cell('Сила умений', pc(s.spellPower)) + cell('Сокращение перезарядки', pc(s.cdr)) + cell('Скорость бега', f1(s.moveSpeed));
  // Old unspent points stay optional, accessible via the portrait only.
  if (g.hero.points > 0 && skillsMaxed(g.hero))
    $('stGrid').innerHTML += `<h4>Сохранённые очки: ${g.hero.points}</h4>` + statButtons();
  const bn = [...new Set(g.hero.boons ?? [])];
  if (bn.length) $('stGrid').innerHTML += '<h4>Дары</h4>' + bn.map(id => { const d = boonDef(id)!, k = boonCount(g.hero.boons, id); return `<div class="boonCell"><b>${BOON_SVG(d.icon)} ${d.name}${k > 1 ? ' ×' + k : ''}</b>${d.desc}</div>`; }).join('');
}
// The retreat button covers this portrait. Never turn a disappearing
// emergency control into a stats modal (which pauses the battle).
let retreatLastVisible=-Infinity,portraitPressed:Game|null=null;
$('portrait').addEventListener('pointerdown', e => {e.stopPropagation();portraitPressed=game&&$('heroRetreat').hidden&&performance.now()-retreatLastVisible>600?game:null;});
$('portrait').addEventListener('pointercancel',()=>{portraitPressed=null;});
$('portrait').addEventListener('click', e => {
 const pressed=portraitPressed;portraitPressed=null;e.preventDefault();e.stopPropagation();
 if(!game||!$('heroRetreat').hidden||performance.now()-retreatLastVisible<=600||e.detail>0&&pressed!==game)return;
 renderStats();$('statsOv').hidden=false;if(!paused){pausedByStats=true;paused=true;setAudioPaused(true);}
});
$('stGrid').addEventListener('click', e => {
  const stat = (e.target as HTMLElement).closest('button')?.dataset.pt;
  if (!stat) return;
  sendCmd({ t: 'pointToStat', stat: stat as 'str' | 'agi' | 'int' });
  $('stClose').click();
});
$('stClose').onclick = () => { $('statsOv').hidden = true; if (pausedByStats) { pausedByStats = false; paused = false; setAudioPaused(false); } };
$('setClose').onclick = () => { $('settings').hidden = true; if (pausedBySettings) { pausedBySettings = false; paused = false; setAudioPaused(false); } };
$('settings').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button') as HTMLElement | null; if (!b?.dataset.v) return;
  const grp = b.parentElement!.id, v = b.dataset.v;
  if(grp==='setView'&&(v==='2d'||v==='3d'))chooseRenderer(v);
  if (grp === 'setQ') { settings.q = v as typeof settings.q; r3d?.setQualityMode(settings.q); }
  if (grp === 'setS') { unlockAudio(); setMuted(v === '0'); }
  if (grp === 'setV') settings.vib = v === '1';
  if (grp === 'setStory') settings.story = v === '1';
  if(grp==='setOpeningTempo')settings.slowOpening=v==='1';
  if(grp==='setResumeTempo'){settings.resumeSpeed=v==='1';safeTempoResume.reset();}
  if(grp==='setTempo'){settings.smartSpeed=v==='1';bastionTempo.reset();heroTempo.reset();attackTempo.reset();safeTempoResume.reset();}
  if (grp === 'setN') settings.nums = v === '1';
  if (grp === 'setP') { settings.perf = v === '1'; perfReset(); }
  saveSettings(); renderSettings();
});
$('setTut').onclick = () => { try { localStorage.removeItem('lb_tut'); } catch { /* ignore */ } if (game) beginTutorial(game); tip('Обучение начнётся заново', 2); };
setView(settings.view!=='2d'&&view3d);

// ---------- no page zoom (the game zooms itself) ----------
// iOS Safari ignores user-scalable=no: block its pinch gestures, two-finger page moves and ctrl+wheel (trackpad pinch).
// Double-tap zoom is already off through touch-action (none / pan-y) on the page.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
// ---------- input ----------
const toWorld = (sx: number, sy: number) => { if (view3d && r3d) return r3d.screenToWorld(sx, sy); const s = scale(), h = game!.heroId, w = game!.w; return { x: w.x[h] + (sx - W / 2) / s, y: w.y[h] + (sy - H / 2) / s }; };
// Touch: left side = joystick, tap on the right = move/attack (on release), two fingers = pinch zoom.
const touches = new Map<number, { x: number; y: number }>();
let pinch: { d0: number; z0: number } | null = null, pendingTap: { intent?:HeldFieldTap;id: number; x: number; y: number } | null = null;
function captureWorldTap(x:number,y:number):HeldFieldTap|undefined{
 const g=game;if(!g||fifth?.g===g||g.state!=='playing'||combatModalOpen())return;
 return {game:g,tap:fieldTapAt(g,toWorld(x,y))};
}
const touchDist = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
cv.addEventListener('pointerdown', e => {
  if (!game||game.state!=='playing'||combatModalOpen()) return;
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      pinch = { d0: touchDist(), z0: zoom }; pendingTap = null;
      if (joy) { joy = null; sendCmd({ t: 'move', dx: 0, dy: 0 }); }
      return;
    }
    if (touches.size > 2 || pinch) return;
    if (e.clientX < W * 0.45 || e.clientY >= H / 2) {
      cv.setPointerCapture(e.pointerId);
      shopWant = null;
      joy = { intent:captureWorldTap(e.clientX,e.clientY),id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now() };
      return;
    }
    pendingTap = { intent:captureWorldTap(e.clientX,e.clientY),id: e.pointerId, x: e.clientX, y: e.clientY }; return;
  }
  tapAt(e.clientX, e.clientY);
});
addEventListener('pointermove', e => {
  const t = touches.get(e.pointerId); if (!t) return;
  t.x = e.clientX; t.y = e.clientY;
  if (pinch && touches.size >= 2) setZoom(pinch.z0 * touchDist() / pinch.d0);
});
const endTouch = (e: PointerEvent) => {
  if (!touches.delete(e.pointerId)) return;
  if (pendingTap && pendingTap.id === e.pointerId) { if (!pinch && Math.hypot(e.clientX - pendingTap.x, e.clientY - pendingTap.y) < 24 && e.type === 'pointerup') tapAt(pendingTap.x, pendingTap.y,pendingTap.intent); pendingTap = null; }
  if (touches.size < 2) pinch = null;
};
addEventListener('pointerup', endTouch); addEventListener('pointercancel', endTouch);
cv.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
function goStoryObjective(p:{x:number;y:number},preferred?:readonly {x:number;y:number}[]){
  const g=game;if(!g||fifth?.g!==g||paused||shopOpen)return;
  shopWant=null;groundGuide=null;
  const last=g.displayedHeroRoute().at(-1);if(last&&Math.hypot(last.x-p.x,last.y-p.y)<.05)return;
  const w=g.w,h=g.heroId;
  const path=preferred??storyObjectivePath(g.c.map,{x:w.x[h],y:w.y[h]},p,w.r[h]);
  if(path)g.guideSoloPath(path);else sendCmd({t:'moveTo',x:p.x,y:p.y});
}
function tapAt(cx: number, cy: number,intent?:HeldFieldTap) {
  if (!game||game.state!=='playing'||combatModalOpen()||intent&&intent.game!==game) return;
  // Clamped story markers remain real navigation targets on narrow screens.
  if(fifth?.g===game){
    const opening=fifth.checkpoint.stage<=1,clearedSite=fifth.readySite;
    const marker=fifth.markers().find(m=>{
      const at=fifthMarkerScreen(m),off=Math.hypot(at.at.x-at.x,at.at.y-at.y)>8;
      const canTap=m.label==='siege'||(opening?(m.label==='attack'||off):
        (m.label==='site'&&!!clearedSite&&m.x===clearedSite.x&&m.y===clearedSite.y&&off));
      return canTap&&Math.abs(at.x-cx)<34&&cy>=at.y-30&&cy<=at.y+15;
    });
    if(marker){
      shopWant=null;
      const siege=fifth.defenseSiege;
      if(marker.label==='siege'&&siege)sendCmd({t:'attack',target:siege.id});
      else goStoryObjective(marker);
      return;
    }
  }
  const tap=intent?.tap??fieldTapAt(game,toWorld(cx,cy)),target=tap.target;
  if(target){
    if(!fieldTapTargetLive(game,target)){tip(F('Цель исчезла. Выбери другую.','Target is gone. Choose another.'),2);return;}
    shopWant=null;sendCmd({t:'attack',target:target.id});return;
  }
  const shop=shopAt(tap.point);
  if(shop){approachShop(shop);return;}
  moveToGround(game,tap.point);
}
addEventListener('pointermove', e => { if (joy && e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; if (Math.hypot(joy.x - joy.ox, joy.y - joy.oy) > 10) joy.far = true; } });
// A short touch on the joystick side that never moved is a tap (e.g. on a shop or an enemy there).
const endJoy = (e: PointerEvent) => { if (joy && e.pointerId === joy.id) { const j = joy; joy = null; sendCmd({ t: 'move', dx: 0, dy: 0 }); if (!j.far && !pinch && e.type === 'pointerup' && performance.now() - (j.t0 ?? 0) < 350) tapAt(j.ox, j.oy,j.intent); } };
addEventListener('pointerup', endJoy); addEventListener('pointercancel', endJoy);
function combatModalOpen(){return paused||!!shopOpen||mapExpanded||!!document.querySelector('.ov:not([hidden]),#boonOv:not([hidden])');}
let keyboardFocusEpoch=0;
document.addEventListener('keydown',e=>{if(e.key==='Tab')keyboardFocusEpoch++;},true);
document.addEventListener('click',e=>{
 if(e.detail<=0)return;
 const epoch=keyboardFocusEpoch;
 // Pointer-selected controls may leave native focus on a button. Return it after
 // handlers close a map, settings or shop, not while the player is reading a modal.
 setTimeout(()=>{
  const active=document.activeElement,button=active instanceof HTMLElement&&active.matches('button,[role="button"]');
  if(restoreCombatFocus({pointer:true,playing:game?.state==='playing',blocked:combatModalOpen(),keyboardMoved:epoch!==keyboardFocusEpoch,button})&&active instanceof HTMLElement)active.blur();
 },0);
},true);
addEventListener('keydown', e => {
  if (!game || fifthBreak) return;
  if(mapExpanded){if(e.code==='Escape'||e.code==='KeyM'){e.preventDefault();setBigMap(false);}return;}
  const textEntry=e.target instanceof HTMLElement&&!!e.target.closest('input,select,textarea,[contenteditable="true"]');
  if(textEntry)return;
  if(shopOpen&&!paused&&e.code==='KeyB'&&!e.repeat){shopOpen=null;shopKey='';renderShop();return;}
  if(blockCombatShortcut({playing:game.state==='playing',blocked:combatModalOpen(),textEntry})){
    if(paused&&!document.querySelector('.ov:not([hidden]),#boonOv:not([hidden])')&&(e.code==='KeyP'||e.code==='Escape')){setPaused(false);}
    return;
  }
  if(e.code==='KeyM'&&!e.repeat){e.preventDefault();setBigMap(true);return;}
  const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  if (n >= 0) { if (e.shiftKey) sendCmd({ t: 'learn', key: KEYS[n] }); else cast(KEYS[n]); return; }
  if (e.code === 'Space') {
    if(e.target instanceof HTMLElement && e.target.closest('button,input,select,textarea,[contenteditable="true"]'))return;
    e.preventDefault(); if(!e.repeat)quickDodge();return;
  }
  if (e.code==='KeyH'&&!e.repeat){toggleHoldPosition();return;}
  if (e.code === 'KeyT' && !e.repeat) quickReturn();
  if (e.code === 'KeyN') sendCmd({ t: 'callWave' });
  if (e.code === 'KeyB') { const s = game.nearShop(); if (s) { if (shopOpen) { shopOpen = null; shopKey = ''; renderShop(); } else openShop(s); } return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { setPaused(!paused); return; }
  keys[e.code] = true;
});
addEventListener('keyup', e => { keys[e.code] = false; });
let lastMove = '';
const JOY_R = 60;
/** Floating joystick: base ring, knob and a direction tick; a faint hint where it lives while unused (touch). */
function drawJoy(c: CanvasRenderingContext2D) {
  if (!joy) { if (game?.state === 'playing' && matchMedia('(pointer: coarse)').matches) { c.strokeStyle = 'rgba(242,193,78,.18)'; c.lineWidth = 2; c.beginPath(); // Keep the idle hint clear of the minimap on short landscape screens.
    const hintX = H <= 500 ? Math.min(W * 0.44, Math.max(206, W * 0.3)) : W * 0.2;
    c.arc(hintX, H * 0.62, JOY_R, 0, 7); c.stroke(); } return; }
  const jx = joy.x - joy.ox, jy = joy.y - joy.oy, l = Math.hypot(jx, jy), kx = joy.ox + (l > JOY_R ? jx / l * JOY_R : jx), ky = joy.oy + (l > JOY_R ? jy / l * JOY_R : jy);
  c.fillStyle = 'rgba(10,14,10,.28)'; c.beginPath(); c.arc(joy.ox, joy.oy, JOY_R, 0, 7); c.fill();
  c.strokeStyle = 'rgba(242,193,78,.65)'; c.lineWidth = 2.5; c.beginPath(); c.arc(joy.ox, joy.oy, JOY_R, 0, 7); c.stroke();
  if (l > 10) { const a = Math.atan2(jy, jx); c.strokeStyle = 'rgba(255,220,120,.95)'; c.lineWidth = 5; c.beginPath(); c.arc(joy.ox, joy.oy, JOY_R, a - 0.35, a + 0.35); c.stroke(); }
  const gr = c.createRadialGradient(kx - 6, ky - 6, 2, kx, ky, 26); gr.addColorStop(0, 'rgba(255,236,170,.95)'); gr.addColorStop(1, 'rgba(242,193,78,.7)');
  c.fillStyle = gr; c.beginPath(); c.arc(kx, ky, 24, 0, 7); c.fill();
}
function pushMove() {
  if (!game || (net&&(waitT>=2||net.desync))) return;
  let dx = 0, dy = 0;
  if (keys.KeyA || keys.ArrowLeft) dx--; if (keys.KeyD || keys.ArrowRight) dx++; if (keys.KeyW || keys.ArrowUp) dy--; if (keys.KeyS || keys.ArrowDown) dy++;
  if (joy) {
    // Floating stick: the base follows a finger that runs past the rim; full speed from 40 px, dead zone 10 px.
    let jx = joy.x - joy.ox, jy = joy.y - joy.oy, l = Math.hypot(jx, jy);
    if (l > JOY_R) { joy.ox += jx * (1 - JOY_R / l); joy.oy += jy * (1 - JOY_R / l); jx = joy.x - joy.ox; jy = joy.y - joy.oy; l = JOY_R; }
    if (l > 10) { const m = Math.min(1, (l - 10) / 30); dx = jx / l * m; dy = jy / l * m; }
  }
  // The 3D camera looks along the diagonal: turn the screen direction into the world direction it points at.
  if (view3d && (dx || dy)) { const rx = (dx + dy) * Math.SQRT1_2, ry = (dy - dx) * Math.SQRT1_2; dx = rx; dy = ry; }
  { // 32 directions and 4 speed steps keep the saved command log small
    const l = Math.min(1, Math.hypot(dx, dy)), m = Math.round(l * 4) / 4, a = Math.round(Math.atan2(dy, dx) / (Math.PI / 16)) * (Math.PI / 16);
    dx = m ? Math.round(Math.cos(a) * m * 100) / 100 : 0; dy = m ? Math.round(Math.sin(a) * m * 100) / 100 : 0;
  }
  const k = dx.toFixed(2) + ',' + dy.toFixed(2);
  if (k !== lastMove) { lastMove = k; sendCmd({ t: 'move', dx, dy }); }
}

// ---------- loop ----------
/** First time an ordinary enemy uses an ability this session: say what it does. */
const seenAbility = new Set<string>();
const ENEMY_AB_TIP: Record<string, string> = {
  leap: 'Гончая прыгает на героя издалека', harden: 'Латник поднял стену щитов: броня выше на 3 с', enrage: 'Раненый налётчик в ярости: бьёт быстрее',
  spit: 'Болт арбалетчика замедляет героя', heal_allies: 'Знахарь лечит врагов — бейте его первым', fireball: 'Колдун бросает огонь в героя или Бастион', explode: 'Подрывник взрывается у Бастиона — перехватывайте',
};
const bastionDamageWindow=new BastionDamageWindow(),bastionTempo=new BastionTempo(),heroTempo=new HeroTempo(),attackTempo=new AttackTempo(),openingTempo=new OpeningTempo(),safeTempoResume=new SafeTempoResume();
function protectTempo(g:Game){
 const w=g.w,b=g.bastionId,solo=!net&&g.playerCount===1&&!g.c.map.trainingArena&&fifth?.g!==g;
 const danger=bastionTempo.sample(g,{enabled:settings.smartSpeed===true,playing:g.state==='playing',solo,health:w.hp[b],maxHealth:w.maxHp[b],damage:solo&&(bastionTempo.watching||w.hp[b]<=w.maxHp[b]*.55)?bastionDamageWindow.total(g,g.tick,g.dt):0,speed});
 const h=g.heroId,heroDanger=heroTempo.sample(g,{enabled:settings.smartSpeed===true,playing:g.state==='playing',solo,alive:!!w.alive[h],health:w.hp[h],maxHealth:w.maxHp[h],speed:danger?1:speed});
 const threat=solo&&settings.smartSpeed===true&&!!w.alive[h]&&dodgeWarning(g);
 const attackDanger=attackTempo.sample(g,{enabled:settings.smartSpeed===true,playing:g.state==='playing',solo,alive:!!w.alive[h],danger:threat,tick:g.tick,dt:g.dt,speed:danger||heroDanger?1:speed});
 const openingEnabled=settings.slowOpening===true&&solo&&!!g.expedition&&!g.expedition.friendChallenge;
 let currentOpening=false;
 if(openingEnabled&&w.alive[h])for(let id=0;id<w.n;id++)if(w.alive[id]&&(w.flags[id]&FLAG.boss)&&!g.waitingBosses.has(id)&&w.gap(h,id)<=12&&(g.raidBossStatus(id)?.opening??0)>0){currentOpening=true;break;}
 const unsafe=!!(danger||heroDanger||attackDanger||settings.smartSpeed===true&&(threat||w.hp[h]<=w.maxHp[h]*.4||w.hp[b]<=w.maxHp[b]*.4||bastionTempo.active||heroTempo.active||attackTempo.active));
 const choice=openingTempo.sample(g,{enabled:openingEnabled,playing:g.state==='playing',solo,alive:!!w.alive[h],opening:currentOpening,danger:unsafe,speed});
 if(!danger&&!heroDanger&&!attackDanger){
  if(!choice){const resumed=safeTempoResume.sample(g,{enabled:settings.smartSpeed===true&&settings.resumeSpeed===true,playing:g.state==='playing',solo,alive:!!w.alive[h],safe:!unsafe&&!currentOpening&&!openingTempo.active&&!recentBastionHit(g)&&w.hp[h]>=w.maxHp[h]*.65&&w.hp[b]>=w.maxHp[b]*.55,speed,tick:g.tick,dt:g.dt});if(resumed){speed=resumed;$('spd').textContent='×'+speed;tip(F('Опасность миновала: возвращаем скорость ×','Danger passed: restoring speed ×')+speed,3);return true;}return false;}speed=choice.speed;$('spd').textContent='×'+speed;
  if(choice.kind==='slow')tip(F('Окно уязвимости: ×1, атакуй сейчас. Затем скорость восстановится.','Vulnerability window: ×1, attack now. Speed restores afterward.'),2.3);
  return true;
 }
 safeTempoResume.slow(g,settings.smartSpeed===true&&settings.resumeSpeed===true,speed);speed=1;$('spd').textContent='×1';tip(danger?F('Скорость снижена до ×1: Бастион под угрозой. Нажмите его здоровье, чтобы перейти к ремонту.','Speed reduced to ×1: Bastion is in danger. Select its health to approach repairs.'):heroDanger?F('Скорость снижена до ×1: герой ранен. Можно отступить к фонтану.','Speed reduced to ×1: hero wounded. Retreat to fountain if needed.'):F('Скорость ×1: герой в зоне удара! Выйди из круга или сделай уворот.','Speed ×1: hero in attack zone! Move out of the circle or dodge.'),5);
 return true;
}
const defenseReturn=new DefenseReturnIntent(),laneReturn=new LaneReturnIntent(),farmWatch=new FarmWatchIntent(),repairActivation=new RepairActivation();
let bastionAlarm: { game: Game; until: number; from: number | null; source:DefenseRef|null } | null = null;
const recentBastionHit = (g: Game) => g.state === 'playing' && bastionAlarm?.game === g && performance.now() < bastionAlarm.until ? bastionAlarm : null;
function handle(ev: GameEvent[]) {
  const g = game!;
  noteCodexDefeats(g,ev);
  let raised = 0;
  const income=waveCash(ev),started=ev.some(e=>e.t==='waveStarted');
  for (const e of ev) {
    if (e.t === 'bought' || e.t === 'buyFailed' || e.t === 'upgraded' || e.t==='reforged') shopKey='';
    if (e.t === 'damage' && e.source === g.heroId) run.dmg += e.amount;
    if (e.t === 'gold') run.gold += e.amount;
    if (e.t === 'speed') { $('spd').textContent = '×' + e.v; if (net) tip(`Скорость игры ×${e.v} (игрок ${(e.p ?? 0) + 1})`, 2); }
    if (e.t === 'heroDied') { run.deaths++; vib([90, 50, 90]); }
    if (e.t === 'levelUp') vib(35);
    if (e.t === 'cast') {
      if(g.wave>0)tut.casts++;
      // Stationary abilities and rejected casts must not discard the remaining detour.
      // A successful dash/blink clears the core move target; do not revive the old route.
      if(!net&&!g.displayedHeroRoute().length&&g.ability(e.key)?.effects?.some(f=>f.type==='dash'||f.type==='blink')){
        groundGuide=null;shopWant=null;
      }
    }
    if (e.t === 'damage' && e.target === g.bastionId && e.amount > 0) {
      bastionDamageWindow.add(g,g.tick,g.dt,e.amount);
      vib(20, 1500);
      const w = g.w, b = g.bastionId, a = e.source;
      const dx = a >= 0 && a < w.n ? w.x[a] - w.x[b] : 0, dy = a >= 0 && a < w.n ? w.y[a] - w.y[b] : 0;
      bastionAlarm = { game: g, until: performance.now() + 4000, from: Math.hypot(dx, dy) > 0.5 ? Math.atan2(dy, dx) : null,source:a>=0&&a<w.n&&w.alive[a]&&w.kind[a]===KIND.enemy?{id:a,gen:w.gen[a]}:null };
    }
    if (e.t === 'damage' && settings.nums && (e.source === g.heroId || e.target === g.heroId)) {
      // Hits on the same target within ~0.3 s merge into one growing number (less clutter on small screens).
      const col = e.target === g.heroId ? '#ff7070' : e.crit ? '#ffd040' : '#fff';
      const f = !e.crit ? float.find(o => o.tid === e.target && o.c === col && o.t > 0.5) : undefined;
      if (f) { f.n = (f.n ?? 0) + e.amount; f.s = String(Math.round(f.n)); f.t = Math.max(f.t, 0.75); }
      else if (float.length < 10 || e.crit || e.target === g.heroId) float.push({ x: g.w.x[e.target] + (Math.random() - 0.5) * 0.8, y: g.w.y[e.target] - 1, s: Math.round(e.amount) + (e.crit ? '!' : ''), c: col, t: e.crit ? 1.1 : 0.8, big: e.crit, tid: e.target, n: e.amount });
    }
    // (No floating gold numbers: the gold counter in the HUD is enough.)
    else if (e.t === 'gold' && e.reason !== 'kill') {
      if(!started||e.reason==='boss')tip(`+${Math.round(e.amount)} золота (${{ wave: 'за волну', interest: 'проценты', earlyCall: 'ранний вызов', kill: '', boss: 'босс' }[e.reason]})`);
    }
    else if (e.t === 'waveStarted') {
      const af = e.affix ? (content.combat as unknown as { waveAffixes: { id: string; name: string; desc: string }[] }).waveAffixes.find(x => x.id === e.affix) : undefined;
      if (e.objective === 'siege') catapultSeen = g;
      const task = e.frontierGate&&e.objective&&e.objective!=='siege'?F('Тактический отряд: ','Tactical formation: ')+frontierName(e.objective)+' · '+laneName(e.frontierGate):e.objective === 'rush' ? 'Перехватите быстрых гончих!'
        : e.objective === 'siege' ? (g.guards.size ? 'Голем держит строй. Разбейте катапульту!' : 'Прорвитесь к катапульте!') : '';
      const details=[income.wave?F(`бонус ${Math.round(income.wave)}`,`bonus ${Math.round(income.wave)}`):'',income.interest?F(`проценты ${Math.round(income.interest)}`,`interest ${Math.round(income.interest)}`):'',income.early?F(`ранний вызов ${Math.round(income.early)}`,`early call ${Math.round(income.early)}`):''].filter(Boolean).join(' · ');
      const reward=income.total?F(`+${Math.round(income.total)} з. · ${details}`,`+${Math.round(income.total)} gold · ${details}`):'';
      const wave=localWave(e.wave,g.chapter.waveOffset);
      banner(F(`Волна ${wave}`,`Wave ${wave}`), task || (e.boss ? (HUNT_BOSS_IDS.includes(e.boss as HuntBossId)?titanPrepText(e.boss as HuntBossId):F('Идёт босс: ','Boss incoming: ')+(g.c.enemies[e.boss]?.name ?? e.boss)) : af ? af.name : ''),reward);
      if (af) tip(`${af.name}: ${af.desc}`, 4);
      if (e.boss && BOSS_HINT[e.boss]) tip(HUNT_BOSS_IDS.includes(e.boss as HuntBossId)?titanPrepHint(e.boss as HuntBossId):bossHint(e.boss),5);
      curAffix = af?.name ?? ''; if (e.boss) r3d?.shake(0.6);
      if (e.boss && settings.story && e.boss === g.chapter.mainBoss) { const sb = story.chapters[String(g.chapter.id)]?.boss; if (sb) tip(sb, 5); } }
    else if (e.t === 'levelUp') {
      if (e.attributesRaised) raised++;
      else tip(`Уровень ${e.level}! Изучите умение (+)`);
    }
    else if (e.t === 'castFailed') {
      const missing = Math.max(1,Math.ceil(g.manaCost(e.key)-g.mana)), seconds = Math.max(1,Math.ceil(e.item?(g.itemCds[e.item]??0):g.cds[e.key]));
      tip({notLearned:F('Умение не изучено — нажмите +','Learn the ability with + first'),
        passive:F('Пассивное умение — работает само','Passive ability — always active'),
        cooldown:F(`Перезарядка: ещё ${seconds} с`,`Cooldown: ${seconds}s left`),
        mana:F(`Не хватает ${missing} маны`,`Need ${missing} more mana`),
        disabled:e.blockedBy==='dead'?F('Герой погиб — дождись возрождения','Hero is down — wait for respawn'):e.blockedBy==='stun'?F('Герой оглушён — дождись окончания','Hero is stunned — wait for it to end'):e.blockedBy==='dash'?F('Герой выполняет рывок — дождись завершения','Hero is dashing — wait for it to finish'):F('Герой пока не может применять умения','Hero cannot cast right now')}[e.reason]);
    }
    else if (e.t === 'buyFailed') tip({ tooFar: 'Подойдите к нужному магазину', gold: 'Не хватает золота', slots: 'Инвентарь и рюкзак полны', unique: 'Такой предмет уже есть', boots:'Нельзя надеть вторые ботинки. Улучшите текущие.', components: 'Нет компонентов рецепта', stack: 'Стопка полная', supply:'Запас зелий на этот поход исчерпан', maxed: 'Максимальный уровень', tomeLimit: 'Не больше 3 томов за волну', full: 'Бастион цел', unknown: 'Неизвестный предмет' }[e.reason]);
    else if(e.t==='reconCaptured')tip(F('Пост разведан: ','Post surveyed: ')+laneName(e.gate)+' · '+Math.min(RECON_REQUIRED,e.captured)+'/'+RECON_REQUIRED,4);
    else if(e.t==='fieldWorkBuilt')tip(F('Заслон подготовлен: ','Barricade prepared: ')+laneName(e.gate),3);
    else if(e.t==='fieldWorkTriggered')tip(F('Заслон задержит врагов: ','Barricade will slow foes: ')+e.count,3);
    else if (e.t === 'boonOffer') { banner('Дар за победу над боссом',autoBoonAllowed(g)&&autoBoonPreference?F('Автовыбор','Auto choice'):F('Выберите один','Choose one')); renderBoons(); vib(40); }
    else if (e.t === 'boonPicked') { const d = boonDef(e.id); if (d) tip(`Дар: ${d.name} — ${d.desc}`, 3); renderBoons(); }
    else if (e.t === 'thunder') { rings.push({ x: e.x, y: e.y, r: e.r, t: 0.4, c: '#ffe25a' }); r3d?.shake(0.08); }
    else if (e.t === 'dodged') { rings.push({x:e.x,y:e.y,r:1.65,t:.3,c:'#b8f1ff'}); vib(18); }
    else if (e.t === 'returnStarted') tip('Возврат к бастиону… Не двигайтесь', 2);
    else if (e.t === 'returnCancelled') tip('Возврат прерван, свиток сохранён', 2);
    else if (e.t === 'returnArrived') { r3d?.showMarker(e.x, e.y); tip('Вы вернулись к бастиону', 2); }
    else if(e.t==='broodStart')tip(F('Босс готовит призыв! Атакуйте сейчас, чтобы прервать.','The boss is channeling! Attack now to interrupt.'),2.5);
    else if(e.t==='broodInterrupted')tip(F('Призыв сорван!','Summoning interrupted!'),2);
    else if(e.t==='raidOpening')tip(F('Босс открыт! +25% урона героев','Boss exposed! +25% hero damage'),2.2);
    else if(e.t==='autoBuilt')tip(F('Автостроитель: ','Auto builder: ')+(e.kind==='upgrade'?F('улучшение башен','tower upgrade'):t(TOWER_NAME[e.kind][0]))+' · −'+e.cost+F(' з.',' g'),2);
    else if(e.t==='gearPrepared')tip(F('Снаряжение: '+e.count+' покупок · '+e.cost+' з.','Gear prepared: '+e.count+' purchases · '+e.cost+' g'),3);
    else if (e.t === 'autoRepaired') tip(`Авторемонт: бастион ${e.hp}% · −${e.cost} з.`, 2);
    else if (e.t === 'bought') { const bi = g.item(e.what); if (bi) { tipHtml(`${itemIcon(bi.id, bi.tier)} <b>${escapeHtml(bi.name)}</b> куплено за ${e.cost}`); } else tip(`Куплено за ${e.cost}`); }
    else if (e.t === 'upgraded') tip(`Предмет улучшен до ур. ${e.level}`);
    else if(e.t==='reforged')tipHtml(`<b>${escapeHtml(t(g.item(e.item)?.name??e.item))}</b> · ${F('закалка','reforge')} ${e.rank}/5 · ${e.cost} ${F('з.','g')}`);
    else if (e.t === 'talentPicked') tip('Талант выбран');
    else if (e.t === 'sold') tip(`Продано за ${e.gold}`);
    else if (e.t === 'chain') { if (e.from >= 0) boltFrom = { x: g.w.x[e.from], y: g.w.y[e.from] }; bolts.push({ x1: boltFrom.x, y1: boltFrom.y, x2: e.x, y2: e.y, t: 0.25 }); boltFrom = { x: e.x, y: e.y }; }
    else if (e.t === 'enemyAbility') { rings.push({ x: e.x, y: e.y, r: e.r, t: 0.5, c: e.ability === 'heal_allies' ? '#5ac070' : e.ability === 'spit' ? '#9fd8ff' : e.ability === 'harden' ? '#9ab8d8' : e.ability === 'leap' ? '#d8b078' : '#ff7a3a' }); if (!(g.w.flags[e.id] & FLAG.boss) && !seenAbility.has(e.ability) && ENEMY_AB_TIP[e.ability]) { seenAbility.add(e.ability); tip(ENEMY_AB_TIP[e.ability], 3.5); }
      else if ((g.w.flags[e.id] & FLAG.boss) && ['stomp', 'summon', 'summon_at_hp', 'enrage', 'fire_ring'].includes(e.ability)) tip({ stomp: 'Топот стража: оглушение!', summon: 'Босс призывает гончих', summon_at_hp: 'Босс зовёт подкрепление', enrage: 'Босс в ярости', fire_ring: 'Огненное кольцо' }[e.ability as 'stomp']); }
    else if (e.t === 'bossAwake') { const id=g.enemyTypes[g.w.type[e.id]]; banner('Босс вступил в бой', g.c.enemies[id]?.name ?? '','',false,true); if (BOSS_HINT[id]) tip(bossHint(id), 5); }
    else if (e.t === 'waveCleared') {
      const xp=g.expedition?earnExpedition(g,e.wave):earnMastery(g,e.wave);
      if(fifth?.g!==g&&!started&&!g.finalBossTotal){
        const w=e.wave,prep=(g.endless||g.wave<g.lastWave)&&g.nextWaveIn>0;
        banner(F(`Волна ${w} отбита!`,`Wave ${w} cleared!`),
          prep?F('Передышка: улучши героя','Prep time: upgrade your hero'):'',
          xp?(g.expedition?F(`+${xp} опыта походов`,`+${xp} expedition XP`):F(`+${xp} мастерства героя`,`+${xp} hero mastery`)):'',true);
      }else if(xp)tip(g.expedition?`+${xp} опыта походов`:`+${xp} мастерства героя`,3);
    }
    else if (e.t === 'finalBattle') { if (settings.story) window.setTimeout(() => tip(story.final, 4), 2600); banner('Финальная битва', F('Выбери номер босса','Select a boss number'),'',false,true); tip(g.expedition?.curve===1?F('Первый пробуждённый босс слабее. Каждый следующий сильнее. Бастион получает на 28% меньше урона от этих боссов. Выбирай порядок.','The first awakened boss is weaker. Each next one is stronger. Final bosses deal 28% less damage to the Bastion. Choose the order.'):F('Нажми номер босса под полоской здоровья. Герой сам подойдёт и атакует. Из красной зоны выходи уворотом.','Tap a boss number below its health bar. Your hero approaches and attacks. Dodge out of red zones.'), 6); r3d?.shake(0.8); }
    else if (e.t === 'storm') { if (e.on) { banner('Песчаная буря', 'враги быстрее, Бастион стреляет медленнее'); r3d?.shake(0.3); } else tip('Буря стихла', 2); }
    else if (e.t === 'campCleared') { const c=g.expeditionContract(),goal=c&&(c.id==='scout'||c.id==='champion')&&c.camps===1&&!c.failed;tip(goal?F(`Цель контракта выполнена: лагерь зачищен. +${e.gold} з. Теперь победи в походе.`,`Contract objective complete: camp cleared. +${e.gold} gold. Win the expedition next.`):`Лагерь зачищен: +${e.gold} золота. Сила рощи: +25% урона и скорости атаки на ${e.buff} с`, 4); }
    else if (e.t === 'campSpawned' && game && game.wave > 0) tip('В лагере снова засели стражи — там золото и Сила рощи', 3);
    else if(e.t==='partyBarrierGranted'){const id=g.heroIds()[e.targetPlayer];rings.push({x:g.w.x[id],y:g.w.y[id],r:1.35,t:.38,c:'#74e6ff'});if(e.sourcePlayer===me)tip(F(`Щит союзнику ${e.targetPlayer+1}: +${Math.ceil(e.amount)} защиты`,`Shielded ally ${e.targetPlayer+1}: +${Math.ceil(e.amount)} barrier`),2);else if(e.targetPlayer===me)tip(F(`Игрок ${e.sourcePlayer+1} защитил тебя: ${Math.ceil(e.amount)} щита`,`Player ${e.sourcePlayer+1} protected you: ${Math.ceil(e.amount)} barrier`),2);}
    else if(e.t==='rescueStarted'&&e.helper===me)tip(F('Поднимаешь союзника. Не двигайся, не атакуй и избегай урона.','Reviving an ally. Stay still, do not attack, avoid damage.'),3);
    else if(e.t==='rescueCancelled'&&(e.helper===me||e.target===me))tip(F('Спасение прервано. Повтори через 4 с, когда безопасно.','Rescue interrupted. Retry in 4s when safe.'),2.5);
    else if(e.t==='rescueFinished'){const h=g.heroIds()[e.target];rings.push({x:g.w.x[h],y:g.w.y[h],r:2.1,t:.5,c:'#7df5dd'});if(e.target===me||e.helper===me)tip(F('Союзник поднят! 40% здоровья, снова в бою.','Ally revived! 40% HP, back in battle.'),3);}
    else if (e.t === 'heroDied') {const enemy=e.enemy?g.c.enemies[e.enemy]:undefined;tip(F('Герой пал'+(enemy?' · '+t(enemy.name):'')+'. Возрождение через '+Math.ceil(e.respawnIn)+' с','Hero fell'+(enemy?' · '+t(enemy.name):'')+'. Respawn in '+Math.ceil(e.respawnIn)+'s'));}
    else if (e.t === 'adapt') tip(e.why === 'hard' ? `Тяжело — враги ослаблены (${pct(e.mult)})` : `Легко справляетесь — враги усилены (${pct(e.mult)}), золота за них больше`, 2.5);
    else if (e.t === 'gameOver') {
      if(fifth?.g===g) continue;
      if(companionMatch===g){finishCompanion(g,e.won);continue;}
      $('endCompanionRecord').hidden=true;
      if(g.expedition?.friendChallenge!==undefined){finishFriendChallenge(g,e.won);continue;}
      $('endChallenge').hidden=true;
      const cleared=e.won?e.wave-g.chapter.waveOffset:g.clearedWave;
      const masteryGain=earnMastery(g,cleared,e.won), realmGain=earnExpedition(g,cleared,e.won);
      const receipt=earnContract(g);renderContractResult(g,receipt);renderRouteResult(g,earnRoute(g));const grandReceipt=earnGrand(g);renderGrandResult(grandReceipt);const guildReceipt=earnGuildPatrol(g);renderGuildPatrolResult(guildReceipt);if(!grandReceipt.matched&&!guildReceipt.matched)renderContractFollowup(g,receipt.saved);renderHeroFeatResult(g,e.won,earnHeroFeats(g,e.won));renderTitanTrophyResult(g);
      if(!net&&!g.expedition&&!g.endless&&e.won){
        const cp=nextChapterCheckpoint(g);
        if(cp)rememberChapter(cp);
        else if(nextRun()&&chapterMatches(nextRun()!,g))forgetChapter();
      }
      persist(true); // keep the entry checkpoint even when the finished command log is cleared
      const cls = g.heroClassOf(g.cur) || 'warrior', mins = Math.round((performance.now() - run.start) / 60000);
      const diffId = g.difficultyId, rankDiff=g.classicCoopAura37?'coop37-'+diffId:g.expedition?.archerKit===1?'exp33-'+diffId:g.expedition?.assassinKit===1?'exp32-'+diffId:g.expedition?.frostKit===1?'exp31-'+diffId:g.expedition?.leraKit===1?'exp30-'+diffId:g.expedition?.crystalWardens===1?'exp29-'+diffId:g.expedition?.alchemistCurve===1?'exp28-'+diffId:g.expedition?.balance===2?expeditionBalanceRankId(diffId,g.expedition.curve===1,g.expedition.support===1,g.expedition.roles===1,g.expedition.gear===1,g.expedition.aim===1,g.partyRescue,g.partyBond,g.groupCurve,!!g.expedition.soloBalance,g.scrollBelt,g.expedition.soloBalance===2,g.regionalHell,g.expedition.frontierOrders===1,g.expedition.fieldWorks===1,g.regionalBalance,g.hellBalance,g.expedition.bossHunt===1,g.expedition.heroBalance!==undefined,g.manaBelt,g.manaBeltLimited,(g.expedition.heroBalance===2||g.expedition.heroBalance===3||g.expedition.heroBalance===4||g.expedition.heroBalance===5),(g.expedition.heroBalance===3||g.expedition.heroBalance===4||g.expedition.heroBalance===5),(g.expedition.heroBalance===4||g.expedition.heroBalance===5),g.expedition.heroBalance===5):balanceRankId(diffId,g.legacyBalance,g.campaignHeroTuning,g.campaignDifficultyRevision,g.campaignSoloV5,g.campaignSoloV6);
      const historyMode:Mode=g.expedition?(net?'expedition-coop':'expedition'):net?(g.endless?'coop-endless':'coop'):(g.endless?'endless':'solo');
      const completedContract=g.expeditionContract();
      saveJournal({id:historyMode+'-'+cls+'-'+(g.expedition?.id??g.seed)+'-'+g.chapter.id+'-'+(net?.start.gid??'solo'),hero:cls,mode:historyMode,chapter:g.expedition?routeInfo(g.expedition.route).chapter:g.chapter.id,difficulty:rankDiff,wave:e.wave,level:g.hero.level,kills:g.kills,won:e.won,at:Date.now(),seconds:Math.floor(g.tick*g.dt),review:runReviewForHistory(g.battleReview(),e.wave),skillUsage:skillUsageForHistory(g.skillUsage(me)),gear:runGearForHistory(g),...(g.partyBond?{protected:g.partyProtected(me)}:{}),...((g.groupCurve||net&&!g.expedition)?{partySize:g.playerCount as 2|3|4}:{}),...(completedContract?{contract:{id:completedContract.id,tier:completedContract.tier,completed:completedContract.completed}}:{})});
      const rec = g.expedition?null:submitRecord(cls, rankDiff, g.endless, { wave: e.wave, level: g.hero.level, kills: g.kills, won: e.won, at: Date.now() },(net?g.playerCount:1) as 1|2|3|4);
      const best = !rec ? 'Журнал походов' : rec.isNew ? (rec.prev ? `новый! (было ${rec.prev.wave})` : 'новый!') : `волна ${rec.prev!.wave}${rec.prev!.won ? ' ★' : ''}`; renderRecords();
      $('endT').textContent = e.won ? 'Победа! Бастион выстоял' : 'Бастион пал';
      $('endHero').innerHTML = (previews[cls] ? `<img src="${previews[cls]}" alt="">` : '') + `<span><b>${g.hero.def.name}</b><small>${ROLE[cls]?.[0] ?? ''} · ${g.diff.name}${g.endless ? ' · бесконечный' : ''}</small></span>`;
      $('endS').innerHTML = [['Волна', e.wave], ['Уровень', g.hero.level], ['Убито врагов', g.kills], ['Урон героя', Math.round(run.dmg).toLocaleString(displayLocale())], ['Золото', Math.round(run.gold).toLocaleString(displayLocale())], ['Смертей', run.deaths], ['Время', mins + ' мин'], ['Рекорд героя', best], ...(g.partyBond?[[F('Защита союзников','Ally protection'),g.partyProtected(me).toLocaleString(displayLocale())]]:[]), ...(masteryGain ? [['Мастерство героя', '+' + masteryGain]] : []), ...(realmGain ? [['Опыт походов', '+' + realmGain]] : [])].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
      renderBattleReview(g,e.won);renderSkillReview(g);
      const next = e.won && !g.expedition && !g.endless && chapters.some(c => c.id === g.chapter.id + 1);
      const nextCh = chapters.find(c => c.id === g.chapter.id + 1), guest = !!net && transport?.me !== hostId();
      $('nextMap').hidden = !next; ($('nextMap') as HTMLButtonElement).disabled = guest;
      if (next) $('nextMap').textContent = guest ? `${nextCh!.name}: следующую карту начинает ведущий` : `Дальше: ${nextCh!.name} →`;
      const retry=!!(!net&&!e.won&&nextRun()&&chapterMatches(nextRun()!,g));
      $('retryChapter').hidden=!retry;
      $('again').textContent=grandReceipt.matched?F('К Великому походу','Return to Grand Expedition'):retry||next?F('В меню','Main menu'):F('Ещё раз','Play again');
      $('again').classList.toggle('go', !next&&!retry);
      if (e.won && next) $('endT').textContent = `${g.chapter.name} пройдена!`;
      if(!g.expedition)storyOnEnd(g,e.won);
      $('end').hidden = false; bannerT = 0; $('banner').style.opacity = '0';
      if(net)renderCoopNext();
    }
  }
  if (raised) tip(`Атрибуты повышены: +${raised} ко всем`);
  const intercept=defenseReturn.onEvents(g,ev,recentBastionHit(g)?.source);
  if(intercept){sendCmd({t:'attack',target:intercept.id});tip(F('Возврат завершён: перехват угрозы Бастиону','Return complete: intercepting Bastion threat'),2.5);}
  const farmFallback=farmWatch.onEvents(g,ev);if(farmFallback)executeFarmWatch(g,farmFallback);
  const route=laneReturn.onEvents(g,ev);
  if(route){if(route.target&&g.w.alive[route.target.id]&&g.w.gen[route.target.id]===route.target.gen){sendCmd({t:'attack',target:route.target.id});tip(F('Возврат завершён, атакуем линию: ','Return complete, attacking lane: ')+laneName(route.lane),3);}
   else if(route.intercept&&moveToGround(g,route.intercept)){tip(F('Возврат завершён, к рубежу: ','Return complete, to lane: ')+laneName(route.lane),3);}
   else tip(F('Возврат завершён. На выбранной линии угрозы больше нет.','Return complete. No threat remains on the selected lane.'),3);
  }

}
// ---------- pause, vibration, fullscreen (phone comforts) ----------
let paused = false;
function setPaused(p: boolean) {
  if(fifthBreak)return;
  if (!game || game.state !== 'playing' || net) p = false;
  paused = p; setAudioPaused(p); $('pauseOv').hidden = !p; $('pause').textContent = p ? '▶' : '❚❚';
  if (p && joy) joy = null;
}
$('pause').onclick = () => setPaused(!paused);
$('pauseOv').addEventListener('pointerdown', e => { e.preventDefault(); setPaused(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if(net){joy=null;for(const k of Object.keys(keys))delete keys[k];lastMove='';pushMove();}else setPaused(true); } });
let vibT = 0;
function vib(p: number | number[], gap = 0) { const now = performance.now(); if (!settings.vib || now < vibT || !('vibrate' in navigator)) return; vibT = now + gap; try { navigator.vibrate(p); } catch { /* not allowed */ } }
// ---------- co-op ----------
let desyncShown = false;
let net: Lockstep | null = null, me = 0, transport: Transport | null = null, netPub = 0, waitT = 0;
/** Every UI command goes through here: straight into the game alone, through lockstep in co-op. */
type GroundGuide={game:Game;points:{x:number;y:number}[];tick:number;lastDistance:number;lastProgress:number};
let groundGuide:GroundGuide|null=null;
function waveHoldText(hold:NonNullable<ReturnType<Game['waveHold']>>){
  return hold.reason==='deploying'?F(`Выход врагов: ещё ${hold.remaining}`,`Deploying: ${hold.remaining} left`):
    hold.reason==='boss'?F(`Зачистить волну босса: ${hold.remaining}`,`Clear boss wave: ${hold.remaining}`):
    F(`Добить ещё ${hold.remaining} врагов`,`Defeat ${hold.remaining} more foes`);
}
function fallReviewText(f:{wave:number;player:number;enemy:string|null},party:boolean){
 const enemy=f.enemy?codexRoster[f.enemy]:undefined,who=party?F('Игрок '+(f.player+1)+' · ','Player '+(f.player+1)+' · '):'';
 const source=enemy?t(enemy.name):F('источник не определён','source unknown');
 return F('Последнее падение: ','Last fall: ')+who+F('волна ','wave ')+f.wave+' · '+source;
}
function practicePrompt(target:BossPracticeTarget|null){
 if(!target)return '';
 const def=codexRoster[target.boss],advice=codexAdvice(def)[1]??codexAdvice(def)[0];
 const hint=F(advice.ru,advice.en);
 return '<div class="practicePrompt"><small>'+escapeHtml(hint)+'</small><button type="button" data-boss-training="'+target.boss+'" data-training-hero="'+target.hero+'">'+escapeHtml((target.kind==='regional'?F('Обычная тренировка: ','Standard practice: '):F('Испытание титана: ','Titan trial: '))+t(def.name))+'</button><small>'+escapeHtml((target.kind==='regional'?F('Без звёзд сложности. Отдельная арена; сохранения похода не меняются.','No difficulty medal. Separate arena; expedition saves are unchanged.'):F('Отдельная арена; сохранения похода не меняются.','Separate arena; expedition saves are unchanged.')))+'</small></div>';
}
function launchReviewPractice(target:BossPracticeTarget){
 academyNotice='';renderAcademy();academyPicker.value=target.hero;
 $('academyOv').hidden=true;$('start').inert=false;
 if(target.kind==='regional')runFifth(regionalCheckpoint(target.hero,target.boss),true,null,true,undefined,undefined,target.boss);
 else runFifth(titanCheckpoint(target.hero,target.boss),true,null,true,target.boss);
}
for(const id of ['endReview','journalRows'])$(id).addEventListener('click',e=>{
 const button=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-boss-training]');if(!button)return;
 const target=bossPracticeTarget(button.dataset.trainingHero,button.dataset.bossTraining);if(!target)return;
 if(id==='journalRows'){if($('journal').hidden)return;journalClose();}
 else if(!game||game.state==='playing'||$('end').hidden||net)return;
 launchReviewPractice(target);
});
function skillReviewHtml(hero:string,usage:SkillUsageReview,open=false,previous?:SkillUsageReview){
 const def=content.heroes[hero];if(!def)return '';
 const active=REVIEW_SKILLS.filter(k=>def.abilities.find(a=>a.key===k)?.effects);
 const sum=(key:keyof SkillUsageReview['Q'])=>active.reduce((n,k)=>n+usage[k][key],0);
 const total=sum('casts'),mana=sum('blockedMana'),cool=sum('blockedCooldown');
 const issue=strongestSkillIssue(usage,active);
 const label=(k:SkillKey)=>{const a=def.abilities.find(x=>x.key===k)!;return t(names[a.id]??a.id);};
 const advice=issue?(issue.reason==='mana'?F(`«${label(issue.key)}»: ${issue.count} блок. по мане. Оставляй запас маны для этого умения и чередуй атаки с заклинаниями.`,`“${label(issue.key)}”: ${issue.count} mana blocks. Reserve mana for this ability and alternate attacks with spells.`):F(`«${label(issue.key)}»: ${issue.count} блок. по перезарядке. Дождись готовности и чередуй умения.`,`“${label(issue.key)}”: ${issue.count} cooldown blocks. Wait until ready and alternate abilities.`)):F('Сравни применение умений в следующих боях.','Compare ability usage in your next battles.');
 const comparison=previous?'<small class="skillComparison">'+escapeHtml(F(`Предыдущий бой на этой карте и сложности: применений ${active.reduce((n,k)=>n+previous[k].casts,0)}, блокировок ${active.reduce((n,k)=>n+previous[k].blockedMana+previous[k].blockedCooldown,0)}. (длительность боёв может различаться)`,`Previous battle on this region and difficulty: ${active.reduce((n,k)=>n+previous[k].casts,0)} casts, ${active.reduce((n,k)=>n+previous[k].blockedMana+previous[k].blockedCooldown,0)} blocks (battle lengths may differ)`))+'</small>':'';
 return '<details class="skillReview"'+(open?' open':'')+'><summary>'+escapeHtml(F(`Применения умений: ${total}`,`Ability casts: ${total}`))+'</summary>'+active.map(k=>{const r=usage[k],block=blockedSkillSummary(usage,k);return '<div data-skill-review="'+k+'"><b>'+escapeHtml(k+' · '+label(k))+'</b><span>'+r.casts+' '+F('раз','casts')+' · '+r.mana.toLocaleString(displayLocale())+' '+F('маны','mana')+'</span>'+(block.total?'<small class="skillBlocks">'+escapeHtml([block.mana?F('Нет маны: ','Mana: ')+block.mana:'',block.cooldown?F('Перезарядка: ','Cooldown: ')+block.cooldown:''].filter(Boolean).join(' · '))+'</small>':'')+'</div>';}).join('')+'<small>'+escapeHtml(F(`Неудачные нажатия: мана ${mana} · перезарядка ${cool}`,`Blocked attempts: mana ${mana} · cooldown ${cool}`))+'</small><small class="skillAdvice">'+escapeHtml(advice)+'</small>'+comparison+'</details>';
}
function renderSkillReview(g:Game){
 const el=$('endSkillReview'),usage=skillUsageForHistory(g.skillUsage(me));el.hidden=!usage;
 const hero=g.heroClassOf(me)??'warrior',id=g.expedition?.id;
 const current=id?historyMemory.find(r=>r.mode==='expedition'&&r.hero===hero&&r.id.startsWith('expedition-'+hero+'-'+id+'-')):undefined;
 el.innerHTML=usage?skillReviewHtml(hero,usage,true,current?previousSkillRun(historyMemory,current)?.skillUsage:undefined):'';
}
function renderBattleReview(g:Game,won:boolean){
 const el=$('endReview'),r=g.battleReview();el.hidden=r.wallDamage<=0&&r.repairCount===0&&r.falls===0;if(el.hidden)return;
 const num=(x:number)=>Math.round(x).toLocaleString(displayLocale());
 const practice=!net&&!won&&r.lastFall&&r.lastFall.player<g.playerCount?bossPracticeTarget(g.heroClassOf(r.lastFall.player),r.lastFall.enemy):null;
 const def=r.topEnemy?g.c.enemies[r.topEnemy.id]:undefined;
 const worst=r.worstWave&&r.worstWave>0?String(r.worstWave):F('до первой','before the first');
 const top=def&&r.topEnemy?F(`Главная угроза: ${t(def.name)} · ${Math.round(100*r.topEnemy.damage/Math.max(1,r.wallDamage))}% урона стенам`,`Main threat: ${t(def.name)} · ${Math.round(100*r.topEnemy.damage/Math.max(1,r.wallDamage))}% of wall damage`):'';
 const advice=won?F('Сохрани удачную тактику для следующего похода.','Keep the successful tactics for your next expedition.'):def?.siege||def?.buildingsOnly?F('Перехватывай осадных врагов до ворот: открой линии на мини-карте.','Intercept siege enemies before the gate: open lanes on the minimap.'):def?.boss?(g.expedition&&g.finalStage?F('Пробуждай боссов по одному, отходи от красных зон и атакуй в окно уязвимости.','Awaken bosses one at a time, dodge red zones, and attack during openings.'):F('Сосредоточь удары на боссе, избегай его опасных зон.','Focus the boss and avoid its danger zones.')):r.repairCount===0?F('Оставляй золото на ремонт и включи авторемонт в лавке Бастиона.','Reserve gold for repairs and enable auto-repair in the Bastion shop.'):F('Перехватывай следующую волну до ворот и сохраняй запас золота на ремонт.','Intercept the next wave before the gate and keep a repair reserve.');
 el.innerHTML='<b>'+F('Разбор боя','Battle review')+'</b>'+ (r.wallDamage>0?'<p>'+escapeHtml(F(`Урон по Бастиону: ${num(r.wallDamage)} · самая тяжёлая волна: ${worst} (${num(r.worstWaveDamage)})`,`Bastion damage: ${num(r.wallDamage)} · toughest wave: ${worst} (${num(r.worstWaveDamage)})`))+'</p>':'')+(top?'<p>'+escapeHtml(top)+'</p>':'')+'<p>'+escapeHtml(F(`Ремонтов: ${r.repairCount} (авто: ${r.autoRepairs}) · ${num(r.repairGold)} золота · ${g.playerCount>1?'падений отряда':'падений'}: ${r.falls}`,`Repairs: ${r.repairCount} (auto: ${r.autoRepairs}) · ${num(r.repairGold)} gold · ${g.playerCount>1?'party falls':'falls'}: ${r.falls}`))+'</p>'+(r.lastFall?'<p class="lastFallReview">'+escapeHtml(fallReviewText(r.lastFall,g.playerCount>1))+'</p>':'')+'<small>'+escapeHtml(advice)+'</small>'+practicePrompt(practice);
}
function targetHeldWave(){
  const g=game;if(!g||paused||shopOpen||g.state!=='playing'||!g.w.alive[g.heroId]||!g.waveHold()||g.nextWaveIn>g.dt*2)return;
  const w=g.w,h=g.heroId,b=g.bastionId;let target=-1,best=Infinity;
  for(let i=0;i<w.n;i++){
    if(!w.alive[i]||w.kind[i]!==KIND.enemy||(w.flags[i]&FLAG.neutral))continue;
    const role=enemyPriority(g.c.enemies[g.enemyTypes[w.type[i]]],g.enemyRegenAura(i));
    const score=w.dist(h,i)+w.dist(b,i)*.35-(role==='healer'?15:role==='siege'?9:0);
    if(score<best){best=score;target=i;}
  }
  if(target<0)return;
  sendCmd({t:'attack',target});
  const name=t(g.c.enemies[g.enemyTypes[w.type[target]]].name);
  tip(F('Цель: ','Target: ')+name,2.5);
}
function timerAction(){const g=game;if(g&&g.waveHold()&&g.nextWaveIn<=g.dt*2&&g.enemyCountAlive()>0){targetHeldWave();return;}openLanePanel();}
$('cTimer').addEventListener('click',timerAction);
$('cTimer').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&$('cTimer').getAttribute('role')==='button'){e.preventDefault();e.stopPropagation();timerAction();}});
function sendCmd(c: Command,guide=false) {
  if (!game || fifthBreak || (fifth?.g===game && c.t==='callWave') || game.academy&&!['move','moveTo','attack','cast','dodge'].includes(c.t)) return;
  defenseReturn.onCommand(c);laneReturn.onCommand(c);farmWatch.onCommand(c);
  if(c.t==='callWave'){const hold=game.waveHold();if(hold){tip(waveHoldText(hold),2.5);return;}}
  if(!guide&&(c.t==='holdPosition'&&c.on||c.t==='moveTo'||c.t==='attack'||c.t==='dodge'||c.t==='returnScroll'||c.t==='use'||(c.t==='move'&&(c.dx||c.dy)))){groundGuide=null;shopWant=null;}
  if (net) {if(waitT<2&&!net.desync)net.send(c);} else game.push(c);
}
function issueGuideWaypoint(guide:GroundGuide){
  const g=guide.game,p=guide.points[0],h=g.heroId,w=g.w;
  guide.tick=g.tick;guide.lastProgress=g.tick;guide.lastDistance=Math.hypot(p.x-w.x[h],p.y-w.y[h]);
  // Regular recorded move commands: no new save format or lockstep command.
  sendCmd({t:'moveTo',x:p.x,y:p.y},true);
}
function pumpGroundGuide(){
  const guide=groundGuide,g=game;
  if(!guide)return;
  if(!g||guide.game!==g||net||g.state!=='playing'||!g.w.alive[g.heroId]||shopOpen){groundGuide=null;return;}
  if(paused||g.tick<=guide.tick)return;
  const p=guide.points[0],h=g.heroId,w=g.w,distance=Math.hypot(p.x-w.x[h],p.y-w.y[h]);
  if(distance<=.29){
    guide.points.shift();if(!guide.points.length){groundGuide=null;return;}
    issueGuideWaypoint(guide);return;
  }
  if(distance<guide.lastDistance-.15){guide.lastDistance=distance;guide.lastProgress=g.tick;}
  if((g.tick-guide.lastProgress)*g.dt>2.5){
    groundGuide=null;sendCmd({t:'moveTo',x:w.x[h],y:w.y[h]});
    tip(F('Путь перекрыт. Выбери другую точку.','Path blocked. Choose another point.'),2.5);
  }
}
/** Events that concern one player only (tips, sounds, numbers): in co-op show only mine. */
const PERSONAL = new Set(['levelUp', 'castFailed', 'learned', 'talentPicked', 'bought', 'buyFailed', 'sold', 'used', 'upgraded', 'reforged', 'gold', 'heroDied', 'heroRespawned', 'returnStarted', 'returnCancelled', 'returnArrived', 'autoRepaired','autoBuilt']);
const mineOnly = (ev: GameEvent[]) => net||game===companionMatch ? ev.filter(e => e.p === undefined || e.p === me || !PERSONAL.has(e.t)) : ev;
let lobbyAura37=false;
const coopRules=()=>classicCoopRule(lobbyAura37,lobbyExpedition);
let lobbyExpedition=false, lobbyExpeditionDiff='normal';
let lobbyExpeditionRoute:ExpeditionRouteId='meadow', lobbyExpeditionContract:ContractId|undefined, lobbyAccepted='';
type GroupPlan={route:ExpeditionRouteId;contract?:ContractId;difficulty:string};
function groupPlan(raw:unknown):GroupPlan|undefined{
 if(!raw||typeof raw!=='object')return;
 const v=raw as Partial<GroupPlan>,route=EXPEDITION_ROUTES.find(r=>r.id===v.route)?.id,difficulty=DIFFICULTY_IDS.find(x=>x===v.difficulty);
 const contract=CONTRACT_IDS.find(c=>c===v.contract);
 if(!route||!difficulty||(v.contract!==undefined&&!contract))return;
 return {route,difficulty,...(contract?{contract}:{})};
}
function ownGroupPlan():GroupPlan{
 const profile=loadExpedition(),h=heroBuild(profile,lobbyHero);
 const route=routeUnlocked(lobbyExpeditionRoute,realmWorldProgress(profile))?lobbyExpeditionRoute:'meadow';
 const contract=lobbyExpeditionContract&&contractUnlocked(lobbyExpeditionContract,h.medals??{})?lobbyExpeditionContract:undefined;
 return {route,difficulty:lobbyExpeditionDiff,...(contract?{contract}:{})};
}
const planKey=(p:GroupPlan|undefined,size:number)=>p&&size>=2&&size<=4?p.route+'|'+(p.contract??'')+'|'+p.difficulty+'|'+size:'';
function hostGroupPlan():GroupPlan|undefined{
 if(!transport)return;
 return transport.me===hostId()?ownGroupPlan():groupPlan((lobbyPeers().find(p=>p.id===hostId())?.state.lobby as {plan?:unknown}|undefined)?.plan);
}
function canAcceptPlan(p:GroupPlan|undefined){
 return !!p&&(!p.contract||contractUnlocked(p.contract,heroBuild(loadExpedition(),lobbyHero).medals??{}));
}

let lobbyHero = 'warrior', lobbyReady = false, startedGid = '', autoAt = 0, autoRoster = '', lobbyTimer = 0,lobbyReconfirmUntil=0;
function lobbyPeers(): NetPeer[] { return (transport?.peers() ?? []).filter(p => p.state.lobby); }
const byLead = (a: NetPeer, b: NetPeer) => a.id === transport?.lead ? -1 : b.id === transport?.lead ? 1 : a.id < b.id ? -1 : 1;
function hostId(): string { if (transport?.lead) return transport.lead; const ids = lobbyPeers().map(p => p.id).sort(); return ids[0] ?? ''; }
function groupDefenseLabel(id:string){
 const h=expeditionHeroesV3[id];return h?.abilities.some(partyBarrierAbility)?F('Щит союзника','Ally barrier'):'';
}
function classicLobbyPlan(){return readClassicLobbyPlan({difficulty:selectValue('diff'),waves:wavesOn(),endless:($('endless') as HTMLInputElement).checked,adaptive:adaptOn()})??{difficulty:'normal' as const,waves:50 as const,endless:false,adaptive:false};}
function renderClassicLobby(ps:NetPeer[],host:string){
 const box=$('coopClassicSettings');box.hidden=lobbyExpedition;if(box.hidden)return;const own=transport?.me===host,lock=ps.some(p=>!!(p.state.lobby as {ready?:boolean})?.ready),remote=ps.find(p=>p.id===host)?.state.lobby as {classic?:ReturnType<typeof classicLobbyPlan>}|undefined,plan=own?classicLobbyPlan():readClassicLobbyPlan(remote?.classic);
 const aura=$('coopAura37') as HTMLInputElement;aura.checked=lobbyAura37;aura.disabled=!classicAuraEligible(plan)&&!lobbyAura37;T('coopAura37Label',F('Общая аура брони: новые правила 37 (50 волн, без подстройки). Все игроки должны выбрать одинаково.','Shared armor aura: rules 37 (50 fixed waves). All players must agree.'));
 $('coopClassicHost').hidden=!own;T('coopClassicSummary',plan?F('Оборона · ','Defense · ')+t(content.difficulty[plan.difficulty]?.name??'')+' · '+(plan.endless?F('Бесконечный режим','Endless'):plan.waves+F(' волн',' waves'))+(plan.adaptive?F(' · подстройка',' · adaptive'):''):F('Ведущий выбирает условия боя.','Host sets the battle conditions.'));
 if(own){const d=$('coopClassicDiff') as HTMLSelectElement;if(!d.options.length)d.innerHTML=diffOptions;const current=classicLobbyPlan(),w=$('coopClassicWaves') as HTMLSelectElement;if(d.value!==current.difficulty)d.value=current.difficulty;if(w.value!==String(current.waves))w.value=String(current.waves);($('coopClassicEndless') as HTMLInputElement).checked=classicLobbyPlan().endless;($('coopClassicAdaptive') as HTMLInputElement).checked=classicLobbyPlan().adaptive;for(const id of ['coopClassicDiff','coopClassicWaves','coopClassicEndless','coopClassicAdaptive'])($(id) as HTMLInputElement).disabled=lock;}
}
type LobbyLaunchBlock='offline'|'reconnecting'|'joining'|'busy';
function lobbyLaunchBlock(t:Transport):LobbyLaunchBlock|undefined{
 if(!t.connected())return 'offline';
 if(t.kind!=='relay')return;
 if((t.connectionInfo?.().waiting?.length??0)>0)return 'reconnecting';
 if(t.peers().some(p=>!p.state.lobby))return 'joining';
}
/** A fresh match cannot reuse readiness from a participant's previous match.
 * A net frame is still advertised until that participant returns to the menu. */
function freshLobbyLaunchBlock(t:Transport):LobbyLaunchBlock|undefined{
 return lobbyLaunchBlock(t)??(t.peers().some(p=>p.state.net)?'busy':undefined);
}
function lobbyLaunchMessage(t:Transport,block:LobbyLaunchBlock):string{
 const info=t.connectionInfo?.();
 if(block==='offline'){
   if(info?.phase==='failed')return F('Связь завершена. Выйдите и подключитесь снова.','Connection ended. Leave and reconnect.');
   const seconds=info?.seconds;
   return Number.isFinite(seconds)?F('Восстановление связи · ','Reconnecting · ')+Math.max(0,Math.ceil(seconds!))+F(' с','s'):F('Восстанавливаем соединение…','Reconnecting…');
 }
 if(block==='reconnecting'){
   const waiting=info?.waiting??[];
   // A zero-second reservation still occupies its slot until the relay removes it.
   const seconds=Math.max(0,...waiting.map(w=>Number.isFinite(w.seconds)?Math.ceil(w.seconds):0));
   return F('Ожидаем игроков: ','Waiting for players: ')+waiting.length+' · '+seconds+F(' с. Старт приостановлен.','s. Start paused.');
 }
 if(block==='busy')return F('Союзники ещё в предыдущем матче. Дождитесь их возвращения в лобби.','Allies are still in the previous match. Wait until they return to the lobby.');
 return F('Игрок подключается — ждём готовности.','A player is joining — waiting for readiness.');
}
function renderLobby() {
  if (!transport) return;
  const ps = lobbyPeers().sort(byLead), host = hostId();const launchBlock=freshLobbyLaunchBlock(transport);renderClassicLobby(ps,host);
  $('coopList').innerHTML = ps.map((p, i) => { const l = p.state.lobby as { hero?: string; ready?: boolean }; const h = content.heroes[l.hero ?? ''];
    return `<div>${F('Игрок ','Player ')}${i + 1}${p.me ? ' <b>'+F('(вы)','(you)')+'</b>' : ''}${p.id === host ? F(' · ведущий',' · host') : ''} — ${h ? escapeHtml(t(h.name)) + ' · ' + escapeHtml(t(ROLE[l.hero!]?.[0] ?? ''))+(lobbyExpedition&&groupDefenseLabel(l.hero!)?' · <b class="party-role">'+groupDefenseLabel(l.hero!)+'</b>':'') : '?'} ${l.ready ? '<span class="rdy">'+F('✓ готов','✓ ready')+'</span>' : '<span>'+F('не готов','not ready')+'</span>'}</div>`; }).join('') || '<div>'+F('Пока никого — подождите друга','Waiting for a friend')+'</div>';
  const mixed = ps.some(p => (p.state.lobby as { rules?: number }).rules !== coopRules());
  const wrongMode=ps.some(p=>!!(p.state.lobby as {expedition?:boolean}).expedition!==lobbyExpedition);
  const activeStart=ps.find(p=>p.id===host)?.state.start as Start | undefined;
  const blockedByGame=!!activeStart && (!Array.isArray(activeStart.players)||!activeStart.players.includes(transport.me));
  const iAmHost=transport.me===host,plan=lobbyExpedition?hostGroupPlan():undefined,key=planKey(plan,ps.length);
  if(lobbyExpedition&&lobbyReady&&(lobbyAccepted!==key||!canAcceptPlan(plan))){lobbyReady=false;lobbyAccepted='';lobbyReconfirmUntil=performance.now()+5000;lobbyPublish();}
  const mission=$('coopMission');mission.hidden=!lobbyExpedition;
  if(lobbyExpedition){
    mission.textContent=plan?F('Поход: ','Expedition: ')+routeName(plan.route)+' · '+t(content.difficulty[plan.difficulty].name)+(plan.contract?' · '+contractName(plan.contract)+' · '+contractRule(plan.contract)+(plan.contract==='undying'||plan.contract==='champion'?F(' (все игроки)',' (all players)'):''):F(' · Без контракта',' · No contract')):F('Ожидаем выбор ведущего…','Waiting for host settings…');
    if(plan&&ps.length>=2&&ps.length<=4){const pressure=expeditionGroupFactors(plan.difficulty,ps.length,10),hp=Math.round((pressure.hp-1)*100),dmg=Math.round((pressure.damage-1)*100);mission.textContent+=F(` · Отряд ${ps.length}: на волнах 4–10 рост сложности до +${hp}% ОЗ / +${dmg}% урона. Цель ${WIN_TARGET[plan.difficulty as keyof typeof WIN_TARGET]}% побед (ориентир, не статистика).`,` · Party ${ps.length}: waves 4–10 scale up to +${hp}% HP / +${dmg}% damage. ${WIN_TARGET[plan.difficulty as keyof typeof WIN_TARGET]}% target wins (not measured player data).`);}
    if(plan)mission.textContent+=F(' · Павшего союзника можно поднять за 3 с. Защитные умения делятся щитом с ближайшим раненым товарищем в 6 м.',' · Revive a fallen ally in 3s. Shield skills protect a nearby wounded ally within 6m.');
    if(plan&&!canAcceptPlan(plan))mission.textContent+=F(' · Сначала откройте испытание чемпиона этим героем.',' · Unlock Champion Trial for this hero first.');
  }
  const auraPlanOK=coopRules()!==CLASSIC_COOP_AURA_RULE||classicAuraEligible(iAmHost?classicLobbyPlan():readClassicLobbyPlan((ps.find(p=>p.id===host)?.state.lobby as {classic?:unknown}|undefined)?.classic));
  const allReady = auraPlanOK && !launchBlock && !blockedByGame && !mixed && !wrongMode && ps.length > 1 && (!lobbyExpedition||!!key) && ps.every(p => {const l=p.state.lobby as {ready?:boolean;accepted?:string};return l.ready&&(!lobbyExpedition||l.accepted===key);});

  $('coopStart').hidden = !iAmHost; ($('coopStart') as HTMLButtonElement).disabled = !allReady || ps.length > 4;
  $('coopReady').textContent = lobbyReady ? F('Не готов','Not ready') : F('Готов','Ready');
  $('coopReady').removeAttribute('title');($('coopReady') as HTMLButtonElement).disabled=!auraPlanOK || launchBlock==='offline' || blockedByGame || ps.length>4 || (lobbyExpedition&&(ps.length<2||!canAcceptPlan(plan)));
  $('roomLeave').hidden = false;
  // Auto-start: with 2-4 players all ready, the host starts after a 3 s countdown that everyone sees.
  const canAuto = allReady && ps.length >= 2 && ps.length <= 4;
  const roster=JSON.stringify(ps.map(p=>p.id).sort());
  // A surviving ready subset must not inherit the previous roster's deadline.
  // Reconnecting/joining still blocks launch; a new peer must publish readiness.
  if (!canAuto) {autoAt=0;autoRoster='';}
  else if (!autoAt||autoRoster!==roster){autoRoster=roster;autoAt=performance.now()+3000;}
  const left = autoAt ? Math.max(0, Math.ceil((autoAt - performance.now()) / 1000)) : 0;
  const conn = transport.connected() ? F('связь есть','connected') : F('нет связи — подождите','disconnected — please wait');
  let lobbyMessage = launchBlock ? lobbyLaunchMessage(transport,launchBlock) : blockedByGame ? F('Матч уже идёт. Попросите ведущего начать новую игру, чтобы присоединиться.','Match already in progress. Ask the host to start a new game to join.') : mixed ? F('Разные правила комнаты. Выберите одинаковые правила 36 или 37. Во время матча не обновляйте страницу.','Different room rules. Agree on rules 36 or 37. Never reload during a match.') : wrongMode ? F('Это комната другого режима. Откройте полную ссылку ведущего.','This room uses another mode. Open the full invite link from the host.') : ps.length > 4 ? F('Не больше 4 игроков.','Maximum 4 players.')
    : canAuto ? F(`Все готовы — старт через ${left}…`,`Everyone ready — starting in ${left}…`)
    : ps.length <= 1 ? ((transport.kind === 'p2p'||transport.kind==='relay') ? F(`Вы пока один (${conn}). Скажите другу код комнаты или пришлите ссылку.`,`You're alone (${conn}). Share the room code or invite link with a friend.`) : F(`Вы пока один (${conn}). Второй игрок должен открыть эту же страницу в claude.ai, войти в аккаунт и нажать «👥 Кооператив». Если он нажал, а здесь его нет — страница ему не открыта для совместной игры.`,`You're alone (${conn}). Ask your friend to open this same page in claude.ai, sign in and choose Co-op. If they do not appear, this page may not be shared with them.`))
    : F(`Игроков: ${ps.length}. Выберите героя и нажмите «Готов» — игра начнётся сама, когда все готовы.`,`Players: ${ps.length}. Pick a hero and select Ready. The match starts automatically when everyone is ready.`);
  if(lobbyExpedition&&performance.now()<lobbyReconfirmUntil)lobbyMessage+=F(' · Состав или план изменился: подтвердите готовность заново.',' · Party size or plan changed: ready up again.');
  lobbyMessage=t(lobbyMessage);if($('coopMsg').textContent!==lobbyMessage)$('coopMsg').textContent=lobbyMessage;
  $('coopNet').textContent = `${F('Версия','Version')} ${__BUILD__} · ${transport.kind === 'claude' ? 'claude.ai' : transport.kind === 'p2p' ? F('напрямую','direct') : transport.kind==='relay'?F('сервер','relay'):F('локально','local')} · ${conn} · ${F('в лобби: ','in lobby: ')}${ps.length} · ${transport.diag()} · ${F('ведущий: ','host: ')}${host ? F('игрок ','player ') + (ps.findIndex(p => p.id === host) + 1) : '—'}`;
  if (canAuto && iAmHost && left <= 0 && !game && !$('coopOv').hidden) doCoopStart();
}
function escapeHtml(t: string) { return t.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`); }
function lobbyPublish() { transport?.set({ lobby: { hero: lobbyHero, ready: lobbyReady, rules: coopRules(), expedition:lobbyExpedition,...(transport?.kind==='relay'&&transport.me===hostId()&&invitePublic?{listed:true}:{}),...(!lobbyExpedition&&transport?.me===hostId()?{classic:classicLobbyPlan()}:{}), ...(lobbyExpedition?{bonus:heroBuild(loadExpedition(),lobbyHero).bonus,plan:ownGroupPlan(),accepted:lobbyAccepted}:{}) } }); }
function onPeers(peers: NetPeer[]) {
  if (net && game?.state === 'playing') { net.receive(peers); return; }
  renderLobby();
  // A start from the host that lists me begins the game here too.
  const host = peers.find(p => p.id === hostId()), st = host?.state.start as Start | undefined;
  if (st?.rules === coopRules() && st.gid !== startedGid && Array.isArray(st.players) && st.players.includes(transport!.me) && (!$('coopOv').hidden || (st.carryFrom === startedGid && game?.state === 'won'))) beginCoop(st);
}
function beginCoop(st: Start) {
  if(!classicStartRuleValid(st)||st.rules!==coopRules())return;
  if(st.rules===CLASSIC_COOP_AURA_RULE){const peers=lobbyPeers();if(!Array.isArray(st.players)||new Set(st.players).size!==st.players.length||st.players.some(id=>!peers.some(p=>p.id===id&&(p.state.lobby as {rules?:number}).rules===st.rules)))return;}
  if(!Array.isArray(st.heroes)||st.heroes.length!==st.players.length||st.heroes.some(id=>!Object.prototype.hasOwnProperty.call(content.heroes,id)))return;
  const realm=readExpedition(st.expedition,st.players.length);
  if (!!realm!==lobbyExpedition || !!st.expedition!==!!realm) return;
  if(realm&&(realm.party!==1||realm.bond!==1||realm.groupCurve!==1||realm.scrollBelt!==1))return;
  if(realm&&(!canAcceptPlan(hostGroupPlan())||planKey({route:realm.route??'meadow',contract:realm.contract,difficulty:st.diff},st.players.length)!==lobbyAccepted))return;
  if(realm&&JSON.stringify(realm.bonus[st.players.indexOf(transport!.me)])!==JSON.stringify(heroBuild(loadExpedition(),st.heroes[st.players.indexOf(transport!.me)]).bonus)){
    $('coopMsg').textContent='Характеристики изменились после готовности. Обновите их и снова нажмите «Готов».';
    lobbyReady=false;lobbyPublish();return;
  }
  stopTracking();
  startedGid = st.gid; desyncShown=false; waitT=0;$('netWait').hidden=true;$('netLeave').textContent=F('Выйти из матча','Leave match');lastMove=''; netPub=0; me = st.players.indexOf(transport!.me);
  unlockAudio(); run.dmg = 0; run.gold = 0; run.deaths = 0; run.start = performance.now();
  const carry = st.carryFrom && game?.state === 'won' ? game.carryOut() : undefined; // every page holds the same finished game
  game = new Game(st.seed, st.heroes[0], undefined, { difficulty: st.diff, endless: st.endless, coop: st.heroes, chapter: st.chapter, carry, adaptive: st.adaptive, waves: st.waves,campaignHeroTuning:st.campaignHeroTuning===true,campaignDifficultyRevision:st.campaignDifficultyRevision===true, classicCoopAura37:st.rules===CLASSIC_COOP_AURA_RULE, expedition:realm }); game.view(me); float = [];
  net = new Lockstep(game, st, me, transport!); acc = 0; speed = 1; $('spd').textContent = '×1';
  // Readiness is a one-match consent and must be confirmed anew after returning.
  lobbyReady=false;lobbyAccepted='';autoAt=0;autoRoster='';lobbyPublish();
  r3d?.setPlayer(me);
  $('coopOv').hidden = true; $('start').hidden = true; $('end').hidden = true; buildSkills(); setPaused(false);
  if(!realm)storyOnStart(st.chapter ?? 1, st.heroes[me] ?? st.heroes[0], !!st.endless); else tut.step=-1;
  $('pause').style.display = 'none'; // one shared clock in co-op: no pause; speed is shared (a command)
  tip(realm?routeName(realm.route??'meadow')+' · '+F(`${st.players.length} игрока · ${EXPEDITION_WAVES} волн`,`${st.players.length} players · ${EXPEDITION_WAVES} waves`)+(realm.contract?' · '+contractName(realm.contract):''):`Кооператив: ${st.players.length} игрока. Враги сильнее с каждым игроком.`, 3);
}
function lobbyUp(t: Transport) {
  lobbyReady=false;lobbyAccepted='';autoAt=0;autoRoster='';
  transport = t; $('coopRoom').hidden = true;
  transport.onPeers(peers=>{if(transport===t)onPeers(peers);}); lobbyPublish(); renderLobby();
  clearInterval(lobbyTimer); lobbyTimer = window.setInterval(() => { if (!$('coopOv').hidden) renderLobby(); else if(net&&game?.state==='won'&&!$('end').hidden)renderCoopNext(); }, 300);
}
const inClaude = () => !!(window as unknown as { claude?: unknown }).claude;
const peerServer = () => /peer=([\w.:-]+)/.exec(location.hash)?.[1];
/** Without claude.ai (a page hosted elsewhere): rooms by code, players connect directly. */
let roomAttempt=0, joining=false, inviteCode='',activeRelay='',invitePublic=false,roomListAttempt=0;
let listedRuleBefore:boolean|null=null;
const inviteRelay=()=>new URLSearchParams(location.hash.split('&').slice(1).join('&')).get('relay')??'';
const parseInvite=()=>/^#room-([A-Z0-9]{4}(?:[A-Z0-9]{2})?)(?:&|$)/i.exec(location.hash)?.[1]?.toUpperCase();
function syncRelayEntry(){
 const endpoint=readRelayUrl(($('relayUrl') as HTMLInputElement).value),disabled=joining||!!transport||!endpoint;
 const listing=$('relayPublic') as HTMLInputElement;listing.disabled=disabled;
 ($('relayListBtn') as HTMLButtonElement).disabled=disabled;
 T('relayPublicHint',endpoint?F('По умолчанию комната закрыта. В списке будут только код, состав по численности и параметры режима.','Rooms are private by default. The list displays only the code, player count and mode settings.'):F('Для списка открытых комнат нужен адрес действующего WSS-сервера. Встроенного публичного сервера нет.','Public room discovery needs an existing WSS relay address. No public relay is built in.'));
}
function resetRoomReady(){
 const ready=$('coopReady') as HTMLButtonElement;ready.disabled=true;ready.textContent=F('Готов','Ready');ready.title=F('Сначала создайте комнату или войдите в неё','Create or join a room first');
 $('coopStart').hidden=true;
}
const setJoining=(on:boolean)=>{
  joining=on;
  for(const id of ['roomNew','roomJoin','roomCode','relayUrl'])($(id) as HTMLButtonElement).disabled=on;
  syncRelayEntry();
};
function leaveRoom() {
  if(listedRuleBefore!==null){lobbyAura37=listedRuleBefore;listedRuleBefore=null;}
  roomAttempt++;roomListAttempt++;setJoining(false);$('relayRooms').hidden=true;($('relayPublic') as HTMLInputElement).checked=false;invitePublic=false;
  const previous=transport; transport=null; lobbyReady=false;lobbyAccepted=''; autoAt=0;autoRoster='';lobbyReconfirmUntil=0;
  previous?.set({lobby:null}); previous?.close?.(); clearInterval(lobbyTimer);
  $('coopList').replaceChildren(); $('roomShow').hidden=true; $('roomLeave').hidden=true;
  $('inviteLink').hidden=true; $('roomCopy').textContent=F('Копировать ссылку','Copy invite');
  inviteCode='';activeRelay='';resetRoomReady();
}
async function roomGo(raw: string, create: boolean, listedClassicRules?:36|37) {
  if(joining || transport) return;
  const code=raw.trim().toUpperCase().replace(/[ -]/g,'');
  if (!/^(?:[A-Z0-9]{4}|[A-Z0-9]{6})$/.test(code)) { $('coopMsg').textContent = 'Введите код из 4 или 6 букв и цифр.'; return; }
  const rawRelay=($('relayUrl') as HTMLInputElement).value.trim(),relay=readRelayUrl(rawRelay);
  if(rawRelay&&!relay){$('coopMsg').textContent=F('Введите адрес wss:// сервера. Для локальной проверки допустим ws://localhost.','Enter a wss:// relay URL. Local testing allows ws://localhost.');return;}
  const seq=++roomAttempt;roomListAttempt++;setJoining(true);$('relayRooms').hidden=true;
  $('coopMsg').textContent = create ? 'Создаю комнату…' : 'Подключаюсь к комнате ' + code + '…';
  try {
    const t = relay?await relayTransport(relay,code,create):await p2pTransport(code, create, peerServer());
    if(seq!==roomAttempt){t.close?.();return;}
    // Choosing a rule-labelled classic room is an explicit initial preference,
    // not readiness. A changed/stale host plan still has to pass normal lobby checks.
    if(!create&&!lobbyExpedition&&listedClassicRules!==undefined){listedRuleBefore=lobbyAura37;lobbyAura37=listedClassicRules===37;}
    inviteCode=code;activeRelay=relay??'';invitePublic=!!relay&&create&&($('relayPublic') as HTMLInputElement).checked; $('roomTxt').textContent = code; $('roomShow').hidden = false;
    $('roomCopy').textContent=F('Копировать ссылку','Copy invite'); $('inviteLink').hidden=true; lobbyUp(t);
  } catch (e) {
    if(seq!==roomAttempt)return;
    const ty = String((e as { type?: string }).type ?? (e as Error).message ?? e);
    $('coopMsg').textContent = (ty==='unavailable-id'||ty==='room-exists')?F('Такая комната уже есть. Создайте ещё раз.','Room exists. Create another.'):(ty==='peer-unavailable'||ty==='room-not-found'||ty==='host-offline')?F('Комната не найдена или ведущий не в сети.','Room not found or host offline.'):ty==='room-full'?F('Комната заполнена.','Room is full.'):ty==='match-in-progress'?F('В комнате уже идёт матч.','A match is already in progress.'):F('Связь не установилась. Проверьте адрес сервера и интернет.','Connection failed. Check the server URL and internet.');
    $('coopNet').textContent = `${F('Версия','Version')} ${__BUILD__} · ${relay?F('сервер','relay'):F('напрямую','direct')} · ${ty}`;
    if(!relay&&(ty==='network'||ty==='timeout'||ty==='server-error')){
      ($('relayOptions') as HTMLDetailsElement).open=true;
      $('coopMsg').textContent=F('Прямое соединение недоступно. Попробуйте другую сеть или WSS-сервер для друзей.','Direct connection unavailable. Try another network or an existing WSS relay.');
    }
  } finally { if(seq===roomAttempt)setJoining(false); }
}
function localizeRelayList(){T('relayPublicLabel',F('Открыть мою комнату в списке','List my room publicly'));T('relayListBtn',F('Найти открытые комнаты','Find open rooms'));syncRelayEntry();}
function renderRelayRooms(rows:ListedRelayRoom[],endpoint:string){
 const panel=$('relayRooms');panel.hidden=false;panel.replaceChildren();
 const status=document.createElement('small');status.textContent=rows.length?F('Открытые комнаты на этом сервере: ','Open rooms on this relay: ')+rows.length:F('Открытых комнат пока нет. Можно создать свою.','No open rooms yet. Create your own.');panel.append(status);
 for(const row of rows){const b=document.createElement('button');b.type='button';b.className='setrow';b.dataset.relayRoom=row.code;b.disabled=lobbyExpedition?row.rules!==36:![36,37].includes(row.rules);b.textContent=row.code+' · '+row.players+'/4'+(row.route?' · '+routeName(row.route):'')+(row.difficulty?' · '+t(content.difficulty[row.difficulty].name):'')+(b.disabled?F(' · другая версия',' · different version'):!lobbyExpedition?F(' · правила ',' · rules ')+row.rules:'');
  b.onclick=()=>{const current=readRelayUrl(($('relayUrl') as HTMLInputElement).value);if(current!==endpoint||transport||joining)return;const listedRules=!lobbyExpedition&&(row.rules===36||row.rules===37)?row.rules:undefined;void roomGo(row.code,false,listedRules);};panel.append(b);}
}
$('relayListBtn').onclick=async()=>{
 if(transport||joining)return;
 const raw=($('relayUrl') as HTMLInputElement).value,endpoint=readRelayUrl(raw),panel=$('relayRooms');panel.hidden=false;
 if(!endpoint){panel.textContent=F('Сначала укажите адрес WSS-сервера.','Enter a WSS relay address first.');return;}
 const seq=++roomListAttempt,mode=lobbyExpedition;panel.textContent=F('Ищу открытые комнаты…','Looking for open rooms…');
 try{const rows=await listRelayRooms(endpoint,mode);if(seq!==roomListAttempt||transport||mode!==lobbyExpedition)return;renderRelayRooms(rows,endpoint);}
 catch{if(seq===roomListAttempt&&!transport)panel.textContent=F('Список недоступен. Проверьте сервер; вход по коду остаётся доступен.','Room list unavailable. Check the relay; joining with a code is still available.');}
};
$('relayUrl').addEventListener('input',()=>{roomListAttempt++;$('relayRooms').hidden=true;($('relayPublic') as HTMLInputElement).checked=false;syncRelayEntry();});
addEventListener('lb-language-change',localizeRelayList);
const newCode = () => {
  const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', random=crypto.getRandomValues(new Uint8Array(6));
  return Array.from(random,x=>abc[x%abc.length]).join('');
};
$('roomNew').onclick = () => void roomGo(newCode(), true);
$('roomJoin').onclick = () => void roomGo(($('roomCode') as HTMLInputElement).value, false);
$('roomCode').addEventListener('keydown',e=>{if(e.key==='Enter')void roomGo(($('roomCode') as HTMLInputElement).value,false);});
$('roomCopy').onclick = async () => {
  if(!inviteCode)return;
  const url=new URL(location.href);url.hash='room-'+inviteCode+(lobbyExpedition?'&expedition':'')+(activeRelay?'&relay='+encodeURIComponent(activeRelay):'');url.search='';
  try { await navigator.clipboard.writeText(url.href); $('roomCopy').textContent = F('Скопировано','Copied'); }
  catch {
    const field=$('inviteLink') as HTMLInputElement;field.value=url.href;field.hidden=false;field.focus();field.select();
    $('roomCopy').textContent=F('Копировать ссылку','Copy invite');
  }
};
$('roomShare').onclick=async ()=>{
  if(!inviteCode)return;
  const url=new URL(location.href);url.hash='room-'+inviteCode+(lobbyExpedition?'&expedition':'')+(activeRelay?'&relay='+encodeURIComponent(activeRelay):'');url.search='';
  if(navigator.share)try{await navigator.share({title:'Последний бастион',text:'Присоединяйся к комнате '+inviteCode,url:url.href});return;}catch(e){if((e as Error).name==='AbortError')return;}
  $('roomCopy').click();
};
$('roomLeave').onclick=()=>{leaveRoom();void openCoop(lobbyExpedition);};
const inviteIsExpedition=()=>!!parseInvite() && location.hash.split('&').includes('expedition');
async function openCoop(realm:boolean) {
  if(transport && realm!==lobbyExpedition)leaveRoom();
  lobbyExpedition=realm;if(realm)lobbyAura37=false;
  $('coopMission').hidden=!realm;$('coopMission').textContent=realm?F('Выберите комнату. План задаёт ведущий.','Choose a room. The host selects the mission.'):'';
  $('coopTitle').textContent=realm?'Поход с друзьями':'Кооператив';$('coopClassicSettings').hidden=true;
  $('coopOv').hidden = false; $('coopList').innerHTML = ''; $('roomLeave').hidden=!transport;
  if (transport) { lobbyPublish(); renderLobby(); return; }
  resetRoomReady();
  if (!inClaude() && !location.hash.includes('coop-local')) {
    $('coopRoom').hidden = false;localizeRelayList(); $('coopMsg').textContent = F('Создайте комнату или войдите по коду. Прямое соединение зависит от сети; аккаунт не нужен.','Create a room or join by code. Direct connections depend on your network; no account needed.'); $('coopNet').textContent = F('Версия ','Version ')+__BUILD__+F(' · ещё не подключено',' · not connected yet');
    const relay=readRelayUrl(inviteRelay());if(relay){($('relayUrl') as HTMLInputElement).value=relay;($('relayOptions') as HTMLDetailsElement).open=true;}syncRelayEntry();
    const code=parseInvite(); if(code) { ($('roomCode') as HTMLInputElement).value = code; $('coopMsg').textContent='Приглашение в комнату '+code+'. Нажмите «Войти».'; }
    return;
  }
  $('coopMsg').textContent = 'Подключение…'; $('coopNet').textContent = `Версия ${__BUILD__} · подключение к комнате…`;
  const seq=++roomAttempt, t = location.hash.includes('coop-local') ? localTransport() : await claudeTransport();
  if(seq!==roomAttempt){t?.close?.();return;}
  if (!t) { $('coopMsg').textContent = 'Не удалось подключить комнату. Можно создать комнату по коду на сайте игры.'; $('coopNet').textContent = `Версия ${__BUILD__} · причина: ${roomWhy || 'неизвестна'}`; return; }
  lobbyUp(t);
}
$('coopBtn').onclick=()=>void openCoop(inviteIsExpedition());
if(parseInvite()) setTimeout(()=>$('coopBtn').click(),0);
$('coopHero').innerHTML = Object.entries(content.heroes).map(([id, h]) => `<option value="${id}">${escapeHtml(h.name)} · ${ROLE[id]?.[0] ?? ''}</option>`).join('');
$('coopHero').addEventListener('change', () => { lobbyHero = ($('coopHero') as HTMLSelectElement).value; lobbyReady=false;lobbyAccepted='';lobbyPublish(); renderLobby(); });
for(const [local,main] of [['coopClassicDiff','diff'],['coopClassicWaves','wavesSel'],['coopClassicEndless','endless'],['coopClassicAdaptive','adapt']] as const)$(local).addEventListener('change',()=>{
 if(!transport||transport.me!==hostId()||lobbyExpedition||lobbyPeers().some(p=>!!(p.state.lobby as {ready?:boolean})?.ready)){renderLobby();return;}
 const a=$(local) as HTMLInputElement,b=$(main) as HTMLInputElement;if(a.type==='checkbox')b.checked=a.checked;else b.value=a.value;b.dispatchEvent(new Event('change'));lobbyPublish();renderLobby();
});
$('coopAura37').onchange=()=>{if(lobbyExpedition||game)return;lobbyAura37=($('coopAura37') as HTMLInputElement).checked;lobbyReady=false;autoAt=0;autoRoster='';lobbyPublish();renderLobby();};
$('coopReady').onclick = () => {if(!transport||($('coopReady') as HTMLButtonElement).disabled)return;const plan=hostGroupPlan(),size=lobbyPeers().length;if(lobbyExpedition&&(size<2||!canAcceptPlan(plan)))return;lobbyReady = !lobbyReady;lobbyReconfirmUntil=0;lobbyAccepted=lobbyReady&&lobbyExpedition?planKey(plan,size):''; lobbyPublish(); renderLobby(); };
$('coopBack').onclick = () => { $('coopOv').hidden = true; leaveRoom(); };
$('coopStart').onclick = () => doCoopStart();
function doCoopStart() {
  if (!transport || transport.me !== hostId() || game || freshLobbyLaunchBlock(transport)) return;
  const ps = lobbyPeers().sort(byLead), plan=lobbyExpedition?ownGroupPlan():undefined,key=planKey(plan,ps.length);
  if (ps.length < 2 || ps.length > 4 || ps.some(p => {const l=p.state.lobby as {rules?:number;ready?:boolean};return l.rules!==coopRules() || !l.ready || !!(l as {expedition?:boolean}).expedition!==lobbyExpedition||(lobbyExpedition&&(!key||(l as {accepted?:string}).accepted!==key));})) return;
  const classic=readClassicLobbyPlan((ps.find(p=>p.id===hostId())?.state.lobby as {classic?:unknown}|undefined)?.classic)??classicLobbyPlan();
  if(coopRules()===CLASSIC_COOP_AURA_RULE&&!classicAuraEligible(classic))return;
  const st: Start = { rules: coopRules(), gid: Math.random().toString(36).slice(2, 10), seed: (Math.random() * 1e9) | 0, diff:classic.difficulty,endless:classic.endless,adaptive:classic.adaptive,waves:classic.waves,campaignHeroTuning:true,campaignDifficultyRevision:true,
    players: ps.map(p => p.id), heroes: ps.map(p => (p.state.lobby as { hero: string }).hero) };
  if(lobbyExpedition){
    if(!plan)return;st.expedition={id:expeditionId(),tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,party:1,bond:1,groupCurve:1,scrollBelt:1,bonus:ps.map(p=>readBonus((p.state.lobby as {bonus?:unknown}).bonus)),route:plan.route,...(plan.contract?{contract:plan.contract}:{})};
    st.diff=plan.difficulty;st.waves=EXPEDITION_WAVES;st.adaptive=false;st.endless=false;
  }
  transport.set({ start: st }); beginCoop(st);
}
/** Chapter transition keeps the original lockstep roster, so every previous
 * participant must still be present in the same match before the host advances. */
function coopNextBlock(t:Transport, previous:Start):string|undefined{
 const block=lobbyLaunchBlock(t);
 if(block)return lobbyLaunchMessage(t,block);
 const peers=new Map(t.peers().map(p=>[p.id,p]));
 if(previous.players.some(id=>id!==t.me&&!peers.has(id)))return F('Ожидаем возвращения союзников.','Waiting for allies to reconnect.');
 if(previous.players.some(id=>id!==t.me&&(peers.get(id)?.state.net as {gid?:string}|undefined)?.gid!==previous.gid))return F('Не все союзники остались в матче. Начните новую игру или дождитесь связи.','Not all allies remain in the match. Start a new game or wait for the connection.');
}
function renderCoopNext(){
 if(!transport||!net||!game||game.state!=='won'||game.expedition||game.endless)return;
 const button=$('nextMap') as HTMLButtonElement;
 if(button.hidden)return;
 const next=chapters.find(c=>c.id===game!.chapter.id+1);if(!next)return;
 const guest=transport.me!==hostId(),block=coopNextBlock(transport,net.start);
 button.disabled=guest||!!block;
 const text=block??(guest?F(next.name+': следующую карту начинает ведущий',t(next.name)+': the host starts the next map'):F('Дальше: '+next.name+' →','Next: '+t(next.name)+' →'));
 if(button.textContent!==text)button.textContent=text;
}
function doCoopNext() {
  if (!transport || !game || game.state!=='won'||game.expedition || !net || transport.me !== hostId()||coopNextBlock(transport,net.start)) return;
  const prev = net.start;
  const st: Start = { ...prev, gid: Math.random().toString(36).slice(2, 10), seed: (Math.random() * 1e9) | 0, endless: false, chapter: game.chapter.id + 1, carryFrom: prev.gid };
  transport.set({ start: st }); beginCoop(st);
}
function endCoop() { net = null; me = 0; waitT=0;$('netWait').hidden=true;transport?.set({ net: null, start: null }); lobbyReady = false;lobbyAccepted='';lobbyPublish(); $('pause').style.display = ''; r3d?.setPlayer(0); }
function abandonCoop(){
  if(!net||!game)return;
  if(!confirm(F('Выйти из совместного матча? Уже полученный опыт останется у героя; незавершённое испытание не засчитается.','Leave this co-op match? Earned XP stays with your hero; unfinished challenges will not count.')))return;
  const realm=!!game.expedition;
  if(realm){realmHero.value=game.heroClassOf(me);realmDiff.value=game.difficultyId;selectedRoute=game.expedition?.route??'meadow';selectedContract=game.expedition?.contract;}
  // Do not finish the game, claim a win or clear an independent single-player save.
  stopTracking();game=null;acc=0;joy=null;shopOpen=shopWant=null;shopKey='';groundGuide=null;lastMove='';
  for(const k of Object.keys(keys))delete keys[k];
  endCoop();leaveRoom();setBigMap(false);$('shop').hidden=true;$('boonOv').hidden=true;$('storyOv').hidden=true;
  $('coopOv').hidden=true;$('start').hidden=false;$('end').hidden=true;$('banner').style.opacity='0';bannerT=0;
  setPaused(false);showResume();if(realm)openRealm();
}
$('netLeave').onclick=abandonCoop;


function frame(now: number) {
  const fdt = now - last, dt = Math.min(0.1, fdt / 1000); last = now; const tStart = performance.now(), steps0 = game?.tick ?? 0;
  if(view3d&&game!==renderedGame){r3d?.resetPresentation(game);renderedGame=game;if(game&&r3d&&r3d.map!==game.c.map)r3d.setMap(game.c.map,game.chapter.theme);}
  if (game && net && game.state === 'playing') {
    // Co-op lockstep: step only up to the tick every player has published; catch up a little if behind.
    pushMove(); net.receive(transport!.peers());
    acc += dt * game.speed; const lim = net.limit(); let steps = 0;
    while (!net.desync && acc >= game.dt && game.tick < lim && steps < 8 * game.speed) { acc -= game.dt; net.feed(); if(view3d&&!rendererOffline)r3d?.beforeStep(game); game.step(); game.view(me); net.stepped(); steps++; if(view3d&&!rendererOffline)r3d?.onEvents(game.events, game); const mine = mineOnly(game.events); soundEvents(mine, game); handle(mine); game.events.length = 0; }
    if (game.tick >= lim) acc = Math.min(acc, game.dt);
    const wasWaiting=waitT>=2;
    if (steps > 0&&!net.desync) {waitT=0;if(wasWaiting){lastMove='';joy=null;for(const k of Object.keys(keys))delete keys[k];pushMove();}} else waitT += dt;

    if (lim - game.tick > DELAY) acc += game.dt; // others are ahead: catch up
    const waiting=waitT>=2||net.desync;$('netWait').hidden=!waiting;
    if(waiting){
      const players=net.waitingFor.map(p=>F('игрок ','player ')+(p+1)).join(', ');
      const info=transport!.connectionInfo?.();const terminal=info?.phase==='failed';
      const awaiting=info?.waiting?.filter(p=>net!.start.players.includes(p.id)).map(p=>F('Игрок ','Player ')+(net!.start.players.indexOf(p.id)+1)+': '+p.seconds+F(' с','s')).join(' · ');
      const msg=net.desync?F('Матч остановлен: рассинхронизация.','Match stopped: synchronization mismatch.'):
        terminal?F('Соединение завершено.','Connection ended.'):
        info?.phase==='reconnecting'?F('Восстанавливаю связь: ','Reconnecting: ')+(info.seconds??0)+F(' с','s'):
        !transport!.connected()||net.missingPlayers.length?F('Связь с игроком потеряна.','Connection to a player lost.'):
        F('Ожидание: ','Waiting for: ')+(players||F('связь','connection'))+'…';
      const help=net.desync?F('Начните новый матч. Незавершённая победа не засчитывается.','Start a new match. Unfinished victory does not count.'):
        terminal?F('Вернуться в этот матч уже нельзя. Начните новый; полученный опыт сохранён.','This match cannot resume. Start a new match; earned XP is kept.'):
        info?.phase==='reconnecting'?F('Не перезагружайте вкладку. Связь восстанавливается автоматически. Попытка ','Do not reload this tab. Reconnecting automatically. Attempt ')+(info.attempt??1)+'.':
        awaiting?F('Ждём возвращения друга в ту же вкладку. Осталось: ','Waiting for a friend to reconnect in the same tab. Time left: ')+awaiting:
        F('Игра приостановлена для всех. Если друг вернётся в ту же вкладку и связь восстановится, бой продолжится.','The match waits for all players. It resumes if your friend returns to the same tab and the connection recovers.');
      if($('netStatus').textContent!==msg)$('netStatus').textContent=msg;
      if($('netHelp').textContent!==help)$('netHelp').textContent=help;
    }
    if (++netPub % (game.speed > 1 ? 1 : 2) === 0) net.publish();
    if (net.desync && !desyncShown) { desyncShown = true;net.publish(); }
  } else if (game && game.state === 'playing' && !paused) {
    pushMove();
    acc += dt * speed;
    while (game && acc >= game.dt) { acc -= game.dt; if(companionMatch===game)for(const c of companionCommands(game,companionOrder))game.push(c); if(view3d&&!rendererOffline)r3d?.beforeStep(game); game.step(); if(view3d&&!rendererOffline)r3d?.onEvents(game.events, game); const localEvents=mineOnly(game.events);soundEvents(localEvents, game); handle(localEvents); game.events.length = 0; if (fifth?.g===game) { const result=fifth.update(); const primary=fifth.takePrimaryCheckpoint(); if(primary&&detachedStoryStage===null&&!fifthReplayReturn){if(primary.openingRecap)primary.openingRecap.falls=run.deaths;if(primary.stage>fifth.checkpoint.stage)recordMainCampaignClear(fifth);fifthPrimarySaved=rememberFifth(primary);} const detour=fifth.detourCheckpoint(); if(detour&&detachedStoryStage===null&&!fifthReplayReturn){recordMainCampaignClear(fifth);rememberFifth(detour);runFifth(detour);break;} if(result){finishFifth();break;} } if(game&&protectTempo(game)){acc=0;break;} }
  }
  pumpGroundGuide();
  if(fifthBreak?.remaining!=null&&!document.hidden){
    fifthBreak.remaining=Math.max(0,fifthBreak.remaining-dt);
    showFifthCountdown();
    if(fifthBreak.remaining===0)continueFifth();
  }
  const tSim = performance.now();
  if (r3d && game) r3d.alpha = Math.min(1, Math.max(0, acc / game.dt)); // draw between the last two ticks
  for (const f of float) { f.t -= dt; f.y -= dt * 1.5; } float = float.filter(f => f.t > 0);
  for (const r of rings) r.t -= dt; rings = rings.filter(r => r.t > 0);
  for (const b of bolts) b.t -= dt; bolts = bolts.filter(b => b.t > 0);
  if (tipT > 0 && (tipT -= dt) <= 0) $('tip').style.opacity = '0'; if (itemCardT > 0 && (itemCardT -= dt) <= 0) $('itemCard').hidden = true;
  if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').style.opacity = '0';
  let tRender = performance.now();
  if (view3d && game && r3d) { if (r3d.map !== game.c.map) r3d.setMap(game.c.map, game.chapter.theme); r3d.render(game, dt, document.hidden?0:fdt/1000); tRender = performance.now(); drawOverlay(); } else draw();
  hud();
  if (settings.perf) perfFrame(fdt, tSim - tStart, tRender - tSim, performance.now() - tRender, (game?.tick ?? 0) - steps0);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const scale = () => Math.min(W, H) / 40 * zoom; // ~40 m across the short side
/** In 3D mode the 2D canvas only carries floating numbers, ability rings and the joystick. */
function drawOverlay() {
  const c = g2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const small = Math.min(W, H) < 600;
  if (!game || !r3d) return;
  c.textAlign = 'center'; c.font = 'bold 15px system-ui,sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)';
  const field = game.farm;
  if (Math.hypot(game.w.x[game.heroId] - field.x, game.w.y[game.heroId] - field.y) < 25) {
    const p = r3d.project(field.x, field.y, 4);
    const label = t(farmLabel(game));
    c.strokeText(label, p.x, p.y); c.fillStyle = '#ffe98a'; c.fillText(label, p.x, p.y);
  }
  for (const f of float) { const p = r3d.project(f.x, f.y, 2.5 + (1 - f.t) * 1.5); c.globalAlpha = Math.min(1, f.t * 2); const age = (f.big ? 1.1 : 0.8) - f.t, pop = age < 0.14 ? 1.7 - age / 0.14 * 0.7 : 1; /* numbers pop in big, then settle */ c.font = `bold ${Math.round((f.big ? (small ? 19 : 24) : (small ? 12 : 15)) * pop)}px system-ui,sans-serif`; c.strokeText(f.s, p.x, p.y); c.fillStyle = f.c; c.fillText(f.s, p.x, p.y); }
  c.globalAlpha = 1;
  for (const r of rings) {
    const p0 = r3d.project(r.x, r.y), p1 = r3d.project(r.x + r.r, r.y);
    c.globalAlpha = r.t * 2; c.strokeStyle = r.c; c.lineWidth = 3; c.beginPath(); c.ellipse(p0.x, p0.y, Math.hypot(p1.x - p0.x, p1.y - p0.y), Math.hypot(p1.x - p0.x, p1.y - p0.y) * 0.6, 0, 0, 7); c.stroke();
  }
  c.globalAlpha = 1;
  for (const bl of bolts) {
    const a = r3d.project(bl.x1, bl.y1, 1.4), b = r3d.project(bl.x2, bl.y2, 1.2);
    c.globalAlpha = bl.t * 4; c.lineWidth = 3; c.strokeStyle = '#bff8ff'; c.beginPath(); c.moveTo(a.x, a.y);
    for (let k = 1; k < 6; k++) c.lineTo(a.x + (b.x - a.x) * k / 6 + (Math.random() - 0.5) * 14, a.y + (b.y - a.y) * k / 6 + (Math.random() - 0.5) * 14);
    c.lineTo(b.x, b.y); c.stroke();
  }
  c.globalAlpha = 1;
  // Edge arrows for bosses and enemies close to the Bastion that are off screen.
  const w = game.w, pad = 26, cxm = W / 2, cym = H / 2;
  let arrows = 0;
  for (let i = 0; i < w.n && arrows < 12; i++) {
    if (!w.alive[i] || w.kind[i] !== KIND.enemy) continue;
    const boss = (w.flags[i] & FLAG.boss) !== 0;
    if (!boss && Math.hypot(w.x[i], w.y[i]) > 28) continue;
    const p = r3d.project(w.x[i], w.y[i]);
    if (p.x > pad && p.x < W - pad && p.y > pad + 90 && p.y < H - pad) continue;
    const dx = p.x - cxm, dy = p.y - cym, k = Math.min((W / 2 - pad) / Math.abs(dx || 1e-6), (H / 2 - pad - 45) / Math.abs(dy || 1e-6));
    const ax = cxm + dx * k, ay = cym + dy * k + 22, ang = Math.atan2(dy, dx), s = boss ? 16 : 10;
    c.save(); c.translate(ax, ay); c.rotate(ang); c.fillStyle = boss ? '#d84aff' : '#ff5a3a'; c.strokeStyle = '#000'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.7, s * 0.7); c.lineTo(-s * 0.7, -s * 0.7); c.closePath(); c.fill(); c.stroke(); c.restore();
    arrows++;
  }
  // The same delayed impact data powers the flat and projected views. Purple
  // denotes the player's incoming ability, distinct from red enemy warnings.
  for(const d of game.debugShapes().delayed){
    if(!(d.radius>0))continue;
    const outline=aimOutline(d,d,d.radius);
    c.save();c.lineWidth=2;c.strokeStyle='#d6b5ff';c.fillStyle='rgba(175,130,255,.14)';
    c.beginPath();outline.forEach((v,i)=>{const p=r3d!.project(v.x,v.y);if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);});
    c.closePath();c.fill();c.stroke();
    if(d.progress!==null){
      c.strokeStyle='#f0ddff';c.lineWidth=3.5;c.beginPath();
      const n=Math.max(1,Math.ceil(d.progress*48));
      for(let i=0;i<=n;i++){const a=-Math.PI/2+d.progress*2*Math.PI*i/n,p=r3d.project(d.x+Math.cos(a)*d.radius,d.y+Math.sin(a)*d.radius);if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);}
      c.stroke();
    }
    c.restore();
  }
  for(let i=0;i<w.n;i++){
    if(!w.alive[i]||w.kind[i]!==KIND.enemy||w.flags[i]&(FLAG.neutral|FLAG.boss))continue;
    const role=enemyPriority(game.c.enemies[game.enemyTypes[w.type[i]]],game.enemyRegenAura(i));if(!role)continue;
    const p=r3d.project(w.x[i],w.y[i],w.r[i]+3);
    if(p.x>8&&p.x<W-8&&p.y>8&&p.y<H-8)drawEnemyPriority(c,role,p.x,p.y,7.5);
  }
  {const id=game.focusedEnemy();
    if(id>=0){c.save();c.strokeStyle='#ffed9b';c.lineWidth=2.5;c.beginPath();
      const r=w.r[id]+.45;for(let i=0;i<=32;i++){const a=i*Math.PI/16,p=r3d.project(w.x[id]+Math.cos(a)*r,w.y[id]+Math.sin(a)*r);if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);}
      c.closePath();c.stroke();c.restore();}
  }
  drawPartyBarrierMarks(c,game,(x,y)=>r3d!.project(x,y,.15));
  drawRescueMarks(c,game,(x,y)=>r3d!.project(x,y,.6));
  if(fifth?.g===game)drawFifthMarkers(c,(x,y)=>r3d!.project(x,y,1));
  if(game.raidTactics)drawRaidPanels(c,game,(x,y)=>r3d!.project(x,y,0));
  const aim=storyAimRing,g=game,h=g.heroId;
  if(aim?.game===g&&!paused&&!shopOpen&&g.state==='playing'&&g.w.alive[h]){
    const hero={x:g.w.x[h],y:g.w.y[h]};
    const target=aim.direction?(Math.hypot(aim.x-hero.x,aim.y-hero.y)>1e-3?aim:{x:hero.x+g.facing.x,y:hero.y+g.facing.y}):aimTarget(hero,aim,aim.range,aim.half);
    const pts=aimOutline(hero,target,aim.r,aim.direction);
    c.save();c.lineWidth=2.3;c.strokeStyle=aim.cancel?'#ff8b7b':aim.direction?'#a3f5cb':'#81edff';
    c.fillStyle=aim.cancel?'rgba(255,106,85,.13)':aim.direction?'rgba(84,233,161,.13)':'rgba(95,217,255,.14)';
    c.beginPath();
    pts.forEach((v,i)=>{const p=r3d!.project(v.x,v.y);if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);});
    c.closePath();c.fill();c.stroke();
    const from=r3d.project(hero.x,hero.y);
    if(aim.direction){
      const theta=Math.atan2(target.y-hero.y,target.x-hero.x),range=aim.direction.range,to=r3d.project(hero.x+Math.cos(theta)*range,hero.y+Math.sin(theta)*range);
      c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();
    }else{
      const to=r3d.project(target.x,target.y);c.beginPath();c.arc(to.x,to.y,3,0,Math.PI*2);c.stroke();
    }
    if(aim.direction&&!aim.cancel){
      const area=directionalImpact(g.ability(aim.key)!,g.hero.skills[aim.key]??0,g.raidAim,hero,target,g.c.map.size/2-1);
      if(area){const edge=aimOutline(hero,area,area.r);c.strokeStyle='#d5a9ff';c.fillStyle='rgba(175,130,255,.18)';c.beginPath();edge.forEach((v,i)=>{const p=r3d!.project(v.x,v.y);if(!i)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);});c.closePath();c.fill();c.stroke();}
    }
    c.restore();
  }
  drawJoy(c);
}
function drawIslandLayout(c:CanvasRenderingContext2D,map:MapDef,project:(n:number)=>number=(n)=>n,unit=1){
  if(!map.islands)return;
  c.save();
  c.fillStyle='#244b60';const size=map.size*unit;c.fillRect(project(-map.size/2),project(-map.size/2),size,size);
  for(const i of map.islands){
    c.fillStyle='#506d49';c.strokeStyle='#a59973';c.lineWidth=1.1*unit;
    c.beginPath();c.ellipse(project(i.x),project(i.y),i.rx*unit,i.ry*unit,0,0,Math.PI*2);c.fill();c.stroke();
  }
  c.lineCap='butt';
  for(const b of map.bridges??[]){
    c.beginPath();c.moveTo(project(b.from[0]),project(b.from[1]));c.lineTo(project(b.to[0]),project(b.to[1]));
    c.strokeStyle='#554836';c.lineWidth=(b.width+.7)*unit;c.stroke();
    c.strokeStyle='#bc955e';c.lineWidth=b.width*unit;c.stroke();
  }
  c.restore();
}
const courtHex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
function drawCourt2d(c:CanvasRenderingContext2D,m:MapDef,project:(n:number)=>number=(n)=>n,unit=1,mini=false){
  if(!m.trainingArena)return;
  const p=academyCourtPalette[m.trainingArena],h=m.size/2,edge=project(-h),size=m.size*unit;
  c.save();c.fillStyle=courtHex(p.ground);c.fillRect(edge,edge,size,size);
  if(!mini){c.fillStyle=courtHex(p.tiles);c.globalAlpha=.40;
    for(let x=-h;x<h;x+=4)for(let y=-h;y<h;y+=4)c.fillRect(project(x+.06),project(y+.06),3.88*unit,3.88*unit);c.globalAlpha=1;}
  c.strokeStyle=courtHex(p.inlay);c.lineWidth=Math.max(.5,.12*unit);
  for(const radius of [8,14]){
    c.beginPath();for(let i=0;i<=8;i++){const a=i*Math.PI/4+Math.PI/8,x=project(Math.cos(a)*radius),y=project(Math.sin(a)*radius);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.stroke();
  }
  c.strokeStyle=courtHex(p.wall);c.lineWidth=Math.max(1,.65*unit);c.strokeRect(edge+c.lineWidth/2,edge+c.lineWidth/2,size-c.lineWidth,size-c.lineWidth);
  c.restore();
}
function draw() {
  const c = g2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#1d2a18'; c.fillRect(0, 0, W, H);
  if (!game) return;
  const g = game, w = g.w, s = scale(), hx = w.x[g.heroId], hy = w.y[g.heroId];
  c.setTransform(dpr * s, 0, 0, dpr * s, dpr * (W / 2 - hx * s), dpr * (H / 2 - hy * s));
  const m = g.c.map, half=m.size/2;
  c.fillStyle='#243520';c.fillRect(-half,-half,m.size,m.size);
  if(m.trainingArena)drawCourt2d(c,m);
  else{
  drawIslandArt2d(c,m);
  // These are the same collision props used in every mode, not just story battles.
  drawStoryGround(c,m,g.chapter.theme);
  drawStoryObstacles(c,m,g.chapter.theme,hx,hy,W/(2*s),H/(2*s));
  drawFountain2d(c,m);
  c.font = '1.2px sans-serif'; c.textAlign = 'center';
  if(!m.islands){drawClassicFarm2d(c,g.farm.x,g.farm.y,farm.radius,g.farmLocked);c.strokeStyle = '#ffd452'; c.lineWidth = 0.25;
  c.beginPath(); c.arc(g.farm.x, g.farm.y, farm.radius, 0, 2 * Math.PI); c.stroke();
  const caption=classicFarmCaption(farm.radius,s,W,H,!$('farmStatus').hidden),text=t(farmLabel(g));c.save();c.font='bold '+caption.font+'px sans-serif';c.textAlign='center';c.strokeStyle='#201b16';c.lineJoin='round';c.lineWidth=caption.stroke;c.strokeText(text,g.farm.x,g.farm.y+caption.offset);c.fillStyle='#ffe98a';c.fillText(text,g.farm.x,g.farm.y+caption.offset);c.restore();}
  for (const sh of m.shops) { const house=housePos(sh);drawShop2d(c, sh.id, house.x, house.y);drawClassicShopLabel(c,sh,t({xp_altar:'Опыт',training:'Статы',forge:'Кузница',arcane:'Лавка'}[sh.id]??sh.id),s,{left:hx-W/(2*s),right:hx+W/(2*s),top:hy-H/(2*s),bottom:hy+H/(2*s)}); }
  for (const gt of m.gates) { const [x, y] = gt.road[0]; drawGate2d(c, x, y); }
  }
  const sh = g.debugShapes();
  for (const mark of g.telegraphs()) {
    c.strokeStyle = '#ff564c'; c.lineWidth = .24; c.beginPath(); c.arc(mark.x, mark.y, mark.r, 0, 7); c.stroke();
    c.fillStyle = 'rgba(235,50,43,.24)'; c.beginPath(); c.arc(mark.x, mark.y, mark.r * Math.max(.075, mark.k), 0, 7); c.fill();
  }
  for(const mark of g.broodChannels()){
    c.strokeStyle='#dba6ff';c.lineWidth=.27;c.beginPath();c.arc(mark.x,mark.y,mark.r,0,7);c.stroke();
    c.fillStyle='rgba(164,88,242,.24)';c.beginPath();c.arc(mark.x,mark.y,mark.r*Math.max(.075,mark.k),0,7);c.fill();
  }
  const aim=storyAimRing;
  if(aim?.game===g&&!aim.cancel&&!paused&&!shopOpen&&g.state==='playing'&&w.alive[g.heroId]){
    const hero={x:hx,y:hy};
    const target=aim.direction?(Math.hypot(aim.x-hx,aim.y-hy)>1e-3?aim:{x:hx+g.facing.x,y:hy+g.facing.y}):aimTarget(hero,aim,aim.range,aim.half);
    c.save();c.lineWidth=.22;c.strokeStyle='#81edff';c.fillStyle='rgba(95,217,255,.14)';
    if(aim.direction){
      const {range,halfAngle,halfWidth}=aim.direction,theta=Math.atan2(target.y-hy,target.x-hx);
      const dx=Math.cos(theta),dy=Math.sin(theta);
      c.strokeStyle='#a3f5cb';c.fillStyle='rgba(84,233,161,.13)';c.beginPath();
      if(halfAngle>0){c.moveTo(hx,hy);c.arc(hx,hy,range,theta-halfAngle,theta+halfAngle);}
      else{
        c.moveTo(hx-dy*halfWidth,hy+dx*halfWidth);
        c.lineTo(hx+dx*range-dy*halfWidth,hy+dy*range+dx*halfWidth);
        c.lineTo(hx+dx*range+dy*halfWidth,hy+dy*range-dx*halfWidth);
        c.lineTo(hx+dy*halfWidth,hy-dx*halfWidth);
      }
      c.closePath();c.fill();c.stroke();
      c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+dx*range,hy+dy*range);c.stroke();
    }else{
      c.beginPath();c.arc(target.x,target.y,aim.r,0,Math.PI*2);c.fill();c.stroke();
      c.beginPath();c.arc(target.x,target.y,.22,0,Math.PI*2);c.stroke();
    }
    if(aim.direction){
      const area=directionalImpact(g.ability(aim.key)!,g.hero.skills[aim.key]??0,g.raidAim,hero,target,g.c.map.size/2-1);
      if(area){c.strokeStyle='#d5a9ff';c.fillStyle='rgba(175,130,255,.18)';c.beginPath();c.arc(area.x,area.y,area.r,0,Math.PI*2);c.fill();c.stroke();}
    }
    c.restore();
  }
  for (const z of sh.zones) { c.fillStyle = 'rgba(160,220,255,.18)'; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 7); c.fill(); }
  for (const d of sh.delayed) {
    if(d.radius>0){
      c.save();
      c.strokeStyle='#d6b5ff';c.fillStyle='rgba(175,130,255,.14)';c.lineWidth=.24;
      c.beginPath();c.arc(d.x,d.y,d.radius,0,Math.PI*2);c.fill();c.stroke();
      if(d.progress!==null){
        c.strokeStyle='#f0ddff';c.lineWidth=.45;c.beginPath();
        c.arc(d.x,d.y,d.radius,0-Math.PI/2,d.progress*Math.PI*2-Math.PI/2);c.stroke();
      }
      c.restore();
    }else{
      c.strokeStyle='#d6b5ff';c.lineWidth=.2;c.beginPath();c.arc(d.x,d.y,.24,0,Math.PI*2);c.stroke();
    }
  }
  const focused=g.focusedEnemy();
  for (let order = 0; order < w.n; order++) {
    const i=localHeroPaintIndex(order,w.n,g.heroId);
    if (!w.alive[i]) continue;
    const x = w.x[i], y = w.y[i], r = w.r[i], k = w.kind[i];
    if(m.trainingArena&&k===KIND.bastion)continue;
    if(i===focused){c.save();c.strokeStyle='#ffed9b';c.lineWidth=.24;c.beginPath();c.arc(x,y,r+.45,0,Math.PI*2);c.stroke();c.restore();}
    if (k === KIND.hero && g.stealthT > 0) c.globalAlpha = 0.35;
    drawUnit2d(c,g,i); c.globalAlpha=1;
    if (k === KIND.hero && g.shieldT > 0 && g.shield > 0) { c.strokeStyle = '#f2e08a'; c.lineWidth = 0.18; c.beginPath(); c.arc(x, y, r + 0.35, 0, 7); c.stroke(); }
    if ((k === KIND.hero || k === KIND.bastion) && g.invulnT > 0 && (k === KIND.hero || g.invulnBastion)) { c.strokeStyle = '#fff6c0'; c.lineWidth = 0.3; c.beginPath(); c.arc(x, y, r + 0.6, 0, 7); c.stroke(); }
    if (w.flags[i] & FLAG.elite) { c.strokeStyle = '#f2c14e'; c.lineWidth = 0.15; c.beginPath(); c.arc(x,y,r+.25,0,Math.PI*2); c.stroke(); }
    if (w.stun[i] > 0) { c.fillStyle = '#ffe96a'; c.fillText('★', x, y - r - 0.6); }
    if (w.slowT[i] > 0) { c.strokeStyle = '#9fd8ff'; c.lineWidth = 0.12; c.beginPath(); c.arc(x, y, r + 0.2, 0, 7); c.stroke(); }
    if (w.hp[i] < w.maxHp[i] || k !== KIND.enemy) {
      const bw = Math.max(1.6, r * 2.2), by=y-(k===KIND.hero?heroArtSize(r)*1.36:r)-.30; c.fillStyle = '#000'; c.fillRect(x - bw / 2, by, bw, 0.3);
      c.fillStyle = k === KIND.enemy ? '#e0553d' : '#5ccf6a'; c.fillRect(x - bw / 2, by, bw * w.hp[i] / w.maxHp[i], 0.3);
    }
    if(k===KIND.enemy&&!(w.flags[i]&(FLAG.neutral|FLAG.boss))){
      const role=enemyPriority(g.c.enemies[g.enemyTypes[w.type[i]]],g.enemyRegenAura(i));if(role)drawEnemyPriority(c,role,x,y-r-1.38,.64);
    }
  }
  c.fillStyle = '#fff'; for (const p of sh.projectiles) { c.beginPath(); c.arc(p.x, p.y, 0.18, 0, 7); c.fill(); }
  c.fillStyle = '#ffb050'; for (const p of sh.missiles) { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
  for (const r of rings) { c.globalAlpha = r.t * 2; c.strokeStyle = r.c; c.lineWidth = 0.25; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 7); c.stroke(); } c.globalAlpha = 1;
  c.font = 'bold 0.9px sans-serif';
  for (const f of float) { c.globalAlpha = Math.min(1, f.t * 2); c.fillStyle = f.c; c.fillText(f.s, f.x, f.y); } c.globalAlpha = 1;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPartyBarrierMarks(c,g,(x,y)=>({x:W/2+(x-hx)*s,y:H/2+(y-hy)*s}));
  drawRescueMarks(c,g,(x,y)=>({x:W/2+(x-hx)*s,y:H/2+(y-hy)*s}));
  if(fifth?.g===game)drawFifthMarkers(c,(x,y)=>({x:W/2+(x-hx)*s,y:H/2+(y-hy)*s}));
  if(g.raidTactics)drawRaidPanels(c,g,(x,y)=>({x:W/2+(x-hx)*s,y:H/2+(y-hy)*s}));
  drawJoy(c);
}
// ---------- shop panel and inventory ----------
const SHOP_NAME: Record<string, string> = { xp_altar: 'Опыт', training: 'Статы', forge: 'Кузница', arcane: 'Таверна магов', bastion: 'Бастион' };
const STAT_NAME = { str: 'Сила', agi: 'Ловкость', int: 'Интеллект' } as const;
const TOWER_NAME: Record<TowerKind, [string, string]> = { arrow: ['Стрелковая башня', 'быстрые выстрелы'], fire: ['Огненная башня', 'поджигает врагов'], ice: ['Ледяная башня', 'замедляет врагов'], poison: ['Ядовитая башня', 'отравляет надолго'] };
const BU_NAME: Record<BastionUpgrade, string> = { hp: 'Прочность', armor: 'Броня +3', dps: 'Урон атаки +30%', repair: 'Починка +25%' };
let shopKey = '', shopOpen: string | null = null, shopWant: string | null = null;
// At high speed income and cooldown updates rebuild shop rows frequently. Keep the
// actual pressed action stable through the native click, while simulation continues.
const shopPointers=new Set<number>();let shopReleaseUntil=0;
let shopPress:{game:Game;shop:string;act:string;price?:number;pointerId:number}|null=null;
$('shop').addEventListener('pointerdown',e=>{
  if(!game||!shopOpen)return;shopPointers.add(e.pointerId);shopReleaseUntil=0;
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-act]');
  if(e.isPrimary||!shopPress)shopPress=b&&!b.disabled?{game,shop:shopOpen,act:b.dataset.act!,price:b.dataset.price===undefined?undefined:Number(b.dataset.price),pointerId:e.pointerId}:null;
});
addEventListener('pointerup',e=>{
  if(shopPointers.delete(e.pointerId)&&shopPress?.pointerId===e.pointerId)shopReleaseUntil=performance.now()+350;
},true);
addEventListener('pointercancel',e=>{shopPointers.delete(e.pointerId);if(shopPress?.pointerId===e.pointerId){shopPress=null;shopReleaseUntil=0;}},true);
addEventListener('blur',()=>{shopPointers.clear();shopPress=null;shopReleaseUntil=0;});
const ELEM_NAME: Record<string, string> = { fire: 'огонь: поджог', poison: 'яд: долгий урон', ice: 'лёд: замедление', freeze: 'мороз: шанс заморозить' };
const SHOP_ICON: Record<string, string> = { xp_altar: ui('book'), training: ui('fist'), forge: ui('anvil'), arcane: ui('orb'), bastion: ui('castle') };
/** Shops open only on a tap: on the building itself or on the button that appears beside it. */
const shopButtons = ['bastion', 'forge', 'arcane', 'training', 'xp_altar'].map(id => {
  const button = document.createElement('button');
  button.innerHTML = SHOP_ICON[id];
  button.title = SHOP_NAME[id]; button.setAttribute('aria-label', SHOP_NAME[id]);
  // A second finger on a held joystick does not synthesize a click.
  button.onpointerdown = e => {
    if (e.pointerType === 'touch' && !e.isPrimary) { e.preventDefault(); openShop(id); }
  };
  button.onclick = () => openShop(id);
  $('plaza').append(button);
  return { id, button };
});
// Reuse the same user-initiated shop action from the battlefield and tutorial.
function approachShop(s:{id:string;x:number;y:number;r:number}){
  const g=game;
  if(!g||!g.w.alive[g.heroId]||g.state!=='playing')return false;
  if(g.atShop(s.id,true)){
    if(groundGuide?.game===g||g.displayedHeroRoute().length){const h=g.heroId,w=g.w;sendCmd({t:'moveTo',x:w.x[h],y:w.y[h]});}
    openShop(s.id);return true;
  }
  const w=g.w,h=g.heroId,l=Math.hypot(w.x[h]-s.x,w.y[h]-s.y)||1,k=Math.max(0,s.r-1.2)/l;
  const target={x:s.x+(w.x[h]-s.x)*k,y:s.y+(w.y[h]-s.y)*k};
  const accept=(p:{x:number;y:number})=>Math.hypot(p.x-s.x,p.y-s.y)<=s.r-.05;
  if(!moveToGround(g,target,accept))return false;
  shopWant=s.id;return true;
}
function approachBastionShop(){
  const g=game;if(!g||paused||g.state!=='playing'||!g.w.alive[g.heroId]||!$('settings').hidden||!$('storyOv').hidden)return false;
  const w=g.w,b=g.bastionId;
  if(!w.alive[b])return false;
  if(shopOpen&&shopOpen!=='bastion'){shopOpen=null;shopKey='';}
  return approachShop({id:'bastion',x:w.x[b],y:w.y[b],r:w.r[b]+g.c.map.bastion.shopRadius});
}
$('cBast').onclick=approachBastionShop;
$('cBast').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();approachBastionShop();}});
function openShop(id: string) {
  if (!game?.atShop(id, true)||game.academy) return;
  $('shop').scrollTop = 0;clearShopRouteTip();
  shopOpen = id; shopWant = null; shopKey = ''; renderShop();
}
/** The shop under a world point (its yard or the Bastion's walls), or null. */
function shopAt(p: { x: number; y: number }): { id: string; x: number; y: number; r: number } | null {
  const g = game!, w = g.w, b = g.bastionId;
  for (const s of g.c.map.shops) {
    const house=housePos(s);
    if(Math.hypot(p.x-s.x,p.y-s.y)<=s.radius+0.5||
      Math.hypot(p.x-house.x,p.y-house.y)<=2.5)return {id:s.id,x:s.x,y:s.y,r:s.radius};
  }
  if (Math.hypot(p.x - w.x[b], p.y - w.y[b]) <= w.r[b] + 1) return { id: 'bastion', x: w.x[b], y: w.y[b], r: w.r[b] + g.c.map.bastion.shopRadius };
  return null;
}
function modsText(m: Record<string, number> = {}) {
  const n: Record<string, string> = { splash: 'урон по площади', splashRadius: 'радиус площади', damage: 'урон', armor: 'броня', str: 'СИЛ', agi: 'ЛОВ', int: 'ИНТ', hpRegen: 'ОЗ/с', manaRegen: 'мана/с', moveSpeed: 'бег', crit: 'крит', critMultSet: 'крит ×', lifesteal: 'вампиризм', spellVamp: 'магический вампиризм', spellPower: 'сила умений', cdr: 'перезарядка', attackSpeed: 'скор. атаки', bastionArmorAura: 'аура брони', bash: 'микро-баш' };
  const percent = new Set(['splash', 'crit', 'lifesteal', 'spellVamp', 'spellPower', 'cdr', 'attackSpeed', 'bash']);
  return Object.entries(m).map(([k, v]) => `${n[k] ?? k} ${k === 'critMultSet' ? v : (k === 'cdr' ? '−' : '+') + (percent.has(k) ? Number((v * 100).toFixed(1)) + '%' : v)}`).join(', ');
}
let equipmentStyleGame:Game|null=null,equipmentStyleHero='';
function equipmentStyleName(style:EquipmentStyle){return {balanced:F('Баланс','Balanced'),assault:F('Штурм','Assault'),guardian:F('Страж','Guardian')}[style];}
function equipmentStyleDetail(style:EquipmentStyle,primary:'str'|'agi'|'int'){
 return style==='balanced'?F('Универсальный комплект','All-round loadout'):
 style==='assault'?primary==='int'?F('Усиление заклинаний, меньше контроля и защиты','More spell output, less control and defense'):F('Больше урона, меньше защиты','More damage, less defense'):
 F('Живучесть и защита Бастиона, меньше урона','Survival and Bastion protection, less damage');
}
function syncEquipmentStyle(g:Game){
 const hero=g.heroClassOf(g.cur);
 if(equipmentStyleGame===g&&equipmentStyleHero===hero)return;
 equipmentStyleGame=g;equipmentStyleHero=hero;g.equipmentStyle=g.autoGear?.style??(g.expedition?.friendChallenge!==undefined?'balanced':heroBuild(loadExpedition(),hero).style??'balanced');
}
function equipmentKeep(g:Game){return g.equipmentStyle==='balanced'?undefined:g.equipmentRoute().map(i=>i.id);}
function renderShop() {
  const g = game!, near = g.nearShop();
  if (shopWant && g.atShop(shopWant, true)) {
    const activate=repairActivation.arrive(g,shopWant);
    const id=shopWant;shopWant=null;
    if(!net){const h=g.heroId,w=g.w;sendCmd({t:'moveTo',x:w.x[h],y:w.y[h]});}
    if(activate){sendCmd({t:'autoRepair',on:true});tip(F('Авторемонт включён.','Auto-repair enabled.'),3);}else{$('shop').scrollTop = 0;clearShopRouteTip(); shopOpen = id;}
  }
  const plaza = g.inPlaza();
  if (!g.w.alive[g.heroId] || g.state !== 'playing') shopOpen = shopWant = null;
  const shortcuts = $('plaza');
  shortcuts.hidden = g.state !== 'playing' || !!shopOpen || (!plaza && !near);
  if (!shortcuts.hidden) {
    for (const { id, button } of shopButtons)
      button.hidden = !g.atShop(id, true);
  }
  syncEquipmentStyle(g);
  const sh = shopOpen as ShopId | null;
  { const b = $('shopBtn'), want = !touch && !plaza && near && !shopOpen ? near : ''; if (b.dataset.s !== want) { b.dataset.s = want; b.hidden = !want; if (want) b.innerHTML = `${SHOP_ICON[want] ?? ''}${SHOP_NAME[want]}`; } }
  const canTrade = !!sh && g.atShop(sh, true);
  const guardHealth=sh==='bastion'?guardReadiness(g):null;
  const key = [sh, g.equipmentStyle, settings.inv, g.chapter.id, g.shopChapter, canTrade, Math.floor(g.gold), g.hero.items.join(','), g.hero.backpack.join(','), JSON.stringify(g.hero.itemLevels), JSON.stringify(g.hero.reforges??{}), JSON.stringify(g.hero.statBuys), JSON.stringify(g.hero.pointStats), JSON.stringify(g.hero.bookStats), JSON.stringify(g.hero.skills), JSON.stringify(g.hero.talents), g.hero.boons?.join(','), Object.values(g.itemCds).map(v => Math.ceil(v)).join(','), JSON.stringify(g.hero.stacks), g.tomesThisWave, g.hero.level, g.autoRepair,g.repairsThisWave,g.autoBuilderOwner,g.builderComplete,g.builderEligible(),g.builderPlan()?.kind,g.towerLevel,JSON.stringify(g.autoGear), g.wave, JSON.stringify(g.bastionLevels), Math.round(g.w.hp[g.bastionId] / 100), g.towersAlive(), g.towerLevel, g.guards.size, JSON.stringify(guardHealth?.guards)].join('|');
  if (key === shopKey) return;
  const el = $('shop');
  if(sh&&(shopPointers.size||performance.now()<shopReleaseUntil)&&el.dataset.shopKind===sh&&!el.hidden)return;
  shopKey = key;
  const active=document.activeElement;
  const shopChanged=el.dataset.shopKind!==sh;
  const savedFocus=sh&&el.dataset.shopKind===sh&&active instanceof HTMLButtonElement&&el.contains(active)?active.dataset.act:null;
  const savedFocusY=savedFocus&&active?active.getBoundingClientRect().y-el.getBoundingClientRect().y:null;
  el.dataset.shopKind=sh??'';

  // inventory: ITEM_SLOTS slots; tap = use a consumable, × = sell (in an open shop)
  $('inv').innerHTML = `<div class="invh">Надето <b>${g.hero.items.length}/${ITEM_SLOTS}</b></div>` + Array.from({ length: ITEM_SLOTS }, (_, i) => {
    const id = g.hero.items[i], it = id ? g.item(id) : undefined;
    const lv = id ? g.hero.itemLevels[id] ?? 1 : 1, cd = id ? Math.ceil(g.itemCds[id] ?? 0) : 0, rank=id?g.reforgeInfo(id)?.rank??0:0;
    return `<div class="slot${it ? ' t' + (it.tier ?? 1) : ' empty'}${it?.active ? ' act' : ''}${it?.active && cd <= 0 ? ' ready' : ''}" data-i="${i}" title="${it?escapeHtml(t(it.name)+F(' · ПКМ: детали',' · Right-click: details')+(it.active||it.consumable?' · '+F('Клавиша ','Key ')+ITEM_HOTKEYS[i].slice(3):'')):''}">${it ? `${itemIcon(id, it.tier)}${lv > 1 ? `<s class="ilv">${lv}</s>` : ''}${rank?`<s class="reforgeMark" title="${F('Закалка','Reforge')}: ${rank}/5">◆${rank}</s>`:''}${it.consumable ? `<b>${g.hero.stacks[id]}</b>` : cd > 0 ? `<b>${cd}</b>` : ''}${sh && sh !== 'bastion' ? `<i data-sell="${i}" title="Продать за ${g.sellPrice(i)} з.">×</i>` : `<i data-bp="${i}" class="bp">↓</i>`}` : ''}</div>`;
  }).join('') + `<div class="pack"><span>Рюкзак <b>${g.hero.backpack.length}/${PACK_SLOTS}</b> · без бонусов</span>${Array.from({ length: PACK_SLOTS }, (_, i) => i).map(i => { const id = g.hero.backpack[i]; return `<u data-from="${i}" title="${id ? g.item(id)!.name : ''}">${id ? itemIcon(id, g.item(id)!.tier) : ''}</u>`; }).join('')}</div>`;
  { const ready = g.hero.items.some(id => id && g.item(id)?.active && !(g.itemCds[id] > 0));
    const pill=$('invN'), count=settings.inv || sh ? '' : `${g.hero.items.length}/${ITEM_SLOTS}`;
    if (pill.textContent !== count) pill.textContent = count;
    pill.classList.toggle('ready-item',ready);
    document.body.classList.toggle('invForce', !!sh); } // with a shop open the items are shown too (to sell or move)
  if (!sh) { el.hidden = true; return; }
  el.hidden = false;
  let rows = '';
  const btn = (act: string, label: string, price: number | null, ok = true) => `<button data-act="${act}" ${price==null||!/^(tome|book|stat|bu|guard|tw|twup)(:|$)/.test(act)?'':'data-price="'+price+'"'} ${!canTrade || price == null || !ok || g.gold < price ? 'disabled' : ''}>${label}<small>${price == null ? 'максимум' : price + ' з.'}</small></button>`;
  const owned = (id: string) => g.hero.items.includes(id) || g.hero.backpack.includes(id);
  const tierName = ['', '', 'составной · ', 'легендарный · ', 'мифический · ', 'божественный · ', 'первородный · ', 'солнечный · '];
  const pool = [...g.hero.items, ...g.hero.backpack],keep=equipmentKeep(g);
  const readyCache=new Map<string,boolean>();
  const ready = (i: typeof content.items[number]) => {const cached=readyCache.get(i.id);if(cached!==undefined)return cached;const use=i.recipe?g.recipePlan(i,keep).use:[];const ok=!!i.recipe&&i.recipe.components.every(c=>use.includes(c));readyCache.set(i.id,ok);return ok;};
  const head = (t: number) => `<div class="thead">${['', 'Базовые', 'Составные', 'Легендарные', 'Мифические', 'Божественные', 'Первородные', 'Солнечные'][t]}</div>`;
  let lastTier = 0;
  const recHere = sh === 'forge' || sh === 'arcane' ? g.recommendations(sh, true) : [];
  const goals = recHere.map(i => i.id);
  const parts = new Set<string>(); const walk = (id: string) => { const it = g.item(id); for (const c of it?.recipe?.components ?? []) { parts.add(c); walk(c); } }; goals.forEach(walk);
  const recTag = (id: string) => goals.includes(id) ? ' <span class="rec">★</span>' : !owned(id) && parts.has(id) ? ' <span class="rec part">часть ★</span>' : '';
  const shopItem = (i: typeof content.items[number]) => {
    const lv = g.hero.itemLevels[i.id] ?? 1, up = i.levels && owned(i.id);
    const plan = !up && i.recipe ? g.recipePlan(i,keep) : null;
    const purchase=purchasePreview(g,i,keep),price=purchase.cost;
    const netStats=purchaseStatDelta(g,i,purchase);
    const title = up ? `${t(i.name)} → ${F('ур.','lv.')} ${Math.min(lv + 1, i.levels!.max)}` : t(i.name);
    const info = `${i.element ? ELEM_NAME[i.element] + ' · ' : ''}${tierName[i.tier ?? 1]}${i.recipe ? 'из: ' + i.recipe.components.map(c => `<span class="ci">${itemIcon(c, g.item(c)!.tier)}</span>${g.item(c)!.name}`).join(' + ') + '. ' : ''}${i.id===MANA_DRAUGHT&&g.manaBelt?F('250 маны за 5 с · отдельный подсумок '+g.manaDraughts()+'/'+MANA_BELT_MAX+' · откат '+MANA_BELT_COOLDOWN+' с','250 mana over 5s · separate pouch '+g.manaDraughts()+'/'+MANA_BELT_MAX+' · cooldown '+MANA_BELT_COOLDOWN+'s')+(g.manaDraughtAllowance()===null?'':F(' · Осталось купить: ',' · Purchases left: ')+g.manaDraughtAllowance()):i.id === RETURN_SCROLL ? `К бастиону за ${RETURN_CHANNEL.toLocaleString(displayLocale())} с. Движение и урон прерывают. Перезарядка ${RETURN_COOLDOWN} с · до ${i.stack} в стопке${g.scrollBelt?F(' · отдельный подсумок '+g.returnScrolls()+'/'+i.stack,' · separate pouch '+g.returnScrolls()+'/'+i.stack):''}` : i.consumable ? 'расходник' : modsText(i.mods as Record<string, number>)}${BOOTS.has(i.id) ? ' · скорость только от лучшей пары' : ''}${i.active ? '. Активный' : ''}`;
    const replaced = plan?.use.length === 1 && i.recipe?.components.length === 1 && plan.use[0] === i.recipe.components[0] ? g.item(plan.use[0]) : undefined;
    const lostActive = replaced?.active && !i.active;
    const lostBonus = replaced ? Object.fromEntries(Object.entries(replaced.mods ?? {}).filter(([k, v]) => ((i.mods as Record<string, number> | undefined)?.[k] ?? 0) < v).map(([k, v]) => [k, v])) : {};
    const warning = lostActive || Object.keys(lostBonus).length ? `<em class="rdy">При замене: ${lostActive ? 'пропадёт активное умение' : 'часть бонусов исходного предмета снизится'}</em>` : '';
    const upgrade = up && lv < i.levels!.max ? `<em>На следующем уровне: ${modsText(i.levels!.perLevel)}</em>` : '';
    const reason=purchase.block?{maxed:F('Все уровни куплены','All levels bought'),unique:F('Уже есть уникальный предмет','Unique item already owned'),stack:F('Стопка заполнена','Stack is full'),supply:F('Запас зелий на этот поход исчерпан','Potion supply for this expedition exhausted'),boots:F('Уже есть обувь: улучшите или продайте её','Boots owned: upgrade or sell them'),slots:!g.expedition?(g.hero.backpack.length<PACK_SLOTS?F('Нет свободного слота. Уберите предмет в рюкзак через меню выше.','No free slot. Move an item to backpack from the menu above.'):F('Экипировка и рюкзак заполнены.','Equipment and backpack are full.')):F('Нет свободного слота для результата','No free slot for the result')}[purchase.block]:'';
    const recipeDetails=plan?'<em class="purchaseBreakdown" data-recipe-total="'+purchase.cost+'">'+escapeHtml(F('Полная цена: ','Total cost: ')+purchase.cost+F(' з. = сборка ',' g = assembly ')+purchase.fee+F(' + недостающие части ',' + missing parts ')+purchase.missing)+(purchase.use.length?' · '+escapeHtml(F('Будут использованы: ','Will consume: ')+purchase.use.map(id=>t(g.item(id)?.name??id)).join(', ')):'')+'</em>':'';
    const slotDetails=reason?'<em class="purchaseBlock">'+escapeHtml(reason)+'</em>':purchase.destination==='backpack'?'<em class="purchaseBreakdown">'+escapeHtml(F('Предмет попадёт в рюкзак ','Item goes to backpack ')+purchase.packed+'/'+PACK_SLOTS)+'</em>':plan?'<em class="purchaseBreakdown">'+F('После покупки: ','After purchase: ')+purchase.equipped+'/'+ITEM_SLOTS+' · '+F('рюкзак ','backpack ')+purchase.packed+'/'+PACK_SLOTS+'</em>':'';
    return btn('buy:' + i.id, `<span class="irow">${itemIcon(i.id, i.tier)}<span>${title}${recTag(i.id)}${ready(i) ? ' <span class="rdy">собрать</span>' : plan && plan.use.length ? ' <span class="rdy">дешевле</span>' : ''}</span></span><em>${info}</em>${upgrade}${warning}${recipeDetails}${slotDetails}${netStats?previewNet(netStats):''}`, price, !purchase.block&&!(i.id===MANA_DRAUGHT&&g.manaBelt&&!g.inPlaza()&&g.nearShop()!==i.shop));
  };
  const previewGain=(choice:QuickBuyChoice)=>{
    const specs:readonly [keyof QuickBuyChoice['delta'],string,string,number][]=[
      ['damage','Урон','Damage',1],['hp','Здоровье','Health',1],['armor','Броня','Armor',1],
      ['attackSpeed','Скорость атак','Attack speed',100],['spellPower','Сила умений','Spell power',100],
      ['maxMana','Мана','Mana',1],['moveSpeed','Скорость бега','Move speed',1],
      ['crit','Крит. шанс','Crit chance',100],['lifesteal','Вампиризм','Life steal',100],['spellVamp','Маг. вампиризм','Spell vamp',100],
      ['cdr','Откат умений','Cooldown reduction',100],['hpRegen','Реген. ОЗ','HP regen',1],['manaRegen','Реген. маны','Mana regen',1],
      ['str','СИЛ','STR',1],['agi','ЛОВ','AGI',1],['int','ИНТ','INT',1],['bastionArmorAura','Броня базы','Bastion armor',1]
    ];
    const priorities=g.hero.def.primary==='int'?['spellPower','maxMana','cdr']:g.hero.def.primary==='agi'?['damage','attackSpeed','crit']:['damage','hp','armor'];
    const order=[...specs].sort((a,b)=>{
      const priority=(k:string)=>{const i=priorities.indexOf(k);return i<0?99:i;};
      return priority(a[0])-priority(b[0]);
    });
    const gains=order.filter(([key])=>(choice.delta[key]??0)>1e-6).slice(0,3).map(([key,ru,en,mul])=>{
      const n=(choice.delta[key]??0)*mul;
      return `<span data-delta="${key}" data-value="${choice.delta[key]}">${F(ru,en)} +${n.toLocaleString(displayLocale(),{maximumFractionDigits:1})}${mul===100?F(' п.п.',' pp'):''}</span>`;
    });
    if(choice.item.active&&choice.kind!=='upgrade'&&gains.length<3)gains.push(`<span>${F('Активное умение','Active skill')}</span>`);
    return gains.length?`<em class="quickDelta">${gains.join(' · ')}</em>`:'';
  };
  const previewNet=(delta:QuickBuyChoice['delta'])=>{
    const specs:readonly [keyof QuickBuyChoice['delta'],string,string,number][]=[['str','СИЛ','STR',1],['agi','ЛОВ','AGI',1],['int','ИНТ','INT',1],['hp','ОЗ','HP',1],['damage','Урон','Damage',1],['armor','Броня','Armor',1],['spellPower','Сила умений','Spell power',100],['attackSpeed','Скорость атак','Attack speed',100],['maxMana','Мана','Mana',1],['moveSpeed','Бег','Move speed',1],['crit','Крит','Crit',100],['lifesteal','Вампиризм','Life steal',100],['spellVamp','Маг. вампиризм','Spell vamp',100],['cdr','Откат','Cooldown reduction',100],['hpRegen','Реген. ОЗ','HP regen',1],['manaRegen','Реген. маны','Mana regen',1],['bastionArmorAura','Броня базы','Bastion armor',1],['bash','Оглушение','Bash',100],['splash','Урон по области','Splash',100],['splashRadius','Радиус','Splash radius',1],['critMult','Множитель крита','Crit multiplier',1]];
    const primary=g.hero.def.primary,priority=primary==='int'?['int','spellPower','maxMana','cdr']:primary==='agi'?['agi','damage','attackSpeed','crit']:['str','damage','hp','armor'];
    const rows=specs.filter(([key])=>Math.abs(delta[key]??0)>1e-6).sort((a,b)=>{
      const n=(k:string)=>priority.includes(k)?priority.indexOf(k):99;return n(a[0])-n(b[0]);});
    if(!rows.length)return '<em class="purchaseNet">'+F('Надетые характеристики не изменятся','Equipped stats unchanged')+'</em>';
    const chosen=[...rows.filter(([k])=>(delta[k]??0)>0).slice(0,3),...rows.filter(([k])=>(delta[k]??0)<0).slice(0,3)];
    return '<em class="purchaseNet">'+F('Итог после покупки: ','Net after purchase: ')+chosen.map(([k,ru,en,m])=>{const v=delta[k]!,n=v*m;return '<span data-net-stat="'+k+'" data-net-value="'+v+'" style="color:'+(v<0?'#ff987d':'#a7df9e')+'">'+F(ru,en)+' '+(n>0?'+':'')+n.toLocaleString(displayLocale(),{maximumFractionDigits:2})+(m===100?F(' п.п.',' pp'):'')+'</span>';}).join(' · ')+(rows.length>chosen.length?' · +'+(rows.length-chosen.length):'')+'</em>';
  };
  const quickEligible=!g.raidGear&&(sh==='forge'||sh==='arcane');
  const pick=quickEligible?pickQuickBuy(g,sh as 'forge'|'arcane',true):null;
  const preferRole=(item:typeof content.items[number])=>fitsStoryRole(item,g.hero.def.primary);
  const needsRole=!pick||!preferRole(pick.item);
  const rolePick=needsRole&&quickEligible?pickQuickBuy(g,sh as 'forge'|'arcane',true,preferRole):null;
  const roleRow=rolePick?btn('quickRole:'+rolePick.item.id+':'+rolePick.cost,
    `<span class="irow">${itemIcon(rolePick.item.id,rolePick.item.tier)}<span>${F('Выбор под роль','Role option')}<em>${escapeHtml(t(rolePick.item.name))} · ${F('развивает сильную сторону героя','improves the hero’s role')}</em>${previewGain(rolePick)}</span></span>`,rolePick.cost):'';
  const offRole=needsRole&&!rolePick&&quickEligible?pickStoryCrossShop(g,sh as 'forge'|'arcane'):null;
  const quickElsewhere=offRole?btn('quickOther:'+offRole.item.id+':'+offRole.cost,
    `<span class="irow">${itemIcon(offRole.item.id,offRole.item.tier)}<span>${offRole.kind==='upgrade'?F('Улучшить','Upgrade'):F('Купить','Buy')}: ${escapeHtml(t(offRole.item.name))}<em>${offRole.shop==='forge'?F('Из кузницы','From the forge'):F('Из таверны магов','From the mage shop')}</em>${previewGain(offRole)}</span></span>`,offRole.cost):'';
  const worn=g.hero.items.length>=6&&quickEligible&&
    pick?.kind!=='upgrade'&&rolePick?.kind!=='upgrade'&&offRole?.kind!=='upgrade'?pickStoryWornUpgrade(g,sh as 'forge'|'arcane'):null;
  const upgradeRow=worn?btn('quickWorn:'+worn.item.id+':'+worn.cost,
    `<span class="irow">${itemIcon(worn.item.id,worn.item.tier)}<span>${F('Улучшить надетое','Upgrade equipped')}<em>${escapeHtml(t(worn.item.name))} · ${F('ур.','lv.')}${(g.hero.itemLevels[worn.item.id]??1)+1}</em>${previewGain(worn)}</span></span>`,worn.cost):'';
  const future=!pick&&!rolePick&&!offRole&&!worn&&quickEligible&&canTrade?nextQuickBuy(g,sh as 'forge'|'arcane'):null;
  const waitGear=future? `<div class="quickWait" role="status" data-price="${future.cost}"><span class="irow">${itemIcon(future.item.id,future.item.tier)}<span><b>${F('Следующая покупка','Next purchase')}: ${escapeHtml(t(future.item.name))}</b><em>${F('Не хватает','Need')} ${Math.ceil(future.cost-g.gold)} ${F('з.','g')} · ${F('цена','price')} ${future.cost} ${F('з.','g')}</em>${previewGain(future)}</span></span></div>`:
    '<div class="thead">'+F('Быстрая покупка: пока нет подходящей доступной вещи','Quick buy: no suitable item available yet')+'</div>';
  const quick=(sh==='forge'||sh==='arcane') && canTrade ? (pick
    ? btn('quick:'+pick.item.id+':'+pick.cost,`<span class="irow">${itemIcon(pick.item.id,pick.item.tier)}<span>${F('Быстрая покупка','Quick Buy')} <em>${escapeHtml(t(pick.item.name))} · ${pick.kind==='upgrade'?F('улучшить надетое','Upgrade equipped'):pick.kind==='craft'?F('собрать из деталей','Craft from parts'):F('надеть сразу','Equip immediately')}</em>${previewGain(pick)}</span></span>`,pick.cost)
    : future?waitGear:(!rolePick&&!offRole&&!worn?waitGear:'')) + roleRow + quickElsewhere + upgradeRow : '';
  const gearRoute = sh === 'forge' || sh === 'arcane' ? g.equipmentRoute() : [];
  const buildPick=!g.raidGear&&(sh==='forge'||sh==='arcane')?pickLoadoutBuy(g,sh):null;
  const aq=g.autoGear?g.autoGearQuote():null;
  const autoGearRows=gearRoute.length?`<section class="autoGearBox"><b>${F('Снабженец','Quartermaster')}</b><button data-act="autoGearToggle" aria-pressed="${!!g.autoGear}">${g.autoGear?F('Автосборка: вкл','Auto gear: on'):F('Автосборка: выкл','Auto gear: off')}</button>
  <small>${F('Покупает и улучшает вещи выбранной сборки на площади. Не продаёт экипировку. Новый ранг может менять активное умение предмета.','Buys and upgrades your selected loadout at the plaza. Never sells equipment. Higher tiers may change an item’s active skill.')}</small>
  ${g.autoGear?`<small>${F('Сборка','Loadout')}: ${equipmentStyleName(g.autoGear.style)} · ${F('Общий резерв','Total reserve')}: ${aq?.reserve??0} ${F('з.','g')}</small><div class="autoGearReserve" role="group" aria-label="${F('Резерв ремонта','Repair reserve')}">${([0,1,2] as const).map(n=>`<button data-act="autoGearReserve:${n}" aria-pressed="${g.autoGear?.reserve===n}">${n===0?F('Без резерва','No reserve'):F(`${n} ремонт${n===1?'':'а'}`,`${n} repair${n===1?'':'s'}`)}</button>`).join('')}</div><small>${!g.gearSupplyOpen()?F('Ждёт возвращения на площадь.','Waiting for your return to the plaza.'):aq?.choice?F('Следующая покупка: ','Next purchase: ')+escapeHtml(t(aq.choice.item.name))+' · '+aq.choice.cost+' '+F('з.','g'):gearRoute.every(i=>g.hero.items.includes(i.id))?F('Комплект собран. Ждёт доступного улучшения или следующей главы.','Loadout complete. Waiting for an affordable upgrade or the next chapter.'):F('Ждёт золота или безопасного свободного места.','Waiting for gold or a safe inventory slot.')}</small>`:''}</section>`:'';
  const builderNotice=g.autoBuilderReserve()>0?'<small class="quickWait">'+F('Из общего резерва на постройку: ','Construction fund in total reserve: ')+g.autoBuilderReserve()+F(' з.',' g')+'</small>':'';
  const slotRows=g.raidGear&&gearRoute.length?g.expeditionGearSlots(g.equipmentStyle):[];
  const slotQuote=slotRows.length?g.expeditionGearQuote(g.equipmentStyle,g.autoGear?.reserve??(g.autoRepair?1:0)):null;
  const nextSlot=slotQuote?.choice,slotCount=slotRows.filter(r=>r.index>=0).length;
  const packedCount=slotRows.filter(r=>r.packed>=0).length,packedOffer=slotRows.length?packedGearOffer(g):null;
  const packedRow=packedOffer?btn('equipPacked:'+packedOffer.item.id+':'+packedOffer.slot,
    `<span class="irow">${itemIcon(packedOffer.item.id,packedOffer.item.tier)}<span>${F('Надеть из рюкзака','Equip from backpack')}<em>${escapeHtml(t(packedOffer.item.name))} · ${packedOffer.available?F('Уже куплено, бесплатно','Already owned, free'):F('Освободите слот экипировки','Free an equipped slot')}</em></span></span>`,0,packedOffer.available):'';
  const starterCost=slotRows.reduce((n,r)=>n+(r.path[0]?.price??0),0);
  const slotPanel=slotRows.length?`<section class="raidGearPanel"><b>${F('Походный комплект','Expedition loadout')} · ${slotCount}/9${packedCount?F(' · в рюкзаке ',' · packed ')+packedCount:''}</b>
    <small>${F('Девять доступных предметов, затем последовательное улучшение каждого слота.','Nine affordable items, then progressive upgrades in each slot.')} ${F('Базовый набор: ','Starter set: ')}${starterCost} ${F('з.','g')}</small>
    <div class="raidGearSlots">${slotRows.map(r=>{const i=r.current??(r.packed>=0?r.path[r.packed]:r.path[0]);return `<div data-filled="${r.index>=0}" data-packed="${r.packed>=0}" title="${escapeHtml(t(i.name)+(r.packed>=0?F(' · в рюкзаке',' · backpack'):''))}"><span>${itemIcon(i.id,i.tier)}</span><small>${r.packed>=0?'↥'+(r.packed+1):r.index<0?'0':r.index+1}/${r.path.length}</small></div>`}).join('')}</div>
    ${packedRow}
    ${nextSlot?btn('raidGearNext:'+nextSlot.item.id+':'+nextSlot.cost,`<span class="irow">${itemIcon(nextSlot.item.id,nextSlot.item.tier)}<span>${F('Купить следующее','Buy next')}<em>${escapeHtml(t(nextSlot.item.name))} · ${nextSlot.kind==='component'?F('Свободный слот','Empty slot'):F('Улучшение','Upgrade')}</em></span></span>`,nextSlot.cost):'<small>'+F('Жду золота или безопасного слота; ни одной вещи не продам.','Waiting for gold or a safe slot; no gear will be sold.')+'</small>'}
    <small>${F('Резерв на ремонт: ','Repair reserve: ')}${slotQuote?.reserve??0} ${F('з.','g')}</small></section>`:'';
  const replacement=buildPick?.replacement,replaceNotice=replacement?'<em class="purchaseBreakdown">'+escapeHtml(F('Заменит: ','Replaces: ')+t(g.item(replacement.id)?.name??replacement.id))+'</em>'+(replacement.level>1?'<em class="purchaseBlock">'+escapeHtml(F('Оплаченный уровень '+replacement.level+' не переносится','Paid level '+replacement.level+' does not carry over'))+'</em>':'')+(replacement.activeChange==='lost'?'<em class="purchaseBlock">'+F('Пропадёт активное умение исходной вещи','The old active ability will be lost')+'</em>':replacement.activeChange==='replaced'?'<em class="purchaseBlock">'+F('Активное умение изменится','The active ability will change')+'</em>':''):'';
  const buildRows=gearRoute.length?'<section class="loadoutChooser"><b>'+F('Сборка героя','Hero loadout')+'</b><div role="group">'+EQUIPMENT_STYLES.map(style=>`<button data-act="style:${style}" aria-pressed="${g.equipmentStyle===style}">${equipmentStyleName(style)}</button>`).join('')+'</div><small>'+equipmentStyleDetail(g.equipmentStyle,g.hero.def.primary)+'</small>'+
    (g.raidGear?'':buildPick?btn('buildBuy:'+buildPick.item.id+':'+buildPick.cost+':'+buildPick.signature,`<span class="irow">${itemIcon(buildPick.item.id,buildPick.item.tier)}<span>${(replacement?F('Повысить ранг предмета','Upgrade item tier'):F('Собрать комплект','Build loadout'))}<em>${escapeHtml(t(buildPick.item.name))} · ${buildPick.item.shop!==sh?F('Из соседнего магазина','From nearby shop'):F('Следующая цель','Next goal')}${buildPick.cost>g.gold?' · '+F('Не хватает ','Need ')+Math.ceil(buildPick.cost-g.gold):''}</em>${replaceNotice}${previewNet(buildPick.delta)}</span></span>`,buildPick.cost):
      '<small>'+ (gearRoute.every(i=>owned(i.id))?F('Комплект собран. Улучшай надетое.','Loadout completed. Upgrade your gear.'):F('Нет свободного слота или безопасной замены. Вещи не продаются автоматически.','No free slot or safe replacement. Gear is never sold automatically.'))+'</small>')+'</section>':'';
  // Full classic equipment has a free backpack slot but shop inventory normally
  // exposes only Sell. Allow an explicit safe move without closing the shop.
  const spaceOpen=el.querySelector<HTMLDetailsElement>('[data-inventory-space]')?.open??false;
  const inventorySpace=!g.expedition&&(sh==='forge'||sh==='arcane')&&g.hero.items.length>=ITEM_SLOTS&&g.hero.backpack.length<PACK_SLOTS?'<details data-inventory-space class="autoGearBox" '+(spaceOpen?'open':'')+'><summary>'+F('Освободить слот · в рюкзак (без продажи)','Free a slot · move to backpack (no sale)')+'</summary><small>'+F('Рюкзак ','Backpack ')+g.hero.backpack.length+'/'+PACK_SLOTS+' · '+F('Надетые бонусы выбранной вещи перестанут действовать.','The selected item will stop giving equipped bonuses.')+'</small>'+g.hero.items.map((id,slot)=>btn('packSlot:'+slot+':'+id,'<span class="irow">'+itemIcon(id,g.item(id)?.tier)+'<span>'+escapeHtml(t(g.item(id)?.name??id))+F(' · в рюкзак',' · to backpack')+'</span></span>',0)).join('')+'</details>':'';
  const routeOpen = el.querySelector<HTMLDetailsElement>('.gearRoute')?.open ?? false;
  const pathDetails=slotRows.length?`<details class="gearRoute" ${routeOpen?'open':''}><summary>${F('Девять путей улучшения','Nine upgrade paths')}</summary><ol>${slotRows.map(r=>`<li>${r.path.map((i,k)=>`<span class="${r.index===k?'raidGearWorn':''}">${escapeHtml(t(i.name))}</span>`).join(' → ')}</li>`).join('')}</ol></details>`:'';
  const routeRows = gearRoute.length ? `<details class="gearRoute" ${routeOpen?'open':''}><summary>План экипировки · ${gearRoute.filter(i=>g.hero.items.includes(i.id)).length}/${gearRoute.length}</summary>
    <ol>${gearRoute.map(i=>`<li>${escapeHtml(i.name)} <small>${g.hero.items.includes(i.id)?'Надето':g.hero.backpack.includes(i.id)?'В рюкзаке':'Цель'}</small></li>`).join('')}</ol></details>` : '';
  const familyItems=new Map<string,NonNullable<ReturnType<Game['reforgeInfo']>>>();
  if(sh==='forge'||sh==='arcane')for(const id of g.hero.items){
    const info=g.reforgeInfo(id);if(!info)continue;
    const family=reforgeFamily(g.c.items,id),old=familyItems.get(family);
    if(!old||(info.item.tier??1)>(old.item.tier??1))familyItems.set(family,info);
  }
  const reforges=[...familyItems.values()];
  const candidates=reforges.filter(r=>r.cost!==null&&g.atShop(r.item.shop,true)).sort((a,b)=>a.rank-b.rank||a.cost!-b.cost!);
  const nextReforge=candidates.find(r=>r.cost!<=g.gold)??candidates[0];
  const reforgeQuick=nextReforge?btn('reforge:'+nextReforge.item.id+':'+nextReforge.cost,
    `<span class="irow">${itemIcon(nextReforge.item.id,nextReforge.item.tier)}<span>${F('Закалить следующее','Reforge next')}<em>${escapeHtml(t(nextReforge.item.name))} · ◆ ${nextReforge.rank+1}/5</em><em>${modsText(nextReforge.next)}</em></span></span>`,nextReforge.cost):'';
  const reforgeOpen=el.querySelector<HTMLDetailsElement>('.gearReforge')?.open??false;
  const reforgeRows=reforges.length?`<details class="gearReforge" ${reforgeOpen?'open':''}><summary>${F('Закалка снаряжения','Equipment reforging')} · ${reforges.reduce((n,r)=>n+r.rank,0)}/${reforges.length*5}</summary>
    <small>${F('В этой главе доступен ранг','Chapter unlock: rank')} ${reforges[0].cap}/5. ${F('Каждый ранг: +5% выбранных базовых бонусов. Сохраняется при улучшении предмета в следующей главе. Закалённые части другого семейства не расходуются.','Each rank: +5% to selected base bonuses. Carries into the next chapter’s upgraded item. Reforged parts from other families are protected.')}</small>
    <div class="reforgeList">${reforges.map(r=>r.cost===null?`<button disabled><span class="irow">${itemIcon(r.item.id,r.item.tier)}<span><b>${escapeHtml(t(r.item.name))}</b><em>◆ ${r.rank}/5 · ${r.rank>=5?F('Все ранги получены','All ranks acquired'):F('Следующий ранг в главе ','Next rank in chapter ')+(r.rank+1)}</em></span></span></button>`:btn('reforge:'+r.item.id+':'+r.cost,`<span class="irow">${itemIcon(r.item.id,r.item.tier)}<span><b>${escapeHtml(t(r.item.name))}</b><em>◆ ${r.rank}/5 · ${F('Следующий ранг: ','Next rank: ')}${modsText(r.next)}</em></span></span>`,r.cost,g.atShop(r.item.shop,true))).join('')}</div></details>`:'';
  const shopArea=fifth?.g===g?fifthChapter(fifth.checkpoint.stage):g.chapter.name;
  const recRows = (sh === 'forge' || sh === 'arcane') && recHere.length ? `<div class="thead">★ Для героя · ${escapeHtml(shopArea)}</div>` + recHere.map(shopItem).join('') : '';
  if (sh === 'forge' || sh === 'arcane') rows = inventorySpace + buildRows + slotPanel + autoGearRows + builderNotice + (g.raidGear?pathDetails:(gearRoute.every(i=>owned(i.id))?reforgeQuick:'') + quick + routeRows + (!gearRoute.every(i=>owned(i.id))?reforgeQuick:'')) + reforgeRows + (sh === 'arcane' ? shopItem(g.item(RETURN_SCROLL)!) : '') + recRows + g.c.items.filter(i => i.id !== RETURN_SCROLL && i.shop === sh && !goals.includes(i.id) && (i.chapter ?? 1) <= g.shopChapter).sort((a, b) => (a.tier ?? 1) - (b.tier ?? 1) || Number(ready(b)) - Number(ready(a))).map(i => {
    const tierHead = (i.tier ?? 1) !== lastTier ? head(lastTier = i.tier ?? 1) : '';
    return tierHead + shopItem(i);
  }).join('');
  const bookRows = (lv: boolean) => { const bs = g.books().filter(b => !!b.levels === lv); return bs.length ? `<div class="thead">Великие книги · ${escapeHtml(g.chapter.name)}</div>` + bs.map(b => btn('book:' + b.id, `${b.name}<em>${b.levels ? `+${b.levels} уровня целиком` : Object.entries(b.stats ?? {}).map(([k, v]) => `+${v} ${STAT_NAME[k as 'str']}`).join(', ')}${g.hero.books?.[b.id] ? ` · куплено ${g.hero.books[b.id]}` : ''}</em>`, g.bookPrice(b.id))).join('') : ''; };
  if (sh === 'xp_altar') rows = btn('tome', `Том опыта<em>+${Math.round(0.25 * 100)}% уровня · осталось ${content.economy.shops.tome.maxPerWave - g.tomesThisWave} на эту волну</em>`, g.tomePrice(), g.tomesThisWave < content.economy.shops.tome.maxPerWave) + bookRows(true);
  if (sh === 'training') rows = (['str', 'agi', 'int'] as const).map(st => `<div class="thead">${STAT_NAME[st]} · куплено +${Math.round(g.hero.statBuys[st] * content.economy.shops.stat.amount)}</div>` +
    content.economy.shops.stat.tomes.map(t => btn(`stat:${st}:${t.amount}`, `Том +${t.amount}${t.discount ? `<em>скидка ${Math.round(t.discount * 100)}%</em>` : ''}`, g.statPrice(st, t.amount))).join('')).join('') + bookRows(false);
  const bs=g.expedition?.contract==='fortifier'?g.builderStatus():null;
  const towerPlan=bs?(() => {
    if(bs.complete)return '<section class="autoGearBox builderBox"><b>'+F('Зодчий: постройки готовы','Architect: construction complete')+'</b><small>'+F('Резерв освобождён. Осталось победить.','Reserve released. Now win.')+'</small></section>';
    const mine=bs.owner===g.cur,other=bs.owner!==null&&!mine,plan=bs.plan;
    const detail=other?F('Автостроитель: игрок '+(bs.owner!+1),'Auto builder: player '+(bs.owner!+1)):!plan?F('Нет места для новой башни.','No free tower slot.'):F('Резерв ремонта: ','Repair reserve: ')+bs.repair+F(' з.',' g')+(mine?bs.eligible?bs.shortfall?F(' · копим ещё ',' · saving ')+bs.shortfall+F(' з.',' g'):F(' · готово к покупке',' · ready to buy'):F(' · ждём волну '+g.builderStartWave+' и '+g.builderMinimumGear+' предметов',' · waits for wave '+g.builderStartWave+' and '+g.builderMinimumGear+' gear items'):'');
    return '<section class="autoGearBox builderBox"><b>'+F('Автостроитель · Зодчий','Auto builder · Architect')+'</b><small>'+escapeHtml(detail)+'</small><div class="builderActions"><button data-act="autoBuilderToggle" aria-pressed="'+mine+'" '+(other||!canTrade&&!mine?'disabled':'')+'>'+(mine?F('Авто: вкл','Auto: on'):F('Авто: выкл','Auto: off'))+'</button>'+(plan?'<button data-act="builderNext" '+(!canTrade||bs.shortfall>0?'disabled':'')+'>'+F('Купить: ','Buy: ')+(plan.kind==='upgrade'?F('улучшение','upgrade'):t(TOWER_NAME[plan.kind][0]))+' · '+plan.cost+F(' з.',' g')+'</button>':'')+'</div><details><summary>'+F('Как работает','How it works')+'</summary><small>'+F('Резервирует цену следующей постройки и ремонт. На площади, с волны '+g.builderStartWave+' и '+g.builderMinimumGear+' предметов. В отряде один доброволец; завершив цель, освобождает резерв.','Reserves the next construction cost and repair. At the plaza, from wave '+g.builderStartWave+' with '+g.builderMinimumGear+' gear items. One party volunteer; releases reserve when done.')+'</small></details></section>';
  })():'';
  if (sh === 'bastion') rows = `<button class="repairToggle" data-act="repairToggle" aria-pressed="${g.autoRepair}" ${!canTrade && !g.autoRepair ? 'disabled' : ''}>Авторемонт: ${g.autoRepair ? 'вкл' : 'выкл'}<em>При ≤${Math.round(AUTO_REPAIR_THRESHOLD * 100)}% ОЗ купит +25% ОЗ за ${g.bastionPrice('repair')} з. Работает издалека, не чаще раза в ${AUTO_REPAIR_COOLDOWN} с.${g.campaignDifficultyRevision?' '+F(`Ремонтов в волне: ${g.repairsThisWave}. Каждый следующий дороже на 30% базовой цены (до ×10); новая волна сбрасывает надбавку.`,`Repairs this wave: ${g.repairsThisWave}. Each adds 30% of base cost (up to ×10); a new wave resets the surcharge.`):''}</em></button>` + towerPlan + btn('guard', `Голем-защитник · ${g.guards.size}/${g.guardLimit}<em>${g.guards.size >= g.guardLimit ? 'Все посты заняты' : g.gold < g.guardPrice() ? 'Не хватает золота' : 'Охраняет бастион до гибели'}${guardHealth?.guards.length?'<br>'+guardHealth.guards.map(v=>F('Пост ','Post ')+(v.slot+1)+': '+v.percent+'%').join(' · '):''}</em>`, g.guardPrice(), g.guards.size < g.guardLimit)
    + (['hp', 'armor', 'dps', 'repair'] as BastionUpgrade[]).map(u => btn('bu:' + u, `${u==='hp'?(()=>{const q=bastionHpQuote(g),pct=Number(q.percent.toFixed(2));return F(`Прочность +${q.amount} ОЗ (${pct}%)`,`Durability +${q.amount} HP (${pct}%)`);})():BU_NAME[u]}<em>${u === 'repair' ? Math.ceil(g.w.hp[g.bastionId]) + ' / ' + Math.ceil(g.w.maxHp[g.bastionId])+(g.expedition?.contract==='repairBudget'&&g.battleReview().repairCount===REPAIR_BUDGET?F(' · следующий ремонт сорвёт контракт',' · next repair fails contract'):'') : 'уровень ' + g.bastionLevels[u] + ' / 5'}</em>`, g.bastionPrice(u))).join('')
    + `<div class="thead">Башни на площади · ${g.towersAlive()} / ${Game.TOWER_MAX}</div>`
    + (Object.entries(TOWER_NAME) as [TowerKind, [string, string]][]).map(([k, [n, d]]) => btn('tw:' + k, `${n}<em>${d}</em>`, g.towerPrice())).join('')
    + btn('twup', `Улучшить башни<em>урон и прочность +40% · уровень ${g.towerLevel} / ${Game.TOWER_LEVEL_MAX}</em>`, g.towerUpPrice(), g.towersAlive() > 0);
  el.innerHTML = `<h3>${SHOP_NAME[sh]}<button class="x" data-act="close" title="Закрыть">✕</button></h3><div class="rows">${canTrade ? '' : '<div class="thead">Для покупки вернитесь на площадь</div>'}${rows}</div>`;
  if(shopChanged)el.scrollTop=0;
  if(savedFocus&&savedFocusY!==null){
    const restored=Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-act]')).find(b=>!b.disabled&&b.dataset.act===savedFocus);
    if(restored){
      el.scrollTop+=restored.getBoundingClientRect().y-el.getBoundingClientRect().y-savedFocusY;
      restored.focus({preventScroll:true});
    }
  }
}
function currentShopPrice(g:Game,act:string):number|null{
 const [a,v,n]=act.split(':');
 if(a==='tome')return g.tomePrice();
 if(a==='book')return g.bookPrice(v);
 if(a==='stat')return g.statPrice(v as 'str'|'agi'|'int',n?Number(n):undefined);
 if(a==='bu')return g.bastionPrice(v as BastionUpgrade);
 if(a==='guard')return g.guardPrice();
 if(a==='tw')return g.towerPrice();
 if(a==='twup')return g.towerUpPrice();
 return null;
}
$('shop').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'),press=shopPress;shopPress=null;shopReleaseUntil=0;if(press)shopPointers.delete(press.pointerId);
  if (!b || !game||!shopOpen||b.disabled) return;
  const [a, v, n, signature] = b.dataset.act!.split(':');
  if(e.detail>0&&press&&(press.game!==game||press.shop!==shopOpen||press.act!==b.dataset.act)){
    tip(F('Предложение изменилось. Нажми нужную кнопку ещё раз.','Offer changed. Tap the intended button again.'),2);shopKey='';renderShop();return;
  }
  if(b.dataset.price!==undefined){
    const quoted=Number(b.dataset.price),fresh=currentShopPrice(game,b.dataset.act!);
    if(fresh!==quoted||e.detail>0&&(!press||press.game!==game||press.shop!==shopOpen||press.act!==b.dataset.act||press.price!==quoted)){
      tip(F('Цена изменилась. Проверь стоимость и нажми ещё раз.','Price changed. Check the price and tap again.'),2);
      shopKey='';renderShop();return;
    }
  }
  if(a==='autoGearToggle'){
    sendCmd({t:'autoGear',config:game.autoGear?null:{style:game.equipmentStyle,reserve:1}});shopKey='';return;
  }
  if(a==='autoGearReserve'&&game.autoGear&&['0','1','2'].includes(v)){
    sendCmd({t:'autoGear',config:{...game.autoGear,reserve:Number(v) as 0|1|2}});shopKey='';return;
  }
  if(a==='style'){
    const style=readEquipmentStyle(v);if(!style)return;
    const g=game,hero=g.heroClassOf(g.cur);g.equipmentStyle=style;equipmentStyleGame=g;equipmentStyleHero=hero;if(g.autoGear)sendCmd({t:'autoGear',config:{...g.autoGear,style}});
    if(g.expedition?.friendChallenge===undefined&&!writeExpedition(changeEquipmentStyle(loadExpedition(),hero,style)))tip(F('Сборка изменена только на текущую игру.','Loadout changed for this run only.'));
    shopKey='';renderShop();return;
  }
  if(a==='reforge'&&(shopOpen==='forge'||shopOpen==='arcane')){
    const info=game.reforgeInfo(v);
    if(!info||info.cost===null||info.cost!==Number(n)||info.cost>game.gold||!game.hero.items.includes(v)||!game.atShop(info.item.shop,true)){shopKey='';renderShop();return;}
    b.disabled=true;sendCmd({t:'reforge',item:v,plaza:true});
  }
  if(a==='packSlot'&&(shopOpen==='forge'||shopOpen==='arcane')){
    const g=game,slot=Number(v);if(g.expedition||!g.atShop(shopOpen,true)||!Number.isInteger(slot)||slot<0||g.hero.items.length<ITEM_SLOTS||g.hero.items[slot]!==n||g.hero.backpack.length>=PACK_SLOTS){shopKey='';renderShop();return;}
    b.disabled=true;sendCmd({t:'toBackpack',slot});shopKey='';return;
  }
  if(a==='equipPacked'&&(shopOpen==='forge'||shopOpen==='arcane')){
    const g=game,slot=Number(n);if(!g.atShop(shopOpen,true)||!packedGearMatches(g,v,slot)){shopKey='';renderShop();return;}
    b.disabled=true;sendCmd({t:'fromBackpack',slot});return;
  }
  if(a==='raidGearNext'&&(shopOpen==='forge'||shopOpen==='arcane')&&game.raidGear){
    const g=game,pick=g.expeditionGearQuote(g.equipmentStyle,g.autoGear?.reserve??(g.autoRepair?1:0)).choice;
    if(!pick||pick.item.id!==v||pick.cost!==Number(n)||pick.cost>g.gold){shopKey='';renderShop();return;}
    b.disabled=true;sendCmd(pick.kind==='reforge'?{t:'reforge',item:v,plaza:true}:{t:'buy',item:v,plaza:true,keep:pick.keep});return;
  }
  if(a==='buildBuy'&&(shopOpen==='forge'||shopOpen==='arcane')){
    const pick=pickLoadoutBuy(game,shopOpen);if(!pick||pick.item.id!==v||pick.cost!==Number(n)||pick.signature!==signature||pick.cost>game.gold){shopKey='';renderShop();return;}
    b.disabled=true;sendCmd({t:'buy',plaza:true,item:pick.item.id,keep:pick.keep});
  }
  if (a === 'close') { shopOpen = null; shopKey = ''; renderShop(); return; }
  if ((a==='quick'||a==='quickRole') && (shopOpen==='forge'||shopOpen==='arcane')) { const g=game;const pick=pickQuickBuy(g,shopOpen,true,a==='quickRole'?it=>fitsStoryRole(it,g.hero.def.primary):undefined); if(!pick||pick.item.id!==v||pick.cost!==Number(n)){shopKey='';renderShop();return;} b.disabled=true;sendCmd({t:'buy',plaza:true,item:pick.item.id,...(pick.keep?{keep:pick.keep}:{})}); }
  if(a==='quickOther'&&(shopOpen==='forge'||shopOpen==='arcane')){
    const pick=pickStoryCrossShop(game,shopOpen);
    if(!pick||pick.item.id!==v||pick.cost!==Number(n)){shopKey='';renderShop();return;}
    b.disabled=true;sendCmd({t:'buy',plaza:true,item:pick.item.id,...(pick.keep?{keep:pick.keep}:{})});
  }
  if(a==='quickWorn'&&(shopOpen==='forge'||shopOpen==='arcane')){
    const pick=pickStoryWornUpgrade(game,shopOpen);
    if(!pick||pick.item.id!==v||pick.cost!==Number(n)){shopKey='';renderShop();return;}
    b.disabled=true;sendCmd({t:'buy',plaza:true,item:pick.item.id,...(pick.keep?{keep:pick.keep}:{})});
  }
  if (a === 'buy') {const keep=equipmentKeep(game);sendCmd({ t: 'buy', plaza: true, item: v,...(keep?{keep}:{}) });}
  if (a === 'tome') sendCmd({ t: 'buyTome', plaza: true });
  if (a === 'book') sendCmd({ t: 'buyBook', plaza: true, id: v });
  if (a === 'stat') sendCmd({ t: 'buyStat', plaza: true, stat: v as 'str' | 'agi' | 'int', amount: n ? +n : undefined });
  if (a === 'bu') sendCmd({ t: 'bastion', plaza: true, upgrade: v as BastionUpgrade });
  if(a==='builderNext')sendCmd({t:'builderNext'});
  if (a === 'autoBuilderToggle') sendCmd({t:'autoBuilder',on:game.autoBuilderOwner!==game.cur});
  if (a === 'repairToggle') sendCmd({ t: 'autoRepair', on: !game.autoRepair });
  if (a === 'guard') sendCmd({ t: 'guard' });
  if (a === 'tw') sendCmd({ t: 'tower', plaza: true, kind: v as TowerKind });
  if (a === 'twup') sendCmd({ t: 'towerUp', plaza: true });
  if (game.state === 'playing' && speed === 0) { game.step(); handle(game.events); game.events.length = 0; }
});
// A final-charge consumable removes its slot on the next simulation tick.
 // Do not queue a second use against the old layout in that same local frame.
let pendingInventoryUse:{game:Game;tick:number;firstShift:number;spent:Map<string,number>}|null=null;
function useInventorySlot(slot:number,expected?:string,repeat=false){
 const g=game,id=g?.hero.items[slot];if(!g||!id||expected!==undefined&&id!==expected)return;
 const item=g.item(id);if(!item||repeat)return;
 if(!net){
  if(pendingInventoryUse?.game!==g||pendingInventoryUse.tick!==g.tick)pendingInventoryUse={game:g,tick:g.tick,firstShift:Infinity,spent:new Map()};
  const p=pendingInventoryUse;if(p.firstShift<=slot)return;
  if(item.consumable&&id!==RETURN_SCROLL){const spent=(p.spent.get(id)??0)+1;p.spent.set(id,spent);if(spent>=(g.hero.stacks[id]??0))p.firstShift=Math.min(p.firstShift,slot);}
 }
 sendCmd({t:'use',slot});
}
type InventoryHold={id:number;slot:number;timer:number;game:Game;item:string;x:number;y:number};
let invHold:InventoryHold|null=null;
type InventoryActionPress={id:number;game:Game;slot:number;item:string;action:'sell'|'toBackpack';shop:string|null;x:number;y:number};
let inventoryActionPress:InventoryActionPress|null=null;
function cancelInventoryAction(){inventoryActionPress=null;}
function inventoryActionValid(p:InventoryActionPress,e:PointerEvent){
 const current=game;if(current!==p.game||current.state!=='playing'||shopOpen!==p.shop||current.hero.items[p.slot]!==p.item||Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)return false;
 const attr=p.action==='sell'?'data-sell':'data-bp';
 const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('['+attr+']');
 return hit?.closest('#inv')!==null&&hit?.getAttribute(attr)===String(p.slot);
}
function cancelInventoryHold(){if(invHold){clearTimeout(invHold.timer);invHold=null;}}
function inventoryHoldValid(h:InventoryHold,x=h.x,y=h.y){
  const g=game,actual=h.slot<0?g?.hero.backpack[-1-h.slot]:g?.hero.items[h.slot];
  return inventoryTouchMatches({sameGame:g===h.game,playing:g?.state==='playing',expected:h.item,actual,dx:x-h.x,dy:y-h.y});
}
function armInventoryHold(e:PointerEvent,g:Game,slot:number,id:string,hint:string){
  cancelInventoryHold();
  const hold:InventoryHold={id:e.pointerId,slot,game:g,item:id,x:e.clientX,y:e.clientY,timer:0};
  hold.timer=window.setTimeout(()=>{
    if(invHold!==hold)return;
    invHold=null;if(inventoryHoldValid(hold))showItemCard(id,hint,hold.slot>=0?hold.slot:undefined);
  },450);
  invHold=hold;
}
$('inv').addEventListener('pointerdown', e => {
  const t = e.target as HTMLElement, g = game; if (!g||e.pointerType==='mouse'&&e.button!==0) return;
  // A second finger is a gesture, not another inventory action.
  if(e.pointerType!=='mouse'&&!e.isPrimary){cancelInventoryHold();cancelInventoryAction();return;}
  const action=t.dataset.sell!==undefined?'sell':t.dataset.bp!==undefined?'toBackpack':null;
  if(action){
    const slot=Number(action==='sell'?t.dataset.sell:t.dataset.bp),item=g.hero.items[slot];if(!item)return;
    if(e.pointerType==='mouse'){sendCmd(action==='sell'?{t:'sell',plaza:true,slot}:{t:'toBackpack',slot});return;}
    cancelInventoryHold();inventoryActionPress={id:e.pointerId,game:g,slot,item,action,shop:shopOpen,x:e.clientX,y:e.clientY};return;
  }
  const fr = t.closest('[data-from]') as HTMLElement | null;
  if (fr) { const bid = g.hero.backpack[+fr.dataset.from!]; if (!bid) return;
    if (e.pointerType === 'mouse') { sendCmd({ t: 'fromBackpack', slot: +fr.dataset.from! }); return; }
    armInventoryHold(e,g,-1-+fr.dataset.from!,bid,F('В рюкзаке бонусы не действуют','Backpack items give no bonuses'));return; }
  const s = t.closest('.slot') as HTMLElement | null; if (!s || !g.hero.items[+s.dataset.i!]) return;
  const slot = +s.dataset.i!;
  if (e.pointerType === 'mouse') { useInventorySlot(slot,g.hero.items[slot]); return; }
  const id = g.hero.items[slot];armInventoryHold(e,g,slot,id,g.item(id)?.active?F('Нажмите, чтобы применить','Tap to use'):'');
});
$('inv').addEventListener('contextmenu',e=>{
 const g=game,el=e.target as HTMLElement;if(!g)return;
 const pack=el.closest('[data-from]') as HTMLElement|null,slot=el.closest('.slot') as HTMLElement|null;
 const id=pack?g.hero.backpack[+pack.dataset.from!]:slot?g.hero.items[+slot.dataset.i!]:undefined;
 if(!id)return;e.preventDefault();cancelInventoryHold();
 showItemCard(id,pack?F('В рюкзаке бонусы не действуют','Backpack items give no bonuses'):'',pack?undefined:+slot!.dataset.i!);
});
addEventListener('pointerdown',e=>{if(invHold&&e.pointerId!==invHold.id)cancelInventoryHold();if(inventoryActionPress&&e.pointerId!==inventoryActionPress.id)cancelInventoryAction();},true);
addEventListener('pointermove',e=>{if(invHold&&e.pointerId===invHold.id&&!inventoryHoldValid(invHold,e.clientX,e.clientY))cancelInventoryHold();if(inventoryActionPress?.id===e.pointerId&&Math.hypot(e.clientX-inventoryActionPress.x,e.clientY-inventoryActionPress.y)>12)cancelInventoryAction();},{passive:true});
addEventListener('pointercancel',e=>{if(inventoryActionPress?.id===e.pointerId)cancelInventoryAction();});
addEventListener('blur',cancelInventoryAction);
addEventListener('pointerup', e => {
  const action=inventoryActionPress;if(action?.id===e.pointerId){cancelInventoryAction();if(inventoryActionValid(action,e))sendCmd(action.action==='sell'?{t:'sell',plaza:true,slot:action.slot}:{t:'toBackpack',slot:action.slot});return;}
  const hold=invHold;if(!hold||hold.id!==e.pointerId)return;
  cancelInventoryHold();
  if(inventoryHoldValid(hold,e.clientX,e.clientY)){if(hold.slot<0)sendCmd({t:'fromBackpack',slot:-1-hold.slot});else useInventorySlot(hold.slot,hold.item);}
});
// ---------- story line (spec/09-story.md) ----------
type Scene = { key: string; title: string; lines: [string, string][] };
const storySeen = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem('lb_story') ?? '[]')); } catch { return new Set(); } };
const markSeen = (k: string) => { const s = storySeen(); s.add(k); try { localStorage.setItem('lb_story', JSON.stringify([...s])); } catch { /* ignore */ } };
const chName = (id: number) => chapters.find(c => c.id === id)?.name ?? '';
function allScenes(): Scene[] {
  const out: Scene[] = [{ key: 'prologue', title: 'Пролог', lines: story.prologue }];
  for (const c of chapters) { const sc = story.chapters[String(c.id)]; if (!sc) continue;
    out.push({ key: `c${c.id}i`, title: `${chName(c.id)} — начало`, lines: sc.intro }, { key: `c${c.id}w`, title: `${chName(c.id)} — победа`, lines: sc.win }); }
  out.push({ key: 'epilogue', title: 'Эпилог', lines: story.epilogue });
  return out;
}
let sceneQ: [string, string][] = [], sceneI = 0, pausedByStory = false;
function playScene(lines: [string, string][], keys: string[] = []) {
  if (!lines.length) return;
  keys.forEach(markSeen);
  sceneQ = lines; sceneI = 0; $('storyOv').hidden = false; document.body.classList.add('inStory'); showLine();
  if (game && game.state === 'playing' && !net && !paused) { pausedByStory = true; paused = true; setAudioPaused(true); }
}
function showLine() {
  const [who, text] = sceneQ[sceneI], sp = story.speakers[who] ?? story.speakers.narrator, nar = !sp.name;
  $('storyOv').className = 'ov who-' + who;
  $('stWho').innerHTML = nar ? '' : `<i class="av">${who === 'kairen' ? '◐' : sp.name.split(' ').pop()![0]}</i><b>${sp.name}</b><small>${sp.role}</small>`;
  $('stText').textContent = text; $('stText').classList.toggle('nar', nar);
  $('stNext').textContent = sceneI < sceneQ.length - 1 ? 'Дальше' : 'В бой';
  $('stDots').innerHTML = sceneQ.map((_, i) => `<s class="${i === sceneI ? 'on' : ''}"></s>`).join('');
}
function endScene() { $('storyOv').hidden = true; document.body.classList.remove('inStory'); sceneQ = []; if (pausedByStory) { pausedByStory = false; paused = false; setAudioPaused(false); } }
$('stNext').onclick = e => { e.stopPropagation(); if (++sceneI >= sceneQ.length) endScene(); else showLine(); };
$('stSkip').onclick = e => { e.stopPropagation(); endScene(); };
$('storyOv').addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) return; $('stNext').click(); });
/** New run or next chapter: the prologue (first time) and the chapter's opening, once each. */
function storyOnStart(ch: number, hero: string, endless: boolean) {
  // Co-op has a shared clock. Never cover combat controls with a local cutscene.
  if (!settings.story || net) return;
  if (endless) { tip(story.endless, 4); return; }
  const seen = storySeen(), lines: [string, string][] = [], keys: string[] = [];
  if (ch === 1 && !seen.has('prologue')) { lines.push(...story.prologue); keys.push('prologue');
    const h = content.heroes[hero], why = story.heroes[hero]; if (h && why) lines.push(['narrator', `${h.name}: ${why}`]); }
  const sc = story.chapters[String(ch)]; if (sc && !seen.has(`c${ch}i`)) { lines.push(...sc.intro); keys.push(`c${ch}i`); }
  const origin=game;if(lines.length)window.setTimeout(()=>{if(game===origin&&game?.state==='playing'&&!net)playScene(lines,keys);},350);
}
/** End screen: the chapter's victory scene in a few lines, and after the last chapter the epilogue. */
function storyOnEnd(g: Game, won: boolean) {
  const sc = story.chapters[String(g.chapter.id)];
  const show = settings.story && won && !g.endless && !!sc;
  $('endStory').hidden = !show;
  if (!show) return;
  $('endStory').innerHTML = sc.win.map(([who, t]) => { const sp = story.speakers[who]; return `<p class="${sp?.name ? '' : 'nar'}">${sp?.name ? `<b>${sp.name.split(' ').pop()}:</b> ` : ''}${escapeHtml(t)}</p>`; }).join('');
  markSeen(`c${g.chapter.id}w`);
  if (!net&&!chapters.some(c => c.id === g.chapter.id + 1) && !storySeen().has('epilogue')) window.setTimeout(() => {if(game===g&&g.state==='won'&&!net)playScene(story.epilogue,['epilogue']);},1200);
}
function renderStoryLog() {
  const seen = storySeen(), sc = allScenes().filter(x => seen.has(x.key));
  $('storyLog').innerHTML = sc.length ? sc.map(x => `<button type="button" data-scene="${x.key}">${x.title}</button>`).join('') : '<small>Пока ничего — сцены появятся по ходу игры.</small>';
}
$('storyLog').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('[data-scene]') as HTMLElement | null; if (!b) return; const x = allScenes().find(s => s.key === b.dataset.scene); if (x) { $('setClose').click(); playScene(x.lines); } });
// ---------- «Дары»: pick one of three after a boss wave ----------
const BOON_PATH: Record<string, string> = {
  fist: '<path d="M7 11V7a1.5 1.5 0 0 1 3 0v3M10 10V6a1.5 1.5 0 0 1 3 0v4M13 10V7a1.5 1.5 0 0 1 3 0v4M16 11V9a1.5 1.5 0 0 1 3 0v4c0 5-3 8-7 8s-6-2-7-5l-1-4a1.5 1.5 0 0 1 3-1z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  orb: '<circle cx="12" cy="10" r="6"/><path d="M8 20h8M10 16l-1 4M14 16l1 4"/>', shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M12 7v10M8 11h8"/>',
  castle: '<path d="M4 21V9l2-1V5h2v2h2V5h4v2h2V5h2v3l2 1v12z"/><path d="M10 21v-5h4v5"/>', coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.6-3 2-3 1-3 2 1.3 1.8 3 1.8 3-.8 3-1.8"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>', wing: '<path d="M12 13c-2-4-6-6-10-6 1 4 3 7 7 8M12 13c2-4 6-6 10-6-1 4-3 7-7 8M12 9v10"/>',
};
const BOON_SVG = (icon: string) => `<svg class="bsv" viewBox="0 0 24 24">${BOON_PATH[icon] ?? BOON_PATH.orb}</svg>`;
let boonKey='',boonGame:Game|null=null,boonRef:string[]|null=null,boonSent=false,boonRecommendation:BoonRecommendation|undefined;
const boonReason=(reason:BoonReason)=>({bastion:F('Бастион под угрозой','Bastion under threat'),survival:F('Защита героя','Hero survival'),spell:F('Сила умений','Spell power'),attack:F('Урон и атаки','Damage and attacks'),economy:F('Ранняя экономика','Early economy'),fortification:F('Оборона и башни','Defense and towers'),balanced:F('Универсальный выбор','Balanced choice')})[reason];
function renderBoons() {
  const g=game,off=g?.boonOffer??null;
  if(boonGame!==g||boonRef!==off){boonGame=g;boonRef=off;boonSent=false;boonKey='';boonRecommendation=g&&off&&g.expedition?.friendChallenge===undefined?chooseBoon(off,{primary:g.hero.def.primary,style:g.equipmentStyle,heroHp:g.w.hp[g.heroId]/Math.max(1,g.w.maxHp[g.heroId]),bastionHp:g.w.hp[g.bastionId]/Math.max(1,g.w.maxHp[g.bastionId]),towers:g.towersAlive(),wave:g.wave-g.chapter.waveOffset,lastWave:g.lastWave-g.chapter.waveOffset}):undefined;}
  if(!g||!off||g.state!=='playing'){$('boonOv').hidden=true;boonKey='';return;}
  const auto=autoBoonAllowed(g)&&autoBoonPreference;
  if(auto&&boonRecommendation&&!paused&&!boonSent){boonSent=true;sendCmd({t:'boon',i:boonRecommendation.index});$('boonOv').hidden=true;return;}
  if(boonSent){$('boonOv').hidden=true;return;}
  const key=off.join(',')+'|'+autoBoonPreference+'|'+(boonRecommendation?.index??-1);
  if(key===boonKey)return;boonKey=key;$('boonOv').hidden=false;
  $('boonOv').innerHTML='<div class="bh">'+F('Дар · выберите один','Boon · choose one')+'</div><div class="bl">'+off.map((id,i)=>{const d=boonDef(id),k=boonCount(g.hero.boons,id),rec=boonRecommendation?.index===i;return d?'<button data-boon="'+i+'" '+(rec?'data-boon-recommended="1"':'')+'>'+BOON_SVG(d.icon)+'<b>'+escapeHtml(t(d.name))+(k?' <s>×'+(k+1)+'</s>':'')+'</b><span>'+escapeHtml(t(d.desc))+'</span>'+(rec?'<small class="boonRec">'+escapeHtml(F('Рекомендуется: ','Suggested: ')+boonReason(boonRecommendation!.reason))+'</small>':'')+'</button>':'';}).join('')+'</div>'+(autoBoonAllowed(g)?'<button type="button" class="boonAuto" data-boon-auto="1" aria-pressed="'+autoBoonPreference+'">'+F(autoBoonPreference?'Автовыбор включён · отключить':'Автовыбор даров в соло · включить',autoBoonPreference?'Auto choice on · disable':'Solo auto choice · enable')+'</button>':'');
}
document.addEventListener('click',e=>{
 const el=e.target as HTMLElement,auto=el.closest?.('[data-boon-auto]');if(auto&&autoBoonAllowed(game)){writeAutoBoon(!autoBoonPreference);return;}
 const b=el.closest?.('[data-boon]') as HTMLElement|null,g=game;if(b&&g?.boonOffer&&!boonSent){const i=Number(b.dataset.boon);if(!Number.isInteger(i)||!g.boonOffer[i])return;if(!net){boonSent=true;$('boonOv').hidden=true;}sendCmd({t:'boon',i});}
});
// ---------- item card (long press on an inventory or backpack slot) ----------
const TIER_LABEL = ['', 'Базовый', 'Составной', 'Легендарный', 'Мифический', 'Божественный', 'Первородный', 'Солнечный'];
function equippedContributionText(g:Game,slot:number|undefined){
 if(slot===undefined)return '';
 const delta=equippedItemContribution(g,slot);if(!delta)return '';
 const fields:readonly [keyof Stats,string,string,number][]=[
  ['damage','Урон','Damage',1],['hp','ОЗ','HP',1],['armor','Броня','Armor',1],['str','СИЛ','STR',1],
  ['agi','ЛОВ','AGI',1],['int','ИНТ','INT',1],['maxMana','Мана','Mana',1],['moveSpeed','Бег','Speed',1],
  ['attackSpeed','Скор. атаки','Attack speed',100],['crit','Крит','Crit',100],['spellPower','Сила умений','Spell power',100],
  ['lifesteal','Вампиризм','Life steal',100],['spellVamp','Маг. вампиризм','Spell vamp',100],['cdr','Откат','CDR',100],
  ['hpRegen','ОЗ/с','HP/s',1],['manaRegen','Мана/с','Mana/s',1],['bastionArmorAura','Броня базы','Bastion armor',1],
  ['bash','Оглушение','Bash',100],['splash','Урон по области','Splash',100],['splashRadius','Радиус','Radius',1],['critMult','Множитель крита','Crit multiplier',1]
 ];
 const primary=g.hero.def.primary,priority=primary==='str'?['str','hp','damage','armor']:primary==='agi'?['agi','damage','attackSpeed','armor']:['int','damage','spellPower','maxMana'];
 const rank=(key:string)=>priority.includes(key)?priority.indexOf(key):99;
 const changes=fields.filter(([key])=>Math.abs(delta[key]??0)>1e-7).sort((a,b)=>rank(a[0])-rank(b[0]));
 if(!changes.length)return `<p class="itemContribution"><small>${F('При снятии не изменятся характеристики','Removing it changes no stats')}</small></p>`;
 const shown=changes.slice(0,5);
 return `<p class="itemContribution"><small>${F('Потери при снятии','Loss if unequipped')}</small>${shown.map(([key,ru,en,mul])=>{const value=-delta[key]!;return `<span data-equipped-stat="${key}" data-equipped-value="${value}">${F(ru,en)} ${value>0?'+':''}${(value*mul).toLocaleString(displayLocale(),{maximumFractionDigits:2})}${mul===100?'%':''}</span>`;}).join(' · ')}${changes.length>shown.length?' · +'+(changes.length-shown.length):''}</p>`;
}
function showItemCard(id: string, hint = '',slot?:number) {
  const g = game; const it = g?.item(id); if (!g || !it) return;
  const lv = g.hero.itemLevels[id] ?? 1, tier = it.tier ?? 1;
  const comps = it.recipe?.components ?? [],reforge=g.reforgeInfo(id);
  $('itemCard').className = 't' + tier;
  $('itemCard').innerHTML = `<div class="icArt">${itemIcon(id, tier)}</div><div class="icTxt"><b>${escapeHtml(t(it.name))}${lv > 1 ? ` <s>${F('ур.','lv.')} ${lv}</s>` : ''}</b>
    <small>${TIER_LABEL[tier] ?? ''}${it.element ? ' · ' + ELEM_NAME[it.element] : ''}${it.consumable ? ' · расходник' : ''}${it.active ? ' · активный' : ''}</small>
    ${it.consumable ? '' : `<p class="itemLevelMods"><small>${F('Бонусы на текущем уровне','Bonuses at current level')}</small><br>${modsText(itemLevelMods(it,lv))}</p>`}
    ${equippedContributionText(g,slot)}
    ${reforge?.rank?`<p class="reforgeDetail">◆ ${F('Закалка','Reforge')} ${reforge.rank}/5 · ${modsText(reforge.bonus)}</p>`:''}
    ${comps.length ? `<div class="icRec">из ${comps.map(c => `<span title="${escapeHtml(g.item(c)?.name ?? c)}">${itemIcon(c, g.item(c)?.tier)}</span>`).join('<i>+</i>')}</div>` : ''}
    ${hint ? `<em>${hint}</em>` : ''}</div>`;
  $('itemCard').hidden = false; itemCardT = 5;
}
let itemCardT = 0;
addEventListener('pointerdown', () => { if (itemCardT > 0 && itemCardT < 4.6) { itemCardT = 0; $('itemCard').hidden = true; } }, true);
addEventListener('pointercancel', e => { if (invHold && invHold.id === e.pointerId) cancelInventoryHold(); });
addEventListener('keydown', e => { if (e.defaultPrevented||!game||game.state!=='playing'||combatModalOpen()||e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,[contenteditable="true"]')) return; const n = itemHotkeySlot(e.code); if(n>=0)useInventorySlot(n,game.hero.items[n],e.repeat); });

function statButtons() {
  return (['str', 'agi', 'int'] as const).map(st =>
    `<button data-pt="${st}">${STAT_NAME[st]} +${content.stats.spareStatAmount}</button>`).join('');
}
let growKey='',growGame:Game|null=null,storyGrowOpen=false;
function renderGrow(){
  const g=game!;const button=$('fifthGrowth'),panel=$('grow');
  if(growGame!==g){growGame=g;growKey='';storyGrowOpen=false;}
  const story=fifth?.g===g&&!g.academy;
  if(g.academy){panel.hidden=true;button.hidden=true;return;}
  const h=g.hero,choice=storyGrowthOpportunity(g);
  const tier=choice.tier>=0?choice.tier:undefined;
  const spare=story?choice.spare:choice.spare&&!skillsMaxed(h);
  const available=tier!==undefined||spare;
  const unsafe=story&&(dodgeWarning(g)||!g.w.alive[g.heroId]||g.state!=='playing'||paused||!!shopOpen||mapExpanded);
  if(!available||unsafe)storyGrowOpen=false;
  button.hidden=!story||!available||unsafe;
  if(story&&available){
    T('fifthGrowth',tier!==undefined?F(`Талант ${g.c.stats.talentLevels[tier]} ур.`,`Talent lv. ${g.c.stats.talentLevels[tier]}`):F('Очки характеристик','Attribute points'));
    button.setAttribute('aria-expanded',String(storyGrowOpen));
  }
  const key=[h.points,tier,h.level,JSON.stringify(h.skills),story,storyGrowOpen,displayLocale()].join('|');
  if(key!==growKey){
    growKey=key;
    let html='';
    if(tier!==undefined)html+=`<b>${F('Талант ','Talent ')}${g.c.stats.talentLevels[tier]} ${F('ур.','lv.')}</b>`+
      h.def.talents![tier].map((x,k)=>`<button data-tal="${tier}:${k}">${escapeHtml(t(x.name))}</button>`).join('');
    if(spare)html+='<b>'+F('Вложить очко','Spend a point')+'</b>'+statButtons();
    if(story&&html)html+='<button type="button" data-grow-close="1">'+F('Вернуться к бою','Back to battle')+'</button>';
    panel.innerHTML=html;
  }
  panel.hidden=!available||story&&!storyGrowOpen;
}
$('fifthGrowth').onclick=()=>{
  if(!game||fifth?.g!==game||$('fifthGrowth').hidden||dodgeWarning(game)||shopOpen||paused)return;
  storyGrowOpen=!storyGrowOpen;renderGrow();
};
$('grow').addEventListener('click',e=>{
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button'),g=game;if(!b||!g)return;
  const story=fifth?.g===g;
  if(b.dataset.growClose){storyGrowOpen=false;renderGrow();return;}
  if(story&&(dodgeWarning(g)||!g.w.alive[g.heroId]||paused||shopOpen||!storyGrowOpen))return;
  if(b.dataset.tal){const [tier,k]=b.dataset.tal.split(':').map(Number);if(canPickTalent(g.hero,tier,g.c)&&(k===0||k===1))sendCmd({t:'talent',tier,choice:k});}
  if(b.dataset.pt&&['str','agi','int'].includes(b.dataset.pt)&&g.hero.points>0)sendCmd({t:'pointToStat',stat:b.dataset.pt as 'str'|'agi'|'int'});
  if(story){storyGrowOpen=false;renderGrow();}
});

let dangerGame:Game|null=null,dangerTick=-1,dangerAtHero=false,dangerCue:HeroDangerCue|null=null;
function dodgeWarning(g:Game) {
  if (dangerGame!==g || dangerTick!==g.tick) {
    dangerGame=g;dangerTick=g.tick;
    const w=g.w,h=g.heroId;
    dangerAtHero=overlappingWarning(g.telegraphs(),w.x[h],w.y[h],w.r[h],fifth?.g!==g);dangerCue=dangerAtHero?heroDangerCue(g):null;
  }
  return dangerAtHero;
}
function toggleHoldPosition(){
 const g=game;if(!g?.canHoldPosition()||net||combatModalOpen())return;
 groundGuide=null;shopWant=null;sendCmd({t:'holdPosition',on:!g.holdPosition});
 tip(g.holdPosition?F('Автоматическое преследование снова включено.','Automatic chase enabled.'):F('Стоять на месте: автоатака только в своей дальности. Движение или выбор цели отменят стойку.','Hold position: auto-attacks within range only. Move or select a target to leave stance.'),3);
}
$('holdPosition').onclick=toggleHoldPosition;
function quickDodge() {
  const g=game;
  if(!g || paused || shopOpen || !$('storyOv').hidden || !$('end').hidden || !$('settings').hidden || !g.canDodge()) return;
  pushMove();shopWant=null;sendCmd({t:'dodge'});
}
// Native touch does not always synthesize click (especially when a joystick
// pointer is held). Execute only a stationary, matching touch release;
// suppress its optional follow-up click, never mouse or keyboard activation.
function bindCombatTouch(button:HTMLButtonElement,act:()=>void, intent:()=>string=()=>button.title){
 let press:{id:number;g:Game;x:number;y:number;intent:string}|null=null;
 let follow:{id:number;x:number;y:number;at:number}|null=null;
 const visible=()=>!button.disabled&&!button.closest('[hidden]')&&button.getClientRects().length>0;
 button.addEventListener('pointerdown',e=>{
  if(!e.isTrusted||e.pointerType!=='touch'||!game||!visible()||press)return;
  follow=null;press={id:e.pointerId,g:game,x:e.clientX,y:e.clientY,intent:intent()};
  button.setPointerCapture(e.pointerId);
 });
 const cancel=(e:PointerEvent)=>{if(press?.id===e.pointerId){follow={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};press=null;}};
 button.addEventListener('pointermove',e=>{if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)cancel(e);});
 button.addEventListener('pointercancel',cancel);button.addEventListener('lostpointercapture',cancel);
 button.addEventListener('pointerup',e=>{
  const p=press;if(!p||p.id!==e.pointerId)return;press=null;
  follow={id:p.id,x:e.clientX,y:e.clientY,at:performance.now()};
  const r=button.getBoundingClientRect();
  if(!e.isTrusted||game!==p.g||intent()!==p.intent||!visible()||Math.hypot(e.clientX-p.x,e.clientY-p.y)>12||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  act();
 });
 button.addEventListener('click',e=>{
  const pe=e as PointerEvent,f=follow;
  if(f&&performance.now()-f.at<1000&&e.detail>0&&(pe.pointerType==='touch'?pe.pointerId===f.id:(e as MouseEvent&{sourceCapabilities?:{firesTouchEvents:boolean}}).sourceCapabilities?.firesTouchEvents&&Math.hypot(e.clientX-f.x,e.clientY-f.y)<=4)){follow=null;return;}
  if(visible())act();
 });
}
bindCombatTouch($('dodge') as HTMLButtonElement,quickDodge,()=> 'dodge');
function quickReturn() {
  const g = game;
  if (!g || paused || shopOpen || !$('settings').hidden || !$('storyOv').hidden || !g.canReturnScroll()) return;
  shopWant = null; shopOpen = null;
  sendCmd({ t: 'returnScroll' });
}
$('returnScroll').onclick = ()=>{
 const g=game;if(!g||paused||shopOpen||!$('settings').hidden||!$('storyOv').hidden)return;
 if(g.scrollBelt&&g.inPlaza()){
  const it=g.item(RETURN_SCROLL);if(!it||g.returnScrolls()>=(it.stack??1)||g.gold<g.itemPrice(it)||!g.atShop(it.shop,true))return;
  sendCmd({t:'buy',item:RETURN_SCROLL,plaza:true});return;
 }
 quickReturn();
};
$('farmTP').onclick = quickReturn;
$('farmExpand').onclick=()=>{if(game&&!$('farmStatus').hidden&&settings.inv){settings.inv=false;saveSettings();applyPanels();}};
function quickDefenseReturn(fromFarm:boolean){
 const g=game;
 if(!g||net||g.onFarm()!==fromFarm||!emergencyEnabled(g)||!$('settings').hidden||!$('storyOv').hidden||!defenseCanReturn(g,recentBastionHit(g)?.source))return;
 if(!fromFarm&&emergencyTarget?.game!==g)return;
 quickReturn();defenseReturn.begin(g,recentBastionHit(g)?.source);
}
$('farmDefendTP').onclick=()=>quickDefenseReturn(true);
const topDefenseTp=$('defendTP') as HTMLButtonElement;
const topDefenseReturn=()=>{const g=game;if(!g||g.onFarm()&&!compactFarmControls())return;quickDefenseReturn(g.onFarm());};
// Some touch browsers omit click even after a valid pointerdown/up. Complete
// only a stationary tap on this same action, keeping keyboard/mouse click.
let topTpPress:{id:number;game:Game;farm:boolean;x:number;y:number}|null=null;
let topTpFollowup:{id:number;x:number;y:number;until:number}|null=null;
topDefenseTp.addEventListener('pointerdown',e=>{
  topTpFollowup=null;
  if(e.pointerType!=='touch'||!e.isPrimary||!game||topDefenseTp.disabled||topDefenseTp.hidden)return;
  topTpPress={id:e.pointerId,game,farm:game.onFarm(),x:e.clientX,y:e.clientY};
  topDefenseTp.setPointerCapture(e.pointerId);
});
const cancelTopTp=(e:PointerEvent)=>{const press=topTpPress;if(press?.id===e.pointerId){topTpPress=null;topTpFollowup={id:e.pointerId,x:press.x,y:press.y,until:performance.now()+500};}};
topDefenseTp.addEventListener('pointermove',e=>{const press=topTpPress;if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)cancelTopTp(e);});
topDefenseTp.addEventListener('pointercancel',cancelTopTp);topDefenseTp.addEventListener('lostpointercapture',cancelTopTp);
topDefenseTp.addEventListener('pointerup',e=>{
  const press=topTpPress;if(!press||press.id!==e.pointerId)return;topTpPress=null;
  topTpFollowup={id:e.pointerId,x:e.clientX,y:e.clientY,until:performance.now()+500};e.preventDefault();
  const r=topDefenseTp.getBoundingClientRect();
  if(game!==press.game||game.onFarm()!==press.farm||topDefenseTp.hidden||topDefenseTp.disabled||
     Math.hypot(e.clientX-press.x,e.clientY-press.y)>12||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  topDefenseReturn();
});
topDefenseTp.onclick=e=>{
  const recent=topTpFollowup,fromTouch=e instanceof PointerEvent&&e.pointerType==='touch'||
    !!(e as MouseEvent&{sourceCapabilities?:{firesTouchEvents?:boolean}}).sourceCapabilities?.firesTouchEvents;
  if(e.isTrusted&&e.detail>0&&recent&&performance.now()<=recent.until&&
    (e instanceof PointerEvent&&e.pointerId===recent.id||fromTouch&&Math.hypot(e.clientX-recent.x,e.clientY-recent.y)<=4)){topTpFollowup=null;return;}
  topDefenseReturn();
};
function executeFarmWatch(g:Game,p:FarmReturnPlan){
 if(game!==g||net||g.state!=='playing')return;
 if(p.method==='scroll'&&g.canReturnScroll()){sendCmd({t:'returnScroll'});farmWatch.beginChannel(g);tip(p.reason==='danger'?F('Угроза Бастиону: возвращаемся свитком.','Bastion threatened: returning by scroll.'):F('Скоро новая волна: возвращаемся свитком.','Next wave soon: returning by scroll.'),3);return;}
 shopWant=null;groundGuide=null;if(moveToGround(g,p))tip(p.reason==='interrupted'?F('ТП прерван, свиток сохранён. Идём к Бастиону.','TP interrupted, scroll kept. Walking to Bastion.'):F('Автовозврат: идём к Бастиону.','Auto-return: walking to Bastion.'),3);
}
function pumpFarmWatch(g:Game){if(paused||net||shopOpen||fifth?.g===g||!$('settings').hidden||!$('storyOv').hidden)return;const p=farmWatch.poll(g,!!recentBastionHit(g));if(p)executeFarmWatch(g,p);}
$('farmWatch').onclick=()=>{const g=game;if(!g||net||farmWatch.channel(g))return;if(farmWatch.active(g)){farmWatch.cancel();tip(F('Автовозврат отменён.','Auto-return canceled.'),2);return;}
 if(farmWatch.arm(g,g.canReturnScroll()))tip(F('Вернёмся до следующей волны или при угрозе Бастиону.','Return before the next wave or when Bastion is threatened.'),3);};
function farmLabel(g: Game) {
  return g.farmLocked ? 'Ферма закрыта: финальная битва' : g.farmCooldown > 0 ? `Группа через ${Math.ceil(g.farmCooldown)} с` : `Ферма · +${g.farmGold} за врага`;
}
function atFarm(g: Game) {
  return g.onFarm();
}
function visitFarm(g: Game) {
  if (g.farmLocked) { rejectMapOrder(F('Ферма закрыта: финальная битва','Farm closed: final battle'),4); return false; }
  if(!moveToGround(g,g.farm))return false;
  tip(g.farmCooldown > 0 ? farmLabel(g) : `Ферма: побеждайте слабых врагов за ${g.farmGold} золота. Следующая группа вступает в бой сразу и будет сильнее. Волны продолжаются.`, 4);
  return true;
}
$('farmBtn').onclick = () => { if (game?.state === 'playing' && game.w.alive[game.heroId]) visitFarm(game); };
$('farmReturn').onclick = () => {
  const g = game;
  if (!g || g.state !== 'playing' || !g.w.alive[g.heroId] || !atFarm(g)) return;
  shopWant = null; // Return ready to fight, without opening a shop over the battlefield.
  moveToGround(g,farmDefenseDestination(g));
};
// ---------- minimap ----------
const mm = $('mm') as HTMLCanvasElement, mmc = mm.getContext('2d')!;
let mapExpanded=false,mapExpandedGame:Game|null=null,mapRejectText='',mapRejectUntil=0;
function rejectMapOrder(message:string,seconds=2.5){
  tip(message,seconds);if(mapExpanded){mapRejectText=message;mapRejectUntil=performance.now()+seconds*1000;}
}
// Fit the portrait map below actual localized header/legend height, not an
// assumed one-line title. This is layout only; the existing canvas projection remains.
function fitPortraitBigMap(){
 if(!mapExpanded)return;
 const edge=Math.ceil($('bigMapLegend').getBoundingClientRect().bottom)+8,value=edge+'px';
 if(document.body.style.getPropertyValue('--big-map-content-top')!==value)document.body.style.setProperty('--big-map-content-top',value);
}
if(typeof ResizeObserver!=='undefined'){const mapLayout=new ResizeObserver(fitPortraitBigMap);mapLayout.observe($('bigMapLegend'));mapLayout.observe($('bigMapShade').querySelector('header')!);}
window.addEventListener('resize',fitPortraitBigMap);
function setBigMap(on:boolean){
 const g=game;
 if(on&&(!g||g.state!=='playing'||paused||shopOpen||!$('settings').hidden||!$('storyOv').hidden||!$('end').hidden||!$('start').hidden))return;
 if(on===mapExpanded)return;
 mapExpanded=on;mapExpandedGame=on?g:null;mapRejectText='';mapRejectUntil=0;
 document.body.classList.toggle('mapExpanded',on);
 $('bigMapShade').hidden=!on;if(!on)closeLanePanel(false);
 $('bigMapBtn').setAttribute('aria-expanded',String(on));
 // Same canvas and actual game geometry; increase raster resolution when enlarged.
 mm.width=mm.height=on?320:160;lastMinimapAt=-Infinity;
 if(on){
  $('bigMapTitle').textContent=F('Карта: ','Map: ')+(g!.c.map.trainingArena?F('Арена Академии','Academy court'):g!.c.map.islands?fifthText(SUNKEN_NAME):t(g!.chapter.name));
  $('bigMapHint').textContent=F('Бой продолжается. Нажми на землю или цель.','Battle continues. Tap ground or a target.');
  const labels:Record<string,string>={bastion:F('Бастион','Bastion'),forge:F('Кузница','Forge'),arcane:F('Таверна','Arcane'),training:F('Статы','Stats'),xp:F('Опыт','XP'),fountain:F('Фонтан','Fountain'),farm:g!.farmLocked?F('Ферма закрыта','Farm locked'):F('Ферма','Farm'),hero:F('Герой','Hero'),enemy:F('Враг','Enemy'),healer:F('Знахарь','Healer'),siege:F('Катапульта','Siege'),boss:F('Босс','Boss'),objective:F('Цель','Objective'),water:F('Вода','Water'),crystal:F('Скалы','Crystal rocks'),camp:F('Лагерь','Camp'),camera:F('Камера','Camera'),route:F('Маршрут','Route')};
  for(const node of Array.from($('bigMapLegend').querySelectorAll<HTMLElement>('[data-label]')))node.textContent=labels[node.dataset.label!]??'';
  for(const span of Array.from($('mapLandmarks').querySelectorAll<HTMLElement>('span')))span.hidden=!!g!.c.map.trainingArena;
  $('legendFarm').hidden=!!g!.c.map.trainingArena||!!g!.c.map.islands;$('legendWater').hidden=!g!.c.map.islands;$('legendCrystal').hidden=!g!.c.map.crystals;$('legendCamp').hidden=!g!.camp;
  $('legendObjective').hidden=fifth?.g!==g;
  $('bigMapLegend').setAttribute('aria-label',F('Обозначения карты','Map legend'));
  $('bigMapLanes').hidden=!laneAvailable(g);$('bigMapLanes').textContent=F('Линии','Lanes');fitPortraitBigMap();minimap();$('bigMapClose').focus({preventScroll:true});
 }
 else if(g?.state==='playing'&&!shopOpen)$('bigMapBtn').focus({preventScroll:true});
}
$('bigMapBtn').onclick=()=>setBigMap(!mapExpanded);
$('bigMapClose').onclick=()=>setBigMap(false);
$('bigMapShade').addEventListener('pointerdown',e=>e.stopPropagation());
let laneLast=-Infinity,lanePress:{index:string;action:string;target:string}|null=null;
function laneAvailable(g:Game|null){return !!g&&g.state==='playing'&&!g.c.map.trainingArena&&fifth?.g!==g&&!g.finalBossTotal&&!paused&&!shopOpen&&!!g.w.alive[g.heroId];}
function frontierName(f:FrontierFormation){return ({rush:F('Гончие','Hounds'),armor:F('Латники','Armored foes'),archers:F('Арбалетчики','Crossbowmen'),healers:F('Знахари','Healers'),warlocks:F('Колдуны','Warlocks')})[f];}
function laneName(id:string){return ({north:F('Север','North'),east:F('Восток','East'),south:F('Юг','South'),west:F('Запад','West'),nw:F('Северо-запад','Northwest'),ne:F('Северо-восток','Northeast'),sw:F('Юго-запад','Southwest'),se:F('Юго-восток','Southeast')} as Record<string,string>)[id]??id;}
function closeLanePanel(focus=true){$('lanePanel').hidden=true;laneLast=-Infinity;lanePress=null;if(focus&&mapExpanded)$('bigMapLanes').focus({preventScroll:true});}
let fieldPress:{gate:string;wave:string}|null=null;
function renderFieldWorks(g:Game){
 const panel=$('fieldWorksPanel'),f=g.fieldWorkForecast();panel.hidden=g.expedition?.fieldWorks!==1;if(panel.hidden)return;
 T('fieldWorksTitle',F('Полевой заслон','Field barricade')+(f?' · '+F('волна ','wave ')+f.wave:''));
 T('fieldWorksInfo',!f?F('Доступно перед обычными волнами начиная с третьей.','Available before regular waves from wave three.'):f.paid!==null?F('Подготовлен: ','Prepared: ')+laneName(g.c.map.gates[f.paid].id)+F('. Одно применение.','. Single use.'):F('За ','For ')+f.cost+F(' з. замедлит первых 6 врагов на линии на 45% на 8 с.',' g, slow the first 6 foes on this lane by 45% for 8 s.')+F(' Лучше на приоритетной линии; оставь 450 з. на покупки и ремонт.',' Prefer the priority lane; keep 450 g for gear and repair.'));
 const priority=g.frontierWaveOrder()?.gate;const list=$('fieldWorksRows');if(list.children.length!==g.c.map.gates.length)list.innerHTML=g.c.map.gates.map((_,i)=>'<button type="button" data-field-gate="'+i+'"></button>').join('');
 for(const [i,gate] of g.c.map.gates.entries()){const b=list.children[i] as HTMLButtonElement,enabled=!!f&&f.gates.includes(i);b.hidden=!enabled;b.disabled=!enabled||f!.paid!==null||!f!.affordable;b.dataset.wave=String(f?.wave??0);b.setAttribute('aria-pressed',String(f?.paid===i));b.dataset.recommended=String(f?.paid===null&&priority===i);const label=laneName(gate.id)+(f?.paid===i?' ✓':f?.paid===null&&priority===i?F(' · приоритет',' · priority'):'');if(b.textContent!==label)b.textContent=label;}
}
$('fieldWorksRows').addEventListener('pointerdown',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-field-gate]');fieldPress=b?{gate:b.dataset.fieldGate!,wave:b.dataset.wave!}:null;});
$('fieldWorksRows').addEventListener('pointercancel',()=>{fieldPress=null;});
$('fieldWorksRows').addEventListener('click',e=>{const pressed=fieldPress;fieldPress=null;const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-field-gate]'),g=game;if(!b||b.disabled||!g||!mapExpanded)return;if(e.detail>0&&pressed&&(pressed.gate!==b.dataset.fieldGate||pressed.wave!==b.dataset.wave)){renderLanePanel(true);return;}sendCmd({t:'fieldWork',gate:Number(b.dataset.fieldGate),wave:Number(b.dataset.wave)});});
function renderReconPanel(g:Game){
 const panel=$('reconPanel'),points=g.reconStatus();panel.hidden=!points.length;if(panel.hidden)return;
 T('reconTitle',F('Разведывательные посты','Survey posts')+' · '+Math.min(RECON_REQUIRED,points.filter(p=>p.captured).length)+'/'+RECON_REQUIRED);
 T('reconInfo',g.reconClosed?F('Разведка завершена: началась последняя волна.','Survey closed: final wave started.'):F('Нажми пост, герой пойдёт туда. Останься в круге 2 секунды.','Select a post to approach. Stay within the circle for 2 seconds.'));
 const row=$('reconRows');if(row.children.length!==points.length)row.innerHTML=points.map((p)=>'<button type="button" data-recon="'+p.gate+'"></button>').join('');
 for(const [i,p] of points.entries()){const b=row.children[i] as HTMLButtonElement;b.dataset.recon=String(p.gate);b.disabled=p.captured||g.reconClosed;const t=laneName(p.id)+(p.captured?' ✓':p.progress>0?' · '+Math.floor(p.progress*100)+'%':'');if(b.textContent!==t)b.textContent=t;}
}
$('reconRows').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-recon]'),g=game;if(!g||!b||b.disabled||!mapExpanded||!laneAvailable(g)||g.reconClosed)return;const p=g.reconStatus().find(x=>x.gate===Number(b.dataset.recon));if(p&&!p.captured){shopWant=null;groundGuide=null;if(moveToGround(g,p)){tip(F('К посту: ','To post: ')+laneName(p.id),3);setBigMap(false);}}});
function renderLanePanel(force=false){
 const g=game,panel=$('lanePanel');if(panel.hidden)return;
 if(!g||!laneAvailable(g)||!mapExpanded){closeLanePanel(false);return;}
 const now=performance.now();if(!force&&now-laneLast<120)return;laneLast=now;
 renderFieldWorks(g);renderReconPanel(g);
 const rows=laneSnapshot(g);
 $('laneHint').textContent=rows.some(r=>r.order)?F('Янтарная линия — гарантированный тактический отряд. Остальные открытые ворота — возможные направления. Бой продолжается.','Amber lane marks the guaranteed tactical formation. Other open gates can also spawn enemies. Battle continues.'):F('Бой продолжается. Враги сгруппированы по реальным воротам. Следующая волна показывает возможные направления, а не прогноз состава.','Battle continues. Foes are grouped by their actual gates. The next wave shows eligible directions, not predicted unit counts.');
 const titan=upcomingTitan(g);if(titan)$('laneHint').textContent+=' '+titanPrepText(titan)+' · '+titanPrepHint(titan);
 const list=$('laneRows');
 // Keep the same touch target across live updates (especially at ×4).
 // A count/priority change must never detach a button between down and up.
 if(list.children.length!==rows.length)list.innerHTML=rows.map(row=>'<div class="laneRow"><div><b></b><small></small></div><small></small><button data-lane="'+row.index+'"></button><button type="button" data-lane-return="'+row.index+'" hidden></button></div>').join('');
 const set=(el:Element,value:string)=>{if(el.textContent!==value)el.textContent=value;};
 for(const row of rows){
  const live=!!row.target,go=live?'attack':(row.next||row.queued>0)&&row.intercept?'intercept':'';
  const info=[F('Врагов ','Foes ')+row.alive,F('ожидают выхода ','queued ')+row.queued,...(row.siege?[F('Катапульты ','Siege ')+row.siege]:[]),...(row.healers?[F('Лекари ','Healers ')+row.healers]:[]),...(row.bosses?[F('Боссы ','Bosses ')+row.bosses]:[])].join(' · ');
  const el=list.children[row.index] as HTMLElement,head=el.firstElementChild!,button=el.querySelector('[data-lane]') as HTMLButtonElement;
  el.dataset.live=String(live);el.dataset.priority=String(!!row.order);set(head.children[0],laneName(row.id));set(head.children[1],row.order?F('Приоритет: ','Priority: ')+frontierName(row.order.formation)+' ×'+row.order.count:F('Следующая: ','Next: ')+(row.next?F('открыта','open'):F('закрыта','closed')));set(el.children[1],info);
  button.dataset.laneAction=go;button.dataset.laneTarget=laneActionKey(row);button.disabled=!go;set(button,live?F('К цели: ','Target: ')+t(row.target!.name):go?F('К рубежу обороны','Go to defense point'):F('Нет угрозы','No threat'));
  const rb=el.querySelector('[data-lane-return]') as HTMLButtonElement;const enabled=!net&&g.playerCount===1&&g.canReturnScroll()&&(!!row.target||!!row.intercept&&(row.next||row.queued>0));rb.hidden=!enabled;rb.disabled=!enabled;set(rb,F('ТП на базу → эта линия (1 свиток)','TP to base → this lane (1 scroll)'));

 }
}
function openLanePanel(){const g=game;if(!laneAvailable(g))return;if(!mapExpanded)setBigMap(true);if(!mapExpanded)return;
 $('laneTitle').textContent=F('Линии обороны','Defense lanes');$('laneHint').textContent=F('Бой продолжается. Враги сгруппированы по реальным воротам. Следующая волна показывает возможные направления, а не прогноз состава.','Battle continues. Foes are grouped by their actual gates. The next wave shows eligible directions, not predicted unit counts.')+(g!.frontierWaveOrder()?F(' Янтарная линия — известный тактический отряд.',' Amber lane marks the fixed tactical formation.'):'');
 $('laneClose').setAttribute('aria-label',F('К карте','Back to map'));$('lanePanel').hidden=false;renderLanePanel(true);const tray=$('lanePanel').querySelector<HTMLElement>('.laneCard');if(tray)tray.scrollTop=0;$('laneClose').focus({preventScroll:true});
}
$('bigMapLanes').onclick=openLanePanel;$('laneClose').onclick=()=>closeLanePanel();
$('lanePanel').addEventListener('pointerdown',e=>e.stopPropagation());
$('laneRows').addEventListener('pointerdown',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-lane]');lanePress=b?{index:b.dataset.lane!,action:b.dataset.laneAction!,target:b.dataset.laneTarget!}:null;});
$('laneRows').addEventListener('pointercancel',()=>{lanePress=null;});
$('laneRows').addEventListener('click',e=>{const pressed=lanePress;lanePress=null;const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-lane]'),g=game;if(!button||button.disabled||!g||!laneAvailable(g)||!mapExpanded)return;
 if(e.detail>0&&pressed&&(pressed.index!==button.dataset.lane||pressed.action!==button.dataset.laneAction||pressed.target!==button.dataset.laneTarget)){renderLanePanel(true);tip(F('Линия изменилась, выбери цель ещё раз.','Lane changed; choose the target again.'),2);return;}
 const row=laneSnapshot(g).find(x=>x.index===Number(button.dataset.lane));if(!row||!laneActionMatches(row,button.dataset.laneTarget??'')){renderLanePanel(true);tip(F('Цель изменилась, выбери её снова.','Target changed; choose again.'),2);return;}
 if(button.dataset.laneAction==='attack'&&row.target&&g.w.alive[row.target.id]&&g.w.gen[row.target.id]===row.target.gen){shopWant=null;groundGuide=null;sendCmd({t:'attack',target:row.target.id});tip(F('Линия: ','Lane: ')+laneName(row.id)+' · '+t(row.target.name),3);setBigMap(false);}
 else if(button.dataset.laneAction==='intercept'&&!row.target&&(row.next||row.queued>0)&&row.intercept&&moveToGround(g,row.intercept)){tip(F('Рубеж: ','Defense point: ')+laneName(row.id),3);setBigMap(false);}
 else renderLanePanel(true);
});

$('laneRows').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-lane-return]'),g=game;if(!b||b.disabled||b.hidden||!g||net||!mapExpanded||!laneAvailable(g))return;
 const index=Number(b.dataset.laneReturn);if(!canReturnToLane(g,index)){renderLanePanel(true);return;}
 sendCmd({t:'returnScroll'});if(!laneReturn.begin(g,index))return;tip(F('ТП на базу, затем линия: ','TP to base, then lane: ')+laneName(g.c.map.gates[index].id),4);setBigMap(false);
});

let lastMinimapAt=-Infinity,lastMinimapGame:Game|null=null,lastShopHalf=3,lastMarkerDisplaySize=160,lastBastionMarkRadius=5;
// Hit-test the dots that were actually drawn, not a newer simulation tick at high speed.
let minimapEnemies:{id:number;gen:number;x:number;y:number;role:EnemyPriority|null;half:number}[]=[];

// Cache the actual collision footprints, rather than redraw hundreds of trees at 10 Hz.
const minimapProps=new WeakMap<MapDef,Map<string,HTMLCanvasElement>>();
function minimapObstacleLayer(g:Game,size:number){
  const map=g.c.map,key=g.chapter.theme+':'+size;
  let layers=minimapProps.get(map);if(!layers){layers=new Map();minimapProps.set(map,layers);}
  const cached=layers.get(key);if(cached)return cached;
  const layer=document.createElement('canvas');layer.width=layer.height=size;
  const c=layer.getContext('2d');if(!c)return layer;
  const unit=size/map.size,half=map.size/2;
  c.fillStyle=map.crystals?'#3d70a5':g.chapter.theme==='winter'?'#273b4d':g.chapter.theme==='ash'?'#201b20':g.chapter.theme==='desert'?'#503b2b':'#152b20';
  c.globalAlpha=.85;c.beginPath();
  for(const {x,y,r} of obstacles(map)){
    if(Math.abs(x)>half+r||Math.abs(y)>half+r)continue;
    const a=(x+half)*unit,b=(y+half)*unit,rr=r*unit;
    c.moveTo(a+rr,b);c.arc(a,b,rr,0,Math.PI*2);
  }
  c.fill();layers.set(key,layer);return layer;
}

const finalBossMinimapPoint=(g:Game,id:number)=>{
 const S=mm.width,scale=S/g.c.map.size,clamp=(n:number)=>Math.max(10,Math.min(S-10,n));
 return {x:clamp(S/2+g.w.x[id]*scale),y:clamp(S/2+g.w.y[id]*scale)};
};
function minimap() {
  const g=game;
  if(!g||(!settings.mm&&!mapExpanded)){lastMinimapAt=-Infinity;lastMinimapGame=null;minimapEnemies=[];return;}
  const now=performance.now();
  if(lastMinimapGame===g&&now-lastMinimapAt<100)return;
  const legend=(g.c.map.trainingArena?F('Арена: белый — герой, красный — враг, ромб — босс. Нажми цель.','Arena: white hero, red enemy, diamond boss. Tap a target.'):F('Миникарта: красный — враг; зелёный крест — знахарь; оранжевый ромб — катапульта; золотой круг — ремонт Бастиона. Нажми на цель.','Minimap: red enemy, green cross healer, orange diamond catapult, gold circle Bastion repair. Tap a target.'))+(g.partyRescue?F(' · Бирюзовый крест: павший союзник.',' · Cyan cross: fallen ally.'):'');
  if(!same('map-legend',legend)){mm.title=legend;mm.setAttribute('aria-label',legend);}
  lastMinimapAt=now;lastMinimapGame=g;minimapEnemies=[];lastMarkerDisplaySize=Math.min(mm.clientWidth,mm.clientHeight);
  const S = mm.width, half = (game?.c.map ?? content.map).size / 2, k = S / (game?.c.map ?? content.map).size, P = (v: number) => (v + half) * k;
  const winter = g.chapter.theme === 'winter';
  const ash = g.chapter.theme === 'ash';
  const swamp = g.chapter.theme === 'swamp', desert = g.chapter.theme === 'desert';
  mmc.fillStyle = g.c.map.crystals?'#263b57':desert ? '#8a7448' : swamp ? '#2a3624' : winter ? '#5a6a7e' : ash ? '#3a2e2c' : '#2f4a26'; mmc.fillRect(0, 0, S, S);
  if(g.c.map.trainingArena)drawCourt2d(mmc,g.c.map,P,k,true);
  else{drawIslandLayout(mmc,g.c.map,P,k);mmc.drawImage(minimapObstacleLayer(g,S),0,0);}
  mmc.strokeStyle = g.c.map.crystals?'#8cbcd0':desert ? '#e8cc8a' : swamp ? '#8a7a4a' : winter ? '#c8d2de' : ash ? '#c0602a' : '#a08a5a'; mmc.lineWidth = 4 * k * 1.2; mmc.lineCap = 'round';
  // Gates of the next wave pulse red (GDD §6: directions are shown before the wave).
  const open = new Set(fifth?.g!==g?g.laneForecast().filter(l=>l.next).map(l=>l.id):[]);
  const imminent=g.nextWaveIn<=8,priorityGate=g.frontierWaveOrder()?.gateId,field=g.fieldWorkForecast(),fieldGate=field?.paid!=null?g.c.map.gates[field.paid].id:undefined;
  for (const gt of g.c.map.trainingArena?[]:(game?.c.map ?? content.map).gates) {
    if(!g.c.map.islands){mmc.beginPath(); gt.road.forEach(([x, y], i) => i ? mmc.lineTo(P(x), P(y)) : mmc.moveTo(P(x), P(y))); mmc.stroke();}
    const [gx, gy] = gt.road[0];
    const active=open.has(gt.id);
    mmc.fillStyle = active ? (imminent ? '#ff755a' : '#bc6256') : '#6a4a8a';
    mmc.beginPath(); mmc.arc(P(gx), P(gy), active&&imminent?5:4, 0, Math.PI*2); mmc.fill();
    if(gt.id===fieldGate){mmc.save();mmc.strokeStyle='#73e6cf';mmc.lineWidth=2;mmc.strokeRect(P(gx)-9,P(gy)-9,18,18);mmc.restore();}
    if(gt.id===priorityGate){mmc.save();mmc.strokeStyle='#ffd46b';mmc.lineWidth=2;mmc.beginPath();mmc.arc(P(gx),P(gy),8,0,Math.PI*2);mmc.stroke();mmc.restore();}
    if(active&&imminent&&gt.road.length>1){
      const [nx,ny]=gt.road[1],dx=nx-gx,dy=ny-gy,length=Math.hypot(dx,dy);
      if(length>0){
        const ux=dx/length,uy=dy/length,ax=P(gx)+ux*12,ay=P(gy)+uy*12;
        mmc.save();mmc.strokeStyle='#ffc497';mmc.lineWidth=2.3;mmc.lineJoin='round';
        mmc.beginPath();mmc.moveTo(ax-ux*5-uy*3.5,ay-uy*5+ux*3.5);mmc.lineTo(ax,ay);
        mmc.lineTo(ax-ux*5+uy*3.5,ay-uy*5-ux*3.5);mmc.stroke();mmc.restore();
      }
    }
  }
  // Outline the actual area shown by the camera; keep taps and landmarks world-aligned.
  if(W>0&&H>0){
    const corners=[[0,0],[W,0],[W,H],[0,H]].map(([x,y])=>toWorld(x,y));
    if(corners.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))){
      mmc.save();mmc.strokeStyle='#d6efff';mmc.globalAlpha=.72;mmc.lineWidth=1.35;
      mmc.beginPath();corners.forEach(({x,y},i)=>i?mmc.lineTo(P(x),P(y)):mmc.moveTo(P(x),P(y)));
      mmc.closePath();mmc.stroke();
      // A brighter top edge distinguishes screen-up in the angled 3D view.
      mmc.globalAlpha=.9;mmc.lineWidth=2.25;mmc.beginPath();
      mmc.moveTo(P(corners[0].x),P(corners[0].y));mmc.lineTo(P(corners[1].x),P(corners[1].y));mmc.stroke();mmc.restore();
    }
  }
  // Fixed landmarks use the same coordinates as the terrain, collision and buildings.
  const w=g.w,b=g.bastionId,hit=recentBastionHit(g);
  const {fountain,shops}=g.c.map;
  if(!g.c.map.trainingArena){
  mmc.fillStyle='#69bffd';mmc.strokeStyle='#203e51';mmc.lineWidth=1;
  mmc.beginPath();mmc.arc(P(fountain.x),P(fountain.y),Math.max(2,fountain.radius*k),0,Math.PI*2);mmc.fill();mmc.stroke();
  const shopHalf=lastShopHalf=minimapShopHalf(mm.width,g.c.map.size,Math.min(mm.clientWidth,mm.clientHeight));
  const shopColors:Record<string,string>={forge:'#ffb16e',arcane:'#c69dff',training:'#8ddd98',xp_altar:'#ffe087'};
  for(const sh of shops){
    const house=housePos(sh),sx=P(house.x),sy=P(house.y),sr=shopHalf;
    mmc.fillStyle=shopColors[sh.id]??'#ead3a7';mmc.strokeStyle='#3a2d26';
    mmc.fillRect(sx-sr,sy-sr,2*sr,2*sr);mmc.strokeRect(sx-sr,sy-sr,2*sr,2*sr);
  }
  const bx = P(w.x[b]), by = P(w.y[b]);
  const bastionMarkRadius=lastBastionMarkRadius=Math.max(5,3.2*S/Math.max(1,lastMarkerDisplaySize));
  mmc.fillStyle = hit ? '#ffe0ce' : '#f2c14e'; mmc.beginPath(); mmc.arc(bx, by, bastionMarkRadius, 0, Math.PI * 2); mmc.fill();
  if (hit) {
    mmc.strokeStyle = '#ff694f'; mmc.lineWidth = 3;
    mmc.beginPath(); mmc.arc(bx, by, Math.max(9,bastionMarkRadius+4), 0, Math.PI * 2); mmc.stroke();
    if (hit.from !== null) {
      const a = hit.from;
      mmc.fillStyle = '#ff694f';
      mmc.beginPath();
      mmc.moveTo(bx + 21 * Math.cos(a), by + 21 * Math.sin(a));
      mmc.lineTo(bx + 11 * Math.cos(a - .43), by + 11 * Math.sin(a - .43));
      mmc.lineTo(bx + 11 * Math.cos(a + .43), by + 11 * Math.sin(a + .43));
      mmc.closePath(); mmc.fill();
    }
  }
  if(!g.c.map.islands){mmc.fillStyle = g.farmLocked || g.farmCooldown > 0 ? '#897d53' : '#ffda54'; mmc.strokeStyle = '#362108'; mmc.lineWidth = 2*k;
  mmc.beginPath(); mmc.arc(P(g.farm.x), P(g.farm.y), 7*k, 0, Math.PI * 2); mmc.fill(); mmc.stroke();
  mmc.fillStyle = '#362108'; mmc.font = `bold ${11*k}px system-ui`; mmc.textAlign = 'center'; mmc.fillText(g.farmLocked ? '×' : (displayLocale()==='ru-RU'?'Ф':'F'), P(g.farm.x), P(g.farm.y) + 4*k);}
  }
  { const cp=g.camp,contract=g.expeditionContract();
    if(cp){
      const on=g.campAlive()>0,goal=!!contract&&!contract.failed&&contract.camps===0&&(contract.id==='scout'||contract.id==='champion');
      mmc.strokeStyle=goal&&on?'#fff1a4':on?'#ffb04a':'rgba(255,176,74,.35)';mmc.lineWidth=goal&&on?3:2;
      mmc.beginPath();mmc.arc(P(cp.x),P(cp.y),Math.max(5,cp.radius*k),0,Math.PI*2);mmc.stroke();
      if(on){mmc.fillStyle=goal?'#fff1a4':'#ffb04a';mmc.beginPath();mmc.arc(P(cp.x),P(cp.y),2.5,0,Math.PI*2);mmc.fill();}
    }
  } // neutral camp and actual Scout/Champion objective
  mmc.strokeStyle = '#ffd785'; mmc.lineWidth = 2;
  const teamBoss=g.expedition?.contract==='raid'?g.expeditionContract()?.party?.boss:undefined;
  if(teamBoss&&w.alive[teamBoss.id]&&w.gen[teamBoss.id]===teamBoss.gen){
    mmc.save();mmc.strokeStyle='#7df5f1';mmc.lineWidth=2;mmc.beginPath();mmc.arc(P(w.x[teamBoss.id]),P(w.y[teamBoss.id]),8*k,0,Math.PI*2);mmc.stroke();mmc.restore();
  }
  for (const id of g.waitingBosses) {
    mmc.beginPath(); mmc.arc(P(w.x[id]), P(w.y[id]), (g.c.combat.enemyAggroRadius + w.r[id] + w.r[g.heroId]) * k, 0, Math.PI * 2); mmc.stroke();
  }
  for (let i = 0; i < w.n; i++) {
    if (!w.alive[i]) continue;
    const kd = w.kind[i];
    if (kd === KIND.enemy) {
      if(w.flags[i]&FLAG.neutral)continue;
      const x=P(w.x[i]),y=P(w.y[i]),s=w.flags[i]&FLAG.boss?6:3;
      const role=w.flags[i]&FLAG.boss?null:enemyPriority(g.c.enemies[g.enemyTypes[w.type[i]]],g.enemyRegenAura(i));
      minimapEnemies.push({id:i,gen:w.gen[i],x,y,role,half:role?5.8:s/2});
      if(!role){mmc.fillStyle=w.flags[i]&FLAG.boss?'#ff3aff':'#ff5a3a';mmc.fillRect(x-s/2,y-s/2,s,s);}
    }
    else if (kd === KIND.summon) { mmc.fillStyle = '#cfe8ff'; mmc.fillRect(P(w.x[i]) - 1.5, P(w.y[i]) - 1.5, 3, 3); }
  }
  // Survey markers share the exact world point used for physical capture.
  for(const post of g.reconStatus()){const x=P(post.x),y=P(post.y),s=reconMarkerHalf(S,lastMarkerDisplaySize);mmc.save();mmc.fillStyle=post.captured?'#97d58c':'#60e5cf';mmc.strokeStyle='#122b30';mmc.lineWidth=2;mmc.beginPath();mmc.moveTo(x,y-s);mmc.lineTo(x+s,y);mmc.lineTo(x,y+s);mmc.lineTo(x-s,y);mmc.closePath();mmc.fill();mmc.stroke();if(post.progress>0&&!post.captured){mmc.strokeStyle='#fff3a8';mmc.beginPath();mmc.arc(x,y,s+3,-Math.PI/2,-Math.PI/2+2*Math.PI*post.progress);mmc.stroke();}mmc.restore();}
  // Draw special enemies above the swarm so healers and siege can't be hidden by red dots.
  for(const m of minimapEnemies)if(m.role)drawEnemyPriority(mmc,m.role,m.x,m.y,m.half);
  for(const m of g.finalBossMarkers()){
    if(!m.alive)continue;
    const {x,y}=finalBossMinimapPoint(g,m.id);
    mmc.beginPath();mmc.arc(x,y,8,0,Math.PI*2);
    mmc.fillStyle=g.waitingBosses.has(m.id)?'#2b1c36':'#8a283a';mmc.fill();
    mmc.strokeStyle=g.waitingBosses.has(m.id)?'#f4ce7e':'#ffb29b';mmc.lineWidth=2;mmc.stroke();
    mmc.fillStyle='#fff6d8';mmc.font='bold 10px system-ui';mmc.textAlign='center';mmc.fillText(String(m.number),x,y+3.4);
  }
  if(fifth?.g===g&&fifth.escortStatus){
    mmc.save();mmc.strokeStyle='#f9d88ad9';mmc.lineWidth=2;mmc.setLineDash([2,2]);mmc.beginPath();
    const todo=[fifth.wagon,...fifth.route.slice(fifth.wagonLeg+1)];
    todo.forEach((q,i)=>i?mmc.lineTo(P(q.x),P(q.y)):mmc.moveTo(P(q.x),P(q.y)));mmc.stroke();mmc.restore();
  }
  {
    const planned=groundGuide?.game===g?groundGuide.points:null;
    const path=planned??g.displayedHeroRoute();
    if(path.length&&w.alive[g.heroId]){
      mmc.save();mmc.strokeStyle='#a4ebff';mmc.lineWidth=2;mmc.setLineDash([3,2]);mmc.beginPath();
      if(planned||fifth?.g===g||g.c.map.islands||g.terrainRouted){mmc.moveTo(P(w.x[g.heroId]),P(w.y[g.heroId]));
        for(const point of path)mmc.lineTo(P(point.x),P(point.y));mmc.stroke();}
      else{const target=path[path.length-1];mmc.setLineDash([]);mmc.beginPath();mmc.arc(P(target.x),P(target.y),3.5,0,Math.PI*2);mmc.stroke();}
      mmc.restore();
    }
  }
  if(fifth?.g===g)for(const p of fifth.markers()){
    const x=P(p.x),y=P(p.y);
    mmc.fillStyle=p.color;mmc.strokeStyle='#18131f';mmc.lineWidth=2;
    const numbered=fifth.checkpoint.sunken&&p.label==='site',radius=storyMarkerRadius({canvasSize:S,displaySize:lastMarkerDisplaySize},!!numbered);
    if(numbered){
      mmc.beginPath();mmc.arc(x,y,radius,0,Math.PI*2);mmc.fill();mmc.stroke();
      mmc.fillStyle='#15291c';mmc.font='bold 10px system-ui';mmc.textAlign='center';mmc.fillText(String(fifth.wave),x,y+3.3);
    }else{
      mmc.beginPath();mmc.moveTo(x,y-radius);mmc.lineTo(x+radius,y);mmc.lineTo(x,y+radius);mmc.lineTo(x-radius,y);mmc.closePath();mmc.fill();mmc.stroke();
    }
  }
  const focus=g.focusedEnemy();
  if(focus>=0){
    const mark=g.finalBossMarkers().find(m=>m.id===focus&&m.alive),p=mark?finalBossMinimapPoint(g,focus):{x:P(w.x[focus]),y:P(w.y[focus])};
    mmc.save();mmc.strokeStyle='#ffed9b';mmc.lineWidth=2.5;mmc.beginPath();mmc.arc(p.x,p.y,mark?11:6.5,0,Math.PI*2);mmc.stroke();mmc.restore();
  }
  if (g.playerCount > 1) for (const id of g.heroIds()) if (id !== g.heroId && w.alive[id]) { mmc.fillStyle = '#5ab0ff'; mmc.beginPath(); mmc.arc(P(w.x[id]), P(w.y[id]), 3.5, 0, 7); mmc.fill(); }
  if(g.partyBond)for(const [p,id] of g.heroIds().entries())if(w.alive[id]&&g.partyBarrier(p)){mmc.save();mmc.strokeStyle='#79e9ff';mmc.lineWidth=2;mmc.beginPath();mmc.arc(P(w.x[id]),P(w.y[id]),6.8,0,Math.PI*2);mmc.stroke();mmc.restore();}
  if(g.partyRescue)for(const f of g.fallenParty())drawRescueIcon(mmc,P(f.x),P(f.y),5.8,f.player,f.progress);
  if (w.alive[g.heroId]) { mmc.fillStyle = '#fff'; mmc.beginPath(); mmc.arc(P(w.x[g.heroId]), P(w.y[g.heroId]), 4, 0, 7); mmc.fill(); }
}
function checkWalkableTap(map:MapDef,point:{x:number;y:number}):boolean{
  if(landAt(map,point.x,point.y))return true;
  rejectMapOrder(F('Здесь вода. Нажми на сушу или мост.','This is water. Tap land or a bridge.'));
  return false;
}
// Free ground clicks are unchanged. Obstacle targets snap to nearby open ground, preserving normal recorded commands.
function moveToGround(g:Game,p:{x:number;y:number},accept?:(p:{x:number;y:number})=>boolean){
  if(!checkWalkableTap(g.c.map,p))return false;
  const h=g.heroId,w=g.w;
  const goal=groundTapGoal(g.c.map,{x:w.x[h],y:w.y[h]},p,w.r[h],accept);
  if(!goal){rejectMapOrder(F('Препятствие. Выбери свободное место рядом.','Obstacle. Choose nearby open ground.'));return false;}
  shopWant=null;
  if(Math.hypot(goal.x-p.x,goal.y-p.y)>.05)tip(F('Точка занята. Герой идёт рядом.','Blocked destination. Moving nearby.'),2.2,'route');
  const path=!net&&!g.c.map.islands?storyObjectivePath(g.c.map,{x:w.x[h],y:w.y[h]},goal,w.r[h]):null;
  if(path&&path.length>1){
    const plan:GroundGuide={game:g,points:path,tick:g.tick,lastDistance:Infinity,lastProgress:g.tick};
    groundGuide=plan;issueGuideWaypoint(plan);
    tip(F('Обхожу препятствие.','Going around the obstacle.'),2,'route');
  }else sendCmd({t:'moveTo',x:goal.x,y:goal.y});
  r3d?.showMarker(goal.x,goal.y);return true;
}
mm.addEventListener('pointerdown', e => {
  e.stopPropagation();
  const wasExpanded=mapExpanded;let accepted=false;
  try{
  const g=game;
  if(!g||paused||shopOpen||!g.w.alive[g.heroId]||g.state!=='playing'||fifthBreak){rejectMapOrder(F('Сейчас нельзя отдавать команды','Cannot give orders right now'));return;}
  const map=g.c.map,r=mm.getBoundingClientRect(),story=fifth?.g===g?fifth:null;
  // Canvas pixels are inside its CSS border; hit testing must use that same area.
  const goal=storyMapPoint(e.clientX,e.clientY,{left:r.left+mm.clientLeft,top:r.top+mm.clientTop,width:mm.clientWidth,height:mm.clientHeight},map.size,story?.markers()??[],{canvasSize:mm.width,displaySize:lastMinimapGame===g?lastMarkerDisplaySize:Math.min(mm.clientWidth,mm.clientHeight),numberedSite:!!story?.checkpoint.sunken});
  if(!goal)return;
  const mark=goal.marker;
  if(story&&mark){
    shopWant=null;
    const siege=story.defenseSiege,path=mark.label==='healer'?story.optionalHealer:null;
    if(story.academy&&mark.label==='boss'&&story.boss)sendCmd({t:'attack',target:story.boss.id});
    else if(mark.label==='siege'&&siege)sendCmd({t:'attack',target:siege.id});
    else goStoryObjective(goal,path??undefined);
    r3d?.showMarker(goal.x,goal.y);accepted=true;
    return;
  }
  // Final bosses have their own numbered symbols, including near the map's clipped edges.
  const bx=mm.width*(goal.x/map.size+.5),by=mm.width*(goal.y/map.size+.5);
  const hitRadius=Math.max(8,4.5*mm.width/Math.max(1,Math.min(mm.clientWidth,mm.clientHeight)));
  const fallen=g.fallenParty().filter(f=>f.player!==me).map(f=>({f,d:Math.hypot(bx-mm.width*(f.x/map.size+.5),by-mm.width*(f.y/map.size+.5))})).filter(q=>q.d<=hitRadius).sort((a,b)=>a.d-b.d)[0]?.f;
  if(fallen){accepted=actRescue(g,fallen.player);return;}
  const boss=g.finalBossMarkers().filter(m=>m.alive).map(m=>{
    const {x,y}=finalBossMinimapPoint(g,m.id);return {m,dist:Math.hypot(bx-x,by-y)};
  }).filter(q=>q.dist<=hitRadius).sort((a,b)=>a.dist-b.dist)[0]?.m;
  if(boss){
    shopWant=null;sendCmd({t:'attack',target:boss.id});
    tip(F(`Цель: босс №${boss.number}.`,`Target: boss #${boss.number}.`),2.2);accepted=true;return;
  }
  // Match the actual drawn stack: priority enemies are painted above posts.
  const radiusEnemy=Math.max(3,3.5*mm.width/Math.max(1,mm.clientWidth));
  const liveMarkers=lastMinimapGame===g?minimapEnemies.filter(m=>g.w.alive[m.id]&&g.w.gen[m.id]===m.gen&&g.w.kind[m.id]===KIND.enemy&&!(g.w.flags[m.id]&FLAG.neutral)):[];
  const postHalf=reconMarkerHalf(mm.width,lastMinimapGame===g?lastMarkerDisplaySize:Math.min(mm.clientWidth,mm.clientHeight));
  const posts=!g.reconClosed?g.reconStatus().filter(p=>!p.captured).map(p=>({p,x:mm.width*(p.x/map.size+.5),y:mm.width*(p.y/map.size+.5),half:postHalf})):[];
  const contact=minimapContactPick(bx,by,liveMarkers,posts,hitRadius);
  const enemyPick=liveMarkers.map(m=>({m,d:Math.hypot(bx-m.x,by-m.y)}))
    .filter(({m,d})=>d<=Math.max(radiusEnemy,m.role?m.half:0))
    .sort((a,b)=>a.d-b.d)[0];
  const chooseEnemy=(target:typeof minimapEnemies[number])=>{
    const name=g.c.enemies[g.enemyTypes[g.w.type[target.id]]]?.name??F('враг','enemy');
    const reason=target.role==='healer'?(g.enemyRegenAura(target.id)?F(' · аура лечения',' · healing aura'):F(' · лечит врагов',' · heals enemies')):target.role==='siege'?F(' · бьёт Бастион издалека',' · attacks the Bastion from afar'):'';
    sendCmd({t:'attack',target:target.id});tip(F(`Цель: ${name}`,`Target: ${t(name)}`)+reason,2.5);
  };
  if(contact?.kind==='enemy'){chooseEnemy(contact.marker);accepted=true;return;}
  if(contact?.kind==='post'){const post=contact.marker.p;accepted=moveToGround(g,post);if(accepted)tip(F('К посту: ','To post: ')+laneName(post.id),3);return;}
  // Hit only the visible shop square, including its outline, at any HUD size.
  const halfMarker=lastMinimapGame===g?lastShopHalf:minimapShopHalf(mm.width,map.size,Math.min(mm.clientWidth,mm.clientHeight));
  const selected=minimapShopPick(bx,by,map.shops.map(sh=>{
    const house=housePos(sh);
    return {sh,x:mm.width*(house.x/map.size+.5),y:mm.width*(house.y/map.size+.5)};
  }),halfMarker)?.sh;
  if(selected){accepted=approachShop({id:selected.id,x:selected.x,y:selected.y,r:selected.radius});return;}
  const b=g.bastionId;
  if(!map.trainingArena&&g.w.alive[b]&&Math.hypot(bx-mm.width*(g.w.x[b]/map.size+.5),by-mm.width*(g.w.y[b]/map.size+.5))<=lastBastionMarkRadius){accepted=approachBastionShop();return;}
  if(!checkWalkableTap(map,goal))return;
  const {x,y}=goal;
  // Island maps hide the farm: do not let an invisible hotspot override the tap.
  if(!map.trainingArena&&!map.islands&&Math.hypot(x-g.farm.x,y-g.farm.y)<=8){accepted=visitFarm(g);return;}
  // Other live markers retain the priority of shop squares and the farm.
  if(enemyPick){chooseEnemy(enemyPick.m);accepted=true;return;}
  accepted=moveToGround(g,{x,y});
  }finally{if(wasExpanded&&accepted)setBigMap(false);}
});

// ---------- first-run tutorial: a few steps, each cleared by doing it ----------
const touch = matchMedia('(pointer: coarse)').matches;
const tut = { step: -1, casts: 0, x0: 0, y0: 0, shown: '' };
function tutDone() { try { return localStorage.getItem('lb_tut') === '1'; } catch { return false; } }
function beginTutorial(g:Game){
  tut.step=tutDone()?-1:0;tut.casts=0;tut.shown='';tut.x0=g.w.x[g.heroId];tut.y0=g.w.y[g.heroId];
}
function tutorialActive(g:Game){return KEYS.some(k=>!!g.ability(k)?.effects&&(g.hero.skills[k]??0)>0);}
function tutorialLearn(g:Game):SkillKey|undefined{
  return !tutorialActive(g)&&g.hero.points>0?KEYS.find(k=>!!g.ability(k)?.effects&&canLearn(g.hero,k,g.c)):undefined;
}
function tutorialEnemy(g:Game){
  const w=g.w,h=g.heroId;let best=-1,d=Infinity;
  for(let i=0;i<w.n;i++){
    if(!w.alive[i]||w.kind[i]!==KIND.enemy||w.flags[i]&FLAG.neutral)continue;
    const gap=w.gap(h,i);if(gap<d){best=i;d=gap;}
  }
  return best;
}
const TUT: { text: (g:Game) => string; done: (g: Game) => boolean }[] = [
  { text: () => touch ? F('Потяни палец от точки касания в нижней половине экрана. Короткое касание земли тоже ведёт героя.','Drag from a touch in the lower half of the screen. A quick tap on the ground also moves your hero.') : F('Щёлкни по земле или нажми WASD, чтобы пойти.','Click the ground or press WASD to move.'), done: g => Math.hypot(g.w.x[g.heroId] - tut.x0, g.w.y[g.heroId] - tut.y0) > 1.25 },
  { text: () => F('Изучи первое активное умение кнопкой ниже или через «+».','Learn your first active ability below or with +.'), done: g => KEYS.some(k => (g.hero.skills[k] ?? 0) > 0) },
  { text: () => F('Первую волну можно начать сейчас или дождаться таймера.','Start the first wave now, or wait for the countdown.'), done: g => g.wave >= 1 },
  { text: g => !tutorialActive(g)?(tutorialLearn(g)?F('Теперь изучи активное умение и примени его в бою.','Learn an active ability and use it in battle.'):F('Пассивное умение работает само. Побеждай врагов до нового очка умений.','Passive abilities work automatically. Defeat enemies to earn another skill point.')):touch ? F('Подойди к врагам и нажми значок изученной способности. Герой атакует ближайших врагов сам.','Get close to the enemies and tap the ability you learned. Your hero attacks nearby enemies automatically.') : F('Подойди к врагам и примени изученную способность клавишей 1–4. Герой атакует ближайших врагов сам.','Get close and use your learned ability with keys 1–4. Your hero attacks nearby enemies automatically.'), done: () => tut.casts > 0 },
  { text: () => F('Купи предмет в Кузнице или улучши Бастион. Нажми на нужное здание, и герой подойдёт к нему.','Buy an item at the Forge or upgrade the Bastion. Select the building and your hero will walk to it.'), done: g => g.hero.items.length > 0 || Object.values(g.bastionLevels).some(v => v > 0) || g.wave >= 3 },
];
function tutorial() {
  const g = game, el = $('tut');
  if (!g || tut.step < 0 || g.state !== 'playing') { if (!el.hidden) el.hidden = true; return; }
  while (tut.step < TUT.length && TUT[tut.step].done(g)) tut.step++; // steps clear even while the hint is hidden
  if (tut.step < TUT.length && (!g.w.alive[g.heroId] || !$('shop').hidden || !$('grow').hidden || !$('storyOv').hidden)) { if (!el.hidden) el.hidden = true; tut.shown = ''; return; }
  if (tut.step >= TUT.length) { tut.step = -1; el.hidden = true; try { localStorage.setItem('lb_tut', '1'); } catch { /* ignore */ } tip(F('Теперь защищай Бастион и улучшай героя между волнами.','Defend the Bastion and upgrade your hero between waves.'), 3); return; }
  const line = `${tut.step + 1}/${TUT.length} · ${TUT[tut.step].text(g)}`;
  const learn=(tut.step===1||tut.step===3)?tutorialLearn(g):undefined,enemy=tut.step===3&&tutorialEnemy(g)>=0;
  const key=line+'|'+(learn??'')+'|'+enemy;
  if(key!==tut.shown){
    tut.shown=key;
    const skip=document.createElement('button');skip.id='tutSkip';skip.type='button';skip.textContent=F('Пропустить','Skip');
    skip.onclick=()=>{tut.step=TUT.length;};
    if(tut.step===1||tut.step===3){
      const actions=document.createElement('div');actions.className='tutActions';
      if(learn){
        const button=document.createElement('button'),name=t(names[g.ability(learn)!.id]??g.ability(learn)!.id);
        button.id='tutLearn';button.type='button';button.textContent=F(`Изучить: ${name}`,`Learn: ${name}`);
        button.onclick=()=>{if(game===g&&!paused&&!shopOpen&&tutorialLearn(g)===learn){button.disabled=true;sendCmd({t:'learn',key:learn});}};
        actions.append(button);
      }
      if(enemy){
        const go=document.createElement('button');go.id='tutGoEnemy';go.type='button';go.textContent=F('К врагам','Go to enemies');
        go.onclick=()=>{const id=tutorialEnemy(g);if(game===g&&!paused&&!shopOpen&&id>=0)sendCmd({t:'attack',target:id});};
        actions.append(go);
      }
      actions.append(skip);el.replaceChildren(line,actions);
    }else if(tut.step===2){
      const start=document.createElement('button');start.id='tutStartWave';start.type='button';start.textContent=F('Начать волну','Start wave');
      start.onclick=()=>{if(game===g&&!paused&&g.wave<1){$('wave').click();start.disabled=true;}};
      el.replaceChildren(line,start,skip);
    }else if(tut.step===4){
      const forge=g.c.map.shops.find(q=>q.id==='forge');
      if(forge){
        const go=document.createElement('button');go.id='tutGoForge';go.type='button';go.textContent=F('К Кузнице','Go to Forge');
        go.onclick=()=>{if(g===game&&!paused)approachShop({id:forge.id,x:forge.x,y:forge.y,r:forge.radius});};
        el.replaceChildren(line,go,skip);
      }else el.replaceChildren(line,skip);
    }else el.replaceChildren(line,skip);
    el.hidden=false;
  }
}
let bossKey = '';
let bossAction:{id:number;gen:number;game:Game}|null=null;
let bossSupportAction:{id:number;gen:number;game:Game}|null=null;
let finaleActions:({id:number;gen:number;game:Game}|null)[]=[];
type WallIntent={game:Game;id:number;gen:number};
let finaleWallShown:WallIntent|null=null,finaleWallPressed:WallIntent|null=null;
$('finaleIntercept').addEventListener('pointerdown',()=>{finaleWallPressed=finaleWallShown;});
$('finaleIntercept').addEventListener('pointercancel',()=>{finaleWallPressed=null;});
$('finaleIntercept').onclick=e=>{
 const shown=finaleWallShown,pressed=finaleWallPressed,g=game;finaleWallPressed=null;
 if(!g||!shown||g!==shown.game||!emergencyEnabled(g)||e.detail>0&&(!pressed||pressed.game!==g||pressed.id!==shown.id||pressed.gen!==shown.gen))return;
 const fresh=finaleWallThreats(g,recentBastionHit(g)?.source)[0];if(!fresh||fresh.id!==shown.id||fresh.gen!==shown.gen)return;
 shopWant=null;attackBoss(shown);
};
$('finaleInterceptTP').onclick=()=>{const g=game;if(g&&finaleWallThreats(g,recentBastionHit(g)?.source).length)quickDefenseReturn(false);};

// The final preparation tray can wrap differently across phones and locales.
function measureFinaleTray(){const box=$('bossBar');if(!box.hidden){const bottom=Math.ceil(box.getBoundingClientRect().bottom)+8,value=bottom+'px';if(document.body.style.getPropertyValue('--boss-hud-bottom')!==value)document.body.style.setProperty('--boss-hud-bottom',value);if((!$('finalePrep').hidden||!$('finaleWall').hidden)&&document.body.style.getPropertyValue('--finale-bottom')!==value)document.body.style.setProperty('--finale-bottom',value);}}
if(typeof ResizeObserver!=='undefined'){const r=new ResizeObserver(measureFinaleTray);r.observe($('bossBar'));}window.addEventListener('resize',measureFinaleTray);
const finaleButtons=Array.from({length:4},(_,i)=>$('finaleBoss'+(i+1)) as HTMLButtonElement);
function attackBoss(a:{id:number;gen:number;game:Game}|null){
 const g=game;if(!a||g!==a.game||g.state!=='playing'||paused||shopOpen||!g.w.alive[g.heroId]||!g.w.alive[a.id]||g.w.gen[a.id]!==a.gen)return;
 groundGuide=null;sendCmd({t:'attack',target:a.id});
}
// At ×4 a healer or add can disappear between pressing and releasing its
// shortcut. Keep the actual rendered entity and its generation until release.
function bindBossShortcut(button:HTMLElement,shown:()=>WallIntent|null){
 let pressed:WallIntent|null=null;
 button.addEventListener('pointerdown',()=>{pressed=shown();});
 button.addEventListener('pointercancel',()=>{pressed=null;});
 button.addEventListener('click',e=>{
   const target=shown(),p=pressed;pressed=null;
   if(!target||combatModalOpen()||button.closest('[hidden]')||(button as HTMLButtonElement).disabled)return;
   if(e.detail>0&&(!p||p.game!==target.game||p.id!==target.id||p.gen!==target.gen)){
     tip(F('Цель изменилась. Нажми ещё раз.','Target changed. Tap again.'),1.5);return;
   }
   attackBoss(target);
 });
}
finaleButtons.forEach((button,i)=>bindBossShortcut(button,()=>finaleActions[i]??null));
bindBossShortcut($('bossGo'),()=>bossAction);
bindBossShortcut($('bossSupportGo'),()=>bossSupportAction);
function finalePreparationGame(){
 const g=game;if(!g||g.state!=='playing'||g.expedition?.curve!==1||paused||shopOpen||!g.w.alive[g.heroId]||!g.finalBossTotal||!finaleTargets(g).ready)return null;
 return g;
}
let scoutGame:Game|null=null;
function closeFinaleScout(){scoutGame=null;$('finaleScoutOv').hidden=true;}
$('finaleScoutClose').onclick=closeFinaleScout;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('finaleScoutOv').hidden){e.preventDefault();e.stopImmediatePropagation();closeFinaleScout();}},{capture:true});
$('finaleScoutOv').addEventListener('click',e=>{if(e.target===$('finaleScoutOv'))closeFinaleScout();});
$('finaleScout').onclick=()=>{
 const g=finalePreparationGame();if(!g)return;const plan=finaleScout(g);if(!plan)return;
 scoutGame=g;$('finaleScoutTitle').textContent=F('Разведка порталов','Portal scouting');
 $('finaleScoutHint').textContent=F('Следующая сила '+plan.rank+'/4. Выбери соперника по его атакам; не подходи близко к остальным порталам.','Next threat '+plan.rank+'/4. Choose an opponent by its attacks; avoid approaching other portals.');
 const rows=$('finaleScoutRows');rows.replaceChildren();
 for(const row of plan.rows){
  const card=document.createElement('article');card.dataset.recommended=String(row.recommended);
  const title=document.createElement('h3');title.textContent='#'+row.number+' '+t(row.name)+(row.recommended?F(' · совет',' · suggested'):'');
  const stats=document.createElement('small');stats.textContent=F('ОЗ ','HP ')+row.hp.toLocaleString(displayLocale())+F(' · базовый удар ',' · base attack ')+row.damage.toLocaleString(displayLocale())+' · '+Math.ceil(row.distance)+F(' м',' m');
  card.append(title,stats);
  for(const advice of row.advice){const p=document.createElement('p');p.textContent=F(advice.ru,advice.en);card.append(p);}
  const button=document.createElement('button');button.type='button';button.dataset.portal=String(row.number);button.textContent=F('К боссу #','To boss #')+row.number;
  button.onclick=()=>{const current=finalePreparationGame();if(current!==g||scoutGame!==g||!finaleScout(g)?.rows.some(r=>r.id===row.id&&r.gen===row.gen))return closeFinaleScout();closeFinaleScout();attackBoss({id:row.id,gen:row.gen,game:g});};
  card.append(button);rows.append(card);
 }
 $('finaleScoutOv').hidden=false;
};
type ManaIntent={game:Game;stock:number;allowance:number|null;buy:boolean};
let manaShown:ManaIntent|null=null,manaPressed:ManaIntent|null=null;
const manaIntent=(g:Game):ManaIntent=>({game:g,stock:g.manaDraughts(),allowance:g.manaDraughtAllowance(),buy:g.manaDraughtAllowance()!==0&&g.inPlaza()&&g.manaDraughts()<MANA_BELT_MAX&&(g.mana>=g.maxMana()*.85||!g.manaDraughts())});
const sameManaIntent=(a:ManaIntent|null,b:ManaIntent)=>!!a&&a.game===b.game&&a.stock===b.stock&&a.allowance===b.allowance&&a.buy===b.buy;
$('manaDraught').addEventListener('pointerdown',()=>{manaPressed=manaShown;});
$('manaDraught').addEventListener('pointercancel',()=>{manaPressed=null;});
$('manaDraught').onclick=e=>{
 const pressed=manaPressed;manaPressed=null;const g=game;if(!g?.manaBelt||g.state!=='playing'||paused||shopOpen||!g.w.alive[g.heroId])return;
 const intent=manaIntent(g);
 if(!sameManaIntent(manaShown,intent)||e.detail>0&&!sameManaIntent(pressed,intent))return;
 if(intent.buy){const it=g.item(MANA_DRAUGHT);if(it&&g.gold>=it.price!&&g.atShop('arcane',true))sendCmd({t:'buy',item:MANA_DRAUGHT,plaza:true});}
 else if(g.canDrinkManaDraught())sendCmd({t:'manaDraught'});
};
let retreatHintGame:Game|null=null;
function heroRetreatState(g:Game){
 const w=g.w,h=g.heroId,f=g.c.map.fountain,ratio=w.hp[h]/Math.max(1,w.maxHp[h]);
 const at=Math.hypot(w.x[h]-f.x,w.y[h]-f.y)<=f.radius+2,mana=finaleManaRecovery(g);
 const previous=retreatHintGame===g,healthLimit=fifth?.g===g ? .5 : .4;
 const manaNeed=mana.starved||at&&mana.final&&mana.manaRatio<.85||previous&&mana.final&&mana.manaRatio<.25;
 return {at,ratio,manaNeed,show:g.state==='playing'&&!!w.alive[h]&&!g.c.map.trainingArena&&(fifth?.g!==g||fifth.checkpoint.stage===3&&!fifth.practice)&&!paused&&!shopOpen&&!mapExpanded&&!g.returnAt&&(ratio<=healthLimit+(previous ? .1 : 0)||at&&ratio<.85||manaNeed)};
}
$('heroRetreat').addEventListener('pointerdown',e=>{portraitPressed=null;e.stopPropagation();});
$('heroRetreat').onclick=e=>{e.stopPropagation();
 const g=game;if(!g)return;const state=heroRetreatState(g);if(!state.show||state.at)return;
 const f=g.c.map.fountain;
 if(moveToGround(g,f,p=>Math.hypot(p.x-f.x,p.y-f.y)<=f.radius+2))tip(F('К фонтану: восстановить здоровье.','To fountain: recover health.'),2);
};
$('finaleFountain').onclick=()=>{
 const g=finalePreparationGame();if(!g)return;const f=g.c.map.fountain;
 shopWant=null;moveToGround(g,{x:f.x,y:f.y},p=>Math.hypot(p.x-f.x,p.y-f.y)<=f.radius+2);
};
$('finaleGear').onclick=()=>{
 const g=finalePreparationGame();if(!g?.raidSupplyWindow())return;
 const w=g.w,h=g.heroId;sendCmd({t:'moveTo',x:w.x[h],y:w.y[h]});openShop('forge');
};
$('finaleRepair').onclick=()=>{
 const g=finalePreparationGame();if(!g)return;const b=g.bastionId,w=g.w,price=g.bastionPrice('repair');
 if(price==null||g.gold<price||w.hp[b]>=w.maxHp[b]*.99)return;
 if(g.atShop('bastion',true)){sendCmd({t:'bastion',upgrade:'repair',plaza:true});}
 else approachBastionShop();
};

let finaleQuickQuote:{game:Game;id:string;kind:string;cost:number}|null=null,finaleQuickPending:{game:Game;until:number}|null=null;
function finaleGearOffer(g:Game){return g.expeditionGearQuote(g.autoGear?.style??g.equipmentStyle,g.autoGear?.reserve??(g.autoRepair?1:0)).choice;}
type BatchIntent={game:Game;style:EquipmentStyle;reserve:0|1|2;cap:number};
let finaleBatchShown:BatchIntent|null=null,finaleBatchPressed:BatchIntent|null=null;
const sameBatch=(a:BatchIntent|null,b:BatchIntent)=>!!a&&a.game===b.game&&a.style===b.style&&a.reserve===b.reserve&&a.cap===b.cap;
function finaleBatchPlan(g:Game):BatchIntent|null{
 if(net||g.playerCount!==1||g.expedition?.friendChallenge!==undefined||!g.raidSupplyWindow())return null;
 const style=g.autoGear?.style??g.equipmentStyle,reserve=g.autoGear?.reserve??(g.autoRepair?1:0),plan=g.expeditionGearQuote(style,reserve);
 return plan.choice?{game:g,style,reserve,cap:plan.budget}:null;
}
$('finaleBatch').addEventListener('pointerdown',()=>{finaleBatchPressed=finaleBatchShown;});
$('finaleBatch').addEventListener('pointercancel',()=>{finaleBatchPressed=null;});
$('finaleBatch').onclick=e=>{
 const g=finalePreparationGame(),pressed=finaleBatchPressed;finaleBatchPressed=null;if(!g)return;
 const plan=finaleBatchPlan(g);if(!plan||!sameBatch(finaleBatchShown,plan)||e.detail>0&&!sameBatch(pressed,plan))return;
 ($('finaleBatch') as HTMLButtonElement).disabled=true;finaleBatchShown=null;sendCmd({t:'prepareGear',style:plan.style,reserve:plan.reserve,cap:plan.cap});
};

$('finaleQuick').onclick=()=>{
 const g=finalePreparationGame(),shown=finaleQuickQuote;if(!g||!shown||shown.game!==g||!g.raidSupplyWindow()||finaleQuickPending?.game===g&&g.tick<=finaleQuickPending.until)return;
 const pick=finaleGearOffer(g);if(!pick||pick.item.id!==shown.id||pick.kind!==shown.kind||pick.cost!==shown.cost){bossKey='';bossHud();return;}
 finaleQuickPending={game:g,until:g.tick+(net?DELAY+2:1)};($('finaleQuick') as HTMLButtonElement).disabled=true;
 sendCmd(pick.kind==='reforge'?{t:'reforge',item:pick.item.id,plaza:true}:{t:'buy',item:pick.item.id,plaza:true,keep:pick.keep});
};
const bossProgressTracker=new BossProgressTracker();let bossProgressGame:Game|null=null;
function bossHud() {
  const g = game, w = g?.w;
  if(scoutGame&&finalePreparationGame()!==scoutGame)closeFinaleScout();
  const focus=g?.state==='playing'?g.focusedEnemy():-1;
  const finale=g&&g.state==='playing'&&g.finalBossTotal?finaleTargets(g):null;
  let b = finale?.betweenCleanup&&(focus<0||!finale.rows.some(r=>r.alive&&r.id===focus))?finale.cleanup!:finale?.preferred?.id ?? finale?.cleanup ?? focus;
  if (b < 0 && g && w && g.state === 'playing') for (let i = 0; i < w.n; i++) {
    if (!w.alive[i] || w.kind[i] !== KIND.enemy || !(w.flags[i] & FLAG.boss)) continue;
    const waiting = g.waitingBosses.has(i);
    if (b < 0 || (waiting === g.waitingBosses.has(b) ? w.maxHp[i] > w.maxHp[b] : !waiting)) b = i;
  }
  if(g&&w&&g.state==='playing'&&(focus<0||!(w.flags[focus]&FLAG.boss))){
    for(let i=0;i<w.n;i++)if(w.alive[i]&&(w.flags[i]&FLAG.boss)&&((g.bossBroodStatus(i)?.seconds??0)>0||(g.raidBossStatus(i)?.warnings.length??0)>0)){b=i;break;}
  }
  // A marked strike covering the local player outranks even an explicitly
  // selected different boss. The movement shortcuts are hidden during danger.
  if(g&&w&&finale&&g.raidTactics){
    const h=g.heroId;
    const danger=finale.rows.find(r=>r.alive&&g.raidBossStatus(r.id)?.warnings.some(m=>Math.hypot(w.x[h]-m.x,w.y[h]-m.y)<=m.r+w.r[h]));
    if(danger)b=danger.id;
  }
  // While attacking a support source, retain its supported boss in the
  // HUD rather than hiding the reason for that tactical target.
  if(g&&w&&g.raidSupport&&(b<0||!(w.flags[b]&FLAG.boss))){
    let closest=-1,distance=Infinity;
    for(let id=0;id<w.n;id++)if(w.alive[id]&&(w.flags[id]&FLAG.boss)&&!g.waitingBosses.has(id)){
      const heal=g.raidHealingStatus(id);
      if(heal?.sources.length&&heal.remaining>0){const q=w.gap(g.heroId,id);if(q<distance){closest=id;distance=q;}}
    }
    if(closest>=0)b=closest;
  }
  const el = $('bossBar');
  if (b < 0 || !g || !w) { if (!el.hidden) el.hidden = true; bossKey = '';bossAction=null;bossSupportAction=null;finaleActions=[];$('finalePrep').hidden=true;$('bossSupport').hidden=true;$('finaleWall').hidden=true;finaleWallShown=null;el.dataset.brood='false';bossProgressTracker.clear();$('bossProgress').hidden=true; return; }
  el.hidden = false;
  const def=g.c.enemies[g.enemyTypes[w.type[b]]],name=def?t(def.name):F('Враг','Enemy');
  const waiting=g.waitingBosses.has(b);
  const nextRank=g.expedition?.curve===1?Math.min(4,g.finalAwakened+1):0,shownRank=finaleThreatRank(g,b);
  const nextScale=waiting&&nextRank?EXPEDITION_FINAL_STAGES[nextRank-1].hp:1;
  const hp=Math.max(0,w.hp[b])*nextScale,max=w.maxHp[b]*nextScale;
  const ward=!!fifth?.ward&&fifth.g===g&&fifth.boss?.id===b;
  const isBoss=!!(w.flags[b]&FLAG.boss),role=isBoss?null:enemyPriority(def,g.enemyRegenAura(b));
  const number=isBoss?g.finalBossMarkers().find(m=>m.id===b&&m.alive)?.number:undefined;
  const percent=Math.max(0,Math.min(100,hp/max*100));
  const brood=isBoss&&!waiting?g.bossBroodStatus(b):null,raid=isBoss&&!waiting?g.raidBossStatus(b):null;
  const broodSeconds=brood?Math.ceil(brood.seconds*10)/10:0,warning=raid?.warnings[0],warningSeconds=warning?Math.ceil(warning.seconds*10)/10:0;
  const exposed=raid?Math.ceil(raid.opening*10)/10:0,shield=raid?.shield,shieldSeconds=shield?Math.ceil(shield.seconds*10)/10:0;
  const tactic=!!(brood||warning||exposed||shield||finale?.remaining||finale?.cleanupCount);
  const shortcutTarget=finale?.betweenCleanup&&finale.cleanup!=null?finale.cleanup:b;
  bossAction=tactic&&!warning?{id:shortcutTarget,gen:w.gen[shortcutTarget],game:g}:null;
  const canTarget=!warning&&!shopOpen&&!paused&&g.state==='playing'&&!!w.alive[g.heroId];
  finaleActions=finale?.rows.map(r=>r.alive&&canTarget?{id:r.id,gen:r.gen,game:g}:null)??[];
  const prep=!!(g.expedition?.curve===1&&finale?.ready);
  const heal=isBoss?g.raidHealingStatus(b):null,showSupport=!!heal?.sources.length;
  if(bossProgressGame!==g){bossProgressGame=g;bossProgressTracker.clear();}
  const progress=bossProgressTracker.update(isBoss&&!waiting&&!ward&&g.expedition&&w.alive[g.heroId]&&w.gap(g.heroId,b)<=14?{id:b,gen:w.gen[b],seconds:g.tick*g.dt,hp:w.hp[b],maxHp:w.maxHp[b],healReserve:heal?.remaining}:null);
  const progressEl=$('bossProgress');progressEl.hidden=!progress||!!warning||broodSeconds>0;
  if(progress&&!progressEl.hidden){
    const delta=progress.percent,slow=Math.abs(delta)<.5,state=delta>.5?'good':delta<-.5?'heal':slow?'slow':'';
    const fmt=(n:number)=>Math.abs(n).toLocaleString(displayLocale(),{maximumFractionDigits:1});
    const detail=slow?F('ОЗ почти не меняются','HP barely changing'):delta>0?F('−'+fmt(delta)+'% ОЗ','−'+fmt(delta)+'% HP'):F('+'+fmt(delta)+'% ОЗ','+'+fmt(delta)+'% HP');
    const line=F('За '+progress.seconds+' с: ','Last '+progress.seconds+'s: ')+detail+(progress.supportHeal>0?F(' · поддержка +',' · support healed +')+fmt(progress.supportHeal):'');
    T('bossProgress',line);progressEl.dataset.progress=state;
    progressEl.title=F('Изменение здоровья босса за прошедшие игровые секунды; не прогноз времени победы.','Observed boss HP change over recent simulation seconds; not a predicted time to victory.');
  }
  const healingSource=heal?.sources[0];
  bossSupportAction=showSupport&&heal!.remaining>0&&healingSource&&canTarget?{id:healingSource.id,gen:healingSource.gen,game:g}:null;
  const wallThreats=finale&&canTarget&&emergencyEnabled(g)?finaleWallThreats(g,recentBastionHit(g)?.source):[],wallTarget=wallThreats[0],wallTP=!!wallTarget&&!net&&g.playerCount===1&&!g.onFarm()&&g.canReturnScroll();
  finaleWallShown=wallTarget?{game:g,id:wallTarget.id,gen:wallTarget.gen}:null;
  const heroHealth=Math.floor(100*w.hp[g.heroId]/w.maxHp[g.heroId]),manaHealth=Math.floor(100*g.mana/Math.max(1,g.maxMana()));
  const baseHealth=Math.floor(100*w.hp[g.bastionId]/Math.max(1,w.maxHp[g.bastionId]));
  const repairPrice=g.bastionPrice('repair')??0,repairClose=g.atShop('bastion',true),canPrep=prep&&canTarget;
  const quickPending=finaleQuickPending?.game===g&&g.tick<=finaleQuickPending.until,prepSupply=prep&&g.raidGear&&g.raidSupplyWindow(),gearSignature=prepSupply?[g.equipmentStyle,g.autoGear,g.autoRepair,g.autoBuilderReserve(),g.hero.items,g.hero.backpack,g.hero.itemLevels,g.hero.reforges]:null;
  const k=JSON.stringify([wallThreats.length,wallTarget?.id,wallTarget?.gen,wallTarget?.reason,wallTP,g.returnScrolls(),showSupport,heal&&Math.ceil(heal.remaining),heal?.sources.map(s=>[s.id,s.gen,s.aura]),heal?.regenPerSecond,prep,heroHealth,manaHealth,baseHealth,repairPrice,repairClose,canPrep,prepSupply,quickPending,gearSignature,g.gold,nextRank,shownRank,finale?.cleanupCount,finale?.rows.map(r=>[r.id,r.gen,r.alive,r.waiting,Math.ceil(r.distance),r.id===focus]),canTarget,b,w.gen[b],name,max,Math.ceil(hp),waiting,ward,focus===b,role,number,displayLocale(),brood?.alive,brood?.cap,broodSeconds,brood?.needed,warning?.type,warningSeconds,exposed,shield?.rear,shieldSeconds,openingTempo.active,paused,!!shopOpen]);
  if (k === bossKey) return; bossKey = k;
  el.dataset.ward=String(ward);
  el.dataset.brood=String(tactic||showSupport);
  $('bossTactic').hidden=!tactic;
  $('finaleBosses').hidden=!finale?.remaining;
  $('finalePrep').hidden=!prep;if(!prep){finaleQuickQuote=null;$('finaleQuick').hidden=true;finaleBatchShown=null;$('finaleBatch').hidden=true;}
  $('bossSupport').hidden=!showSupport;$('finaleWall').hidden=!wallTarget;
  if(wallTarget){
   const name=t(g.c.enemies[wallTarget.enemy].name),a=$('finaleIntercept') as HTMLButtonElement,tp=$('finaleInterceptTP') as HTMLButtonElement;
   $('finaleWallText').textContent=F('Бастион '+baseHealth+'% · угроз у стен '+wallThreats.length,'Bastion '+baseHealth+'% · wall threats '+wallThreats.length);
   a.textContent=F('Перехват: ','Intercept: ')+name;a.title=F('Переключить обычную атаку на угрозу стенам','Switch normal attack to the wall threat');
   tp.hidden=!wallTP;tp.disabled=!wallTP;tp.textContent=F('ТП + перехват ×','TP + intercept ×')+g.returnScrolls();
   measureFinaleTray();
  }

  if(showSupport&&heal){
    const exhausted=heal.remaining<=.01,percent=Math.ceil(100*heal.remaining/Math.max(1,w.maxHp[b]));
    const sourceText=F(`Поддержка: ${heal.sources.length} · резерв ${percent}% ОЗ`,`Support: ${heal.sources.length} · reserve ${percent}% HP`);
    $('bossSupportText').textContent=exhausted?F('Резерв лечения босса исчерпан','Boss healing reserve spent'):sourceText+(heal.regenPerSecond?F(` · до +${Math.ceil(heal.regenPerSecond)} ОЗ/с`,` · up to +${Math.ceil(heal.regenPerSecond)} HP/s`):'');
    const button=$('bossSupportGo') as HTMLButtonElement;
    button.hidden=exhausted||g.academy;button.disabled=!bossSupportAction;
    button.textContent=F('К лекарю','To healer');
    const source=healingSource?g.c.enemies[g.enemyTypes[w.type[healingSource.id]]]:null;
    const sourceName=source?' · '+t(source.name):'';
    button.title=button.textContent+sourceName+' · '+F('Убей источник лечения — откроется окно для атаки босса.','Defeat the healing source to expose the boss.');
    button.setAttribute('aria-label',button.textContent+sourceName);
  }
  if(prep){
    $('finalePrepStatus').textContent=F(`Подготовка без таймера · ОЗ ${heroHealth}% · мана ${manaHealth}% · Бастион ${baseHealth}%`,`No timer · HP ${heroHealth}% · mana ${manaHealth}% · Bastion ${baseHealth}%`);
    const fountain=$('finaleFountain') as HTMLButtonElement,repair=$('finaleRepair') as HTMLButtonElement,gear=$('finaleGear') as HTMLButtonElement;
    const scout=$('finaleScout') as HTMLButtonElement;scout.textContent=F('Разведка','Scout');scout.disabled=!canPrep;
    gear.hidden=!g.raidGear;gear.disabled=!canPrep||!g.raidSupplyWindow();gear.textContent=F('Снаряжение','Gear');
    const offer=prepSupply?finaleGearOffer(g):null,quick=$('finaleQuick') as HTMLButtonElement,batch=$('finaleBatch') as HTMLButtonElement;
    const batchPlan=prepSupply?finaleBatchPlan(g):null;finaleBatchShown=canPrep?batchPlan:null;batch.hidden=!batchPlan;batch.disabled=!canPrep||!batchPlan;
    if(batchPlan){batch.textContent=F('Комплект до '+batchPlan.cap+' з.','Gear up to '+batchPlan.cap+' g');batch.title=F('Купить все доступные улучшения по выбранной сборке, сохранив резерв ремонта.','Buy all affordable upgrades for the selected build, preserving the repair reserve.');}
    finaleQuickQuote=offer?{game:g,id:offer.item.id,kind:offer.kind,cost:offer.cost}:null;
    quick.hidden=!offer;quick.disabled=!offer||!canPrep||!!quickPending;
    if(offer){const item=t(offer.item.name),verb=offer.kind==='reforge'?F('Перековать','Reforge'):offer.kind==='upgrade'?F('Улучшить','Upgrade'):F('Купить','Buy');
      quick.textContent=verb+' '+offer.cost+F(' з.','g');quick.title=verb+' '+item;quick.setAttribute('aria-label',verb+' '+item+' · '+offer.cost+F(' з.','g'));
      $('finalePrepStatus').textContent+=F(' · Доступно: ',' · Available: ')+item;
    }

    fountain.textContent=F('К фонтану','To fountain');fountain.disabled=!canPrep;
    repair.textContent=repairClose?F(`Ремонт ${repairPrice} з.`,`Repair ${repairPrice}g`):F('К ремонту','To repair');
    repair.disabled=!canPrep||baseHealth>=99||g.gold<repairPrice;measureFinaleTray();
  }
  $('finaleBosses').setAttribute('aria-label',F('Боссы финальной битвы','Final bosses'));
  finaleButtons.forEach((button,i)=>{
    const row=finale?.rows[i];
    button.hidden=!row;
    if(!row)return;
    button.disabled=!row.alive||!canTarget;
    button.dataset.targetState=row.alive?(row.waiting?'waiting':'active'):'cleared';
    button.setAttribute('aria-pressed',String(row.alive&&focus===row.id));
    button.dataset.recommended=String(row.alive&&focus<0&&!finale?.betweenCleanup&&finale?.preferred?.id===row.id);
    button.textContent=row.alive?String(row.number):'✓';
    const label= row.alive?t(g.c.enemies[g.enemyTypes[w.type[row.id]]].name)+(row.waiting?F(' · ждёт',' · waiting'):F(' · в бою',' · engaged')):F('Побеждён','Defeated');
    const stage=row.awakened??(row.waiting?nextRank:0);
    button.setAttribute('aria-label', '#'+row.number+' '+label+(row.alive?' · '+Math.ceil(row.distance)+F(' м',' m'):'')+(stage?F(' · сила ',' · threat ')+stage+'/4':'')+(row.waiting&&!finale?.betweenCleanup&&finale?.preferred?.id===row.id&&focus<0?F(' · рекомендуется',' · recommended'):''));
    if(nextRank&&row.alive&&row.waiting)button.title=button.getAttribute('aria-label')!+F(` · ОЗ ${Math.ceil(w.maxHp[row.id]*EXPEDITION_FINAL_STAGES[nextRank-1].hp)}`,` · HP ${Math.ceil(w.maxHp[row.id]*EXPEDITION_FINAL_STAGES[nextRank-1].hp)}`);
    if(!(nextRank&&row.alive&&row.waiting))button.title=button.getAttribute('aria-label')!;
  });
  if(tactic){
    $('bossTactic').dataset.casting=String(broodSeconds>0||!!warning);
    $('bossTactic').dataset.raid=warning?'danger':exposed?'open':shield?'shield':'';
    const text=warning?F(`УДАР ${warningSeconds.toFixed(1)} с · выйдите из красной зоны`,`STRIKE ${warningSeconds.toFixed(1)}s · leave the red area`):
      broodSeconds>0?F(`ПРИЗЫВ ${broodSeconds.toFixed(1)} с · нанеси ${brood!.needed} урона`,`SUMMON ${broodSeconds.toFixed(1)}s · deal ${brood!.needed} damage`):
      exposed?F(`БОСС ОТКРЫТ ${exposed.toFixed(1)} с · +25% урона героев`,`BOSS EXPOSED ${exposed.toFixed(1)}s · +25% hero damage`)+(openingTempo.active?F(' · ×1 временно',' · ×1 temporary'):''):
      shield?shield.rear?F('За щитом: атакуй, броня не защищает с тыла.','Behind the shield: attack from the rear.'):F(`Щит ${shieldSeconds.toFixed(1)} с · обойди в зелёный сектор`,`Shield ${shieldSeconds.toFixed(1)}s · flank into the green sector`):
      brood?F(`Свита ${brood.alive}/${brood.cap} · прерывай призыв ударами или оглушением`,`Brood ${brood.alive}/${brood.cap} · interrupt with attacks or stun`):
      finale?.cleanupCount?(finale.betweenCleanup?F(`Сначала свита: ${finale.cleanupCount}`,`Clear adds first: ${finale.cleanupCount}`):F(`Боссы побеждены · осталось врагов: ${finale.cleanupCount}`,`Bosses defeated · remaining enemies: ${finale.cleanupCount}`)):
      nextRank?F(`Финал ${finale!.total-finale!.remaining}/${finale!.total} · ${prep&&finale?.preferred?'совет #'+finale.preferred.number+' · ':''}сила ${shownRank}/4`,`Finale ${finale!.total-finale!.remaining}/${finale!.total} · ${prep&&finale?.preferred?'suggest #'+finale.preferred.number+' · ':''}threat ${shownRank}/4`):F(`Финал ${finale!.total-finale!.remaining}/${finale!.total} · выбери босса`,`Finale ${finale!.total-finale!.remaining}/${finale!.total} · select a boss`);
    $('bossTacticText').textContent=text;
    $('bossGo').hidden=g.academy||!!warning||!!finale?.remaining&&!finale?.betweenCleanup;
    $('bossGo').textContent=finale?.cleanupCount?F('К врагу','To enemy'):F('К боссу','To boss');
    ($('bossGo') as HTMLButtonElement).disabled=!!shopOpen||paused||g.state!=='playing'||!!warning;
  }
  el.dataset.enemyRole=isBoss?'boss':role??'enemy';
  const prefix=focus===b?'◎ ':'',label=(number!=null?'#'+number+' ':'')+name;
  const health=Math.ceil(hp).toLocaleString(displayLocale())+' / '+Math.ceil(max).toLocaleString(displayLocale());
  const state=waiting?F('до '+g.c.combat.enemyAggroRadius+' м','within '+g.c.combat.enemyAggroRadius+' m'):ward?F('печать','ward'):role==='healer'?(g.enemyRegenAura(b)?F('аура лечения','healing aura'):F('лечение','healer')):role==='siege'?F('осада','siege'):'';
  $('bossTarget').textContent=finale?prefix+label+' · '+Math.ceil(Math.max(0,w.gap(g.heroId,b)))+F(' м',' m')+(waiting?F(' · ждёт',' · waiting'):''):focus!==b&&waiting?F('Подойди к боссам на '+g.c.combat.enemyAggroRadius+' м','Approach bosses within '+g.c.combat.enemyAggroRadius+' m'):prefix+label+(state?' · '+state:'');
  $('bossHealthText').textContent=!finale&&focus!==b&&waiting?'':health;
  el.title=prefix+label+' · '+health+(waiting?F(' · подойдите на '+g.c.combat.enemyAggroRadius+' м',' · approach within '+g.c.combat.enemyAggroRadius+' m'):state?' · '+state:'');
  $('bossMeter').setAttribute('aria-valuenow',String(Math.round(percent)));
  $('bossMeter').setAttribute('aria-valuetext',`${Math.round(percent)}%${ward?F(' · защищён печатью',' · protected by a ward'):''}`);
  $('bossHp').style.width = percent.toFixed(1) + '%';
}
// DOM writes only when a value changes (writing every frame costs layout/parse time on phones).
const domLast = new Map<string, string>();
const same = (k: string, v: string) => { if (domLast.get(k) === v) return true; domLast.set(k, v); return false; };
const T = (id: string, v: string) => { if (!same('t' + id, v)) $(id).textContent = v; };
const Hh = (id: string, v: string) => { if (!same('h' + id, v)) $(id).innerHTML = v; };
const Wd = (id: string, f: number) => { const v = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%'; if (!same('w' + id, v)) $(id).style.width = v; };
const P = (id: string, v: string) => { if (!same('p' + id, v)) $(id).style.setProperty('--p', v); };
const D = (id: string, v: string) => { if (!same('d' + id, v)) $(id).style.display = v; };
// Multi-line status chips (high gold, threat, auto-repair, alarm) must never sit behind the hero panel.
const hudChips=document.querySelector<HTMLElement>('#top .chips')!;
function fitCombatHud(){
  const portraitControls=matchMedia('(pointer:coarse) and (max-width:600px) and (min-height:501px)').matches;
  const edge=Math.max(hudChips.getBoundingClientRect().bottom,portraitControls?$('ctl').getBoundingClientRect().bottom:0);
  const extra=Math.max(0,Math.ceil(edge+5-48));
  const v=extra+'px';if(document.body.style.getPropertyValue('--hud-extra')!==v)document.body.style.setProperty('--hud-extra',v);
  if(portraitControls){const bottom=Math.ceil($('heroPanel').getBoundingClientRect().bottom+5)+'px';if(document.body.style.getPropertyValue('--hero-panel-bottom')!==bottom)document.body.style.setProperty('--hero-panel-bottom',bottom);}
}
if(typeof ResizeObserver!=='undefined'){const hudObserver=new ResizeObserver(fitCombatHud);hudObserver.observe(hudChips);hudObserver.observe($('ctl'));hudObserver.observe($('heroPanel'));}
addEventListener('resize',fitCombatHud);
fitCombatHud();
let catapultSeen: Game | null = null;
/** First catapult of the game: tell the player it outranges the Bastion and has to be broken by the hero. */
function warnCatapult(g: Game) {
  if (g.state!=='playing'||catapultSeen === g || g.tick % 10) return;
  const w = g.w, t = g.enemyTypes.indexOf('catapult'); if (t < 0) return;
  for (let i = 0; i < w.n; i++) if (w.alive[i] && w.kind[i] === KIND.enemy && w.type[i] === t) { catapultSeen = g; banner('Катапульта!', 'бьёт Бастион издалека — сломайте её героем'); tip('Катапульта стреляет дальше Бастиона. Нажмите на неё — герой пойдёт ломать.', 5); return; }
}
function drawRescueIcon(c:CanvasRenderingContext2D,x:number,y:number,r:number,player:number,progress:number){
  c.save();c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#143536';c.fill();c.lineWidth=2;c.strokeStyle='#77f3d8';c.stroke();
  if(progress>0){c.beginPath();c.arc(x,y,r+3,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);c.strokeStyle='#fff3b0';c.lineWidth=3;c.stroke();}
  c.strokeStyle='#d6fff3';c.lineWidth=Math.max(1.6,r*.24);c.lineCap='round';c.beginPath();c.moveTo(x-r*.46,y);c.lineTo(x+r*.46,y);c.moveTo(x,y-r*.46);c.lineTo(x,y+r*.46);c.stroke();
  c.font=`bold ${Math.max(8,r*.86)}px system-ui`;c.textAlign='center';c.strokeStyle='#102a2d';c.lineWidth=3;c.strokeText(String(player+1),x,y+r+8);c.fillStyle='#d6fff3';c.fillText(String(player+1),x,y+r+8);c.restore();
}
function drawPartyBarrierMarks(c:CanvasRenderingContext2D,g:Game,project:(x:number,y:number)=>{x:number;y:number}){
 if(!g.partyBond)return;
 const w=g.w;
 for(const [p,id] of g.heroIds().entries()){
  const shield=g.partyBarrier(p);if(!shield||!w.alive[id])continue;
  const center=project(w.x[id],w.y[id]);if(!Number.isFinite(center.x)||!Number.isFinite(center.y)||center.x<0||center.y<0||center.x>W||center.y>H)continue;
  c.save();c.strokeStyle='#76e9ff';c.lineWidth=2.6;c.setLineDash([5,3]);c.beginPath();
  for(let i=0;i<=32;i++){const a=i*Math.PI/16,r=w.r[id]+.7,q=project(w.x[id]+Math.cos(a)*r,w.y[id]+Math.sin(a)*r);if(i===0)c.moveTo(q.x,q.y);else c.lineTo(q.x,q.y);}
  c.closePath();c.stroke();c.setLineDash([]);c.lineWidth=2;c.beginPath();c.arc(center.x,center.y-12,9,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,shield.seconds/PARTY_BARRIER_DURATION));c.stroke();
  c.fillStyle='#143642';c.strokeStyle='#b9f8ff';c.lineWidth=1.5;c.beginPath();c.moveTo(center.x-5,center.y-16);c.lineTo(center.x+5,center.y-16);c.lineTo(center.x+4,center.y-11);c.lineTo(center.x,center.y-7);c.lineTo(center.x-4,center.y-11);c.closePath();c.fill();c.stroke();c.restore();
 }
}
function drawRescueMarks(c:CanvasRenderingContext2D,g:Game,project:(x:number,y:number)=>{x:number;y:number}){
  if(!g.partyRescue)return;
  for(const f of g.fallenParty()){const p=project(f.x,f.y);if(p.x<12||p.y<12||p.x>W-12||p.y>H-12)continue;drawRescueIcon(c,p.x,p.y,11,f.player,f.progress);}
}
function actRescue(g:Game,player:number){
  if(!net||game!==g||paused||shopOpen||waitT>=2||net.desync||g.state!=='playing'||!g.w.alive[g.heroId])return false;
  const f=g.fallenParty().find(v=>v.player===player);
  if(!f||f.helper!==undefined||f.seconds<=RESCUE_SECONDS||g.rescueCooldown()>0)return false;
  if(g.canRescue(player)){groundGuide=null;shopWant=null;sendCmd({t:'rescue',target:player});return true;}
  const h=g.heroId,w=g.w,distance=w.dist(h,f.id);
  if(distance<=RESCUE_RADIUS){tip(F('Подойти ближе на той же стороне прохода.','Move closer on the same side of the passage.'),2);}
  return moveToGround(g,f,p=>Math.hypot(p.x-f.x,p.y-f.y)<=RESCUE_RADIUS-.25);
}
let rescuePanelKey='';
function renderPartyRescue(){
  const el=$('partyRescue'),g=game;
  if(!g?.partyRescue||!net||g.state!=='playing'||paused||shopOpen||mapExpanded||waitT>=2||net.desync){el.hidden=true;rescuePanelKey='';return;}
  const fallen=g.fallenParty();
  if(!fallen.length){el.hidden=true;rescuePanelKey='';return;}
  const self=fallen.find(f=>f.player===me),h=g.heroId,w=g.w;
  const chosen=self?[self]:fallen.filter(f=>f.player!==me).sort((a,b)=>Number(b.helper===me)-Number(a.helper===me)||Number(a.helper!==undefined)-Number(b.helper!==undefined)||Number(a.seconds<=RESCUE_SECONDS)-Number(b.seconds<=RESCUE_SECONDS)||w.dist(h,a.id)-w.dist(h,b.id)||a.player-b.player);
  const rows=chosen.map(f=>{
    const n=f.player+1,dist=Math.ceil(w.dist(h,f.id)),sec=Math.ceil(f.seconds),channel=f.helper!==undefined,progress=Math.floor(f.progress*100),cooldown=Math.ceil(g.rescueCooldown());
    const label=self?F(`Ты пал · база через ${sec} с`,`Downed · base in ${sec}s`):F(`Игрок ${n} · ${sec} с · ${dist} м`,`Player ${n} · ${sec}s · ${dist}m`);
    const action=channel?(f.helper===me?F('Поднимаешь…','Reviving…'):F(`Поднимает игрок ${f.helper!+1}`,`Player ${f.helper!+1} reviving`)):self?F('Союзники могут помочь','Allies can help'):f.seconds<=RESCUE_SECONDS?F('Скоро возродится','Respawning soon'):cooldown?F(`Повтор через ${cooldown} с`,`Retry in ${cooldown}s`):g.canRescue(f.player)?F('Поднять · 3 с','Revive · 3s'):F('К союзнику','To ally');
    return {n,label,action,progress,channel,disabled:!!self||channel||f.seconds<=RESCUE_SECONDS||cooldown>0};
  });
  el.hidden=false;
  const key=JSON.stringify(rows);if(key===rescuePanelKey)return;rescuePanelKey=key;
  let title=el.querySelector('b');if(!title){title=document.createElement('b');el.prepend(title);}
  title.textContent=F('Спасение отряда','Party rescue');
  const keep=new Set(rows.map(r=>String(r.n-1)));
  for(const node of Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-rescue]')))if(!keep.has(node.dataset.rescue!))node.remove();
  for(const r of rows){
    const target=String(r.n-1);let button=el.querySelector<HTMLButtonElement>(`button[data-rescue="${target}"]`);
    if(!button){button=document.createElement('button');button.type='button';button.dataset.rescue=target;button.innerHTML='<small></small><span></span><i aria-hidden="true" hidden><s></s></i>';el.append(button);}
    button.disabled=r.disabled;button.setAttribute('aria-label',r.label+' · '+r.action);
    button.querySelector('small')!.textContent=r.label;button.querySelector('span')!.textContent=r.action;
    button.querySelector('i')!.hidden=!r.channel;button.querySelector('s')!.style.width=r.progress+'%';
  }
}
$('partyRescue').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-rescue]');if(!b||b.disabled||!game)return;actRescue(game,Number(b.dataset.rescue));
});
let emergencyTarget:{game:Game;target:DefenseThreat}|null=null,emergencyPressed:{game:Game;target:DefenseThreat}|null=null;
function emergencyEnabled(g:Game){return g.state==='playing'&&!!g.w.alive[g.heroId]&&!g.academy&&fifth?.g!==g&&!paused&&!shopOpen&&!mapExpanded&&!g.returnAt&&!dodgeWarning(g);}
function compactFarmControls(){return matchMedia('(max-width:360px) and (min-height:501px) and (max-height:650px)').matches&&settings.inv;}
function renderEmergencyDefense(g:Game){
 const el=$('defendNow') as HTMLButtonElement,target=emergencyEnabled(g)?defenseThreat(g,recentBastionHit(g)?.source):null;
 emergencyTarget=target?{game:g,target}:null;el.hidden=!target;el.disabled=!target;
 const teleport=$('defendTP') as HTMLButtonElement;
 // The compact farm hides its own return actions while inventory is visible.
 // Keep the same validated emergency teleport accessible in the top HUD.
 const topReturn=!g.onFarm()||compactFarmControls();
 const channel=!net&&topReturn&&g.returnAt>0&&defenseReturn.active(g),canTeleport=!!target&&!net&&topReturn&&g.playerCount===1&&g.canReturnScroll();
 teleport.hidden=!canTeleport&&!channel;teleport.disabled=!canTeleport;
 if(channel){
  T('defendTP',F('ТП к бою ','TP to battle ')+Math.max(0,(g.returnAt-g.tick)*g.dt).toFixed(1)+F(' с','s'));
  const label=F('Возврат с перехватом. Не двигайтесь, урон прерывает возврат.','Return and intercept. Stay still; damage interrupts the channel.');
  if(teleport.title!==label){teleport.title=label;teleport.setAttribute('aria-label',label);}
 }else if(canTeleport){
  T('defendTP',F('ТП + перехват ×','TP + intercept ×')+g.returnScrolls());
  const label=F('Потратить один свиток и после возврата атаковать актуальную угрозу Бастиону. Движение и урон прерывают возврат.','Spend one scroll and intercept the current Bastion threat on arrival. Movement and damage interrupt the channel.');
  if(teleport.title!==label){teleport.title=label;teleport.setAttribute('aria-label',label);}
 }
 if(!target)return;
 const enemy=g.c.enemies[target.enemy],name=enemy?t(enemy.name):F('Враг','Enemy');
 T('defendNow',F('Перехват: ','Intercept: ')+name);
 const detail=F('К угрозе Бастиону: ','Target the Bastion threat: ')+name+F('. Обычная атака, без расхода свитка.','. Normal attack; no scroll consumed.');
 if(el.title!==detail){el.title=detail;el.setAttribute('aria-label',detail);}
}
$('defendNow').addEventListener('pointerdown',()=>{emergencyPressed=emergencyTarget;});
$('defendNow').addEventListener('pointercancel',()=>{emergencyPressed=null;});
$('defendNow').addEventListener('click',e=>{
 const pressed=emergencyPressed;emergencyPressed=null;const a=emergencyTarget,g=game;
 if(!a||!g||g!==a.game||!emergencyEnabled(g))return;
 if(e.detail>0&&(!pressed||pressed.game!==g||pressed.target.id!==a.target.id||pressed.target.gen!==a.target.gen))return;
 const fresh=defenseThreat(g,recentBastionHit(g)?.source);if(!fresh||fresh.id!==a.target.id||fresh.gen!==a.target.gen)return;
 groundGuide=null;shopWant=null;sendCmd({t:'attack',target:fresh.id});
});
type GearReturnChoice=ReturnType<Game['expeditionGearPreview']>['choice'];
let gearReturnCache:{game:Game;key:string;choice:GearReturnChoice}|null=null;
let gearReturnShown:{game:Game;item:string;cost:number;kind:string}|null=null;
function gearReturnAllowed(g:Game){
 return !net&&g.playerCount===1&&!!g.autoGear&&g.raidGear&&g.state==='playing'&&!!g.w.alive[g.heroId]&&!g.gearSupplyOpen()&&!paused&&!shopOpen&&!mapExpanded&&!g.returnAt&&!dodgeWarning(g)&&g.focusedEnemy()<0&&!emergencyTarget&&$('settings').hidden&&$('storyOv').hidden;
}
function gearReturnChoice(g:Game){
 if(!g.autoGear)return null;
 const h=g.hero,key=JSON.stringify([g.gold,g.shopChapter,g.autoGear,g.gearReserve(g.autoGear.reserve),h.items,h.backpack,h.reforges,h.itemLevels]);
 if(gearReturnCache?.game===g&&gearReturnCache.key===key)return gearReturnCache.choice;
 const choice=g.expeditionGearPreview(g.autoGear.style,g.autoGear.reserve).choice;gearReturnCache={game:g,key,choice};return choice;
}
function repairQuickAllowed(g:Game){return !net&&!g.academy&&!g.expedition?.friendChallenge&&fifth?.g!==g&&g.playerCount===1&&g.state==='playing'&&!!g.w.alive[g.heroId]&&!g.autoRepair;}
function renderQuickRepair(g:Game){
 const button=$('repairQuick') as HTMLButtonElement,allowed=repairQuickAllowed(g),pending=repairActivation.pending(g,shopWant);
 button.hidden=!allowed||!!shopOpen||mapExpanded;button.disabled=!allowed||paused||!!g.returnAt||!$('settings').hidden||!$('storyOv').hidden;
 if(!allowed)repairActivation.cancel();
 const near=g.atShop('bastion',true);button.textContent=pending?F('⚒ Отмена','⚒ Cancel'):near?F('⚒ Вкл','⚒ Enable'):F('⚒ К базе','⚒ To base');
 button.title=pending?F('Отменить путь и включение авторемонта.','Cancel route and auto-repair activation.'):near?F('Включить авторемонт без открытия магазина.','Enable auto-repair without opening shop.'):F('Идти к Бастиону и включить авторемонт по прибытии. Свиток не тратится.','Walk to Bastion and enable auto-repair on arrival. No scroll spent.');
 button.setAttribute('aria-label',button.title);
}
bindCombatTouch($('repairQuick') as HTMLButtonElement,()=>{
 const g=game;if(!g||!repairQuickAllowed(g)||paused||shopOpen||g.returnAt||mapExpanded||!$('settings').hidden||!$('storyOv').hidden)return;
 if(repairActivation.pending(g,shopWant)){repairActivation.cancel();shopWant=null;groundGuide=null;sendCmd({t:'moveTo',x:g.w.x[g.heroId],y:g.w.y[g.heroId]});return;}
 if(g.atShop('bastion',true)){sendCmd({t:'autoRepair',on:true});return;}
 if(approachBastionShop()){repairActivation.arm(g);tip(F('Идём к Бастиону, затем включим авторемонт.','Walking to Bastion, then enabling auto-repair.'),3);}
});
function renderGearReturn(g:Game){
 const el=$('gearReady') as HTMLButtonElement,tp=$('gearReadyTP') as HTMLButtonElement,choice=gearReturnAllowed(g)?gearReturnChoice(g):null;
 const snapshot=gearSupplySnapshot(choice);gearReturnShown=snapshot?{game:g,...snapshot}:null;el.hidden=!choice;el.disabled=!choice;tp.hidden=!gearSupplyScrollAvailable(g,choice);tp.disabled=tp.hidden;
 if(!choice)return;
 const label=(choice.kind==='reforge'?F('Перековка: ','Reforge: '):choice.kind==='upgrade'?F('Улучшение: ','Upgrade: '):F('Покупка: ','Purchase: '))+t(choice.item.name)+F(' за ',' for ')+choice.cost+F(' з.',' g')+F('. Пешком к базе; снабженец купит там, если хватит золота. Резерв ремонта сохраняется.','. Walk to base; quartermaster buys there if affordable. Repair reserve is preserved.');
 T('gearReady',t(choice.item.name)+' · '+choice.cost+F(' з.',' g'));
 if(!tp.hidden){T('gearReadyTP',F('ТП к снабжению ×','TP to supply ×')+g.returnScrolls());const tpLabel=F('Потратить один свиток и вернуться за предметом: ','Spend one scroll and return for: ')+t(choice.item.name)+F(' · Снабженец купит при достатке золота, резерв ремонта сохранится.',' · Quartermaster buys if affordable; preserves repair reserve.');if(tp.title!==tpLabel){tp.title=tpLabel;tp.setAttribute('aria-label',tpLabel);}}

 if(el.title!==label){el.title=label;el.setAttribute('aria-label',label);}
}
$('gearReady').onclick=()=>{
 const g=game,shown=gearReturnShown;if(!g||shown?.game!==g||!gearReturnAllowed(g))return;
 const choice=gearReturnChoice(g);if(!gearSupplyMatches(choice,shown))return;
 shopWant=null;moveToGround(g,g.c.map.heroSpawn);
};
$('gearReadyTP').onclick=()=>{
 const g=game,shown=gearReturnShown;if(!g||shown?.game!==g||!gearReturnAllowed(g))return;
 const choice=gearReturnChoice(g);if(!gearSupplyMatches(choice,shown)||!gearSupplyScrollAvailable(g,choice))return;
 quickReturn();
};

function qualityLabel(value:string){return F(value,value.replace('высокое','high').replace('среднее','medium').replace('низкое','low').replace('зафиксировано','locked').replace('выбрано','selected'));}
function hud() {
  renderCompanionHud();
  if (game) warnCatapult(game);
  renderPartyRescue();bossHud(); tutorial();
  const g = game; if (!g){if(mapExpanded)setBigMap(false);return;}
  if(mapExpanded&&(mapExpandedGame!==g||g.state!=='playing'||shopOpen||paused||!$('storyOv').hidden))setBigMap(false);
  const storyBattle=fifth?.g===g ? fifth : null;
  if(storyBattle) renderFifthHud(storyBattle);
  const farming = atFarm(g), alarm = !!recentBastionHit(g);
  const bastionHealth=Math.max(0,Math.min(1,g.w.hp[g.bastionId]/g.w.maxHp[g.bastionId]));
  const critical=bastionHealth<=.25&&bastionHealth>0&&g.state==='playing';
  renderEmergencyDefense(g);renderGearReturn(g);renderQuickRepair(g);
  if(mapExpanded){$('bigMapLanes').hidden=!laneAvailable(g);renderLanePanel();if(!g.c.map.trainingArena&&!g.c.map.islands){const label=$('legendFarm').querySelector('em')!;const name=g.farmLocked?F('Ферма закрыта','Farm locked'):F('Ферма','Farm');if(label.textContent!==name)label.textContent=name;}const rejected=performance.now()<mapRejectUntil;T('bigMapHint',(g.c.map.trainingArena?'':F(`Бастион ${Math.ceil(bastionHealth*100)}% · `,`Bastion ${Math.ceil(bastionHealth*100)}% · `))+(rejected?mapRejectText:F('Бой идёт. Нажми цель','Battle live. Tap a target'))+(g.fieldWorkForecast()?.paid!=null?F(' · Бирюзовый квадрат: заслон',' · Cyan square: barricade'):'')+(g.expedition?.contract==='recon'?F(' · Бирюзовые ромбы: посты',' · Cyan diamonds: survey posts'):''));$('bigMapHint').classList.toggle('critical',alarm||critical||rejected);}
  const incomingDamage=bastionDamageWindow.total(g,g.tick,g.dt);
  const damageText=incomingDamage>0?F(`Урон за 5 игр. с: ${Math.max(1,Math.round(incomingDamage))} ОЗ`,`Damage in last 5 game s: ${Math.max(1,Math.round(incomingDamage))} HP`):'';
  pumpFarmWatch(g);pumpAutoTraining();pumpAutoScroll();pumpAutoMana();pumpAutoDefense();renderShop(); renderGrow(); renderBoons(); minimap(); // one elapsed-time cap for a visible minimap
  const titan=upcomingTitan(g),formation=g.frontierWaveOrder(),objective = g.nextWaveObjective(), threat = titan?titanPrepText(titan):formation?frontierName(formation.formation)+' · '+laneName(formation.gateId):objective === 'rush' ? F('Гончие','Hounds') : objective === 'siege' ? F('Катапульты','Catapults') : '';
  const farmVisible = !storyBattle && !g.farmLocked && g.state === 'playing' && !!g.w.alive[g.heroId] && !shopOpen;
  $('farmBtn').hidden = !farmVisible || farming;
  T('farmBtn', `Ферма +${g.farmGold} з.`);
  const repair=g.autoRepairStatus(),charges=g.returnScrolls(),cd=Math.max(0,Math.ceil(g.itemCds[RETURN_SCROLL]??0));
  const returning=!!g.returnAt,channel=Math.max(0,(g.returnAt-g.tick)*g.dt).toFixed(1);
  const farmStatus = $('farmStatus');
  const compactFarm=compactFarmControls();
  $('farmExpand').hidden=!compactFarm;T('farmExpand',F('Управление фермой','Farm controls'));
  farmStatus.hidden = !farmVisible || !farming;
  const defendTP=$('farmDefendTP') as HTMLButtonElement;
  const returnThreat=!net&&!farmStatus.hidden&&g.canReturnScroll()&&emergencyEnabled(g)?defenseThreat(g,recentBastionHit(g)?.source):null;
  defendTP.hidden=!returnThreat;defendTP.disabled=!returnThreat;
  if(returnThreat){
    T('farmDefendTP',F('ТП + перехват ×','TP + intercept ×')+charges);
    const label=F('Потратить один свиток и после возврата атаковать угрозу: ','Spend one scroll, then attack the threat: ')+t(g.c.enemies[returnThreat.enemy].name);
    if(defendTP.title!==label){defendTP.title=label;defendTP.setAttribute('aria-label',label);}
  }
  if (!farmStatus.hidden) {
    const hp = Math.max(0, g.w.hp[g.bastionId]), max = g.w.maxHp[g.bastionId];
    farmStatus.classList.toggle('alarm', alarm||critical);
    T('farmState', critical?F('Бастион в опасности!','Bastion critical!'):alarm?F('На бастион напали!','Bastion under attack!'):F('Бастион','Bastion'));
    $('farmDamage').hidden=!damageText;T('farmDamage',damageText);
    T('farmHealth', `${Math.ceil(hp)} / ${Math.ceil(max)} ОЗ`);
    Wd('farmHealthBar', hp / max);
    $('farmNext').hidden = !threat;
    T('farmNext', threat ? F(`${threat} через ${Math.ceil(g.nextWaveIn)} с`,`${threat} in ${Math.ceil(g.nextWaveIn)}s`)+(titan?' · '+titanPrepHint(titan):'') : '');
    $('farmRepair').dataset.state=!repair.enabled?'off':repair.shortfall?'poor':'ready';
    T('farmRepair',!repair.enabled?F('Авторемонт выключен','Auto-repair off'):
      repair.shortfall?F(`Авторемонт: не хватает ${repair.shortfall} з.`,`Auto-repair: need ${repair.shortfall} more g`):
      repair.cooldown?F(`Авторемонт через ${repair.cooldown} с`,`Auto-repair ready in ${repair.cooldown}s`):
      F(`Авторемонт при ≤${Math.round(AUTO_REPAIR_THRESHOLD*100)}% · ${repair.cost} з.`,`Auto-repair at ≤${Math.round(AUTO_REPAIR_THRESHOLD*100)}% · ${repair.cost} g`));
    const tp=$('farmTP') as HTMLButtonElement;
    tp.hidden=!charges;tp.disabled=paused||!g.canReturnScroll();
    T('farmReturn',charges?F('Пешком','Walk'):F('К бастиону','To Bastion'));
    const watch=$('farmWatch') as HTMLButtonElement,armed=farmWatch.active(g),channeling=farmWatch.channel(g);watch.hidden=!armed&&!farmWatchEligible(g);watch.disabled=channeling||paused;watch.setAttribute('aria-pressed',String(armed));
    T('farmWatch',channeling?F('Автовозврат выполняется','Auto-return in progress'):armed?F('Автовозврат: отменить','Auto-return: cancel'):g.canReturnScroll()?F('До волны · 1 свиток ТП','Return before wave · 1 scroll'):F('До волны · пешком','Walk back before wave'));
    const watchTitle=F('Один раз вернуться до новой волны или при атаке Бастиона. Свиток расходуется только если разрешён кнопкой и возврат завершён.','Return once before the next wave or a Bastion attack. A scroll is used only when chosen and the channel completes.');if(watch.title!==watchTitle)watch.title=watchTitle;

    T('farmTP',returning?(laneReturn.active(g)?F(`К линии ${channel} с`,`To lane ${channel}s`):defenseReturn.active(g)?F(`К бою ${channel} с`,`To battle ${channel}s`):F(`ТП ${channel} с`,`TP ${channel}s`)):cd?F(`ТП ${cd} с`,`TP ${cd}s`):F(`ТП ×${charges}`,`TP ×${charges}`));
    const tpLabel=returning?F('Не двигайтесь: возврат к бастиону','Do not move: returning to Bastion'):cd?F(`Свиток готов через ${cd} с`,`Scroll ready in ${cd}s`):
      !g.canReturnScroll()?F('Возврат сейчас недоступен','Return currently unavailable'):F(`Вернуться за ${RETURN_CHANNEL} с, свитков ${charges}. Урон и движение прерывают возврат.`,`Return in ${RETURN_CHANNEL}s, ${charges} scrolls. Damage and movement interrupt return.`);
    if(!same('farm-tp-label',tpLabel)){tp.title=tpLabel;tp.setAttribute('aria-label',tpLabel);}
  }
  const dead = !g.w.alive[g.heroId] && g.state === 'playing';
  if ($('dead').hidden === dead) $('dead').hidden = !dead; if (dead) T('deadT', String(Math.ceil(g.respawnIn)));
  if (r3d && view3d) T('q', F('Качество: ','Quality: ') + qualityLabel(r3d.quality) + ' · ' + (r3d.fps||'…') + F(' к/с',' fps'));else T('q','');
  const w = g.w, h = g.heroId;
  if(storyBattle?.practice)T('cWave',F('Дуэль с боссом','Boss duel'));
  else if(storyBattle) T('cWave',F('Этап','Stage')+' '+(storyBattle.checkpoint.stage+1)+'/'+FIFTH_TOTAL);
  else {
    const local=localWave(g.wave,g.chapter.waveOffset),total=g.lastWave-g.chapter.waveOffset,mapNumber=g.expedition?routeInfo(g.expedition.route).chapter:g.chapter.id;
    Hh('cWave',`${mapNumber>1?'<i class="chn" title="'+F('Карта ','Map ')+mapNumber+'">'+(['','I','II','III','IV','V','VI','VII'][mapNumber]??String(mapNumber))+'</i>':''}${F('Волна','Wave')} <b>${local}</b>${g.endless?' ∞':'/'+total}`);
    const overall=g.chapter.waveOffset>0?F(` · Общая волна ${g.wave}`,` · Overall wave ${g.wave}`):'';
    const waveLabel=F(`Карта ${mapNumber} · Волна ${local}${g.endless?'':' из '+total}`,`Map ${mapNumber} · Wave ${local}${g.endless?'':' of '+total}`)+overall;
    if(!same('wave-label',waveLabel)){$('cWave').title=waveLabel;$('cWave').setAttribute('aria-label',waveLabel);}
  }
  if(storyBattle&&!same('wave-label','story')){$('cWave').removeAttribute('title');$('cWave').removeAttribute('aria-label');}
  { const b=g.partyBarrier(me),camp=g.campBuffT>0?F(`Сила рощи ${Math.ceil(g.campBuffT)} с`,`Grove power ${Math.ceil(g.campBuffT)}s`):'';
    const shield=b?F(`Щит отряда ${Math.ceil(b.amount)} · ${Math.ceil(b.seconds)} с`,`Party shield ${Math.ceil(b.amount)} · ${Math.ceil(b.seconds)}s`):'',text=[shield,camp].filter(Boolean).join(' · '),el=$('buffB');T('buffB',text);el.hidden=!text;el.classList.toggle('party-shield',!!b);
    if(b)el.setAttribute('aria-label',F(`Щит от игрока ${b.source+1}: ${Math.ceil(b.amount)} ОЗ защиты, ${Math.ceil(b.seconds)} с`,`Shield from player ${b.source+1}: ${Math.ceil(b.amount)} barrier, ${Math.ceil(b.seconds)}s`));else el.removeAttribute('aria-label'); }
  { const on = g.adaptive && Math.abs(g.adapt - 1) >= 0.01, el = $('adaptB'), t = on ? `${g.adapt > 1 ? '+' : '−'}${Math.round(Math.abs(g.adapt - 1) * 100)}%` : '';
    if (el.textContent !== t) { el.textContent = t; el.hidden = !on; el.className = g.adapt < 1 ? 'dn' : 'up'; } }
  const preparing=!storyBattle&&!g.finalBossTotal&&g.state==='playing'&&g.clearedWave>0&&
    g.clearedWave>=g.wave-g.chapter.waveOffset&&(g.endless||g.wave<g.lastWave)&&g.nextWaveIn>0;
  $('cTimer').classList.toggle('preparing',preparing);
  const left=Math.max(0,Math.ceil(g.nextWaveIn)),seconds=F(`${left} с`,`${left}s`),enemies=g.enemyCountAlive();
  const next=g.endless||g.wave<g.lastWave,first=g.wave<=g.chapter.waveOffset;
  const waveHold=storyBattle?null:g.waveHold(enemies),holding=!!waveHold&&g.nextWaveIn<=g.dt*2;
  const holdText=waveHold?waveHoldText(waveHold):'';
  const targetable=holding&&enemies>0,timer=$('cTimer');
  timer.classList.toggle('holding',holding);
  const laneTap=laneAvailable(g)&&!targetable;timer.classList.toggle('lane-tap',laneTap);if(targetable||laneTap){timer.setAttribute('role','button');timer.tabIndex=0;}
  else{timer.removeAttribute('role');timer.removeAttribute('tabindex');}
  if(!storyBattle){
    for(const id of ['wave','sgWave']){
      const b=$(id) as HTMLButtonElement;
      b.disabled=!next||!!waveHold||g.state!=='playing';
      const label=holdText||F('Вызвать следующую волну раньше','Call next wave early');
      if(b.title!==label){b.title=label;b.setAttribute('aria-label',label);}
    }
  }

  T('cTimer',storyBattle?(storyBattle.practice?F('Тренировка','Practice'):F('Сюжет','Story')):g.finalBossTotal?(g.finalBossMarkers().some(m=>m.alive)?F('Боссы: ','Bosses: ')+`${g.finalBossTotal-g.finalBossMarkers().filter(m=>m.alive).length}/${g.finalBossTotal}`:F('Враги: ','Enemies: ')+g.enemyCountAlive()):
    holding?holdText+(targetable?' ↗':''):
    preparing?F('Передышка','Prep time')+` · ${seconds}`+(threat?F(` · Далее: ${threat}`,` · Next: ${threat}`):''):
    first&&next?F('Старт через ','Starts in ')+seconds+(threat?F(` · Далее: ${threat}`,` · Next: ${threat}`):''):
    F(`Врагов ${enemies}`,`${enemies} foes`)+(next?F(` · Далее ${seconds}`,` · Next ${seconds}`)+(threat?` · ${threat}`:''):F(' · последняя',' · final wave')));
  const timerLabel=(storyBattle?'':g.finalBossTotal?F('Финальные боссы','Final bosses'):holding?holdText+(targetable?F('. Нажми, чтобы выбрать оставшегося врага.','. Select to target a remaining enemy.'):''):F(`Врагов сейчас: ${enemies}${next?`. Следующая волна через ${seconds}${threat?', '+threat:''}`:'. Последняя волна.'}`,`Enemies now: ${enemies}${next?`. Next wave in ${seconds}${threat?', '+threat:''}`:'. Final wave.'}`))+(titan?' · '+titanPrepHint(titan):'')+(laneTap?F(' · Нажми для выбора линии',' · Select to choose a lane'):'');
  if(!same('timer-label',timerLabel)){$('cTimer').title=timerLabel;$('cTimer').setAttribute('aria-label',timerLabel);}
  Hh('cGold', `<b>${Math.floor(g.gold)}</b> з.`);
  const gearNote=F(`Золото ${Math.floor(g.gold)}`,`Gold ${Math.floor(g.gold)}`)+(g.autoGear?' · '+F(`Снабженец включён · резерв ${g.gearReserve(g.autoGear.reserve)} з.`,`Quartermaster on · reserve ${g.gearReserve(g.autoGear.reserve)} g`):'');
  if($('cGold').title!==gearNote){$('cGold').title=gearNote;$('cGold').setAttribute('aria-label',gearNote);}

  Wd('bastBar', bastionHealth);
  T('bastPct', `${Math.ceil(bastionHealth * 100)}%`);
  $('cBast').classList.toggle('alarm', alarm||critical);
  const bastionShortcut=F(`Бастион: ${Math.ceil(bastionHealth*100)}%. Нажми, чтобы подойти и открыть ремонт.`,`Bastion: ${Math.ceil(bastionHealth*100)}%. Select to approach and open repair.`);
  if(!same('bastion-shortcut',bastionShortcut)){$('cBast').title=bastionShortcut;$('cBast').setAttribute('aria-label',bastionShortcut);}
  $('bastWarning').hidden = !alarm&&!critical;const slowed=settings.smartSpeed===true&&!net&&g.state==='playing'&&bastionTempo.active&&speed===1;$('bastSlow').hidden=!slowed;if(slowed){const label=F('Защита темпа: скорость снижена','Speed safety: speed reduced');$('bastSlow').title=label;$('bastSlow').setAttribute('aria-label',label);}
  const alarmLabel=(critical?F('Критическое здоровье Бастиона','Bastion critically damaged'):F('Бастион под ударом','Bastion under attack'))+(damageText?' · '+damageText:'');
  if(!same('bastion-alarm',alarmLabel)){$('bastWarning').title=alarmLabel;$('bastWarning').setAttribute('aria-label',alarmLabel);}
  const auto = $('bastAuto'); auto.hidden = !g.autoRepair;
  const poor = repair.shortfall>0;
  auto.classList.toggle('poor', poor);
  T('bastAuto',poor?F(`⚒ ещё ${repair.shortfall}`,`⚒ need ${repair.shortfall}`):repair.cooldown?`⚒ ${repair.cooldown}${F('с','s')}`:'⚒');
  const repairLabel=poor?F(`Для авторемонта не хватает ${repair.shortfall} з.`,`Auto-repair needs ${repair.shortfall} more gold`):
    repair.cooldown?F(`Авторемонт: готовность через ${repair.cooldown} с`,`Auto-repair ready in ${repair.cooldown}s`):
    F(`Авторемонт при ≤${Math.round(AUTO_REPAIR_THRESHOLD*100)}% · ${repair.cost} з.`,`Auto-repair at ≤${Math.round(AUTO_REPAIR_THRESHOLD*100)}% · ${repair.cost} g`);
  if(!same('auto-repair-label',repairLabel)){auto.title=repairLabel;auto.setAttribute('aria-label',repairLabel);}
  const dodge=$('dodge') as HTMLButtonElement, dodgeSeconds=Math.ceil(g.dodgeCooldown);
  dodge.hidden = g.state!=='playing' || !w.alive[h] || !!shopOpen || paused || !$('storyOv').hidden;
  dodge.disabled=!g.canDodge();
  dodge.classList.toggle('danger',!dodge.hidden && dodgeWarning(g));
  const hold=$('holdPosition') as HTMLButtonElement;
  hold.hidden=!g.canHoldPosition()||!!net||combatModalOpen();hold.setAttribute('aria-pressed',String(g.holdPosition));
  T('holdPosition',g.holdPosition?F('Стою','Holding'):F('Стоять','Hold'));
  const holdLabel=g.holdPosition?F('Стоять на месте: нажмите, чтобы снова преследовать (H).','Holding position: click to chase again (H).'):F('Удерживать позицию: атаковать только в своей дальности (H).','Hold position: attack within range only (H).');
  if(hold.title!==holdLabel){hold.title=holdLabel;hold.setAttribute('aria-label',holdLabel);}
  const danger=dodge.classList.contains('danger'),cue=danger?dangerCue:null,cueSeconds=cue?(Math.ceil(cue.seconds*10)/10).toFixed(1):'',kind=cue?({stomp:F('Топот','Stomp'),fire_ring:F('Огонь','Fire'),marked_strike:F('Метка','Mark')}[cue.type]):F('Опасно!','Danger!');
  const dodgeText=danger?(kind+(cueSeconds?F(' '+cueSeconds+'с',' '+cueSeconds+'s'):'')+'\n'+(dodge.disabled?F('Уходи!','Move away!'):F('Уворот!','Dodge!'))):dodgeSeconds?F(`${dodgeSeconds} с`,`${dodgeSeconds}s`):F('Уворот','Dodge');
  T('dodge',dodgeText);
  const dodgeLabel=danger?(cue?t(g.c.enemies[cue.enemy].name)+' · '+kind+F(' через '+cueSeconds+' игр. с',' in '+cueSeconds+' game s'):kind)+' · '+(dodge.disabled?F('Уворот недоступен, выйдите пешком из зоны!','Dodge unavailable, walk out of the zone!'):F('Уворот или выход из красной зоны.','Dodge or leave the red area.'))+(dodgeSeconds?F(' Откат '+dodgeSeconds+' с',' Cooldown '+dodgeSeconds+'s'):''):F('Уворот на 5 метров (пробел), без защиты от урона','Dodge 5 metres (space), no damage immunity');
  if(!same('dodge-danger-label',dodgeLabel)){dodge.title=dodgeLabel;dodge.setAttribute('aria-label',dodgeLabel);}
  const scroll = $('returnScroll') as HTMLButtonElement;
  const beltItem=g.scrollBelt?g.item(RETURN_SCROLL):undefined,stock=!!beltItem&&g.inPlaza(),price=beltItem?g.itemPrice(beltItem):0,max=beltItem?.stack??1;
  scroll.hidden = g.state!=='playing' || !w.alive[h] || !!shopOpen || (!stock&&(!charges||g.inPlaza()||!farmStatus.hidden));
  scroll.disabled = paused||(stock?charges>=max||g.gold<price||!g.atShop(beltItem!.shop,true):!g.canReturnScroll());
  scroll.classList.toggle('restock',stock);
  T('returnScroll',stock?(F('ТП ','TP ')+charges+'/'+max+(charges<max?'\n+'+price:'')):g.returnAt?(laneReturn.active(g)?F('ТП → линия','TP → lane'):'↩ …'):cd?cd+F(' с','s'):F('ТП ','TP ')+charges);
  const returnLabel=stock?F(`Купить свиток за ${price} з. · запас ${charges}/${max}, без слота экипировки`,`Buy scroll for ${price} g · stock ${charges}/${max}, no gear slot`):g.returnAt?F('Возврат к бастиону начат','Returning to Bastion'):F(`Свиток возврата к бастиону, осталось ${charges}`,`Return scroll, ${charges} remaining`);
  if(!same('returnLabel',returnLabel)){scroll.setAttribute('aria-label',returnLabel);scroll.title=returnLabel;}
  const draught=$('manaDraught') as HTMLButtonElement,manaStock=g.manaDraughts(),manaBuy=g.inPlaza(),manaPrice=g.item(MANA_DRAUGHT)?.price??0,manaCD=Math.max(0,Math.ceil(g.itemCds[MANA_DRAUGHT]??0));
  const intent=manaIntent(g),buyMana=intent.buy,allowance=g.manaDraughtAllowance();
  draught.hidden=!g.manaBelt||g.state!=='playing'||!w.alive[h]||!!shopOpen||(!manaBuy&&!manaStock);
  draught.disabled=paused||(buyMana?g.gold<manaPrice||!g.atShop('arcane',true):!g.canDrinkManaDraught());
  manaShown=draught.hidden||draught.disabled?null:intent;draught.dataset.low=String(!buyMana&&g.mana/g.maxMana()<.3);
  T('manaDraught',buyMana?F('Мана ','Mana ')+manaStock+'/'+MANA_BELT_MAX+'\n+'+manaPrice:!manaStock&&allowance===0?F('Запас 0','Supply 0'):manaCD&&manaStock?manaCD+F(' с','s'):F('Мана ×','Mana ×')+manaStock);
  const manaLabel=(!buyMana&&!manaStock&&allowance===0?F('Запас зелий на поход исчерпан','Potion supply exhausted'):buyMana?F('Купить зелье маны за '+manaPrice+' з. · отдельный подсумок','Buy mana potion for '+manaPrice+' g · separate pouch'):F('Выпить зелье: +250 маны за 5 с, откат '+MANA_BELT_COOLDOWN+' с.','Drink potion: +250 mana over 5s, cooldown '+MANA_BELT_COOLDOWN+'s.'))+(allowance===null?'':F(' · Осталось купить: ',' · Purchases left: ')+allowance);
  if(!same('manaLabel',manaLabel)){draught.title=manaLabel;draught.setAttribute('aria-label',manaLabel);}
  const need = Math.round(content.economy.xp.levelBase * g.hero.level ** content.economy.xp.levelExp), maxMana = g.maxMana();
  T('lvl', String(g.hero.level));
  Wd('hpb', w.hp[h] / w.maxHp[h]); T('hpt', w.alive[h] ? `${Math.ceil(w.hp[h])} / ${Math.ceil(w.maxHp[h])}` : `Возрождение ${Math.ceil(g.respawnIn)} с`);
  const retreat=heroRetreatState(g),retreatButton=$('heroRetreat') as HTMLButtonElement;
  const attackSlowed=attackTempo.active&&speed===1&&!net&&settings.smartSpeed===true,heroSlowed=(heroTempo.active||attackSlowed)&&speed===1&&!net&&settings.smartSpeed===true;
  $('spd').classList.toggle('hero-tempo',heroSlowed);const tempoLabel=openingTempo.active?F('Окно уязвимости: временно ×1','Vulnerability window: temporarily ×1'):attackSlowed?F('Скорость снижена: опасная зона. Нажми, чтобы ускорить.','Speed reduced: attack zone. Select to accelerate.'):heroSlowed?F('Скорость снижена: герой ранен. Нажми, чтобы ускорить.','Speed reduced: hero wounded. Select to accelerate.'):F('Скорость игры','Game speed');if($('spd').title!==tempoLabel){$('spd').title=tempoLabel;$('spd').setAttribute('aria-label',tempoLabel);}
  $('heroHpBar').classList.toggle('critical',!!w.alive[h]&&retreat.ratio<=.40);
  retreatHintGame=retreat.show?g:null;if(retreat.show)retreatLastVisible=performance.now();
  retreatButton.hidden=!retreat.show;retreatButton.disabled=retreat.at;retreatButton.classList.toggle('healing',retreat.at);
  if(retreat.show){T('heroRetreat',retreat.at?(retreat.manaNeed?F('Мана ↑','Mana ↑'):F('Лечение','Healing')):retreat.manaNeed?F('Нет маны','Low mana'):F('К фонтану','To fountain'));const label=retreat.at?F('Фонтан восстанавливает здоровье и ману','Fountain restores health and mana'):retreat.manaNeed?F('Маны не хватает на умения. Отступить пешком к фонтану; свиток не тратится.','Not enough mana for abilities. Walk to the fountain; no scroll spent.'):F('Отступить пешком к фонтану. Не тратит свиток, не гарантирует безопасность.','Retreat on foot to the fountain. No scroll used; not guaranteed safe.');if(retreatButton.title!==label){retreatButton.title=label;retreatButton.setAttribute('aria-label',label);}}
  Wd('mpb', Math.min(1, g.mana / maxMana)); T('mpt', `${Math.floor(g.mana)} / ${Math.floor(maxMana)}`);
  Wd('xpb', g.hero.level >= content.stats.maxLevel ? 1 : g.hero.xp / need);
  T('pts', g.hero.points > 0 ? `Очки умений: ${g.hero.points}` : '');
  const goalEl=$('realmGoal');goalEl.hidden=!g.expedition;
  if(g.expedition)T('realmGoal',expeditionGoal(g));
  const contract=g.expeditionContract(),contractGoal=$('realmContractGoal');contractGoal.hidden=!contract;if(!contract){interceptorShown=null;repairStopShown=null;}
  if(contract){
    const guardStatus=contract.id==='garrison'?guardReadiness(g):null;
    const text=contractLiveText(contract)+(guardStatus?.second!==undefined&&guardStatus.atRisk&&!contract.met&&!contract.failed?F(' · ОЗ 2-го ',' · 2nd HP ')+guardStatus.second+'%':''),next=contractNext(contract,g.autoRepair,guardStatus?.atRisk),actionable=contractGuideAction(next);
    const target=next==='intercept'?g.interceptorTargets()[0]:null;
    interceptorShown=next==='intercept'?{game:g,id:target?.id??-1,gen:target?.gen??-1}:null;repairStopShown=next==='stopRepair'?g:null;
    const label=next==='intercept'?(target?F('К цели: ','Target: ')+t(g.c.enemies[g.enemyTypes[g.w.type[target.id]]].name):F('Ждём угрозу','Waiting for threat')):contractGuideLabel(next);
    T('realmContractGoal',text+(actionable?' › '+label:next==='win'||next==='maintain'||next==='waitGuard'?' · '+label:''));
    contractGoal.classList.toggle('failed',contract.failed);contractGoal.classList.toggle('ready',next==='win'||next==='maintain');contractGoal.classList.toggle('actionable',actionable);
    const detail=contractName(contract.id)+' · '+contractRule(contract.id)+' · '+text+' · '+contractGuideDetail(next)+(target?F(' · Вклад по цели: ',' · Target credit: ')+Math.floor(target.share*100+1e-8)+'/25%':'')+(partyContract(contract.id)?' · '+contractPartyDetail(contract):'');
    if(!same('contract-goal-label',detail)){contractGoal.title=detail;contractGoal.setAttribute('aria-label',detail);}
  }
  const featGoal=$('realmFeatGoal'),featStatus=liveFeatStatus(g);featGoal.hidden=!featStatus;
  if(featStatus){T('realmFeatGoal',featStatus.compact);featGoal.classList.toggle('ready',featStatus.complete===2);if(!same('feat-goal-label',featStatus.detail)){featGoal.title=featStatus.detail;featGoal.setAttribute('aria-label',featStatus.detail);}}
  const activeBuffs=g.activeSkillBuffs();
  for (const k of KEYS) {
    const lv = g.hero.skills[k] ?? 0, a = g.ability(k)!;
    T('lv' + k, `${lv}/${a.maxLevel}`);
    const cdTotal = a.cooldown?.[Math.max(0, lv - 1)] ?? 1;
    const block=lv>0&&a.effects?g.skillDisabledReason():null;
    const cdLabel=block==='stun'?F('СТАН','STUN'):block==='dash'?F('РЫВОК','DASH'):block==='dead'?F('ЖДИ','WAIT'):g.cds[k]>0?String(Math.ceil(g.cds[k])):'';
    T('cd' + k,cdLabel);$('cd'+k).classList.toggle('skill-locked',!!block); P('cd' + k, g.cds[k] > 0 ? Math.min(100, g.cds[k] / cdTotal * 100).toFixed(0) : '0');
    const active=lv>0&&!!a.effects,cost=active?g.manaCost(k):0,canCast=active&&g.canCast(k),req=canCast?g.skillTargetRequirement(k):null,noTarget=!!req&&req.target<0,ready=canCast&&!noTarget;
    const noMana=active&&g.mana<cost,learnable=g.hero.points>0&&canLearn(g.hero,k);
    const button=$('sk'+k);
    const buff=activeBuffs.find(b=>b.key===k);
    T('buff'+k,buff?Math.ceil(buff.seconds)+'s':'');button.classList.toggle('buffing',!!buff);button.classList.toggle('party-ward',g.partyBond&&partyBarrierAbility(a));
    T('mana'+k,cost>0?String(cost):'');
    button.classList.toggle('nomp',noMana);button.classList.toggle('no-target',noTarget);
    button.classList.toggle('ready',ready);
    D('up'+k,learnable?'block':'none');
    button.classList.toggle('off',!lv||(active&&!ready));
    const status=!lv?F('Не изучено','Not learned'):!a.effects?F('Пассивное','Passive'):
      block==='dead'?F('Ожидание возрождения','Waiting for respawn'):block==='stun'?F('Оглушение','Stunned'):block==='dash'?F('Выполняется рывок','Dashing'):
      g.cds[k]>0?F(`Перезарядка ${Math.ceil(g.cds[k])} с`,`Cooldown ${Math.ceil(g.cds[k])}s`):
      noMana?F('Не хватает маны','Not enough mana'):noTarget?F('Нет врага в радиусе '+req!.range+' м','No enemy within '+req!.range+'m'):ready?F('Готово','Ready'):F('Недоступно','Unavailable');
    const label=`${t(names[a.id]??a.id)}, ${lv}/${a.maxLevel}, ${status}${buff?F(`, усиление ещё ${Math.ceil(buff.seconds)} с`,`, buff for ${Math.ceil(buff.seconds)}s`):''}${cost>0?F(`, ${cost} маны`,`, ${cost} mana`):''}`;
    const partyLabel=g.partyBond&&partyBarrierAbility(a)?F(', щит союзнику',', ally barrier'):'';
    if(!same('skill-label'+k,label+partyLabel))button.setAttribute('aria-label',label+partyLabel);
  }
}

$('ver').textContent = 'версия ' + __BUILD__;
// A standalone app has no browser refresh button. Reload only on explicit menu action.
const menuUpdateButton=$('menuUpdateBtn') as HTMLButtonElement;
const menuUpdateStatus=$('menuUpdateStatus');
let menuUpdateBusy=false;
function localizeMenuUpdate(){
 $('menuUpdate').setAttribute('aria-label',F('Обновление игры','Game update'));
 menuUpdateButton.textContent=menuUpdateBusy?F('Проверяю связь…','Checking connection…'):F('Загрузить свежую версию','Load latest version');
 $('menuUpdateVersion').textContent=F('Версия ','Version ')+__BUILD__;
}
const menuUpdateAllowed=()=>!game&&!$('start').hidden&&!$('start').inert&&
 !Array.from(document.querySelectorAll<HTMLElement>('.ov:not([hidden])')).some(el=>el.id!=='start'&&el.getClientRects().length>0);
menuUpdateButton.onclick=async()=>{
 if(menuUpdateBusy||!menuUpdateAllowed())return;
 if(navigator.onLine===false){menuUpdateStatus.textContent=F('Нет интернета. Текущая версия останется открытой.','Offline. The current version stays open.');return;}
 const url=new URL(location.href);if(url.protocol!=='http:'&&url.protocol!=='https:'){menuUpdateStatus.textContent=F('Откройте игру на её сайте, чтобы обновить.','Open the game on its website to update.');return;}
 // Keep the same origin, path, invite/launch query and fragment; bypass a cached document.
 url.searchParams.set('refresh',String(Date.now()));
 menuUpdateBusy=true;menuUpdateButton.disabled=true;menuUpdateStatus.textContent='';localizeMenuUpdate();
 const abort=new AbortController(),timer=window.setTimeout(()=>abort.abort(),7000);
 try{
  const response=await fetch(url.href,{method:'HEAD',cache:'no-store',credentials:'same-origin',signal:abort.signal,redirect:'error'});
  if(!response.ok)throw new Error('update unavailable');
  // A player may have started a game or opened another panel while the request was in flight.
  if(!menuUpdateAllowed())return;
  location.replace(url.href);
 }catch{if(menuUpdateAllowed())menuUpdateStatus.textContent=F('Не удалось загрузить обновление. Текущая версия не закрыта.','Could not reach the update. Current version stays open.');}
 finally{window.clearTimeout(timer);menuUpdateBusy=false;menuUpdateButton.disabled=false;localizeMenuUpdate();}
};
addEventListener('lb-language-change',localizeMenuUpdate);localizeMenuUpdate();

// Opened from a friend's room link (outside claude.ai): go straight to that room.


$('shopBtn').addEventListener('click', e => { e.stopPropagation(); const s = ($('shopBtn') as HTMLElement).dataset.s; if (s && game) openShop(s); });

// ---------- performance counter (Settings → «Счётчик производительности») ----------
// Per second: frame rate, average/worst frame, share of slow frames, and how the JS work splits into
// simulation, 3D scene and interface. "Видеокарта и браузер" is the rest of the frame: if it dominates,
// the phone waits on the GPU (resolution, shadows); if JS dominates, on the CPU (enemies, effects).
const perf = { n: 0, t: 0, worst: 0, slow: 0, sim: 0, scene: 0, ui: 0, ticks: 0, last: '' };
function perfReset() { Object.assign(perf, { n: 0, t: 0, worst: 0, slow: 0, sim: 0, scene: 0, ui: 0, ticks: 0 }); $('perf').hidden = !settings.perf; }
function perfFrame(fdt: number, sim: number, scene: number, ui: number, ticks: number) {
  if (fdt > 0 && fdt < 1000) { perf.n++; perf.t += fdt; perf.worst = Math.max(perf.worst, fdt); if (fdt > 34) perf.slow++; perf.sim += sim; perf.scene += scene; perf.ui += ui; perf.ticks += ticks; }
  if (perf.t < 1000) return;
  const n = perf.n || 1, f = (v: number) => v.toFixed(1), avg = perf.t / n, js = (perf.sim + perf.scene + perf.ui) / n;
  const g = game, w = g?.w; let en = 0, sm = 0; if (w) for (let i = 0; i < w.n; i++) if (w.alive[i]) { if (w.kind[i] === KIND.enemy) en++; else if (w.kind[i] === KIND.summon) sm++; }
  const r = r3d?.perfInfo(), nav = navigator as Navigator & { deviceMemory?: number };
  const rows = [
    `<b>${Math.round(n * 1000 / perf.t)}</b> кадров/с · кадр ${f(avg)} мс, худший ${Math.round(perf.worst)} мс · медленных ${Math.round(perf.slow / n * 100)}%`,
    `JS ${f(js)} мс: игра ${f(perf.sim / n)} · сцена ${f(perf.scene / n)} · интерфейс ${f(perf.ui / n)}`,
    `видеокарта и браузер ≈ ${f(Math.max(0, avg - js))} мс · шагов игры ${Math.round(perf.ticks * 1000 / perf.t)}/с`,
    r ? `качество: ${r.quality} · масштаб ${r.pr} · ${r.w}×${r.h} · тени ${r.shadows ? 'да' : 'нет'}` : '',
    r ? `вызовов ${r.calls} · треугольников ${Math.round(r.tris / 1000)} тыс. · частиц ${r.parts} · тел ${r.corpses}` : '',
    g ? `врагов ${en} · призванных ${sm} · волна ${g.wave} · скорость ×${net ? g.speed : speed}${g.adaptive ? ' · подстройка ' + pct(g.adapt) : ''}` : '',
    `${r ? escapeHtml(r.gpu.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 48)) + ' · ' : ''}${innerWidth}×${innerHeight} @${devicePixelRatio} · ядер ${navigator.hardwareConcurrency ?? '?'}${nav.deviceMemory ? ' · ОЗУ ' + nav.deviceMemory + ' ГБ' : ''}`,
  ].filter(Boolean).map(x => `<div>${x}</div>`).join('');
  if (rows !== perf.last) { $('perf').innerHTML = rows; perf.last = rows; }
  Object.assign(perf, { n: 0, t: 0, worst: 0, slow: 0, sim: 0, scene: 0, ui: 0, ticks: 0 });
}
perfReset();

// ---------- adaptive difficulty switch (start screen; remembered) ----------
function adaptOn() { return ($('adapt') as HTMLInputElement).checked; }
function pct(m: number) { const v = Math.round((m - 1) * 100); return v === 0 ? 'как задумано' : (v > 0 ? '+' : '−') + Math.abs(v) + '%'; }
{ const cb = $('adapt') as HTMLInputElement; try { cb.checked = localStorage.getItem('lb_adapt') === '1'; } catch { /* default off */ } describeDifficulty(); cb.onchange = () => { describeDifficulty(); renderRecords(); try { localStorage.setItem('lb_adapt', cb.checked ? '1' : '0'); } catch { /* ignore */ } }; }

// ---------- interface icons (SVG instead of emoji) ----------
$('mmTog').innerHTML = ui('map'); $('invTog').innerHTML = ui('bag') + '<i id="invN"></i>'; $('cfg').innerHTML = ui('gear');
const menuAction=(id:string,icon:string,title:string,sub:string)=>{$(id).innerHTML=ui(icon,'menuIcon')+'<span><b>'+title+'</b><small>'+sub+'</small></span>';};
menuAction('defenseBtn','shield','Оборона Бастиона','Выбери героя, сложность и волны');
$('defenseBtn').onclick=()=>{classicHeroFilter='all';renderClassicHeroFilter();$('defensePanel').scrollIntoView({block:'start',behavior:'smooth'});$('diff').focus({preventScroll:true});};
menuAction('realmBtn','users','Походы героев','Постоянные характеристики · соло и с друзьями');
menuAction('forgottenBtn','map','Забытые земли','Открытый мир · Зелёные земли');installForgottenLands($('forgottenBtn') as HTMLButtonElement,$('start'),F);
// Primary mode cards expose the actual persisted RPG state; do not start or change a run.
function refreshPrimaryModes(){
  const fl=$('forgottenBtn'),b=fl.querySelector('b')!,small=fl.querySelector('small')!;
  let preview:ReturnType<typeof forgottenMenuPreview>;
  try{preview=forgottenMenuPreview(localStorage);}catch{preview={kind:'unavailable'};}
  b.textContent=preview.kind==='resume'?F('Продолжить Забытые земли','Resume Forgotten Lands'):F('Забытые земли','Forgotten Lands');
  small.textContent=preview.kind==='resume'?F('Ур. ','Lv. ')+preview.level+' · '+(preview.region==='chaos'?F('Земли хаоса','Chaos Lands'):preview.region==='fire'?F('Огненные земли','Fire Lands'):preview.region==='winter'?F('Ледяные горы','Frost Mountains'):preview.region==='marsh'?F('Проклятые болота','Cursed Marsh'):preview.region==='crystal'?F('Кристальные шахты','Crystal Mines'):preview.region==='deadforest'?F('Мёртвый лес','Dead Forest'):preview.source.startsWith('v1')?F('задания','quests'):F('Зелёные земли','Green Lands'))+' '+preview.stage+'/'+preview.total:preview.kind==='invalid'?F('Проверь сохранение','Check save'):preview.kind==='unavailable'?F('Хранилище недоступно','Storage unavailable'):F('Открытый мир','Open world');
  $('defenseBtn').querySelector('b')!.textContent=F('Оборона Бастиона','Bastion defense');
  $('defenseBtn').querySelector('small')!.textContent=F('Волны и боссы','Waves and bosses');
  $('modePrimary').setAttribute('aria-label',F('Главные режимы','Main modes'));
}
refreshPrimaryModes();
installForgottenPortableSave($('forgottenBtn') as HTMLButtonElement,$('start'),F,refreshPrimaryModes);
$('forgottenBtn').addEventListener('focus',refreshPrimaryModes);
addEventListener('lb-language-change',refreshPrimaryModes);
addEventListener('storage',e=>{if(e.key===FORGOTTEN_SAVE_KEY||e.key===FORGOTTEN_WORLD_SAVE_KEY||e.key===FORGOTTEN_SAVE_KEY+'_backup'||e.key===FORGOTTEN_WORLD_SAVE_KEY+'_backup'||e.key===null)refreshPrimaryModes();});

menuAction('grandBtn','map','Великий поход','Шесть рубежей · один герой');refreshGrandLaunch();
menuAction('academyBtn','arena','Академия героев','Испытай каждого героя · 17 боссов');
menuAction('arenaBtn','arena','Арена чемпионов','Дуэли один на один');
menuAction('tacticBtn','arena','Школа тактики','11 задач · изучите сильные стороны героев');refreshTacticLaunch();
menuAction('friendlyBtn','arena','Дуэль с другом','С другом или офлайн · равные условия');
menuAction('friendChallengeBtn','arena','Лига и друзья','Равный старт · сравни результат');
menuAction('coopBtn','users','Играть с друзьями','Комната на 2–4 игрока');
menuAction('journalBtn','journal','Журнал Бастиона','История и личный рейтинг');
menuAction('cfg2','gear','Настройки','Графика, звук и игра');

// ---------- persistent heroes, separate from ordinary campaigns ----------
function loadExpedition(){return parseExpedition(store().getItem(EXPEDITION_KEY))??emptyExpedition();}
let codexKnown=new Set<string>(),codexFilter='boss';
function noteCodexDefeats(g:Game,ev:GameEvent[]){
 if(companionMatch===g||!g.expedition||g.expedition.friendChallenge!==undefined)return;
 const defeated=ev.filter((e):e is Extract<GameEvent,{t:'death'}>=>e.t==='death'&&e.kind===KIND.enemy&&Object.hasOwn(g.c.enemies,e.type)).map(e=>e.type);
 const ids=defeated.filter(id=>!codexKnown.has(id)),eligible=g.expedition.bossHunt===1&&g.playerCount===1&&!net;
 const trophyIds=eligible?defeated.filter(id=>(HUNT_BOSS_IDS as readonly string[]).includes(id)):[];
 if(!ids.length&&!trophyIds.length)return;const p=loadExpedition(),codex=awardCodex(p,ids),award=awardTitanTrophies(codex,g.heroClassOf(0),g.difficultyId,trophyIds,eligible),next=award.profile;
 if(next===p||writeExpedition(next)){for(const id of next.codex??[])codexKnown.add(id);if(award.gain){tip(F('Трофей титана! +','Titan trophy! +')+award.gain+F(' ОМ',' MP'),4);}}

}
function renderTitanTrophyResult(g:Game){const el=$('endTrophies');el.hidden=g.expedition?.bossHunt!==1;if(el.hidden)return;const h=heroBuild(loadExpedition(),g.heroClassOf(0)),r=h.trophies??{},count=HUNT_BOSS_IDS.filter(id=>r[id]).length;el.innerHTML='<h3>'+F('Трофеи титанов','Titan trophies')+' · '+count+'/5</h3><p>'+escapeHtml(F('Сохранённая коллекция: ','Saved collection: ')+trophyMastery(r)+F(' ОМ',' MP'))+'</p><small>'+escapeHtml(HUNT_BOSS_IDS.filter(id=>r[id]).map(id=>F(HUNT_BOSS_NAMES[id].ru,HUNT_BOSS_NAMES[id].en)+' · '+featTier(r[id])).join(' • ')||F('Пока нет трофеев','No trophies yet'))+'</small>'; }
function renderTitanTrophies(hero:string,p=loadExpedition()){
 const h=heroBuild(p,hero),trophies=h.trophies??{},count=HUNT_BOSS_IDS.filter(id=>trophies[id]).length,panel=$('realmTrophies');
 const cards=HUNT_BOSS_IDS.map(id=>{const tier=trophies[id],name=HUNT_BOSS_NAMES[id];return '<article data-trophy="'+id+'" data-tier="'+(tier??0)+'"><span style="color:#'+name.color.toString(16).padStart(6,'0')+'">◆</span><b>'+escapeHtml(F(name.ru,name.en))+'</b><small>'+escapeHtml(tier?featTier(tier):F('Не побеждён','Not defeated'))+'</small></article>';}).join('');
 panel.innerHTML='<h3>'+F('Трофеи титанов','Titan trophies')+' · '+count+'/5 · '+trophyMastery(trophies)+F(' ОМ',' MP')+'</h3><small>'+F('Победи титана в настоящей одиночной Охоте. Сохраняется высшая сложность: +10 ОМ за каждый ранг. Даже если поход не завершён. В тренировках трофеи не выдаются.','Defeat a Titan in a real solo Hunt. Highest difficulty is retained: +10 MP per tier, even if the expedition fails. Training grants no trophies.')+'</small><div class="titanTrophiesGrid">'+cards+'</div><button type="button" id="realmTrophyHunt" '+(savedRun(true)||partyContract(selectedContract)?'disabled':'')+'>'+F('Включить охоту на титанов','Enable Titan hunt')+'</button>';
 const b=panel.querySelector<HTMLButtonElement>('#realmTrophyHunt')!;b.onclick=()=>{if(savedRun(true)||partyContract(selectedContract))return;huntPreference=true;frontierPreference=false;try{store().setItem('lb_boss_hunt','1');store().setItem('lb_frontier_orders','0');}catch{}renderRealmWorld();renderRealmContracts();$('realmOrdersPanel')?.scrollIntoView({block:'nearest'});};
}
function renderEnemyCodex(p=loadExpedition()){
 const entries=codexEntries(),known=new Set(p.codex??[]),local=(c:{ru:string;en:string})=>F(c.ru,c.en);codexKnown=known;
 T('realmCodexTitle',F('Бестиарий','Bestiary')+' · '+known.size+'/'+entries.length);
 const filters=[['boss',F('Боссы','Bosses')],['all',F('Все','All')],['missing',F('Не побеждены','Not defeated')]];
 T('realmCodexIntro',F('Тактические подсказки доступны заранее. Победив новый вид врагов в походе, ты навсегда отмечаешь его в бестиарии. Без усиления характеристик.','Tactical notes are available up front. Defeat a new enemy type in an expedition to permanently mark it. No combat stat boosts.'));
 Hh('realmCodexFilter',filters.map(([k,v])=>'<button type="button" data-codex="'+k+'" aria-pressed="'+(k===codexFilter)+'">'+v+'</button>').join(''));
 if(!($('realmCodex') as HTMLDetailsElement).open)return;
 Hh('realmCodexList',entries.filter(([id,d])=>codexFilter==='all'||codexFilter==='boss'&&!!d.boss||codexFilter==='missing'&&!known.has(id)).map(([id,d])=>'<article data-known="'+known.has(id)+'"><h4>'+escapeHtml(t(d.name))+' · '+(known.has(id)?F('✓ Побеждён','✓ Defeated'):F('Не побеждён','Not defeated'))+'</h4><small>'+escapeHtml(local(codexRole(d))+F(' · базовая броня ',' · base armor ')+d.armor+(d.boss?'':F(' · с волны ',' · from wave ')+d.fromWave))+'</small>'+codexAdvice(d).map(a=>'<p>'+escapeHtml(local(a))+'</p>').join('')+'</article>').join('')||'<p>'+F('Все враги побеждены!','All enemy types defeated!')+'</p>');
}
$('realmCodex').addEventListener('toggle',()=>{if(($('realmCodex') as HTMLDetailsElement).open)renderEnemyCodex();});
$('realmCodexFilter').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-codex]');if(b){codexFilter=b.dataset.codex!;renderEnemyCodex();}});
function writeExpedition(p:ReturnType<typeof loadExpedition>){
  try{store().setItem(EXPEDITION_KEY,JSON.stringify(p));if(!$('start').hidden)renderMastery();return true;}catch{return false;}
}
function expeditionId(){return Array.from(crypto.getRandomValues(new Uint32Array(3)),x=>x.toString(36).padStart(7,'0')).join('');}
function featMetricLabel(k:FeatMetric,n:number){const x=Math.round(n).toLocaleString(displayLocale());return ({
 intercepts:F(`уничтожить ${x} врагов вдали от Бастиона`,`defeat ${x} enemies away from the Bastion`),
 skillKills:F(`убить ${x} врагов умениями`,`defeat ${x} enemies with skills`),
 directKills:F(`лично убить ${x} врагов`,`personally defeat ${x} enemies`),
 summonKills:F(`призванными существами убить ${x} врагов`,`defeat ${x} enemies with summoned creatures`),
 sustain:F(`восстановить или поглотить ${x} ОЗ в бою`,`restore or absorb ${x} HP in combat`),
 shield:F(`поглотить щитом ${x} ОЗ урона`,`absorb ${x} damage with shields`),
 wallHeal:F(`восстановить умениями ${x} ОЗ Бастиона`,`restore ${x} Bastion HP with abilities`),
 })[k];}
function featTier(n:number|undefined){return n?t(content.difficulty[DIFFICULTY_IDS[n-1]].name):F('Не получен','Not earned');}
function liveFeatStatus(g:Game){
 if(companionMatch===g||!g.expedition||g.expedition.friendChallenge!==undefined||g.state!=='playing')return null;
 const hero=g.heroClassOf(net?me:0),d=HERO_SIGNATURES[hero];if(!d)return null;
 const f=g.heroFeatFacts(net?me:0),cast=d.skill==='R'?1:3,signature=f.casts[d.skill]>=cast&&f[d.metric]>=d.required,counter=f.openingBosses>=2,complete=Number(signature)+Number(counter);
 const skill=content.heroes[hero].abilities.find(a=>a.key===d.skill);
 const detail=F('Почерк: ','Signature: ')+d.skill+' '+t(names[skill?.id??'']??d.skill)+' '+Math.min(cast,f.casts[d.skill])+'/'+cast+' · '+featMetricLabel(d.metric,d.required)+' ('+Math.floor(Math.min(d.required,f[d.metric])).toLocaleString(displayLocale())+'/'+d.required+')'+(signature?' ✓':'')+' · '+F('Контратака: разные боссы в окно уязвимости ','Counterattack: different bosses during openings ')+f.openingBosses+'/2'+(counter?' ✓':'')+' · '+F('Заверши поход победой.','Win the expedition.');
 return {complete,compact:F('Подвиги ','Feats ')+complete+'/2',detail};
}
$('realmFeatGoal').onclick=()=>{const r=game&&liveFeatStatus(game);if(r)tip(r.detail,8);};
function renderHeroFeatPreview(hero:string){
 const el=$('realmFeats'),d=HERO_SIGNATURES[hero];if(!d){el.hidden=true;return;}el.hidden=false;const m=heroBuild(loadExpedition(),hero).feats??{},skill=content.heroes[hero].abilities.find(a=>a.key===d.skill);
 const cast=d.skill==='R'?1:3;
 el.innerHTML='<h3>'+F('Подвиги героя','Hero feats')+'</h3><p><b>'+F('Почерк героя','Signature feat')+' · '+escapeHtml(featTier(m.signature))+'</b></p><p>'+escapeHtml(F(`Выиграй поход, примени ${d.skill} (${t(names[skill?.id??'']??d.skill)}) ×${cast} и выполни условие: `,`Win an expedition, use ${d.skill} (${t(names[skill?.id??'']??d.skill)}) ×${cast} and meet the objective: `)+featMetricLabel(d.metric,d.required))+'</p><p><b>'+F('Контратака','Counterattack')+' · '+escapeHtml(featTier(m.counter))+'</b></p><p>'+F('Выиграй поход и атакуй двух разных боссов в окно уязвимости.','Win an expedition and hit two different bosses during their vulnerability windows.')+'</p><small>'+F('Каждый новый уровень подвига даёт 20 ОМ, без усиления боевых статов.','Each new feat tier grants 20 MP, no combat stat increase.')+'</small>';
}
function earnHeroFeats(g:Game,won:boolean){
 if(!g.expedition||g.expedition.friendChallenge!==undefined)return {gain:0,earned:[] as ('signature'|'counter')[],saved:true};
 const r=awardHeroFeats(loadExpedition(),g.heroClassOf(net?me:0),g.difficultyId,g.heroFeatFacts(net?me:0),won);
 const saved=!r.gain||writeExpedition(r.profile);if(r.gain&&saved)renderMastery();return {gain:r.gain,earned:r.earned,saved};
}
function renderHeroFeatResult(g:Game,won:boolean,receipt:ReturnType<typeof earnHeroFeats>){
 const el=$('endFeats'),hero=g.heroClassOf(net?me:0),d=HERO_SIGNATURES[hero];el.hidden=!g.expedition||g.expedition.friendChallenge!==undefined||!d;if(el.hidden)return;
 const f=g.heroFeatFacts(net?me:0),m=heroBuild(loadExpedition(),hero).feats??{},cast=d!.skill==='R'?1:3,result=evaluateHeroFeats(hero,f,won);
 const status=receipt.gain?(receipt.saved?F(`+${receipt.gain} ОМ · новый подвиг!`,`+${receipt.gain} MP · new feat!`):F('Не удалось сохранить подвиг','Could not save feat')):'';
 el.innerHTML='<h3>'+F('Подвиги героя','Hero feats')+(status?' · '+escapeHtml(status):'')+'</h3><p><b>'+F('Почерк героя','Signature feat')+'</b> · '+escapeHtml(featTier(m.signature))+'</p><p>'+escapeHtml(F('Умение ','Skill ')+d!.skill+' '+f.casts[d!.skill]+'/'+cast+' · '+featMetricLabel(d!.metric,d!.required)+' ('+Math.round(f[d!.metric]).toLocaleString(displayLocale())+'/'+d!.required+')'+(result.signature?' ✓':''))+'</p><p><b>'+F('Контратака','Counterattack')+'</b> · '+escapeHtml(featTier(m.counter))+' · '+escapeHtml(F('Боссы в окно: ','Boss openings: ')+f.openingBosses+'/2'+(result.counter?' ✓':''))+'</p>'+(!won?'<small>'+F('Для награды нужна победа в этом походе.','Win this expedition to earn the feat.')+'</small>':'');
}
function earnExpedition(g:Game,wave:number,won=false){
  if(companionMatch===g||!g.expedition||g.expedition.friendChallenge!==undefined)return 0;
  const next=awardExpedition(loadExpedition(),g.heroClassOf(net?me:0),g.expedition.id,wave,won,g.difficultyId==='hard'||g.difficultyId==='hell');
  return next.gain&&writeExpedition(next.profile)?next.gain:0;
}
// The same award function predicts the next permanent reward, including the XP cap.
let realmGoalCache:{game:Game;wave:number;final:boolean;second:number;locale:string;text:string}|null=null;
function expeditionGoal(g:Game){
  if(!g.expedition)return '';
  if(companionMatch===g)return F('Тренировка вдвоём','Companion training');
  if(g.expedition.friendChallenge!==undefined)return F('Испытание друзей · 10 волн · отдельный результат','Friend challenge · 10 waves · separate result');
  const final=!!g.finalBossTotal, wave=g.clearedWave, second=Math.floor(performance.now()/1000),locale=displayLocale();
  const c=realmGoalCache;
  if(c?.game===g&&c.wave===wave&&c.final===final&&c.second===second&&c.locale===locale)return c.text;
  const target=final||wave>=10?10:wave>=5?10:5, won=final||wave>=10;
  const profile=loadExpedition(), hero=g.heroClassOf(net?me:0);
  const predicted=awardExpedition(profile,hero,g.expedition.id,target,won,g.difficultyId==='hard'||g.difficultyId==='hell').gain;
  const text=predicted? (won?F('Победа','Win'):F(`Волна ${target}`,`Wave ${target}`))+` +${predicted} XP`:heroBuild(profile,hero).xp>=ASCENT[ASCENT.length-1]?F('Макс. XP','Max XP'):F('Получено','Claimed');
  realmGoalCache={game:g,wave,final,second,locale,text};return text;
}
let selectedContract:ContractId|undefined;
let selectedRoute:ExpeditionRouteId='meadow';
function routeName(id:ExpeditionRouteId){return id==='sunken'?F('Затопленная крепость','Sunken Keep'):id==='crystal'?F('Хрустальный перевал','Crystal Pass'):t(expeditionRouteChapter(id).name);}
function routeHazard(id:ExpeditionRouteId){
 const c=expeditionRouteChapter(id),saved=savedRun(true),hunt=saved?saved.expedition?.bossHunt===1:huntPreference&&!frontierPreference&&!partyContract(selectedContract),wardens=id==='crystal'&&(saved?saved.expedition?.crystalWardens===1:!hunt&&!frontierPreference&&!partyContract(selectedContract)),boss=t((c.mainBoss?codexRoster[wardens?(CRYSTAL_WARDEN_REPLACEMENT[c.mainBoss]??c.mainBoss):hunt?(HUNT_REPLACEMENTS[c.mainBoss]??c.mainBoss):c.mainBoss]?.name:undefined)??'');
 return (id==='meadow'?F('Обычная местность','Classic terrain'):
 id==='winter'?F('Холод: замедление 15% на 0,8 с при попадании','Cold: hits slow by 15% for 0.8s'):
 id==='ash'?F('Извилистые огненные дороги','Winding volcanic roads'):
 id==='swamp'?F('Тина: замедление 30% на 1,2 с при попадании','Mire: hits slow by 30% for 1.2s'):
 id==='crystal'?F('Четыре изогнутых прохода, хрустальные скалы, настоящие препятствия и лагерь.','Four winding passes, crystal rock formations, real obstacles and a camp.')+(wardens?F(' · Четыре уникальных хранителя кристаллов.',' · Four unique crystal wardens.'):''):
 id==='sunken'?F('Шесть островов, узкие мосты и лагерь. Фермы нет: золото за волны и лагерь.','Six islands, narrow bridges and a camp. No farm: earn gold from waves and camp.'):
 F('Буря: враги +25% скорости, Бастион стреляет медленнее','Storm: enemies +25% speed, Bastion fires slower'))+F(' · Босс: ',' · Boss: ')+boss;
}
let sunkenUnlockGame:Game|null=null;
function earnRoute(g:Game){
 if(!g.expedition||g.expedition.friendChallenge!==undefined||g.state!=='won')return {improved:false,saved:true};
 const p=loadExpedition(),wasOpen=realmWorldProgress(p).frontier;
 const a=awardRouteVictory(p,g.heroClassOf(net?me:0),g.expedition.route??'meadow',g.difficultyId,true,g.playerCount>1);
 const saved=!a.improved||writeExpedition(a.profile),opened=saved&&a.improved&&!wasOpen&&realmWorldProgress(a.profile).frontier;
 if(opened)sunkenUnlockGame=g;
 return {improved:a.improved,saved,opened};
}
function renderRouteResult(g:Game,receipt:{improved:boolean;saved:boolean;opened?:boolean}){
 const el=$('endRoute');el.hidden=!g.expedition;if(el.hidden)return;
 const id=g.expedition!.route??'meadow',profile=loadExpedition(),world=realmWorldProgress(profile),open=EXPEDITION_ROUTES.filter(r=>routeUnlocked(r.id,world)).length,cleared=EXPEDITION_ROUTES.filter(r=>heroBuild(profile,g.heroClassOf(net?me:0)).routes?.[r.id]).length;
 el.textContent=routeName(id)+' · '+(receipt.improved?receipt.saved?F('Новый рекорд региона!','New region record!'):F('Победа, рекорд не сохранился','Won, record could not be saved'):g.state==='won'?F('Регион пройден','Region cleared'):F('Регион не пройден','Region not cleared'))+' · '+F(`Мир ${open}/${EXPEDITION_ROUTES.length} · пройдено героем ${cleared}/${EXPEDITION_ROUTES.length}`,`World ${open}/${EXPEDITION_ROUTES.length} · hero cleared ${cleared}/${EXPEDITION_ROUTES.length}`)+(receipt.opened?F(' · Открыта Затопленная крепость!',' · Sunken Keep unlocked!'):g.state==='won'&&cleared===EXPEDITION_ROUTES.length?F(' · Все шесть земель пройдены!',' · All six lands cleared!'):'');
}

function contractName(id:ContractId){return {warden:F('Страж крепости','Fortress Warden'),undying:F('Без потерь','Deathless'),scout:F('Разведчик','Scout'),champion:F('Испытание чемпиона','Champion Trial'),watch:F('Дозор братства','Brotherhood Watch'),raid:F('Слаженный рейд','United Raid'),fortifier:F('Зодчий крепости','Fortress Architect'),arsenal:F('Мастер арсенала','Arsenal Master'),recon:F('Дозор рубежей','Frontier Survey'),interceptor:F('Перехватчик','Interceptor'),siegeEconomy:F('Осадная экономика','Siege Economy'),repairBudget:F('Резерв крепости','Fortress Reserve'),garrison:F('Гарнизон крепости','Fortress Garrison'),stronghold:F('Сердце крепости','Heart of the Fortress')}[id];}
function contractRule(id:ContractId){return {warden:F('Победа, Бастион ≥65% ОЗ','Win with Bastion ≥65% HP'),undying:F('Победа без смертей','Win without deaths'),scout:F('Победа и зачищен лагерь','Win and clear a neutral camp'),champion:F('Победа: ≥65% ОЗ, без смертей, лагерь','Win: ≥65% HP, no deaths, camp cleared'),watch:F('2–4 игрока: победа, Бастион ≥65% ОЗ, вклад каждого в 5 волн (250 урона или 100 лечения/ремонта)','2–4 players: win, Bastion ≥65% HP, each helps in 5 waves (250 damage or 100 allied healing/repair)'),raid:F('2–4 игрока: победа, два босса с вкладом каждого ≥3% ОЗ','2–4 players: win, two bosses with ≥3% HP damage from every member'),fortifier:F('Победа: построить 2 разных типа башен и улучшить башни хотя бы один раз','Win: build 2 different tower types and upgrade towers at least once'),arsenal:F('Победа: у героя 9 активных предметов экипировки, из них 2 разных перекованы. Печать личная.','Win: your hero has 9 equipped gear items, including 2 distinct reforged families. Personal seal.'),recon:F('Победа и три разведанных поста: подойди и стой в каждом 2 секунды до 10-й волны.','Win and survey three posts: reach each and stay for 2 seconds before wave 10.'),interceptor:F('Победа: в двух разных волнах уничтожь лекаря или катапульту, нанеся героем или отрядом 25% ОЗ выбранной цели.','Win: defeat a healer or catapult in two different waves, dealing 25% HP to each selected target as hero or party.'),siegeEconomy:F('Ферма закрыта весь поход; выиграй с Бастионом ≥50% ОЗ','Farm closed for the entire expedition; win with Bastion ≥50% HP'),repairBudget:F('Победа: не более 2 платных ремонтов за поход (включая авторемонт, общий лимит отряда). Умения лечения не расходуют лимит.','Win with at most 2 paid repairs during the expedition (including auto-repair, shared party limit). Healing abilities do not spend the budget.'),garrison:F('Победа и начало 2 разных волн с двумя живыми големами-защитниками у Бастиона. Големы отряда общие.','Win and start 2 distinct waves with two living Bastion guard golems. Party guards count together.'),stronghold:F('Победа: улучшить прочность, броню и урон Бастиона хотя бы до 1-го уровня, плюс любое одно улучшение до 2-го уровня. Общее для отряда.','Win with Bastion health, armor and damage at level 1 or higher, plus any one upgraded to level 2. Shared by the party.')}[id];}
function contractLiveText(c:ContractProgress){
 if(c.id==='stronghold'){const levels=c.stronghold??{hp:0,armor:0,dps:0},values=Object.values(levels);return F('Улучшения ','Upgrades ')+values.filter(v=>v>0).length+'/'+STRONGHOLD_TYPES+F(' · уровни ',' · levels ')+Math.min(STRONGHOLD_LEVELS,values.reduce((a,b)=>a+b,0))+'/'+STRONGHOLD_LEVELS;}

 if(c.id==='garrison'){
  const credit=Math.min(GARRISON_WAVES,c.garrison?.waves.length??0),remaining=c.garrison?.remaining;
  return F('Големы ','Guards ')+(c.garrison?.guards??0)+'/'+GARRISON_GUARDS+F(' · волны ',' · waves ')+credit+'/'+GARRISON_WAVES+(c.failed?F(' · не выполнен',' · failed'):credit<GARRISON_WAVES&&remaining===GARRISON_WAVES-credit?F(' · последний шанс',' · last chance'):'');
 }
 if(c.id==='repairBudget')return F('Ремонты: ','Repairs: ')+(c.repairs??0)+'/'+REPAIR_BUDGET+(c.failed?F(' · лимит превышен',' · budget exceeded'):'');
 if(c.failed)return F('Контракт не выполнен','Contract failed');
 const hp=Math.floor(c.bastionHealth*100);
 if(c.id==='siegeEconomy')return F('Ферма закрыта · Бастион ','Farm closed · Bastion ')+hp+'/50%';
 if(c.id==='interceptor')return F('Перехваты: ','Intercepts: ')+Math.min(INTERCEPTOR_REQUIRED,c.interceptor?.waves.length??0)+'/'+INTERCEPTOR_REQUIRED;
 if(c.id==='recon')return F('Посты: ','Posts: ')+Math.min(RECON_REQUIRED,c.recon?.captured??0)+'/'+RECON_REQUIRED;
 if(c.id==='fortifier')return F('Типы башен: ','Tower types: ')+Math.min(2,c.build?.towerKinds??0)+'/2 · '+F('ур. ','lvl ')+Math.min(1,c.build?.towerLevel??0)+'/1';
 if(c.id==='arsenal'){const all=c.build?.equipment??[],own=all[c.build?.player??0]??all[0];return F('Арсенал: ','Arsenal: ')+(own?.items??0)+'/9 · '+F('перековка ','reforge ')+Math.min(2,own?.reforged??0)+'/2';}

 if(c.id==='watch'){const waves=c.party?.waves??[];return F('Дозор: ','Watch: ')+F('ты ','you ')+Math.min(PARTY_WAVES,waves[me]??0)+'/'+PARTY_WAVES+' · '+F('отряд ','party ')+waves.filter(n=>n>=PARTY_WAVES).length+'/'+waves.length+' · '+hp+'%';}
 if(c.id==='raid'){
  const shares=c.party?.boss?.shares;const boss=shares?F('ты ','you ')+Math.min(3,Math.floor(((shares[me]??0)+1e-9)*100))+'% · '+F('отряд ','party ')+shares.filter(v=>v>=PARTY_BOSS_SHARE).length+'/'+shares.length:'';
  return F('Рейд: ','Raid: ')+Math.min(PARTY_BOSSES,c.party?.jointBosses??0)+'/'+PARTY_BOSSES+(boss?' · '+boss:'');
 }
 return c.id==='warden'?F(`Контракт: ОЗ ${hp}/65%`,`Contract: HP ${hp}/65%`):
 c.id==='undying'?F(`Контракт: смертей ${c.deaths}`,`Contract: deaths ${c.deaths}`):
 c.id==='scout'?F(`Контракт: лагерь ${Math.min(1,c.camps)}/1`,`Contract: camp ${Math.min(1,c.camps)}/1`):
 F(`К: ${hp}% · ${c.deaths} пад. · ${Math.min(1,c.camps)}/1`,`C: ${hp}% · ${c.deaths} falls · ${Math.min(1,c.camps)}/1`);
}
function contractPartyDetail(c:ContractProgress){
 const rows=c.id==='watch'?c.party?.waves.map((n,p)=>Math.min(PARTY_WAVES,n)+'/'+PARTY_WAVES+(c.party?.waveCredit&&!c.won?F(' (волна ',' (wave ')+c.party.waveCredit[p]+'/'+PARTY_WAVE_CREDIT+')':'')):c.id==='raid'?c.party?.boss?.shares.map(v=>Math.min(3,Math.floor((v+1e-9)*100))+'/3%'):undefined;
 const b=c.party?.boss,g=game;
 const boss=c.id==='raid'&&g&&b&&g.w.alive[b.id]&&g.w.gen[b.id]===b.gen? t(g.c.enemies[g.enemyTypes[g.w.type[b.id]]].name)+' · ':'';
 return rows?boss+rows.map((v,p)=>F('Игрок ','Player ')+(p+1)+(p===me?F(' (вы)',' (you)'):'')+': '+v).join(' · '):'';
}
function contractGuideLabel(n:ContractNext){return {failed:F('Не выполнен','Failed'),completed:F('Выполнен','Completed'),win:F('Победи','Win'),maintain:F('Удержи условия','Maintain'),repair:F('Ремонт','Repair'),survey:F('Карта постов','Post map'),camp:F('К лагерю','To camp'),build:F('Башни','Towers'),upgrade:F('Улучшить башни','Upgrade towers'),gear:F('Экипировка','Gear'),reforge:F('Перековка','Reforge'),party:F('Вклад отряда','Party contribution'),intercept:F('К угрозе','To threat'),stopRepair:F('Стоп авто','Stop auto'),guard:F('К големам','To guards'),waitGuard:F('Жди волну','Await wave'),protectGuard:F('Защити големов','Protect guards'),stronghold:F('Улучши Бастион','Upgrade Bastion')}[n];}
function contractGuideDetail(n:ContractNext){return {failed:F('Контракт больше не выполнить в этом походе. Можно продолжить бой.','Contract can no longer be completed in this run. You can still fight.'),completed:F('Условия выполнены, победа одержана.','Conditions met and victory earned.'),win:F('Дополнительные цели выполнены. Победи, сохранив результат.','Extra objectives met. Win to record the result.'),maintain:F('Сейчас условия соблюдены. Удержи их до победы.','Conditions currently met. Maintain them until victory.'),repair:F('Нажми, чтобы подойти к лавке Бастиона. Ремонт оплачивается вручную.','Tap to approach the Bastion shop. Repairs are paid manually.'),survey:F('Нажми, чтобы открыть карту с ещё не разведанными постами.','Tap to open the map with remaining survey posts.'),camp:F('Нажми, чтобы открыть карту и найти нейтральный лагерь.','Tap to open the map and find the neutral camp.'),build:F('Нажми, чтобы подойти к лавке Бастиона и выбрать разные башни.','Tap to approach the Bastion shop and select different towers.'),upgrade:F('Нажми, чтобы подойти к лавке Бастиона и улучшить башни.','Tap to approach the Bastion shop and upgrade towers.'),gear:F('Нажми, чтобы подойти к лавке экипировки. Покупки только по твоей команде.','Tap to approach the gear shop. Purchases require your command.'),reforge:F('Нажми, чтобы подойти к лавке и перековать разные предметы.','Tap to approach the shop and reforge different items.'),party:F('Внеси вклад вместе с союзниками до завершения похода.','Contribute alongside allies before the expedition ends.'),intercept:F('Выбери лекаря или катапульту и нанеси не менее 25% ОЗ, затем уничтожь цель.','Select a healer or catapult, deal at least 25% HP, then defeat it.'),stopRepair:F('Нажми, чтобы выключить свой авторемонт из любой точки карты и сохранить лимит контракта. Ручной ремонт остаётся доступен.','Tap to turn off your own auto-repair anywhere and preserve the contract budget. Manual repair stays available.'),guard:F('Нажми, чтобы подойти к Бастиону и нанять защитников. Два живых голема должны быть на постах к началу двух волн.','Tap to approach Bastion and hire guards. Two living guards must be on duty at the start of two waves.'),waitGuard:F('Два защитника уже живы, но зачёт происходит только при старте новой волны. Сохрани их до старта.','Two guards are alive, but credit is only earned when a new wave starts. Keep them alive until then.'),protectGuard:F('Второй по здоровью голем имеет ≤35% ОЗ. Подойди к Бастиону и отбей нападение или найми третьего защитника. Нажатие не тратит золото.','The second healthiest guard has ≤35% HP. Approach Bastion, repel attackers or hire a third guard. Tapping spends no gold.'),stronghold:F('Нажми, чтобы подойти к лавке Бастиона. Купи по одному улучшению прочности, брони и урона, а затем выбери любое второе улучшение. Ремонт не засчитывается.','Tap to approach the Bastion shop. Buy one health, armor and damage upgrade, then any second upgrade. Repairs do not count.')}[n];}
function contractGuideAction(n:ContractNext){return ['repair','survey','camp','build','upgrade','gear','reforge','intercept','stopRepair','guard','protectGuard','stronghold'].includes(n);}
type InterceptorIntent={game:Game;id:number;gen:number};
let interceptorShown:InterceptorIntent|null=null,interceptorPressed:InterceptorIntent|null=null;
let repairStopShown:Game|null=null,repairStopPressed:Game|null=null;
const sameInterceptorIntent=(a:InterceptorIntent|null,b:InterceptorIntent|null)=>!!a&&!!b&&a.game===b.game&&a.id===b.id&&a.gen===b.gen;
$('realmContractGoal').addEventListener('pointerdown',()=>{interceptorPressed=interceptorShown;repairStopPressed=repairStopShown;});
$('realmContractGoal').addEventListener('pointercancel',()=>{interceptorPressed=null;repairStopPressed=null;});
$('realmContractGoal').onclick=e=>{
 const pressed=interceptorPressed,repairPressed=repairStopPressed;interceptorPressed=null;repairStopPressed=null;
 const g=game,c=g?.expeditionContract();if(!g||!c||g.state!=='playing'||!g.w.alive[g.heroId]||paused||shopOpen||mapExpanded||g.returnAt||!$('settings').hidden||!$('storyOv').hidden)return;
 const n=contractNext(c,g.autoRepair,c.id==='garrison'&&guardReadiness(g).atRisk);
 if(n==='stopRepair'){if(repairStopShown!==g||e.detail>0&&repairPressed!==g)return;sendCmd({t:'autoRepair',on:false});tip(F('Авторемонт выключен. Лимит сохранён.','Auto-repair off. Budget preserved.'),2);return;}
 if(repairPressed&&e.detail>0)return;
 if(n==='intercept'){
  const target=g.interceptorTargets()[0],fresh={game:g,id:target?.id??-1,gen:target?.gen??-1};
  if(!sameInterceptorIntent(interceptorShown,fresh)||e.detail>0&&!sameInterceptorIntent(pressed,fresh)){tip(F('Цель изменилась. Нажми ещё раз.','Target changed. Tap again.'),1.5);return;}
  if(target){shopWant=null;groundGuide=null;sendCmd({t:'attack',target:target.id});}
  else{setBigMap(true);tip(F('Пока нет подходящей цели. Ищи лекарей и катапульты в следующих волнах.','No eligible target yet. Watch for healers and catapults in later waves.'),3);}return;
 }
 if(n==='survey'){openLanePanel();return;}
 if(n==='camp'){setBigMap(true);return;}
 if(n==='repair'||n==='build'||n==='upgrade'||n==='guard'||n==='protectGuard'||n==='stronghold'){approachBastionShop();return;}
 if(n==='gear'||n==='reforge'){
  const id=g.hero.def.primary==='int'?'arcane':'forge',s=g.c.map.shops.find(x=>x.id===id);
  if(s){approachShop({id:s.id,x:s.x,y:s.y,r:s.radius});return;}
 }
 tip(contractName(c.id)+' · '+contractGuideDetail(n)+(partyContract(c.id)?' · '+contractPartyDetail(c):''),7);
};
function earnContract(g:Game){
 const result=g.expeditionContract();if(g.expedition?.friendChallenge!==undefined||!result||!result.completed)return {gain:0,regionalGain:0,saved:true};
 const next=awardContract(loadExpedition(),g.heroClassOf(net?me:0),result,!net&&g.playerCount===1?g.expedition?.route??'meadow':undefined);
 return next.gain||next.regionalGain?{gain:next.gain,regionalGain:next.regionalGain,saved:writeExpedition(next.profile)}:{gain:0,regionalGain:0,saved:true};
}
function renderContractResult(g:Game,receipt:{gain:number;regionalGain:number;saved:boolean}){
 const p=g.expeditionContract(),el=$('endContract');el.hidden=!p;if(!p)return;
 el.dataset.outcome=p.completed&&receipt.saved?'completed':'failed';
 const head=document.createElement('b'),detail=document.createElement('small');
 head.textContent=p.completed?receipt.saved?receipt.gain?F(`+${receipt.gain} печатей · `,`+${receipt.gain} seals · `)+contractName(p.id):receipt.regionalGain?F('Новый знак региона · ','New regional mark · ')+routeName(g.expedition?.route??'meadow'):F('Контракт выполнен · рекорд уже есть','Contract completed · best already recorded'):F('Контракт выполнен, не удалось сохранить','Completed, but could not save'):F('Контракт не выполнен','Contract not completed');
 detail.textContent=p.id==='fortifier'||p.id==='arsenal'||p.id==='recon'||p.id==='interceptor'||p.id==='siegeEconomy'||p.id==='repairBudget'||p.id==='garrison'||p.id==='stronghold'?contractRule(p.id)+' · '+contractLiveText({...p,failed:false}):partyContract(p.id)?contractRule(p.id)+' · '+contractLiveText({...p,failed:false})+' · '+contractPartyDetail(p):contractName(p.id)+' · '+contractRule(p.id)+' · '+F(`ОЗ ${Math.floor(p.bastionHealth*100)}%, смертей ${p.deaths}, лагерей ${p.camps}`,`HP ${Math.floor(p.bastionHealth*100)}%, deaths ${p.deaths}, camps ${p.camps}`);
 if(receipt.regionalGain&&receipt.saved)detail.textContent+=F(' · Знак региона: +',' · Regional mark: +')+receipt.regionalGain;
 el.replaceChildren(head,detail);
}
function renderContractFollowup(g:Game,saved:boolean){
 const p=g.expeditionContract(),e=g.expedition;
 if(!p||!e||net||g.playerCount!==1||e.friendChallenge!==undefined||partyContract(p.id))return;
 const hero=g.heroClassOf(0),profile=loadExpedition(),medal=heroBuild(profile,hero).regionalMedals?.[e.route??'meadow']?.[p.id]??heroBuild(profile,hero).medals?.[p.id]??0,next=contractFollowup(p,medal,saved);
 if(!next)return;
 const el=$('endContract'),note=document.createElement('small');note.className='contractFollowup';
 if(next==='all'){note.textContent=F('Высший ранг в этом регионе уже получен. Можно выбрать другой контракт или карту.','Highest rank in this region earned. Choose another contract or map.');el.append(note);return;}
 const difficulty=DIFFICULTY_IDS[next.tier-1],route=e.route??'meadow';
 note.textContent=next.retry?F('Повтори тот же контракт: постоянный прогресс героя сохранён.','Retry the same contract: permanent hero progress is retained.'):F('Следующий ранг в этом регионе: сложность выше. Подготовка перед боем.','Next regional rank: a higher difficulty. Prepare before starting.');
 const b=document.createElement('button');b.type='button';b.className='contractFollowupButton';b.dataset.contractContinue=difficulty;
 b.textContent=(next.retry?F('Повторить: ','Retry: '):F('Следующий ранг: ','Next rank: '))+t(content.difficulty[difficulty].name);
 b.onclick=()=>{
  if(game!==g||g.state==='playing'||net||$('end').hidden)return;
  const current=savedRun(true);if(current&&current.expedition?.id!==e.id){note.textContent=F('Есть другой незавершённый поход. Его сохранение не тронуто.','A different unfinished expedition exists. Its save was not changed.');return;}
  $('again').click();
  if(game||$('realmOv').hidden)return;
  realmHero.value=hero;realmDiff.value=difficulty;selectedContract=p.id;selectedRoute=route;
  renderRealm();$('realmContracts').scrollIntoView({block:'start'});$('realmSolo').focus({preventScroll:true});
 };
 el.append(note,b);
}
const realmHero=$('realmHero') as HTMLSelectElement, realmDiff=$('realmDifficulty') as HTMLSelectElement;
realmDiff.innerHTML=diffOptions;
let frontierPreference=false,fieldPreference=false,huntPreference=false;try{frontierPreference=store().getItem('lb_frontier_orders')==='1';fieldPreference=store().getItem('lb_field_works')==='1';huntPreference=!frontierPreference&&store().getItem('lb_boss_hunt')==='1';}catch{}
function showRealmTarget() {
  const saved=savedRun(true),id=DIFFICULTY_IDS.find(k=>k===(saved?.difficulty??realmDiff.value))??'normal';
  const xp=id==='hard'||id==='hell'?115:100;
  if(saved&&saved.expedition?.support!==1){$('realmDiffTarget').textContent=F(`До ${xp} опыта · исходные правила сохранения.`,`Up to ${xp} XP · original saved rules.`);return;}
  const route=saved?.expedition?.route??selectedRoute,regional=regionalHellCurve(route,id)&&saved?.expedition?.hellCurve===1;
  const hellV19=id==='hell'&&(saved?saved.expedition?.hellBalance===1:!frontierPreference&&!partyContract(selectedContract));
  const regionalV18=id!=='hell'&&(saved?saved.expedition?.regionalBalance===1:!frontierPreference&&!partyContract(selectedContract));
  const base=expeditionDifficulty[id],rawPeak=expeditionCurvePressure(base,id,10,route,true,!saved||saved.expedition?.roles===1,!saved||saved.expedition?.gear===1,(saved?saved.expedition?.heroBalance!==undefined:!frontierPreference&&!huntPreference&&!partyContract(selectedContract))?(saved?.expedition?.heroBalance===5||!saved&&id==='hard'?regionalV27Factor(route,id):saved&&saved.expedition?.heroBalance!==3&&saved.expedition?.heroBalance!==4?heroBalanceSoloFactor(route,id):regionalV25Factor(route,id)):hellV19?hellSoloFactor(route):regionalV18?regionalSoloFactor(route,id):undefined,regional||hellV19&&route==='swamp');
  const oldPeak=route==='crystal'&&(saved?saved.expedition?.heroBalance===4||saved.expedition?.heroBalance===5:!frontierPreference&&!huntPreference&&!partyContract(selectedContract))?crystalHeroPressure(rawPeak,saved?.hero??realmHero.value,10):rawPeak;
  const peak=(saved?saved.expedition?.leraKit===1:realmHero.value==='lera'&&!frontierPreference&&!huntPreference&&!partyContract(selectedContract))?leraSoloPressure(oldPeak,id,10):(saved?saved.hero==='saira'&&(saved.expedition?.heroBalance===4||saved.expedition?.heroBalance===5):realmHero.value==='saira'&&!frontierPreference&&!huntPreference&&!partyContract(selectedContract))?sairaSoloPressure(oldPeak,id,10):(saved?saved.expedition?.alchemistCurve===1:realmHero.value==='alchemist'&&id!=='hell'&&!frontierPreference&&!huntPreference&&!partyContract(selectedContract))?alchemistSoloPressure(oldPeak,id,10):oldPeak;
  const shown=route==='crystal'&&(saved?saved.expedition?.crystalWardens===1:!frontierPreference&&!huntPreference&&!partyContract(selectedContract))?crystalWardenPressure(peak,id,10,saved?.hero??realmHero.value):peak;
  $('realmDiffTarget').textContent=F(`До ${xp} опыта · волны 4–10 усиливаются · ОЗ врагов ×${shown.enemyHp.toFixed(2)} к финалу`,`Up to ${xp} XP · waves 4–10 grow stronger · enemy HP ×${shown.enemyHp.toFixed(2)} by the finale`)+(regional||regionalV18||hellV19?F(' · фиксированный баланс региона (соло)',' · fixed regional balance (solo)'):'')+'.';
}
realmDiff.addEventListener('change',showRealmTarget);showRealmTarget();
realmHero.innerHTML=Object.entries(content.heroes).map(([id,h])=>'<option value="'+id+'">'+escapeHtml(h.name)+'</option>').join('');
function renderFrontierPreference(){
 const saved=savedRun(true),input=$('realmOrders') as HTMLInputElement;
 $('realmOrdersPanel').hidden=partyContract(selectedContract);input.disabled=!!saved;input.checked=saved?saved.expedition?.frontierOrders===1:frontierPreference;
 T('realmOrdersTitle',F('Тактические волны (соло)','Tactical waves (solo)'));
 const route=saved?.expedition?.route??selectedRoute;
 T('realmOrdersInfo',F('Три особых отряда и заранее известная линия. Отдельный рейтинг.','Three special formations and a known attack lane. Separate ranking.')+(realmDiff.value==='hell'?F(' В этой вариации без региональной поправки Ада.',' This variant uses the original Hell curve.') :''));
 const hunt=$('realmHunt') as HTMLInputElement;hunt.checked=saved?saved.expedition?.bossHunt===1:huntPreference&&!input.checked;hunt.disabled=!!saved||input.checked;
 T('realmHuntTitle',F('Охота на титанов (соло)','Titan hunt (solo)'));T('realmHuntInfo',F('Пять новых боссов с разными механиками, отдельный рейтинг. Несовместимо с тактическими волнами.','Five new bosses with unique mechanics and separate ranking. Incompatible with tactical waves.'));
 const field=$('realmField') as HTMLInputElement;field.checked=saved?saved.expedition?.fieldWorks===1:fieldPreference;field.disabled=!!saved;
 $('realmFieldLabel').hidden=$('realmFieldInfo').hidden=!input.checked;
 T('realmFieldTitle',F('Полевые заслоны','Field barricades'));T('realmFieldInfo',F('За '+FIELD_WORK_COST+' з. выбери линию до волны (с 3-й). Первые '+FIELD_WORK_COUNT+' врагов замедлятся на '+Math.round(FIELD_WORK_SLOW*100)+'% на '+FIELD_WORK_SECONDS+' с. Отдельный рейтинг.','Spend '+FIELD_WORK_COST+' g to prepare a lane from wave 3. First '+FIELD_WORK_COUNT+' foes slowed by '+Math.round(FIELD_WORK_SLOW*100)+'% for '+FIELD_WORK_SECONDS+' s. Separate ranking.'));
 T('realmOrdersPlan',input.checked?[4,7,9].map(w=>{const o=frontierOrder(route,w)!;return F('Волна ','Wave ')+w+': '+frontierName(o.formation)+' ×'+o.count;}).join(' · '):'');
}
$('realmOrders').addEventListener('change',()=>{if(savedRun(true))return;frontierPreference=($('realmOrders') as HTMLInputElement).checked;if(frontierPreference)huntPreference=false;try{store().setItem('lb_boss_hunt',huntPreference?'1':'0');store().setItem('lb_frontier_orders',frontierPreference?'1':'0');}catch{}renderRealm();});
$('realmHunt').addEventListener('change',()=>{if(savedRun(true)||frontierPreference)return;huntPreference=($('realmHunt') as HTMLInputElement).checked;try{store().setItem('lb_boss_hunt',huntPreference?'1':'0');}catch{}renderRealm();});
$('realmField').addEventListener('change',()=>{if(savedRun(true))return;fieldPreference=($('realmField') as HTMLInputElement).checked;try{store().setItem('lb_field_works',fieldPreference?'1':'0');}catch{}renderFrontierPreference();});
function renderTitanHuntPlan(){
 const el=$('realmHuntPlan'),saved=savedRun(true),enabled=saved?saved.expedition?.bossHunt===1:huntPreference&&!frontierPreference&&!partyContract(selectedContract);
 el.hidden=!enabled;if(!enabled)return;
 const p=loadExpedition(),route=saved?(saved.expedition?.route??'meadow'):selectedRoute,trophies=heroBuild(p,saved?.hero??realmHero.value).trophies??{},tier=contractTier(saved?.difficulty??realmDiff.value)??1;
 const plan=titanHuntPlan(route),potential=huntPotential(route,trophies,tier),best=bestHuntRoute(route,trophies,tier,realmWorldProgress(p)),name=(id:HuntBossId)=>F(HUNT_BOSS_NAMES[id].ru,HUNT_BOSS_NAMES[id].en);
 const label=(id:HuntBossId)=>escapeHtml(name(id))+(potential.missing.includes(id)?' <b class="huntNew">◆</b>':'');
 el.innerHTML='<h3>'+F('План охоты','Hunt plan')+' · '+escapeHtml(routeName(route))+'</h3><small>'+F('Волны: ','Waves: ')+plan.encounters.map(e=>e.wave+' — '+label(e.id)).join(' · ')+'</small><p>'+F('Финал: ','Finale: ')+plan.final.map(label).join(' · ')+'</p><small>'+F('◆ Новый или улучшенный трофей. При победе над всеми отмеченными: ','◆ New or upgraded trophy. Defeat all marked Titans for: ')+'+'+potential.gain+F(' ОМ',' MP')+'</small><p>'+F('До финала: ','Before finale: ')+'+'+potential.earlyGain+F(' ОМ',' MP')+'</p>';
 if(!saved&&best&&best.earlyGain>potential.earlyGain){const b=document.createElement('button');b.type='button';b.id='realmBestHuntRoute';b.textContent=F('Больше трофеев до финала: ','More trophies before finale: ')+routeName(best.id)+' (+'+best.earlyGain+F(' ОМ)',' MP)');b.onclick=()=>{if(savedRun(true))return;selectedRoute=best.id;renderRealmWorld();};el.append(b);}
}
function renderRealmWorld(){
 const p=loadExpedition(),world=realmWorldProgress(p),h=heroBuild(p,realmHero.value),saved=savedRun(true);
 if(!routeUnlocked(selectedRoute,world))selectedRoute='meadow';
 const current=saved?(saved.expedition?.route??'meadow'):selectedRoute,open=EXPEDITION_ROUTES.filter(r=>routeUnlocked(r.id,world)).length;
 showRealmTarget();renderFrontierPreference();renderTitanHuntPlan();
 T('realmWorldTitle',F(`Карта мира · ${open}/${EXPEDITION_ROUTES.length} · `,`World map · ${open}/${EXPEDITION_ROUTES.length} · `)+routeName(current));
 const cleared=EXPEDITION_ROUTES.filter(r=>h.routes?.[r.id]).length;
 T('realmRouteProgress',F(`Лучший герой: ${world.seals} печатей · ${world.xp} опыта. Этим героем пройдено ${cleared}/${EXPEDITION_ROUTES.length}. Регионы открываются для всех.`,`Best hero: ${world.seals} seals · ${world.xp} XP. This hero cleared ${cleared}/${EXPEDITION_ROUTES.length}. Unlocks apply to all heroes.`));
 $('realmRouteChoices').innerHTML=EXPEDITION_ROUTES.map(r=>{
  const unlocked=routeUnlocked(r.id,world),best=h.routes?.[r.id]??0;
  const note=unlocked?(best?F('Пройдено: ','Cleared: ')+t(content.difficulty[DIFFICULTY_IDS[best-1]].name):F('Ещё не пройдено','Not cleared yet')):(best?F('Пройдено с друзьями · ','Cleared with friends · '):'')+((r.id==='sunken'||r.id==='crystal')?F('Пройти пять земель одним героем: '+world.cleared+'/5','Clear five regions with one hero: '+world.cleared+'/5'):F(`${r.seals} печатей или ${r.xp} XP`,`${r.seals} seals or ${r.xp} XP`));
  return `<button type="button" data-route="${r.id}" data-theme="${r.id}" aria-pressed="${r.id===current}" ${!unlocked||saved?'disabled':''}><b>${escapeHtml(routeName(r.id))}</b><small>${escapeHtml(note)}</small><small>${escapeHtml(F('Знаки ','Marks ')+regionalContractCount(h,r.id)+'/'+regionalContractTotal(r.id))}</small></button>`;
 }).join('');
 $('realmRoutePreview').innerHTML=expeditionMapArt(current,displayLocale()!=='ru-RU');
 T('realmRouteHazard',routeHazard(current));
 $('realmRouteLegend').innerHTML=[
  ['#b69cda',F('Враги','Enemy gates')],['#f1ce75',F('Бастион','Bastion')],['#69bffd',F('Фонтан','Fountain')],['#ffda54',F('Ферма','Farm')],['#ffb04a',F('Лагерь','Camp')],['#8ddd98',F('Магазины','Shops')]
 ].filter(([color])=>current!=='sunken'||color!=='#ffda54').concat(current==='sunken'?[['#25475f',F('Вода','Water')],['#b4a48b',F('Мосты','Bridges')]]:current==='crystal'?[['#79cce5',F('Хрустальные скалы','Crystal rocks')]]:[]).map(([color,label])=>`<span><i style="background:${color}"></i>${label}</span>`).join('');
 T('realmRouteInfo',F('Регионы меняют дороги, врагов и условия боя. Экономика и постоянные характеристики сохраняются. Ведущий может взять друзей в открытый регион.','Regions change routes, bosses and conditions. Economy and permanent attributes stay the same. A host can take friends to an unlocked region.'));
}
$('realmRouteChoices').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-route]');if(!b||b.disabled)return;
 selectedRoute=EXPEDITION_ROUTES.find(r=>r.id===b.dataset.route)?.id??'meadow';renderRealmWorld();renderRealmContracts();
});
function renderRealmContracts(){
 const h=heroBuild(loadExpedition(),realmHero.value),medals=h.medals??{},seals=contractSeals(medals);
 const saved=savedRun(true),tier=contractTier(realmDiff.value)??1;
 const route=saved?.expedition?.route??selectedRoute;
 if(selectedContract&&(!contractUnlocked(selectedContract,medals)||!saved&&!partyContract(selectedContract)&&!regionalContractEligible(route,selectedContract)))selectedContract=undefined;
 T('realmContractTitle',F('Путь героя · контракты','Hero journey · contracts'));
 const rank=seals>=10?F('Чемпион','Champion'):seals>=6?F('Ветеран','Veteran'):seals>=3?F('Страж','Warden'):F('Новобранец','Recruit');
 T('realmMedals',rank+' · '+F(`Печати ${seals}/${CONTRACT_IDS.length*4}`,`Seals ${seals}/${CONTRACT_IDS.length*4}`)+' · '+F('Знаки земель ','Regional marks ')+regionalContractCount(h)+'/'+regionalContractTotal());
 const current=saved?saved.expedition?.contract:selectedContract;
 const choices=$('realmContractChoices');
 choices.innerHTML=[undefined,...CONTRACT_IDS].map(id=>{
  const noCamp=!!id&&!partyContract(id)&&!regionalContractEligible(route,id),locked=!!id&&!contractUnlocked(id,medals),best=id?medals[id]??0:0,regional=id?h.regionalMedals?.[route]?.[id]??0:0;
  const name=id?contractName(id)+(partyContract(id)?' 👥':''):F('Обычный поход','Regular expedition');
  const rule=id?contractRule(id):F('Без дополнительного условия','No extra objective');
  const medal=id?noCamp?(id==='siegeEconomy'?F('В этой крепости ферма уже закрыта.','This keep already has no farm.'):F('В этой крепости нет лагеря.','This keep has no neutral camp.')):locked?F('Откроется за три контракта','Unlock: complete all three'):F(`Рекорд ${best}/4 · +${Math.max(0,tier-best)} печатей`,`Best ${best}/4 · +${Math.max(0,tier-best)} seals`):'';
  return `<button type="button" data-contract="${id??''}" aria-pressed="${id===current}" ${locked||saved||noCamp?'disabled':''}><b>${escapeHtml(name)}</b><small>${escapeHtml(rule)}</small>${medal?'<small>'+escapeHtml(medal)+'</small>':''}${id&&!noCamp&&!partyContract(id)?'<small>'+escapeHtml(F('Знак '+routeName(route)+' ','Mark '+routeName(route)+' ')+regional+'/4')+'</small>':''}</button>`;
 }).join('');
 T('realmContractInfo',saved?F('Контракт текущего похода нельзя поменять.','The active expedition contract cannot be changed.'):F('Печати сохраняются у героя и открывают испытание чемпиона; обычный опыт походов и очки характеристик тоже начисляются. В группе «Мастер арсенала» — личное испытание, остальные — общие.','Seals stay with your hero and unlock Champion Trial; regular expedition XP and attribute points still apply. Arsenal Master is personal; other group objectives are shared.'));
 if(!saved)$('realmContractInfo').textContent+=F(' Знаки земель отмечают новые соло-победы с контрактами на каждой карте. Они не дают дополнительные печати или боевые статы.',' Regional marks record new solo contract victories on each map. They do not grant extra seals or combat stats.');
 if(current==='fortifier')$('realmContractInfo').textContent+=F(' Сохрани золото на две разные башни и одно улучшение; разрушение башни не отменяет её постройку.',' Save gold for two different towers and one upgrade; a destroyed tower still counts as built.');
 if(current==='stronghold')$('realmContractInfo').textContent+=F(' Улучшения действуют на всю крепость; выбирай четвёртое по тактике. Ремонт не считается улучшением.',' Upgrades affect the whole fortress; choose the fourth according to your tactics. Repairs do not count.');
 if(current==='garrison')$('realmContractInfo').textContent+=F(' Нанимай големов заранее, замена погибшего защитника разрешена. Зачтённые волны сохраняются при гибели голема.',' Hire guards early; fallen guards may be replaced. Credited waves stay recorded if a guard dies.');
 if(current==='repairBudget')$('realmContractInfo').textContent+=F(' Третий платный ремонт отменяет только контракт, а не сам поход. Следи за авторемонтом; лечащие умения и улучшение прочности разрешены.',' A third paid repair fails only the contract, not the expedition. Monitor auto-repair; healing skills and maximum HP upgrades remain allowed.');
 if(current==='arsenal')$('realmContractInfo').textContent+=F(' Снабженец заполнит комплект и затем перекуёт предметы; расходники и рюкзак не считаются.',' Quartermaster fills the loadout then reforges gear; consumables and backpack do not count.');
 const groupOnly=partyContract(selectedContract);
 ($('realmSolo') as HTMLButtonElement).disabled=groupOnly;
 $('realmSolo').textContent=groupOnly?F('Нужны 2–4 игрока','Requires 2–4 players'):selectedContract?F('Начать контракт','Start contract'):F('В поход одному','Solo expedition');renderSoloPrep();renderFrontierPreference();renderTitanHuntPlan();
}
$('realmContractChoices').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-contract]');if(!b||b.disabled)return;
 selectedContract=CONTRACT_IDS.find(id=>id===b.dataset.contract);renderRealmContracts();renderTitanTrophies(realmHero.value);
});
realmDiff.addEventListener('change',()=>{renderRealmContracts();renderGrandJourney();renderGuildPatrol();});
let realmRosterFilter:RosterFilter='all';
function renderRealmRoster(){
 const panel=$('realmRoster') as HTMLDetailsElement,profile=loadExpedition();
 const all=realmRoster(profile),hero=content.heroes[realmHero.value];if(!hero)return;
 T('realmRosterTitle',F('Галерея героев','Hero gallery')+' · '+all.length+' · '+t(hero.name));
 if(!panel.open)return;
 const filters:Record<RosterFilter,string>={all:F('Все','All'),str:F('Сила','Strength'),agi:F('Ловкость','Agility'),int:F('Интеллект','Intellect'),experienced:F('С опытом','Experienced'),new:F('Новые','Unplayed')};
 const sort=($('realmRosterSort') as HTMLInputElement).checked?'progress':'roster',rows=realmRoster(profile,realmRosterFilter,sort);
 T('realmRosterSortLabel',F('Сначала прокачанные','Most experienced first'));
 T('realmRosterCount',F('Героев: ','Heroes: ')+rows.length+'/'+all.length);
 $('realmRosterFilters').innerHTML=ROSTER_FILTERS.map(f=>'<button type="button" data-roster-filter="'+f+'" aria-pressed="'+(realmRosterFilter===f)+'">'+escapeHtml(filters[f])+'</button>').join('');
 $('realmRosterCards').innerHTML=rows.map(r=>'<button type="button" data-realm-roster="'+r.id+'" aria-pressed="'+(realmHero.value===r.id)+'">'+(previews[r.id]?'<img loading="lazy" src="'+previews[r.id]+'" alt="">':'')+'<b>'+escapeHtml(t(r.name))+'</b><small>'+escapeHtml(filters[r.primary]+' · '+t(ROLE[r.id]?.[0]??''))+'</small><small>'+F('Ранг ','Rank ')+r.rank+'/12 · '+r.xp+' XP</small><progress value="'+r.xp+'" max="980"></progress><small>'+F('Регионы: ','Regions: ')+r.regions+'/'+EXPEDITION_ROUTES.length+'</small>'+(r.unspent?'<small class="rosterPoints">'+F('Свободные очки: ','Unspent points: ')+r.unspent+'</small>':'')+'</button>').join('')||'<small>'+F('В этой группе пока нет героев.','No heroes in this group yet.')+'</small>';
}
$('realmRoster').addEventListener('toggle',renderRealmRoster);
$('realmRosterSort').addEventListener('change',renderRealmRoster);
$('realmRosterFilters').addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLButtonElement>('[data-roster-filter]'),f=b?.dataset.rosterFilter as RosterFilter;if(!ROSTER_FILTERS.includes(f))return;realmRosterFilter=f;renderRealmRoster();$('realmRosterFilters').querySelector<HTMLButtonElement>('[data-roster-filter="'+f+'"]')?.focus({preventScroll:true});});
$('realmRosterCards').addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLButtonElement>('[data-realm-roster]'),id=b?.dataset.realmRoster;if(!id||!Object.hasOwn(content.heroes,id))return;realmHero.value=id;($('realmRoster') as HTMLDetailsElement).open=false;renderRealm();realmHero.focus({preventScroll:true});});
let realmSkillBookMax=false;
let realmSkillBookHero:import('@lb/content').HeroDef|undefined;
function renderRealmSkillBook(){
 const panel=$('realmSkillBook') as HTMLDetailsElement,hero=realmSkillBookHero;if(!hero)return;
 T('realmSkillBookTitle',F('Книга умений','Skill book')+' · '+t(hero.name));
 if(!panel.open)return;
 $('realmSkillBookRanks').innerHTML='<button type="button" data-book-level="1" aria-pressed="'+!realmSkillBookMax+'">'+F('Уровень 1','Rank 1')+'</button><button type="button" data-book-level="max" aria-pressed="'+realmSkillBookMax+'">'+F('Максимум','Max rank')+'</button>';
 T('realmSkillBookHint',F('Базовые параметры текущего режима. Экипировка, характеристики и таланты усиливают эффекты.','Base values in the current mode. Gear, attributes and talents amplify effects.'));
 $('realmSkillBookCards').innerHTML=hero.abilities.map(a=>{const rank=realmSkillBookMax?a.maxLevel:1;return '<article data-book-skill="'+a.key+'"><div class="bookIcon">'+(ABILITY_ART[a.id]?'<img src="'+ABILITY_ART[a.id]+'" alt="">':'<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICON[ABIL_ICON[a.id]]??ICON.burst)+'</svg>')+a.key+'</div><div><b>'+escapeHtml(t(names[a.id]??a.id))+'</b><small>'+F('Уровень ','Rank ')+rank+'/'+a.maxLevel+' · '+(a.kind==='passive'?F('Пассивное','Passive'):a.kind==='ultimate'?F('Ультимейт','Ultimate'):F('Активное','Active'))+'</small><small>'+escapeHtml(localizedAbility(a,rank))+'</small></div></article>';}).join('');
}
$('realmSkillBook').addEventListener('toggle',renderRealmSkillBook);
$('realmSkillBookRanks').addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLButtonElement>('[data-book-level]');if(!b)return;realmSkillBookMax=b.dataset.bookLevel==='max';renderRealmSkillBook();$('realmSkillBookRanks').querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({preventScroll:true});});
function renderRealm(){
  const p=loadExpedition(), h=heroBuild(p,realmHero.value), n=points(h.xp), free=freePoints(h), next=ASCENT[n];
  renderRealmRoster();
  const allyPick=$('realmCompanionHero') as HTMLSelectElement,previousAlly=companionAllyPreferences.get(realmHero.value);
  T('realmCompanionTitle',F('Тренировка со спутником','Train with a companion'));
  T('realmCompanionHint',F('Два героя, 10 волн. Спутник сражается, лечит, покупает предметы и помогает подняться. Четыре приказа: оборона, следование, атака и прикрытие. Отдельный тренировочный бой, без опыта и рейтинга.','Two heroes, 10 waves. The ally fights, heals, buys gear and helps revive you. Four orders: defend, follow, attack and protect. Separate training, no progression or ranking rewards.'));
  T('realmCompanionStart',F('Играть со спутником','Play with a companion'));
  T('realmCompanionRecommended',F('Рекомендуемый союзник: ','Recommended ally: ')+t(content.heroes[recommendedCompanion(realmHero.value)].name));
  allyPick.replaceChildren(...Object.entries(content.heroes).filter(([id])=>id!==realmHero.value).map(([id,h])=>new Option(t(h.name),id)));
  allyPick.value=previousAlly&&previousAlly!==realmHero.value&&Object.hasOwn(content.heroes,previousAlly)?previousAlly:recommendedCompanion(realmHero.value);
  renderCompanionRecords();
  const save=savedRun(true);realmDiff.disabled=!!save;if(save&&DIFFICULTY_IDS.some(id=>id===save.difficulty))realmDiff.value=save.difficulty;
  $('realmResume').hidden=!save?.compatible;$('realmDrop').hidden=!save;$('realmSolo').hidden=!!save;
  if(save?.compatible)$('realmResume').textContent='Продолжить: '+(content.heroes[save.hero]?.name??'герой')+' · волна '+save.wave;
  const floor=n?ASCENT[n-1]:0;
  const labels={str:'Сила',agi:'Ловкость',int:'Интеллект'};
  const continuing=save?.compatible&&save.hero===realmHero.value;
  const hero=(continuing?(save.legacyBalance||save.expeditionHeroTuning===false?content.heroes:save.expedition?.archerKit===1?(save.difficulty==='hell'?expeditionHeroesArcherHell:expeditionHeroesArcherHard):save.expedition?.assassinKit===1?expeditionHeroesAssassin:save.expedition?.frostKit===1?expeditionHeroesFrost:save.expedition?.leraKit===1?expeditionHeroesLera:(save.expedition?.heroBalance===4||save.expedition?.heroBalance===5)?expeditionHeroesV8:(save.expedition?.heroBalance===2||save.expedition?.heroBalance===3)?expeditionHeroesV7:save.expedition?.heroBalance===1?expeditionHeroesV6:save.expedition?.soloBalance===2?expeditionHeroesV5:save.expedition?.soloBalance===1?expeditionHeroesV4:save.expedition?.roles===1?expeditionHeroesV3:save.expedition?.balance===2?expeditionHeroesV2:expeditionHeroes):(frontierPreference||huntPreference||partyContract(selectedContract)?expeditionHeroesV5:realmHero.value==='archer'&&['hard','hell'].includes(realmDiff.value)?(realmDiff.value==='hell'?expeditionHeroesArcherHell:expeditionHeroesArcherHard):realmHero.value==='assassin'?expeditionHeroesAssassin:realmHero.value==='frostwitch'?expeditionHeroesFrost:realmHero.value==='lera'?expeditionHeroesLera:expeditionHeroesV8))[realmHero.value];
  realmSkillBookHero=hero;renderRealmSkillBook();
  const roleNotes:Record<string,string>={
    saira:F('Держись рядом с врагами для лунных дуг и танца. Парирование даёт щит и лечение, лунный шаг позволяет отступить.','Stay close for Moon Arc and Moon Dance. Parry grants a shield and healing; Moonstep lets you retreat.'),
    warrior:F('Соло: контратака восстанавливает здоровье и усиливает защиту рядом с Бастионом; рывок даёт щит.','Solo: Counterattack adds sustain and protection near the Bastion; Charge grants a shield.'),
    assassin:F('Соло: усиленный удар и уход в тень восстанавливают здоровье; клоны живут дольше.','Solo: empowered strike and escape restore health; clones last longer.'),
    berserk:F('Кровавая ярость и бешенство действуют одновременно, каждое со своим таймером.','Bloodlust and Frenzy can coexist with independent timers.'),
    huntress:F('Сеть наносит урон, метка выбирает указанного врага.','Net deals damage; Mark prefers your selected enemy.'),
    vera:F('Проникающий рывок шире, щит восстанавливает здоровье.','Piercing dash is wider; guard restores HP.'),
    mirra:F('Грозовое поле защищает щитом, цепь выбирает указанного врага.','Storm field grants a shield; chain prefers the selected enemy.'),
    ravna:F('Щит лечит, широкая атака и замедление удерживают проходы.','Shield heals; wider attack and slow hold chokepoints.'),
    chronist:F('Ускорение восстанавливает здоровье, откат чаще готов.','Haste restores HP; Rewind is available more often.'),
    engineer:F('Турели и голем действуют меньше времени; ремонт остаётся ключевым навыком.','Turrets and golem have shorter lifetimes; repair remains a key skill.'),
    lera:F('Драконы остаются основной силой, но для победы нужно атаковать самой.','Dragons remain central but Lera must also attack.'),
    lancer:F('Вихрь Копейщика даёт защитный щит.','Lancer’s whirlwind grants a shield.'),
  };
  const v14Notes:Record<string,string>={
    sokol:F('Залп выпускает 2–3 пробивающие стрелы; кувырок лучше лечит.','Volley fires 2–3 piercing arrows; Roll heals more.'),
    mirra:F('Больше цепного урона, шире поле, прочнее щит.','Stronger chain damage, wider field, tougher shield.'),
    lera:F('Драконы призываются на меньшее время: выбирай момент атаки.','Dragons last less time: time your attacks.'),
    frostwitch:F('Лёд сдерживает врагов, но щит и урон ослаблены.','Ice controls enemies, with less damage and shielding.'),
    shaman:F('Тотем лечит и наносит урон врагам в зоне.','Totem heals and damages enemies in its area.'),
    huntress:F('Сеть шире и сильнее, звери наносят больше урона.','Wider, stronger net; beasts deal more damage.'),
  };
  const roleNote=realmHero.value==='archer'&&(continuing?save.expedition?.archerKit===1:!frontierPreference&&!huntPreference&&!partyContract(selectedContract)&&['hard','hell'].includes(realmDiff.value))?F('Отскок даёт короткий защитный щит; стрелы веера немного легче попадают.','Leap grants a brief shield; arrow fan projectiles hit slightly more easily.'):realmHero.value==='frostwitch'&&(continuing?save.expedition?.frostKit===1:!frontierPreference&&!huntPreference&&!partyContract(selectedContract))?F('Ледяные осколки и кольцо сильнее, ледяной щит держится дольше.','Ice shards and ring are stronger, ice armor lasts longer.'):((!continuing||save.expedition?.soloBalance===2)?v14Notes[realmHero.value]:undefined)??roleNotes[realmHero.value]??(realmHero.value==='sokol' ?F('Новый поход: кувырок лечит и защищает. На высоких сложностях попробуй стиль «Защитник».','New expedition: roll heals and shields. Try Guardian on higher difficulties.'):realmHero.value==='niva'?F('Новый поход: усилена лечебная роща. На высоких сложностях попробуй стиль «Защитник».','New expedition: stronger healing grove. Try Guardian on higher difficulties.'):'');
  const aimNote=(!continuing||save.expedition?.aim===1)?F('Нажатие навыка учитывает выбранную цель; перетаскивание сохраняет ручное прицеливание.','Tap skills prefer your selected target; dragging keeps manual aim.'):'';
  const balanceNote=continuing&&!save.expedition?.soloBalance?F('Сохранён исходный баланс этого похода.','This run keeps its original balance.'):roleNote;
  const portrait=previews[realmHero.value];
  const perks={str:'здоровье',agi:'броня и скорость атак',int:'мана и сила умений'};
  const allocation=planPermanentStats(p,realmHero.value,h.style??'balanced'),allocationText=STAT_KEYS.filter(k=>allocation.delta[k]>0).map(k=>F(labels[k],k==='str'?'Strength':k==='agi'?'Agility':'Intellect')+' +'+allocation.delta[k]).join(' · ');
  $('realmStats').innerHTML=`<div class="realmHeroProfile">${portrait?'<img src="'+portrait+'" alt="">':''}<div><b>${escapeHtml(hero.name)}</b><small>${ROLE[realmHero.value]?.[0]??''}</small><small>Основная характеристика: ${labels[hero.primary]}</small></div></div>${balanceNote?'<small class="realmNext">'+escapeHtml(balanceNote)+'</small>':''}${aimNote?'<small>'+escapeHtml(aimNote)+'</small>':''}<b>Уровень походов ${n+1} · свободно очков: ${free}</b><progress aria-label="До следующего уровня" max="${next?next-floor:1}" value="${next?h.xp-floor:1}"></progress><small>${next?'Опыт '+h.xp+' / '+next:'Высший уровень · '+h.xp+' опыта'} · не более ${EXPEDITION_STAT_CAP} на характеристику</small>
  ${next?`<small class="realmNext">До нового очка: ${next-h.xp} опыта</small>`:''}
  <div class="realmGrid">${STAT_KEYS.map(k=>`<button type="button" data-realm-stat="${k}" ${k===hero.primary?'data-primary="true"':''} ${free<1||h.bonus[k]>=EXPEDITION_STAT_CAP?'disabled':''}>${labels[k]} +${h.bonus[k]}<small>${perks[k]}</small>${k===hero.primary?'<small class="realmPrimary">+ урон атаки</small>':''}</button>`).join('')}</div>
  <button type="button" data-realm-stat="auto" ${free<1||save?'disabled':''}>${F('Распределить свободные очки','Allocate unspent points')}</button><small id="realmAllocationPreview">${save?F('Текущий поход сохраняет прежние характеристики.','The active run keeps its old attributes.'):allocationText?F('По выбранной сборке: ','For selected build: ')+allocationText:F('Нет свободных очков.','No unspent points.')}</small>
  <button type="button" data-realm-stat="reset" ${STAT_KEYS.every(k=>!h.bonus[k])?'disabled':''}>Перераспределить очки</button>
  <small>+20 опыта за 5-ю волну, +25 за 10-ю, +55 за победу (на сложном и в Аду +70). Одна награда за этап в каждом походе.</small>`;
  const style=h.style??'balanced',paths=!continuing||save.expedition?.gear===1?expeditionGearPaths(content.items,realmHero.value,style):[];
  const gear=paths.length?paths.map(p=>p[0]):chapterEquipment(content.items,realmHero.value,1,style);
  const permanent=continuing?(save.expedition?.bonus[0]??h.bonus):h.bonus;
  const estimate=heroStats({...newHero(hero,content,false),items:gear.map(i=>i.id),bookStats:permanent},content);
  const previewStats=hero.primary==='int'?[[F('Сила умений','Spell power'),Math.round(estimate.spellPower*100)+'%'],[F('Откат','Cooldown reduction'),Math.round(estimate.cdr*100)+'%']]:[[F('Урон атаки/с','Attack damage/s'),Math.round(estimate.damage*(1+estimate.attackSpeed)/estimate.interval).toString()]];
  previewStats.push([F('ОЗ','HP'),Math.round(estimate.hp).toString()],[F('Броня','Armor'),Math.round(estimate.armor).toString()]);
  const metrics='<small>'+F('С учётом постоянных характеристик. ','Includes permanent attributes. ')+(paths.length?F('Базовый комплект, уровень 1:','Starter set, level 1:'):F('Полный комплект, уровень 1:','Full set, level 1:'))+' '+previewStats.map(([label,value])=>label+' '+value).join(' · ')+'</small>';
  $('realmLoadouts').innerHTML=`<b>${F('Сборка героя','Hero loadout')}</b><div role="group">${EQUIPMENT_STYLES.map(s=>`<button type="button" data-profile-style="${s}" aria-pressed="${style===s}">${equipmentStyleName(s)}</button>`).join('')}</div><small>${equipmentStyleDetail(style,hero.primary)}</small>${metrics}<details><summary>${(paths.length?F('Стартовые предметы','Starter gear'):F('Предметы первого региона','First region gear'))} · ${gear.length}/9${paths.length?' · '+gear.reduce((n,i)=>n+(i.price??0),0)+' '+F('з.','g'):''}</summary><div class="profileGear">${gear.map(i=>`<span title="${escapeHtml(t(i.name))}">${itemIcon(i.id,i.tier)}<small>${escapeHtml(t(i.name))}</small></span>`).join('')}</div>${paths.length?'<small>'+F('Каждый предмет превращается в следующий ранг без потери остальных слотов.','Each item upgrades to the next tier without consuming the other slots.')+'</small>':''}</details><small>${F('Выбор меняет план покупок, а не характеристики сам по себе. Можно сменить в магазине.','This changes purchase goals, not stats by itself. Change it at the shop.')}</small>`;
  const savedSlots=h.loadouts??{},blocked=!!savedRun(true);
  $('realmSavedLoadouts').innerHTML='<summary>'+F('Мои сборки · ','My builds · ')+Object.keys(savedSlots).length+'/3</summary><small>'+F('Сохраняются только распределённые очки и стиль покупок. Вещи и золото не добавляются.','Only allocated points and purchase style are saved. No items or gold are added.')+'</small>'+LOADOUT_SLOTS.map(slot=>{
    const x=savedSlots[slot],same=!!x&&x.style===style&&STAT_KEYS.every(k=>x.bonus[k]===h.bonus[k]);
    return '<article data-loadout-slot="'+slot+'"><b>'+F('Сборка ','Build ')+(slot+1)+(same?' · '+F('выбрана','selected'):'')+'</b><small>'+escapeHtml(x?equipmentStyleName(x.style)+' · '+STAT_KEYS.map(k=>F(labels[k],k==='str'?'STR':k==='agi'?'AGI':'INT')+' +'+x.bonus[k]).join(' · '):F('Пустой слот','Empty slot'))+'</small><div><button type="button" data-loadout-save="'+slot+'" '+(blocked?'disabled':'')+'>'+F(x?'Перезаписать':'Сохранить',x?'Overwrite':'Save')+'</button><button type="button" data-loadout-apply="'+slot+'" '+(blocked||!x||same?'disabled':'')+'>'+F('Выбрать','Apply')+'</button></div></article>';
  }).join('')+(blocked?'<small>'+F('Заверши или продолжи сохранённый поход перед изменением сборки.','Finish or resume the saved expedition before changing builds.')+'</small>':'');
  renderBuildShare();renderEnemyCodex(p);renderHeroFeatPreview(realmHero.value);renderRealmContracts();renderTitanTrophies(realmHero.value,p);renderRealmWorld();renderGrandJourney();renderGuildPatrol();
}
// A local, linked campaign of actual expedition victories. Normal runs never
// advance a journey unless their exact saved run id was bound to its next stage.
let grandChoice:ExpeditionRouteId='meadow',grandReturnGame:Game|null=null;
let sessionPrep:ExpeditionPrep|null=null;
function loadPrep(grand=false){return sessionPrep??readPrep(store().getItem(PREP_KEY))??(grand?recommendedPrep():manualPrep());}
function writePrep(p:ExpeditionPrep){sessionPrep=p;try{const raw=JSON.stringify({version:1,...p});store().setItem(PREP_KEY,raw);return canPersistRun()&&store().getItem(PREP_KEY)===raw;}catch{return false;}}
function prepMarkup(grand:boolean,contract:ContractId|undefined,saved:boolean){
 const p=loadPrep(grand),hero=realmHero.value,style=prepStyle(hero,heroBuild(loadExpedition(),hero).style),manual=!p.gear&&!p.repair&&!p.builder,recommended=p.repair&&p.gear&&!p.builder&&p.reserve===1;
 const chk=(name:string,label:string,on:boolean)=>'<label><input type="checkbox" data-prep="'+name+'" '+(on?'checked ':'')+(saved?'disabled':'')+'> '+escapeHtml(label)+'</label>';
 return '<div class="expPrep" data-prep-mode="'+(grand?'grand':'solo')+'"><b>'+F('Подготовка соло-похода','Solo expedition preparation')+'</b><div class="prepPresets"><button type="button" data-prep-preset="manual" aria-pressed="'+manual+'" '+(saved?'disabled':'')+'>'+F('Вручную','Manual')+'</button><button type="button" data-prep-preset="recommended" aria-pressed="'+recommended+'" '+(saved?'disabled':'')+'>'+F('Снабжение','Recommended')+'</button></div>'+chk('repair',F('Авторемонт Бастиона','Automatic Bastion repairs'),p.repair)+chk('gear',F('Снабженец: ','Quartermaster: ')+equipmentStyleName(style),p.gear)+(contract==='fortifier'?chk('builder',F('Автостроитель контракта','Contract auto-builder'),p.builder):'')+'<label>'+F('Резерв золота на ремонт','Gold reserve for repairs')+' <select data-prep="reserve" '+(saved||!p.gear?'disabled':'')+'>'+[0,1,2].map(n=>'<option value="'+n+'" '+(p.reserve===n?'selected':'')+'>'+n+' '+F('рем.','repairs')+'</option>').join('')+'</select></label><small>'+F('Покупки оплачиваются обычным золотом. Настройки запоминаются для новых соло-походов, в текущем бою меняются у магазинов.','Purchases spend ordinary gold. Preferences apply to new solo expeditions, change them in battle at the shops.')+(p.repair&&p.gear&&!p.reserve?' '+F('Без резерва покупки могут оставить мало золота для ремонта.','Without a reserve, purchases may leave too little gold for repairs.'):'')+(saved?' '+F('Текущий бой не меняется.','Active run is unchanged.'):'')+'</small>'+(!saved&&!grand&&!frontierPreference&&!huntPreference?'<small>'+F('На весь обычный поход доступны два зелья маны по 50 золота. Прибереги их для тяжёлых боёв.','Two mana potions for 50 gold each per regular expedition. Save them for tough fights.')+'</small>':'')+'<label><input type="checkbox" data-prep-boon="1" '+(autoBoonPreference?'checked':'')+'> '+escapeHtml(F('Автовыбор даров после босса (только соло)','Auto-select boons after bosses (solo only)'))+'</label><label><input type="checkbox" data-prep-scroll="1" '+(autoScrollPreference?'checked':'')+'> '+escapeHtml(F('Автозапас одного свитка ТП у базы (после резерва ремонта)','Auto-stock one return scroll at base (after repair reserve)'))+'</label>'+(!grand&&!frontierPreference&&!huntPreference?'<label><input type="checkbox" data-prep-mana="1" '+(autoManaPreference?'checked':'')+'> '+escapeHtml(F('Автозелья: покупки с 4-й волны, применение с 6-й; одно в резерве до финала.','Auto potions: buy from wave 4, use from wave 6; keep one for the finale.'))+'</label>':'')+'<label><input type="checkbox" data-prep-train="1" '+(autoTrainPreference?'checked':'')+'> '+escapeHtml(F('Автоумения и таланты; лишние очки в основной стат (соло)','Auto skills and talents; surplus points into primary stat (solo)'))+'</label><label><input type="checkbox" data-prep-defense="1" '+(autoDefensePreference?'checked':'')+'> '+escapeHtml(F('Автозащита: близкий враг и низкие ОЗ. Расходует ману и перезарядку; не двигает героя.','Auto defense: nearby enemy and low HP. Uses real mana and cooldown; never moves the hero.'))+'</label></div>';
}
function renderSoloPrep(){const el=$('realmPrep'),saved=!!savedRun(true);el.hidden=partyContract(selectedContract);el.innerHTML=prepMarkup(false,selectedContract,saved);}
function updatePrep(e:Event){const input=e.target as HTMLInputElement,box=input.closest<HTMLElement>('.expPrep');if(!box)return;if(e.type==='change'&&input.dataset.prepDefense==='1'){writeAutoDefense(input.checked);renderSoloPrep();renderGrandJourney();return;}if(e.type==='change'&&input.dataset.prepMana==='1'){writeAutoMana(input.checked);renderSoloPrep();return;}if(e.type==='change'&&input.dataset.prepScroll==='1'){writeAutoScroll(input.checked);renderSoloPrep();renderGrandJourney();return;}if(e.type==='change'&&input.dataset.prepTrain==='1'){writeAutoTrain(input.checked);renderSoloPrep();renderGrandJourney();return;}if(e.type==='change'&&input.dataset.prepBoon==='1'){writeAutoBoon(input.checked);renderSoloPrep();renderGrandJourney();return;}if(savedRun(true))return;const grand=box.dataset.prepMode==='grand',p=loadPrep(grand),action=input.closest<HTMLButtonElement>('[data-prep-preset]')?.dataset.prepPreset;
 let next:ExpeditionPrep;if(action==='manual')next=manualPrep();else if(action==='recommended')next=recommendedPrep();else if(e.type==='change'&&input.dataset.prep==='reserve'){const reserve=Number(input.value);if(reserve!==0&&reserve!==1&&reserve!==2)return;next={...p,reserve};}else if(e.type==='change'&&(input.dataset.prep==='repair'||input.dataset.prep==='gear'||input.dataset.prep==='builder'))next={...p,[input.dataset.prep]:input.checked};else return;
 const selector=action?'[data-prep-preset="'+action+'"]':'[data-prep="'+input.dataset.prep+'"]',saved=writePrep(next);renderSoloPrep();renderGrandJourney();$(grand?'grandJourney':'realmPrep').querySelector<HTMLElement>(selector)?.focus({preventScroll:true});if(!saved)T('realmMsg',F('Настройки действуют до закрытия вкладки.','Preferences are available until this tab is closed.'));
}
for(const id of ['realmPrep','grandJourney']){$(id).addEventListener('change',updatePrep);$(id).addEventListener('click',updatePrep);}
function loadGrand(){return readGrand(store().getItem(GRAND_KEY));}
function writeGrand(p:ReturnType<typeof emptyGrand>){if(!canPersistRun())return false;try{const raw=JSON.stringify(p);store().setItem(GRAND_KEY,raw);const ok=store().getItem(GRAND_KEY)===raw;if(ok){refreshGrandLaunch();dispatchEvent(new Event('lb-adventure-refresh'));}return ok;}catch{return false;}}
function refreshGrandLaunch(){const b=$('grandBtn'),title=b.querySelector('b'),sub=b.querySelector('small');if(!title||!sub)return;const p=loadGrand(),last=p&&preferredGrand(p);title.textContent=last&&last.trail.legs.length<GRAND_LEGS?F('Продолжить Великий поход','Continue Grand Expedition'):F('Великий поход','Grand Expedition');sub.textContent=last?heroLabelForGrand(last.hero)+' · '+F('Рубежи ','Frontiers ')+last.trail.legs.length+'/6 · '+t(content.difficulty[grandDifficulty(last.trail.tier)].name):F('Шесть рубежей · один герой','Six frontiers · one hero');}
function heroLabelForGrand(id:string){return t(content.heroes[id]?.name??id);}
function earnGrand(g:Game){
 if(g.expedition?.friendChallenge!==undefined)return {matched:false,advanced:false,complete:false,replayed:false,saved:true};
 const p=loadGrand(),result=grandResultFromGame(g,!net);if(!p||!result)return {matched:false,advanced:false,complete:false,replayed:false,saved:true};
 const r=advanceGrand(p,result);
 const saved=!r.advanced||writeGrand(r.profile);return {...r,saved};
}
function renderGrandResult(r:ReturnType<typeof earnGrand>){
 const el=$('endGrand');el.hidden=!r.matched;grandReturnGame=r.matched?game:null;
 if(r.matched)el.textContent=r.replayed?(!r.advanced?F('Звезда пока не получена. Остальные рубежи сохранены.','Star not earned yet. All cleared frontiers are preserved.'):!r.saved?F('Звезда получена, но сохранение не удалось.','Star earned, but saving failed.'):F('Пропущенная звезда получена! Остальной маршрут сохранён.','Missed star earned! The rest of the route is preserved.')):!r.advanced?F('Великий поход: можно повторить этот рубеж. Пройденные рубежи сохранены.','Grand Expedition: retry this frontier. Cleared frontiers are preserved.'):!r.saved?F('Победа, но не удалось сохранить рубеж. Не удаляйте сохранение боя.','Victory, but the frontier could not be saved. Do not delete the battle save.'):r.complete?F('Великий поход завершён! Все шесть земель пройдены.','Grand Expedition complete! All six lands cleared.'):F('Рубеж пройден! Следующий этап доступен.','Frontier cleared! Next stage unlocked.');
}
function renderGrandJourney(){
 const el=$('grandJourney'),p=loadGrand(),hero=realmHero.value;
 if(!canPersistRun()){el.innerHTML='<h2>'+F('Великий поход','Grand Expedition')+'</h2><small>'+F('Для связанного похода нужны постоянные сохранения. Обычные походы доступны.','Linked expeditions require persistent storage. Regular expeditions are available.')+'</small>';return;}
 if(!p){el.innerHTML='<h2>'+F('Великий поход','Grand Expedition')+'</h2><small>'+F('Сохранение не распознано. Оно не будет изменено.','Unrecognized save. It will not be changed.')+'</small>';return;}
 const h=grandHero(p,hero),tr=h.trail,record=grandRecord(p,hero),saved=savedRun(true);
 const title='<h2>'+F('Великий поход','Grand Expedition')+'</h2>',recordText=record?'<small>'+F('Лучший результат: ','Best result: ')+escapeHtml(t(content.difficulty[grandDifficulty(Number(record[0]) as 1|2|3|4)].name))+' · '+record[1]+'/'+GRAND_LEGS+' '+F('звёзды','stars')+'</small>':'';
 const replayRows=tr?tr.legs.flatMap((leg,i)=>leg.medal?[]:['<button type="button" data-grand-replay="'+i+'" '+(saved?'disabled':'')+'>'+escapeHtml(F('☆ Рубеж ','☆ Frontier ')+(i+1)+' · '+routeName(leg.route)+' · '+contractName(grandContract(i)!))+'</button>']):[];
 const replayMarkup=replayRows.length?'<section class="grandReplay"><b>'+F('Дособрать звёзды','Earn missed stars')+'</b><small>'+F('Повтори только выбранный рубеж на прежней сложности. Другие земли не сбрасываются.','Replay only the selected frontier at its original difficulty. Other lands are not reset.')+'</small>'+replayRows.join('')+'</section>':'';
 const intro='<p>'+F('Шесть земель, один герой и одна сложность. Победа открывает следующий рубеж; выполненный контракт даёт звезду Великого похода. Вещи и золото — заново в каждом сражении, но постоянные характеристики и опыт остаются.','Six lands, one hero and one difficulty. Win to unlock the next frontier; its optional contract grants a Grand Expedition star. Gear and gold reset each battle; permanent attributes and XP stay.')+'</p>';
 if(!tr||tr.legs.length===GRAND_LEGS){el.innerHTML=title+intro+recordText+(tr?'<p>'+F('Пройдено 6/6 · звёзды ','Cleared 6/6 · stars ')+tr.legs.filter(x=>x.medal).length+'/6</p>':'')+replayMarkup+(replayRows.length?prepMarkup(true,undefined,!!saved):'')+'<button data-grand="new" '+(saved?'disabled':'')+'>'+F(tr?'Новый Великий поход':'Начать Великий поход',tr?'New Grand Expedition':'Start Grand Expedition')+' · '+escapeHtml(t(content.difficulty[realmDiff.value].name))+'</button>';return;}
 const choices=grandChoices(tr.legs);if(saved?.expedition?.id===tr.pending?.id&&tr.pending&&tr.pending.replayIndex===undefined)grandChoice=tr.pending.route;else if(!choices.includes(grandChoice))grandChoice=choices[0];
 const stage=tr.legs.length,contract=grandContract(stage)!,story=[F('Первый дозор: удержите долину.','First Watch: hold the valley.'),F('Разведка: выберите северный или пепельный путь.','Scouting: choose the northern or ash route.'),F('Второй рубеж: завершите обход другой земли.','Second Front: clear the other route.'),F('Переправы: укрепите подходы к крепости.','Crossings: fortify the approaches.'),F('Последний рубеж суши: подготовьте арсенал.','Last Dry Frontier: prepare the arsenal.'),F('Затопленная крепость: финальная оборона без фермы.','Sunken Keep: final defense without a farm.')][stage],unlocked=routeUnlocked(grandChoice,realmWorldProgress(loadExpedition()));
 const steps='<div class="grandSteps">'+Array.from({length:GRAND_LEGS},(_,i)=>'<span class="'+(i<stage?'done':i===stage?'current':'')+'" title="'+(i<stage?escapeHtml(routeName(tr.legs[i].route)):F('Рубеж ','Frontier ')+(i+1))+'">'+(i<stage?(tr.legs[i].medal?'★':'✓'):i+1)+'</span>').join('')+'</div>';
 el.innerHTML=title+recordText+'<p><b>'+F('Рубеж ','Frontier ')+(stage+1)+'/6 · '+escapeHtml(t(content.difficulty[grandDifficulty(tr.tier)].name))+'</b> · '+F('Звёзды ','Stars ')+tr.legs.filter(x=>x.medal).length+'/6</p>'+steps+replayMarkup+'<p>'+escapeHtml(story)+'</p><div class="grandChoices">'+choices.map(route=>'<button data-grand-route="'+route+'" aria-pressed="'+(route===grandChoice)+'" '+(saved?'disabled':'')+'>'+escapeHtml(routeName(route))+'</button>').join('')+'</div><small>'+escapeHtml(routeHazard(grandChoice))+'</small><p><b>'+F('Дополнительная цель: ','Optional objective: ')+escapeHtml(contractName(contract))+'</b></p><small>'+escapeHtml(contractRule(contract))+'</small>'+prepMarkup(true,contract,!!saved)+'<button data-grand="start"  '+(saved||!unlocked?'disabled':'')+'>'+F('Начать рубеж','Start frontier')+'</button><small>'+(saved?F('Сначала продолжите или завершите сохранённый соло-поход.','Resume or finish the current saved solo expedition first.'):!unlocked?F('Регион ещё закрыт. Откройте его обычными походами.','Region is locked. Unlock it through regular expeditions.'):F('Поражение не сбрасывает пройденные рубежи.','Defeat does not erase cleared frontiers.'))+'</small><button data-grand="reset" '+(saved?'disabled':'')+'>'+F('Начать заново на другой сложности','Restart at another difficulty')+'</button>';
}
$('grandJourney').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;
 const p=loadGrand(),hero=realmHero.value,tier=contractTier(realmDiff.value);if(!p||!tier||!content.heroes[hero]||savedRun(true))return;
 const route=EXPEDITION_ROUTES.find(r=>r.id===b.dataset.grandRoute)?.id;
 if(route){grandChoice=route;renderGrandJourney();return;}
 const h=grandHero(p,hero),tr=h.trail;
 if(b.dataset.grand==='new'||b.dataset.grand==='reset'){
  if(b.dataset.grand==='reset'&&!confirm(F('Начать Великий поход заново? Пройденные рубежи этого похода сбросятся, но личные рекорды, опыт и характеристики сохранятся.','Restart Grand Expedition? Frontiers in this attempt reset; personal records, XP and attributes stay.')))return;
  if(!writeGrand(startGrand(p,hero,tier))){T('realmMsg',F('Не удалось сохранить Великий поход.','Could not save Grand Expedition.'));return;}
  grandChoice='meadow';renderGrandJourney();return;
 }
 if(!tr)return;
 const replayIndex=b.dataset.grandReplay!==undefined?Number(b.dataset.grandReplay):undefined;
 const replay=replayIndex!==undefined&&Number.isInteger(replayIndex)&&replayIndex>=0&&replayIndex<tr.legs.length&&!tr.legs[replayIndex].medal;
 const launchRoute=replay?tr.legs[replayIndex!].route:grandChoice;
 if(!replay&&(b.dataset.grand!=='start'||!grandChoices(tr.legs).includes(grandChoice)||!routeUnlocked(grandChoice,realmWorldProgress(loadExpedition()))))return;
 const id=expeditionId(),contract=grandContract(replay?replayIndex!:tr.legs.length),next=replay?bindGrandReplay(p,hero,replayIndex!,id):bindGrand(p,hero,launchRoute,id);
 if(next===p||!writeGrand(next)){T('realmMsg',F('Не удалось сохранить рубеж.','Could not save frontier.'));return;}
 if(transport)leaveRoom();const build=heroBuild(loadExpedition(),hero);selectedRoute=launchRoute;selectedContract=contract;
 unlockAudio();run.dmg=run.gold=run.deaths=0;run.start=performance.now();closeRealm(false);
 const initial=prepCommands(loadPrep(true),hero,build.style,contract);
 startRun({seed:(Math.random()*1e9)|0,hero,difficulty:grandDifficulty(tr.tier),endless:false,adaptive:false,waves:EXPEDITION_WAVES,expedition:{id,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,bonus:[build.bonus],route:launchRoute,contract}},initial);
});
let guildReturnGame:Game|null=null,guildDraft:string[]|undefined;
let guildSeries:GuildPatrolSeries|undefined,guildSeriesReady=false;
const guildSeriesName=(series?:GuildPatrolSeries)=>series==='frontier'?F('Дальние рубежи','Far Frontiers'):F('Первый дозор','First Watch');
const loadGuildPatrol=()=>readGuildPatrol(store().getItem(GUILD_PATROL_KEY));
function writeGuildPatrol(p:GuildPatrol){if(!canPersistRun())return false;try{const raw=JSON.stringify(p);store().setItem(GUILD_PATROL_KEY,raw);return store().getItem(GUILD_PATROL_KEY)===raw;}catch{return false;}}
function earnGuildPatrol(g:Game){
 const p=loadGuildPatrol(),r=grandResultFromGame(g,!net);
 if(!p||!r||g.expedition?.friendChallenge!==undefined)return {matched:false,advanced:false,complete:false,saved:true};
 const out=advanceGuildPatrol(p,r,Date.now());return {...out,saved:!out.matched||out.profile===p||writeGuildPatrol(out.profile)};
}
function renderGuildPatrolResult(r:ReturnType<typeof earnGuildPatrol>){
 const el=$('endGuildPatrol');el.hidden=!r.matched;guildReturnGame=r.matched?game:null;
 if(r.matched)el.textContent=!r.saved?F('Не удалось сохранить рубеж гильдии. Не удаляйте сохранение.','Guild frontier could not be saved. Keep the battle save.'):r.complete?F('Дозор гильдии завершён! Три героя удержали земли.','Guild Patrol complete! Three heroes defended the lands.'):r.advanced?F('Рубеж гильдии пройден. Следующий герой готов!','Guild frontier cleared. The next hero is ready!'):F('Дозор гильдии: повторите этот рубеж. Предыдущие победы сохранены.','Guild Patrol: retry this frontier. Previous victories are preserved.');
}
function renderGuildPatrol(){
 const el=$('guildPatrol'),p=loadGuildPatrol(),saved=savedRun(true);
 if(!guildSeriesReady){guildSeries=p?.trail?.series;guildSeriesReady=true;}
 const active=p&&guildPatrolLeg(p);if(active)guildSeries=p?.trail?.series;
 const legs=guildPatrolLegs(guildSeries),open=guildPatrolAvailable(realmWorldProgress(loadExpedition()),guildSeries);
 const title='<h2>'+F('Дозор гильдии','Guild Patrol')+'</h2>',desc='<p>'+F('Три героя трёх школ защищают три разных региона. Победа передаёт эстафету следующему герою. Дополнительный контракт даёт звезду.','Three heroes of different schools defend three regions. Win to pass the torch; optional contracts earn stars.')+'</p>';
 if(!p||!canPersistRun()){el.innerHTML=title+desc+'<small>'+F('Нужно доступное постоянное сохранение.','Persistent storage is required.')+'</small>';return;}
 const tr=p.trail,l=guildPatrolLeg(p),best=Object.entries(guildSeries==='frontier'?p.frontierRecords??{}:p.records).sort((a,b)=>Number(b[0])-Number(a[0]))[0];
 const seriesPicker='<div class="prepPresets guildSeriesPicker" role="group"><button type="button" data-guild-series="classic" aria-pressed="'+(guildSeries===undefined)+'" '+(saved?'disabled':'')+'>'+F('Первый дозор','First Watch')+'</button><button type="button" data-guild-series="frontier" aria-pressed="'+(guildSeries==='frontier')+'" '+(saved?'disabled':'')+'>'+F('Дальние рубежи','Far Frontiers')+'</button></div><small>'+F('У каждой серии свои рекорды.','Each series has separate records.')+'</small>';
 const archive=p.history??[],label=(r:typeof archive[number])=>escapeHtml(guildSeriesName(r.series))+' · '+escapeHtml(t(content.difficulty[grandDifficulty(r.tier)].name))+' · '+r.stars.filter(Boolean).length+'/3 ★';
 const history='<details id="guildPatrolHistory"><summary>'+F('История составов','Team history')+' · '+archive.length+'</summary><small>'+F('Локальные результаты завершённых дозоров. Переносимы через резервную копию.','Local completed patrol results. Transferable through profile backup.')+'</small>'+(archive.length?archive.map(r=>'<article data-guild-result="'+r.id+'"><b>'+label(r)+'</b><small>'+r.heroes.map(heroLabelForGrand).map(escapeHtml).join(' → ')+'</small><small>'+r.stars.map((star,i)=>escapeHtml(routeName(guildPatrolLegs(r.series)[i].route))+' '+(star?'★':'✓')).join(' · ')+(r.at?' · '+new Date(r.at).toLocaleDateString(displayLocale()):'')+'</small>'+(!saved&&!l?'<button type="button" data-guild-lineup="'+r.id+'">'+F('Выбрать этот состав','Select this team')+'</button>':'')+'</article>').join(''):'<small>'+F('Заверши первый дозор, чтобы появилась запись.','Complete a patrol to record your first team.')+'</small>')+'</details>';

 const record=best?'<small>'+F('Рекорд: ','Best: ')+escapeHtml(t(content.difficulty[grandDifficulty(Number(best[0]) as 1|2|3|4)].name))+' · '+best[1]+'/3 ★</small>':'';
 if(!l){const profile=loadExpedition(),recommend=recommendGuildTeam(profile,guildSeries);if(!guildDraft)guildDraft=recommend.slice();
 const school=(stat:string)=>stat==='str'?F('Сила','Strength'):stat==='agi'?F('Ловкость','Agility'):F('Интеллект','Intellect');
 const select=(i:number)=>{const route=legs[i].route,id=guildDraft![i],r=guildHeroReadiness(profile,id,route);return '<label>'+escapeHtml(routeName(route))+' <select data-guild-stage="'+i+'" '+(saved?'disabled':'')+'>'+Object.entries(content.heroes).map(([key,h])=>'<option value="'+key+'" '+(id===key?'selected':'')+'>'+escapeHtml(t(h.name)+' · '+school(h.primary))+'</option>').join('')+'</select></label><small>'+F('Распределено очков: ','Allocated points: ')+r.points+' · '+F('Свободно: ','Unspent: ')+r.unspent+' · '+F('Рекорд региона: ','Region record: ')+(r.routeTier?featTier(r.routeTier):'—')+'</small>';};
 const valid=guildTeamOK(guildDraft);
 el.innerHTML=title+desc+seriesPicker+record+(tr&&tr.series===guildSeries?'<p>'+F('Пройдено 3/3 · звёзды ','Cleared 3/3 · stars ')+tr.stars.filter(Boolean).length+'/3</p>':'')+'<button type="button" data-guild-patrol="recommend" '+(saved?'disabled':'')+'>'+F('Подобрать подготовленных героев','Suggest prepared heroes')+'</button><small>'+F('Любой порядок, но по одному герою каждой школы. Подбор учитывает распределённые очки и рекорды регионов.','Any order, one hero per school. Suggestions use allocated points and regional records.')+'</small>'+legs.map((_,i)=>select(i)).join('')+'<button type="button" data-guild-patrol="new" '+(saved||!open||!valid?'disabled':'')+'>'+F('Начать дозор','Start patrol')+' · '+escapeHtml(t(content.difficulty[realmDiff.value].name))+'</button>'+(!valid?'<small role="status">'+F('Выберите три разные школы.','Choose three different schools.')+'</small>':'')+(open?'':'<small>'+(guildSeries==='frontier'?F('Открой топи, пустыню и Хрустальный перевал (пять первых земель одним героем).','Unlock the swamp, desert and Crystal Pass (clear the first five regions with one hero).'):F('Открой Зелёную долину, Ледяной перевал и Пепельные земли.','Unlock Green Valley, Ice Pass and Ashlands.'))+'</small>')+history;return;}
 el.innerHTML=title+'<b>'+guildSeriesName(guildSeries)+'</b>'+record+'<p>'+F('Рубеж ','Frontier ')+(l.index+1)+'/3 · '+escapeHtml(t(content.difficulty[grandDifficulty(l.tier)].name))+'</p><div class="grandSteps">'+legs.map((step,i)=>'<span class="'+(i<l.index?'done':i===l.index?'current':'')+'">'+(i<l.index?(tr!.stars[i]?'★':'✓'):i+1)+'</span>').join('')+'</div><b>'+escapeHtml(heroLabelForGrand(l.hero))+' · '+escapeHtml(routeName(l.route))+'</b><small>'+F('Дополнительная цель: ','Optional objective: ')+escapeHtml(contractName(l.contract))+' · '+escapeHtml(contractRule(l.contract))+'</small>'+(!saved&&!tr!.pending?'<label>'+F('Заменить героя этого рубежа','Replace hero for this frontier')+' <select data-guild-replace>'+Object.entries(content.heroes).filter(([id,h])=>h.primary===content.heroes[l.hero].primary).map(([id,h])=>'<option value="'+id+'" '+(id===l.hero?'selected':'')+'>'+escapeHtml(t(h.name))+'</option>').join('')+'</select></label>':'')+'<button type="button" data-guild-patrol="start" '+(saved||!open?'disabled':'')+'>'+F('Начать рубеж','Start frontier')+'</button><small>'+(saved?F('Сначала продолжите или завершите сохранённый поход.','Resume or finish the saved expedition first.'):F('Поражение не сбрасывает пройденные рубежи.','Defeat preserves cleared frontiers.'))+'</small><button type="button" data-guild-patrol="reset" '+(saved?'disabled':'')+'>'+F('Сменить состав и начать заново','Change team and restart')+'</button>'+history;
}
$('guildPatrol').onclick=e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-guild-patrol],[data-guild-lineup],[data-guild-series]');if(!b||b.disabled||savedRun(true))return;
 const p=loadGuildPatrol(),tier=contractTier(realmDiff.value);if(!p||!tier)return;
 if(b.dataset.guildSeries&&!guildPatrolLeg(p)){guildSeries=b.dataset.guildSeries==='frontier'?'frontier':undefined;guildDraft=undefined;renderGuildPatrol();return;}
 if(b.dataset.guildLineup&&!guildPatrolLeg(p)){const row=p.history?.find(r=>r.id===b.dataset.guildLineup);if(row){guildDraft=[...row.heroes];guildSeries=row.series;realmDiff.value=grandDifficulty(row.tier);renderGuildPatrol();}return;}
 if(b.dataset.guildPatrol==='recommend'){guildDraft=recommendGuildTeam(loadExpedition(),guildSeries);renderGuildPatrol();return;}
 if(b.dataset.guildPatrol==='reset'){if(confirm(F('Начать дозор заново? Пройденные рубежи текущего дозора сбросятся, рекорды и прогресс героев останутся.','Restart patrol? Current frontiers reset, but records and hero progress stay.'))&&writeGuildPatrol(resetGuildPatrol(p)))renderGuildPatrol();return;}
 if(!guildPatrolAvailable(realmWorldProgress(loadExpedition()),guildSeries))return;
 if(b.dataset.guildPatrol==='new'){const next=startGuildPatrol(p,guildDraft,tier,guildSeries);if(next!==p&&writeGuildPatrol(next))renderGuildPatrol();return;}
 const l=guildPatrolLeg(p);if(!l||b.dataset.guildPatrol!=='start')return;
 const id=expeditionId(),next=bindGuildPatrol(p,id);if(next===p||!writeGuildPatrol(next)){T('realmMsg',F('Не удалось сохранить дозор.','Could not save Guild Patrol.'));return;}
 if(transport)leaveRoom();const build=heroBuild(loadExpedition(),l.hero),difficulty=grandDifficulty(l.tier);realmHero.value=l.hero;realmDiff.value=difficulty;selectedRoute=l.route;selectedContract=l.contract;
 unlockAudio();run.dmg=run.gold=run.deaths=0;run.start=performance.now();closeRealm(false);
 startRun({seed:(Math.random()*1e9)|0,hero:l.hero,difficulty,endless:false,adaptive:false,waves:EXPEDITION_WAVES,expedition:{id,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,bonus:[build.bonus],route:l.route,contract:l.contract,heroBalance:difficulty==='hard'?5:4,manaBelt:2,...(l.hero==='lera'?{leraKit:1 as const}:{}),...(l.hero==='frostwitch'?{frostKit:1 as const}:{}),...(l.hero==='assassin'?{assassinKit:1 as const}:{}),...(l.hero==='archer'&&['hard','hell'].includes(difficulty)?{archerKit:1 as const}:{}),...(l.hero==='alchemist'&&difficulty!=='hell'?{alchemistCurve:1 as const}:{}),...(difficulty==='hell'?{hellBalance:1 as const}:{regionalBalance:1 as const})}},prepCommands(loadPrep(false),l.hero,build.style,l.contract));
};
$('guildPatrol').onchange=e=>{
 const input=e.target as HTMLSelectElement;if(savedRun(true))return;
 if(input.dataset.guildStage!==undefined&&guildDraft){const i=Number(input.dataset.guildStage);if(i>=0&&i<3&&Object.hasOwn(content.heroes,input.value)){guildDraft[i]=input.value;renderGuildPatrol();}return;}
 if(input.hasAttribute('data-guild-replace')){const p=loadGuildPatrol();if(!p)return;const next=replaceGuildPatrolHero(p,input.value);if(next!==p&&writeGuildPatrol(next))renderGuildPatrol();}
};
function openRealm(){
  $('realmMsg').textContent='';renderRealm();$('realmOv').hidden=false;$('start').inert=true;$('realmClose').focus();
}
function renderBuildShare(){
 const p=loadExpedition(),h=heroBuild(p,realmHero.value),own=$('realmBuildOwn') as HTMLInputElement,input=$('realmBuildInput') as HTMLInputElement,b=$('realmBuildApply') as HTMLButtonElement;
 T('realmBuildShareTitle',F('Поделиться сборкой','Share build'));T('realmBuildShareHelp',F('Код содержит героя, стиль покупок и распределение очков. Опыт, вещи и рейтинг не передаются.','The code contains hero, purchase style and attributes. No XP, items or rating are transferred.'));
 T('realmBuildOwnLabel',F('Моя сборка','My build'));T('realmBuildCopy',F('Копировать код','Copy code'));T('realmBuildImportLabel',F('Код друга','Friend’s code'));T('realmBuildApply',F('Применить сборку','Apply build'));
 own.value=encodeBuildCode({hero:realmHero.value,style:h.style??'balanced',bonus:h.bonus});
 const code=parseBuildCode(input.value),budget=code?buildCodeBudget(p,code):undefined,blocked=!!savedRun(true);
 const label=code?t(content.heroes[code.hero].name)+' · '+equipmentStyleName(code.style)+' · '+STAT_KEYS.map(k=>F(k==='str'?'Сила':k==='agi'?'Ловкость':'Интеллект',k.toUpperCase())+' +'+code.bonus[k]).join(' · '):'';
 T('realmBuildPreview',code&&budget?label+' · '+(budget.missing?F('Не хватает очков: ','Missing points: ')+budget.missing:F('Доступно очков: ','Available points: ')+budget.available)+(blocked?' · '+F('Сначала завершите текущий поход.','Finish the active expedition first.'):''):input.value.trim()?F('Неверный код сборки.','Invalid build code.'):F('Вставьте код, чтобы посмотреть сборку.','Paste a code to preview the build.'));
 b.disabled=!code||!!budget?.missing||blocked;
}
$('realmBuildInput').addEventListener('input',renderBuildShare);
$('realmBuildCopy').onclick=async()=>{const field=$('realmBuildOwn') as HTMLInputElement;field.focus();field.select();try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(field.value);T('realmBuildStatus',F('Код скопирован.','Code copied.'));return;}}catch{}T('realmBuildStatus',F('Код выделен. Скопируйте его.','Code selected. Copy it.'));};
$('realmBuildApply').onclick=()=>{
 if(savedRun(true))return;const input=$('realmBuildInput') as HTMLInputElement,code=parseBuildCode(input.value);if(!code)return;
 const p=loadExpedition(),next=applyBuildCode(p,code);if(next===p)return;
 if(!writeExpedition(next)){T('realmBuildStatus',F('Не удалось сохранить сборку.','Could not save the build.'));return;}
 realmHero.value=code.hero;equipmentStyleGame=null;if(transport&&lobbyExpedition){lobbyReady=false;lobbyPublish();}
 renderRealm();T('realmBuildStatus',F('Сборка применена. Выберите слот, чтобы сохранить её.','Build applied. Save it in a slot if desired.'));
};
function closeRealm(focus=true){
  $('realmOv').hidden=true;$('start').inert=false;if(focus)$('realmBtn').focus();dispatchEvent(new Event('lb-adventure-refresh'));
}
$('realmBtn').onclick=openRealm;$('grandBtn').onclick=()=>{const p=loadGrand(),last=p&&preferredGrand(p);if(last){realmHero.value=last.hero;realmDiff.value=grandDifficulty(last.trail.tier);showRealmTarget();}openRealm();$('grandJourney').scrollIntoView({block:'start'});};$('realmClose').onclick=()=>closeRealm();
realmHero.onchange=renderRealm;
$('realmLoadouts').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-profile-style]'),style=readEquipmentStyle(b?.dataset.profileStyle);if(!style)return;
 if(!writeExpedition(changeEquipmentStyle(loadExpedition(),realmHero.value,style))){T('realmMsg',F('Браузер не сохранил выбор.','Could not save loadout preference.'));return;}
 equipmentStyleGame=null;renderRealm();
});
$('realmSavedLoadouts').addEventListener('click',e=>{
 const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-loadout-save],[data-loadout-apply]');
 if(!b||b.disabled||savedRun(true))return;
 const slot=Number(b.dataset.loadoutSave??b.dataset.loadoutApply) as LoadoutSlot;if(!LOADOUT_SLOTS.includes(slot))return;
 const id=realmHero.value,p=loadExpedition(),h=heroBuild(p,id),saving=b.dataset.loadoutSave!==undefined;
 if(saving&&h.loadouts?.[slot]&&!confirm(F('Перезаписать сборку '+(slot+1)+'?','Overwrite build '+(slot+1)+'?')))return;
 const next=saving?saveHeroLoadout(p,id,slot,Date.now()):applyHeroLoadout(p,id,slot);
 if(next===p)return;
 if(!writeExpedition(next)){T('realmMsg',F('Браузер не сохранил сборку.','Could not save the build.'));return;}
 if(!saving){equipmentStyleGame=null;if(transport&&lobbyExpedition){lobbyReady=false;lobbyPublish();}}
 renderRealm();T('realmMsg',saving?F('Сборка сохранена.','Build saved.'):F('Сборка выбрана.','Build applied.'));
});
$('realmStats').addEventListener('click',e=>{
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-realm-stat]');
  if(!b||b.disabled)return;
  const k=b.dataset.realmStat, p=loadExpedition();
  if(k==='auto'&&savedRun(true))return;
  const next=k==='auto'?planPermanentStats(p,realmHero.value).profile:changeStat(p,realmHero.value,k==='reset'?null:k as typeof STAT_KEYS[number]);
  if(next!==p && !writeExpedition(next)){$('realmMsg').textContent='Браузер не сохранил изменения.';return;}
  if(transport&&lobbyExpedition){lobbyReady=false;lobbyPublish();}
  renderRealm();
});
function renderCompanionRecords(){
 const rows=readCompanionRecords(store().getItem(COMPANION_RECORD_KEY)),hero=realmHero.value,ally=($('realmCompanionHero') as HTMLSelectElement).value;
 const exact=rows.find(r=>r.hero===hero&&r.ally===ally&&r.route===selectedRoute&&r.difficulty===realmDiff.value);
 T('realmCompanionBest',exact?F('Личный рекорд: ','Personal best: ')+(exact.won?F('Победа','Victory'):exact.waves+'/10')+' · '+exact.wall+'% '+F('Бастион','Bastion')+' · '+exact.seconds+F(' с','s'):F('У этой пары пока нет рекорда','This pair has no record yet'));
 const count=rows.filter(r=>r.won).length;T('realmCompanionCollection',F('Победные комбинации: ','Winning combinations: ')+count+' / '+rows.length);
 $('realmCompanionHistory').replaceChildren(...rows.slice(0,8).map(r=>{const row=document.createElement('small');row.textContent=t(content.heroes[r.hero].name)+' + '+t(content.heroes[r.ally].name)+' · '+routeName(r.route)+' · '+t(content.difficulty[r.difficulty].name)+' · '+(r.won?'★':'')+r.waves+'/10 · '+r.wall+'%';return row;}));
}
$('realmCompanionHero').addEventListener('change',()=>{companionAllyPreferences.set(realmHero.value,($('realmCompanionHero') as HTMLSelectElement).value);renderCompanionRecords();});
function renderCompanionHud(){
 const g=game,el=$('companionHud');el.hidden=!g||g!==companionMatch||g.state!=='playing';if(el.hidden||!g)return;
 const ally=g.heroIds()[1],hp=g.w.alive[ally]?Math.ceil(100*g.w.hp[ally]/g.w.maxHp[ally]):0;
 T('companionLabel',F('Спутник: ','Ally: ')+t(content.heroes[g.heroClassOf(1)].name)+' · '+hp+'%');
 T('companionOrder',companionOrder==='defend'?F('Защищает Бастион','Defending Bastion'):companionOrder==='follow'?F('Следует за тобой','Following you'):companionOrder==='assist'?F('Атакует твою цель','Attacking your target'):F('Прикрывает героя','Protecting hero'));
 T('companionExit',F('Выйти','Leave'));
}
$('companionOrder').onclick=()=>{if(!game||game!==companionMatch)return;companionOrder=companionOrder==='defend'?'follow':companionOrder==='follow'?'assist':companionOrder==='assist'?'protect':'defend';renderCompanionHud();};
$('companionExit').onclick=()=>leaveCompanion(true);
function leaveCompanion(ask:boolean){
 if(!game||game!==companionMatch)return;
 if(ask&&!confirm(F('Выйти из тренировки? Основные сохранения не изменятся.','Leave training? Your main saves will stay unchanged.')))return;
 stopTracking();game=null;companionMatch=null;acc=0;joy=null;shopOpen=shopWant=null;groundGuide=null;setBigMap(false);
 $('shop').hidden=true;$('end').hidden=true;$('endCompanionRecord').hidden=true;$('boonOv').hidden=true;$('pauseOv').hidden=true;$('start').hidden=false;$('companionHud').hidden=true;setPaused(false);showResume();openRealm();
}
function finishCompanion(g:Game,won:boolean){
 for(const id of ['endStory','endContract','endRoute','endGrand','endGuildPatrol','endFeats','endTrophies','endChallenge','endReview','endSkillReview','nextMap','retryChapter'])$(id).hidden=true;
 T('endT',won?F('Тренировка выиграна!','Training won!'):F('Тренировка завершена','Training finished'));
 const hero=g.heroClassOf(0),ally=g.heroClassOf(1);$('endHero').textContent=t(content.heroes[hero].name)+' + '+t(content.heroes[ally].name);
 $('endS').innerHTML=[[F('Волны','Waves'),g.clearedWave+'/10'],[F('Бастион','Bastion'),Math.ceil(100*g.w.hp[g.bastionId]/g.w.maxHp[g.bastionId])+'%'],[F('Время','Time'),Math.floor(g.tick*g.dt)+F(' с','s')],[F('Режим','Mode'),F('Тренировка','Training')]].map(([a,b])=>'<div><b>'+b+'</b>'+a+'</div>').join('');
 const record=companionResult(g,Date.now());
 if(record){const old=readCompanionRecords(store().getItem(COMPANION_RECORD_KEY)),prior=old.find(r=>companionRecordId(r)===companionRecordId(record)),improved=!prior||compareCompanion(record,prior)<0;
  try{if(improved)store().setItem(COMPANION_RECORD_KEY,JSON.stringify({version:1,records:mergeCompanionRecords(old,[record])}));T('endCompanionRecord',improved?F('Новый отдельный рекорд тренировки!','New separate training record!'):F('Личный рекорд сохранён.','Personal record kept.'));}
  catch{T('endCompanionRecord',F('Браузер не сохранил рекорд.','Browser could not save record.'));}
  $('endCompanionRecord').hidden=false;
 }
 T('again',F('К тренировке','Back to training'));$('companionHud').hidden=true;$('end').hidden=false;bannerT=0;$('banner').style.opacity='0';
}
$('realmCompanionStart').onclick=()=>{
 const hero=realmHero.value,ally=($('realmCompanionHero') as HTMLSelectElement).value,diff=realmDiff.value as CompanionPlan['difficulty'];
 if(hero===ally||!Object.hasOwn(content.heroes,hero)||!Object.hasOwn(content.heroes,ally)||!DIFFICULTY_IDS.includes(diff))return;
 if(transport)leaveRoom();stopTracking();unlockAudio();closeRealm(false);
 game=newCompanionTraining({hero,ally,difficulty:diff,route:routeUnlocked(selectedRoute,realmWorldProgress(loadExpedition()))?selectedRoute:'meadow',seed:(Math.random()*1e9)|0});
 companionMatch=game;companionOrder='defend';float=[];rings=[];bolts=[];speed=1;acc=0;me=0;tut.step=-1;run.dmg=run.gold=run.deaths=0;run.start=performance.now();
 $('start').hidden=true;$('end').hidden=true;$('spd').textContent='×1';buildSkills();setPaused(false);renderCompanionHud();tip(F('Тренировка: спутник защищает Бастион. Меняй приказ кнопкой спутника.','Training: ally defends Bastion. Change the order using the companion button.'),5);
};
$('realmSolo').onclick=()=>{
  if(savedRun(true)||partyContract(selectedContract))return;
  const id=realmHero.value, h=heroBuild(loadExpedition(),id);if(!content.heroes[id])return;
  if(transport)leaveRoom();
  unlockAudio();run.dmg=run.gold=run.deaths=0;run.start=performance.now();closeRealm(false);
  startRun({seed:(Math.random()*1e9)|0,hero:id,difficulty:realmDiff.value,endless:false,adaptive:false,waves:EXPEDITION_WAVES,expedition:{id:expeditionId(),tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,bonus:[h.bonus],route:routeUnlocked(selectedRoute,realmWorldProgress(loadExpedition()))?selectedRoute:'meadow',...(frontierPreference?{frontierOrders:1 as const,...(fieldPreference?{fieldWorks:1 as const}:{})}:realmDiff.value==='hell'?{hellBalance:1 as const}:{regionalBalance:1 as const}),...(!frontierPreference?(huntPreference?{bossHunt:1 as const}:{heroBalance:realmDiff.value==='hard'?5 as const:4 as const,manaBelt:2 as const,...(id==='lera'?{leraKit:1 as const}:{}),...(id==='frostwitch'?{frostKit:1 as const}:{}),...(id==='assassin'?{assassinKit:1 as const}:{}),...(id==='archer'&&['hard','hell'].includes(realmDiff.value)?{archerKit:1 as const}:{}),...(id==='alchemist'&&realmDiff.value!=='hell'?{alchemistCurve:1 as const}:{})}):{}),...(selectedRoute==='crystal'&&routeUnlocked('crystal',realmWorldProgress(loadExpedition()))&&!frontierPreference&&!huntPreference&&!partyContract(selectedContract)?{crystalWardens:1 as const}:{}),...(selectedContract&&contractUnlocked(selectedContract,h.medals??{})?{contract:selectedContract}:{})}},prepCommands(loadPrep(false),id,h.style,selectedContract&&contractUnlocked(selectedContract,h.medals??{})?selectedContract:undefined));
};
$('realmResume').onclick=async()=>{
  const button=$('realmResume') as HTMLButtonElement;if(button.disabled)return;
  if(transport)leaveRoom();unlockAudio();button.disabled=true;
  try{
    const g=await resume(k=>button.textContent='Загрузка… '+Math.round(k*100)+'%',true);
    if(!g){$('realmMsg').textContent='Сейв похода не удалось открыть.';return;}
    game=g;realmHero.value=g.heroClassOf(0);realmDiff.value=g.difficultyId;selectedContract=g.expedition?.contract;selectedRoute=g.expedition?.route??'meadow';showRealmTarget();earnExpedition(g,g.state==='won'?g.lastWave-g.chapter.waveOffset:g.clearedWave,g.state==='won');if(g.state==='won'){earnContract(g);earnRoute(g);earnGrand(g);earnGuildPatrol(g);}float=[];run.dmg=run.gold=run.deaths=0;run.start=performance.now();
    closeRealm(false);$('start').hidden=true;$('end').hidden=true;tut.step=-1;buildSkills();setPaused(true);
  }finally{button.disabled=false;renderRealm();}
};
$('realmDrop').onclick=()=>{
  if(!confirm(t('Удалить только текущий соло-поход? Постоянный герой и его очки сохранятся.')))return;
  clearSave(true);renderRealm();dispatchEvent(new Event('lb-adventure-refresh'));
};
$('realmInvite').onclick=()=>{
  lobbyHero=realmHero.value;lobbyExpeditionDiff=realmDiff.value;lobbyExpeditionRoute=selectedRoute;lobbyExpeditionContract=selectedContract;lobbyReady=false;lobbyAccepted='';
  ($('coopHero') as HTMLSelectElement).value=lobbyHero;closeRealm(false);void openCoop(true);
};
$('realmExport').onclick=()=>{
  const href=URL.createObjectURL(new Blob([JSON.stringify(loadExpedition())],{type:'application/json'}));
  const a=document.createElement('a');a.href=href;a.download='bastion-heroes-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),10000);
};
const importFile=$('realmImport') as HTMLInputElement;
$('realmImportBtn').onclick=()=>importFile.click();
importFile.onchange=async()=>{
  const f=importFile.files?.[0];importFile.value='';if(!f)return;
  try{
    const imported=f.size<=800_000?parseExpedition(await f.text()):null;
    if(!imported){$('realmMsg').textContent='Это не резервная копия героев.';return;}
    const before=loadExpedition();
    const upgrades=Object.keys(imported.heroes).filter(id=>heroBuild(imported,id).xp>heroBuild(before,id).xp);
    const medalUpgrades=Object.keys(imported.heroes).filter(id=>CONTRACT_IDS.some(k=>(heroBuild(imported,id).medals?.[k]??0)>(heroBuild(before,id).medals?.[k]??0)));
    const routeUpgrades=Object.keys(imported.heroes).filter(id=>EXPEDITION_ROUTES.some(r=>(heroBuild(imported,id).routes?.[r.id]??0)>(heroBuild(before,id).routes?.[r.id]??0)));
    const details=upgrades.map(id=>`${t(content.heroes[id].name)}: ${heroBuild(before,id).xp} → ${heroBuild(imported,id).xp}`).join('\n');
    const question=F('Импорт копии героев','Import hero backup')+'\n\n'+
      (details?F('Будут заменены опыт и характеристики:','XP and attributes will be replaced:')+'\n'+details:F('Нет героев с большим опытом в копии.','No heroes have higher XP in the backup.'))+'\n\n'+
      (medalUpgrades.length?F(`Дополнительно улучшены рекорды контрактов у героев: ${medalUpgrades.length}.\n\n`,`Contract best tiers improved for ${medalUpgrades.length} heroes.\n\n`):'')+
      (routeUpgrades.length?F(`Рекорды регионов улучшатся у героев: ${routeUpgrades.length}.\n\n`,`Region records improved for ${routeUpgrades.length} heroes.\n\n`):'')+
      F('При равном или меньшем опыте остаётся местная сборка. Опыт не складывается. Незавершённый поход не переносится. Продолжить?','Equal or lower XP keeps the local build. XP is not combined. Unfinished expeditions are not transferred. Continue?');
    if(!confirm(question)){$('realmMsg').textContent=F('Импорт отменён. Профиль не изменён.','Import cancelled. Profile unchanged.');return;}
    const current=loadExpedition();
    if(JSON.stringify(current)!==JSON.stringify(before)){$('realmMsg').textContent=F('Профиль изменился. Выберите копию ещё раз.','Profile changed. Choose the backup again.');return;}
    const keep=mergeExpedition(current,imported);
    if(!writeExpedition(keep))throw new Error();equipmentStyleGame=null;
    if(transport&&lobbyExpedition){lobbyReady=false;lobbyPublish();}
    renderRealm();$('realmMsg').textContent=F(`Копия загружена. Опыт улучшен у ${upgrades.length}, контракты у ${medalUpgrades.length}.`,`Backup imported. XP upgraded: ${upgrades.length}; contracts: ${medalUpgrades.length}.`);
  }catch{$('realmMsg').textContent='Не удалось прочитать или сохранить копию.';}
};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('realmOv').hidden){e.preventDefault();e.stopImmediatePropagation();closeRealm();}},{capture:true});
addEventListener('storage',e=>{if(e.key===EXPEDITION_KEY&&!$('realmOv').hidden)renderRealm();});

// ---------- wave count (start screen; remembered) ----------
function wavesOn() { return Number(($('wavesSel') as HTMLSelectElement).value) || 50; }
{ const sel = $('wavesSel') as HTMLSelectElement; try { const v = localStorage.getItem('lb_waves'); if (v) sel.value = v; } catch { /* default */ } sel.onchange = () => { try { localStorage.setItem('lb_waves', sel.value); } catch { /* ignore */ } renderRecords(); };renderRecords(); }

installLocalization();
addEventListener('lb-language-change',()=>{if(!game)showNextRun();});

// The Fifth Strike: checkpointed story battles, intentionally separate from regular saves and rankings.
function F(ru:string,en:string){return displayLocale()==='ru-RU'?ru:en;}
const fifthHero=$('fifthHero') as HTMLSelectElement, fifthRoute=$('fifthRoute') as HTMLSelectElement, fifthBonus=$('fifthBonus') as HTMLInputElement;
const fifthText=(v:{ru:string;en:string})=>F(v.ru,v.en);
const fifthName=(stage:number)=>{const m=fifthMission(stage);return m?fifthText(m.title):stages[stage]?fifthText(stages[stage]):'';};
const fifthChapter=(stage:number)=>{const m=fifthMission(stage);return m?fifthText(m.chapterTitle):stage<2?F('Глава I · Зелёная долина','Chapter I · Green Valley'):F('Глава II · Ледяной перевал','Chapter II · Frost Pass');};
let fifthReplayReturn:FifthCheckpoint|null=null;
let detachedStoryStage:number|null=null;
let fifthLastReplay:FifthCheckpoint|null=null;
let fifthPrimarySaved=false,fifthCampaignRecorded=false,fifthCampaignBest=false;
let fifthPracticeRetry:FifthCheckpoint|null=null;
let fifthPracticeFell=false;
let fifthExpectedActive=store().getItem(FIFTH_KEY),fifthMemory=readFifth(fifthExpectedActive), fifthNotice='',fifthStorageLimited=!canPersistRun(),fifthStorageConflict=false;
const profileFile=$('profileImport') as HTMLInputElement;
const profileStatus=(ru:string,en:string)=>$('profileBackupStatus').textContent=F(ru,en);
$('profileExport').onclick=()=>{
  try{
    const {backup,skipped}=exportBackup(store()),raw=JSON.stringify(backup);
    if(raw.length>BACKUP_MAX_BYTES){profileStatus('Копия слишком большая.','Backup is too large.');return;}
    const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');
    a.href=url;a.download='last-bastion-profile-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
    const count=Object.keys(backup.sections).length;
    profileStatus(`Копия подготовлена: ${count} разделов.`+(skipped.length?` Пропущено повреждённых разделов: ${skipped.length}.`:''),`Backup prepared: ${count} sections.`+(skipped.length?` Invalid sections omitted: ${skipped.length}.`:''));
  }catch{profileStatus('Не удалось подготовить копию.','Could not prepare backup.');}
};
$('profileImportBtn').onclick=()=>profileFile.click();
profileFile.onchange=async()=>{
  const file=profileFile.files?.[0];profileFile.value='';if(!file)return;
  try{
    const b=file.size<=BACKUP_MAX_BYTES?readBackup(await file.text()):null;
    if(!b){profileStatus('Файл не является корректной копией профиля. Ничего не изменено.','Invalid profile backup. Nothing changed.');return;}
    if(!canPersistRun()){profileStatus('Браузер не разрешает постоянные сохранения. Импорт отменён.','Persistent browser storage is unavailable. Import cancelled.');return;}
    const storage=store(),plan=planBackup(storage,b);
    if(!plan.changes.length){
      if(plan.arenaActiveKept)profileStatus('Заверши текущую дуэль и повтори импорт, чтобы перенести более высокий результат Арены.','Finish your active duel and import again to restore higher Arena progress.');
      else if(plan.skipped)profileStatus('Некоторые локальные данные не распознаны. Они сохранены без изменений.','Unrecognized local data has been left untouched.');
      else profileStatus('Новых результатов нет. Текущий профиль сохранён.','No newer progress. Your profile is unchanged.');
      return;
    }
    const story=plan.story==='restored'?F('Сюжетная контрольная точка будет восстановлена.','Story checkpoint will be restored.'):plan.story==='kept'?F('Текущая сюжетная контрольная точка останется.','Your current story checkpoint will remain.'):'';
    const name=(key:string)=>key===FL_ADVENTURE_LEDGER_KEY?F('Альбом приключений','Adventure album'):key==='lb_profile_v1'?F('Путь героя','Hero journey'):key==='lb_expedition_v1'?F('Походы','Expeditions'):key==='lb_arena_v1'?F('Арена','Arena'):key===TITAN_GAUNTLET_KEY?F('Марафон титанов','Titan gauntlet'):key===TITAN_ACADEMY_KEY?F('Академия титанов','Titan Academy'):key.startsWith('lb_academy')?F('Академия','Academy'):key==='lb_history_v1'?F('Журнал боёв','Battle journal'):key==='lb_friendly_duel_v1'?F('Дуэли с друзьями','Friendly duels'):key==='lb_practice_duel_v1'?F('Тренировки дуэлей','Duel practice'):key===GUILD_PATROL_KEY?F('Дозор гильдии','Guild Patrol'):key===GRAND_KEY?F('Великий поход','Grand Expedition'):key==='lb_tactical_school_v1'?F('Школа тактики','Tactical School'):key===COMPANION_RECORD_KEY?F('Рекорды спутников','Companion records'):key===STORY_SNAPSHOTS_KEY?F('История снаряжения этапов','Mission entry gear'):key===STORY_ROSTER_KEY?F('Кампании героев','Hero campaigns'):key===FIFTH_KEY?F('Сюжет','Story'):F('Рекорды','Records');
    const sections=[...new Set(plan.changes.map(c=>name(c.key)))].join(', ');
    const message=F('Импорт профиля','Restore profile')+'\n\n'+F(`Обновится: ${sections}. Героев в копии: ${plan.heroCount}. Новых записей журнала: ${plan.historyCount}.`,`To update: ${sections}. Heroes in backup: ${plan.heroCount}. New journal entries: ${plan.historyCount}.`)+'\n'+story+'\n'+
      (plan.arenaActiveKept?F(`Текущие дуэли сохранены у героев: ${plan.arenaActiveKept}. Для их переноса завершите дуэль и повторите импорт.`,`Active duels kept for ${plan.arenaActiveKept} heroes. Finish them and import again for newer progress.`)+'\n':'')+
      (plan.skipped?F(`Не распознано локальных разделов: ${plan.skipped}; они останутся нетронутыми.`,`Unrecognized local sections: ${plan.skipped}; they will stay untouched.`)+'\n':'')+
      F('Рекорды объединяются по лучшему результату. Опыт и валюта не складываются; мир Забытых земель, активная оборона и поход не изменятся. Продолжить?','Best records are merged. XP and currency are not added; the Forgotten Lands world, active defense and expeditions are untouched. Continue?');
    if(!confirm(message)){profileStatus('Импорт отменён. Ничего не изменено.','Import cancelled. Nothing changed.');return;}
    const outcome=applyBackup(storage,plan);
    if(outcome!=='ok'){
      if(outcome==='changed')profileStatus('Профиль изменился. Выбери файл ещё раз.','Profile changed. Select the file again.');
      else if(outcome==='rollback-failed')profileStatus('Хранилище переполнено или заблокировано. Часть улучшений могла сохраниться; исходный файл не изменён.','Storage is full or blocked. Some improvements may remain; the source file is unchanged.');
      else profileStatus('Не удалось сохранить копию. Старые данные восстановлены.','Could not save the backup. Previous data restored.');
      return;
    }
    if(plan.story==='restored'){fifthExpectedActive=storage.getItem(FIFTH_KEY);fifthMemory=readFifth(fifthExpectedActive);fifthStorageConflict=false;refreshStoryLaunch();}
    historyMemory=readHistory(storage.getItem(HISTORY_KEY));reloadLocalRecords();renderRecords();renderMastery();showResume();refreshStoryLaunch();
    if(transport&&lobbyExpedition){lobbyReady=false;lobbyPublish();}
    profileStatus(`Профиль восстановлен: ${plan.changes.length} разделов. Старые результаты не потеряны.`,`Profile restored: ${plan.changes.length} sections. Past results preserved.`);
  }catch{profileStatus('Не удалось прочитать или сохранить файл.','Could not read or save the file.');}
};
const fifthCopy=(stage:number):string=>fifthMission(stage)?fifthText(fifthMission(stage)!.intro):[
  F('В полночь лесной колокол ударил пять раз. Первый Капитан запустил заклятие, связавшее пять крепостей. Пока Бастион держится, выведи кузнеца и лекаря: их помощь изменит путь через перевал.',
    'At midnight the forest bell rang five times. The First Captain cast a spell binding five fortresses. Rescue the blacksmith and healer while the Bastion holds. Their help will determine your route through the pass.'),
  F('Зачисти две волны у Бастиона. Выжившие будут сопровождать караван в следующей главе.','Clear two attacks on the Bastion. The people you rescued will support the caravan in the next chapter.'),
  F('Иди рядом с караваном: вдали от героя или пока живы устроившие засаду враги он стоит. Следи за золотой меткой на мини-карте.',
    'Stay near the caravan. It stops if you move too far away or an ambush is still active. Follow the gold marker on the minimap.'),
  F('Отбей два нападения и победи ледяного хранителя. Кузнец или лекарь помогут, если ты вывел их из леса.',
    'Repel two attacks and defeat the Frost Keeper. The blacksmith or healer can help if you rescued them in the forest.'),
][stage]??F('Заклятие Первого Капитана разрушено. Пять крепостей пережили Пятый удар.','The First Captain’s spell is broken. The five fortresses survived the Fifth Strike.');
const storyStarters=[
  ['warrior','Меч и щит','Sword & shield'],
  ['archer','Стрелы издалека','Ranged arrows'],
  ['mage','Огонь и лёд','Fire & ice'],
] as const;
function renderQuickStart(){
  const section=$('quickStart');
  const show=!fifthMemory&&!savedRun()&&!savedRun(true)&&!nextRun()&&!readGauntlet(store().getItem(TITAN_GAUNTLET_ACTIVE_KEY))&&!(loadGrand()?.lastHero)&&!tutDone()&&!readHistory(store().getItem(HISTORY_KEY)).length&&!Object.keys(readAcademy(store().getItem(ACADEMY_KEY))).length&&!Object.keys(titanTrialRecord(store().getItem(TITAN_ACADEMY_KEY))).length&&!Object.keys(loadExpedition().heroes).length;
  section.hidden=!show;
  if(!show)return;
  T('quickStartKicker',F('Начало приключения · 7 глав','Start your adventure · 7 chapters'));
  T('quickStartTitle',F('Выбери героя и начни бой','Choose a hero and get into battle'));
  T('quickStartIntro',F('Спаси кузнеца, получи первый предмет и отправляйся в поход. Управление покажем прямо в бою.','Rescue the blacksmith, earn your first item and set out. Learn the controls as you play.'));
  T('quickStartModes',F('Другие режимы и все герои ↓','Other modes and all heroes ↓'));
  $('quickStartHeroes').replaceChildren(...storyStarters.map(([hero,ru,en])=>{
    const b=document.createElement('button');b.type='button';b.dataset.hero=hero;b.setAttribute('aria-label',F('Начать сюжет: ','Start story: ')+t(content.heroes[hero].name));
    const img=document.createElement('img');img.src=previews[hero];img.alt='';img.draggable=false;
    const name=document.createElement('b');name.textContent=t(content.heroes[hero].name);const role=document.createElement('small');role.textContent=F(ru,en);
    b.append(img,name,role);b.onclick=()=>{
      const previous=fifthMemory??readFifth(store().getItem(FIFTH_KEY));
      if(previous){if(!fifthMemory)fifthExpectedActive=store().getItem(FIFTH_KEY);fifthMemory=previous;refreshStoryLaunch();openFifth();return;}
      const p:FifthCheckpoint={version:1,guided:true,hero,stage:0,seed:Math.floor(Math.random()*1e9),smith:false,healer:false};
      fifthReplayReturn=null;rememberFifth(p);runFifth(p);
    };
    return b;
  }));
}
$('quickStartModes').onclick=()=>{$('fifthBtn').scrollIntoView({block:'start',behavior:'smooth'});$('fifthBtn').focus({preventScroll:true});};
addEventListener('lb-menu-refresh',renderQuickStart);
function refreshStoryLaunch(){
  renderQuickStart();dispatchEvent(new Event('lb-adventure-refresh'));
  const cp=fifthMemory,done=!!cp&&cp.stage>=FIFTH_TOTAL;
  const title=done?F('Пятый удар: итоги кампании','The Fifth Strike: campaign results'):
    cp?F('Продолжить сюжет «Пятый удар»','Continue The Fifth Strike'):F('Играть: сюжет «Пятый удар»','Play The Fifth Strike');
  $('fifthLaunchTitle').textContent=title;
  $('fifthBtn').setAttribute('aria-label',title);
  $('fifthBtn').dataset.resume=cp?'1':'0';
  const portrait=$('fifthResumePortrait') as HTMLImageElement,meta=$('fifthResumeMeta'),track=$('fifthResumeTrack');
  portrait.hidden=!cp||!previews[cp.hero];
  if(cp&&previews[cp.hero]&&portrait.getAttribute('src')!==previews[cp.hero])portrait.src=previews[cp.hero];
  meta.hidden=!cp;track.hidden=!cp;
  if(cp){
    const hero=t(content.heroes[cp.hero].name);
    const next=done?F('Финал пройден','Final chapter complete'):cp.sunken?fifthText(SUNKEN_NAME):cp.openingSaved?F('Кузнец спасён · лекарь ждёт','Blacksmith rescued · healer awaits'):fifthName(cp.stage);
    meta.textContent=[hero,next,F(`${cp.stage}/${FIFTH_TOTAL} этапов`,`${cp.stage}/${FIFTH_TOTAL} stages`)].filter(Boolean).join(' · ');
    $('fifthResumeFill').style.width=100*cp.stage/FIFTH_TOTAL+'%';
  }else{
    meta.textContent='';$('fifthResumeFill').style.width='0%';
  }
}
refreshStoryLaunch();
function rememberFifth(p:FifthCheckpoint|null){
  const previous=fifthMemory;
  const storage=store();
  fifthStorageConflict=storage.getItem(FIFTH_KEY)!==fifthExpectedActive;
  const saved=persistStorySelection(storage,previous,p,fifthExpectedActive);
  if(saved)fifthExpectedActive=p?JSON.stringify(p):null;
  if(!saved&&!p){fifthNotice=F('Не удалось сбросить историю. Сохранение оставлено.','Could not reset the story. Save kept.');return false;}
  fifthMemory=p;
  fifthStorageLimited=!canPersistRun()||!saved;
  if(p)storyMastery(p,true);
  refreshStoryLaunch();
  return !fifthStorageLimited;
}
function syncIdleStoryStorage(){
  if(fifth||fifthBreak)return false;
  const sync=reconcileIdleStory(fifthMemory,fifthExpectedActive,store().getItem(FIFTH_KEY));
  if(sync.kind==='conflict'){fifthStorageConflict=true;fifthStorageLimited=true;return false;}
  if(sync.kind==='updated'){
    fifthMemory=sync.memory;fifthExpectedActive=sync.expected;
    fifthStorageConflict=false;fifthStorageLimited=!canPersistRun();
    fifthNotice='';fifthLastReplay=null;fifthPracticeRetry=null;
    refreshStoryLaunch();return true;
  }
  return false;
}
function selectStoryHero(hero:string){
  if(!Object.hasOwn(content.heroes,hero)||fifth||fifthBreak)return;
  syncIdleStoryStorage();
  if(fifthMemory?.hero===hero){openFifth();return;}
  const next=storyForHero(store(),hero)??{version:1,guided:true,hero,seed:Math.floor(Math.random()*1e9),stage:0,smith:false,healer:false} satisfies FifthCheckpoint;
  // A failed switch must not leave the old hero's only in-memory checkpoint behind.
  const storage=store();
  fifthStorageConflict=storage.getItem(FIFTH_KEY)!==fifthExpectedActive;
  if(!persistStorySelection(storage,fifthMemory,next,fifthExpectedActive)){
    fifthNotice=F('Не удалось сохранить смену героя. Текущий герой не изменён.','Could not save hero switch. Current hero is unchanged.');
    openFifth();return;
  }
  fifthExpectedActive=JSON.stringify(next);fifthMemory=next;fifthStorageConflict=false;fifthStorageLimited=!canPersistRun();fifthNotice='';fifthLastReplay=null;fifthPracticeRetry=null;
  storyMastery(next,true);refreshStoryLaunch();openFifth();
}
function renderStoryRoster(p:FifthCheckpoint|null){
 const section=$('fifthHeroCampaigns'),pick=$('fifthHeroCampaignPick') as HTMLSelectElement;
 const rows=rosterWithActive(readStoryRoster(store().getItem(STORY_ROSTER_KEY))??emptyStoryRoster(),p);
 section.hidden=!!fifthBreak||!!fifthPracticeRetry||!!fifthLastReplay||!p&&!Object.keys(rows.heroes).length;
 if(section.hidden)return;
 T('fifthHeroCampaignTitle',F('Кампании героев','Hero campaigns')+' · '+Object.keys(rows.heroes).length+'/'+Object.keys(content.heroes).length);
 T('fifthHeroCampaignHint',F('Снаряжение, выборы и главы сохраняются отдельно.','Gear, choices and chapters are saved separately.'));
 T('fifthHeroCampaignSwitch',F('Выбрать героя','Select hero'));
 const before=pick.value;
 pick.replaceChildren(...Object.entries(content.heroes).map(([id,h])=>{
  const cp=rows.heroes[id];return new Option(t(h.name)+' · '+(cp?cp.stage+'/'+FIFTH_TOTAL+(cp.openingSaved?F(' · кузнец спасён',' · blacksmith rescued'):''):F('новая история','new story')),id);
 }));
 pick.value=p?.hero??(Object.hasOwn(content.heroes,before)?before:'warrior');
}
$('fifthHeroCampaignSwitch').onclick=()=>selectStoryHero(($('fifthHeroCampaignPick') as HTMLSelectElement).value);
function syncStarterChoice(){
  const value=fifthHero.value;
  Array.from($('fifthStarters').querySelectorAll<HTMLButtonElement>('button')).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hero===value)));
  T('fifthChosenHero',F('Герой: ','Hero: ')+t(content.heroes[value]?.name??''));
}
function renderStoryStarters(){
  T('fifthHeroLabel',F('Выбери стиль боя','Choose your fighting style'));
  T('fifthRosterTitle',F('Все герои','All heroes'));
  T('fifthRosterLabel',F('Герой','Hero'));
  $('fifthStarters').replaceChildren(...storyStarters.map(([id,ru,en])=>{
    const button=document.createElement('button');button.type='button';button.dataset.hero=id;
    const img=document.createElement('img');img.src=previews[id]??'';img.alt='';img.draggable=false;
    const name=document.createElement('b');name.textContent=t(content.heroes[id].name);
    const style=document.createElement('small');style.textContent=F(ru,en);
    button.append(img,name,style);button.onclick=()=>{fifthHero.value=id;syncStarterChoice();};return button;
  }));
  syncStarterChoice();
}
fifthHero.addEventListener('change',syncStarterChoice);
let selectedMarch:'main'|'flank'='main';
function renderFifthMarch(p:FifthCheckpoint|null){
 const stage=p?.stage??0,def=marchDef(stage),section=$('fifthMarchLabel'),cards=$('fifthMarchCards');
 section.hidden=!p||!def||!!p.sunken;
 selectedMarch=marchChoice(stage,p?.marches);
 if(section.hidden){cards.replaceChildren();return;}
 T('fifthMarchPrompt',F('Выбери маршрут обоза','Choose the convoy route'));
 const rows=[['main',F('Основная дорога','Main road'),F('Быстрее, меньше врагов. Следующий отряд в полном составе.','Faster, fewer enemies. The next enemy force stays intact.')],['flank',fifthText(def!.name),fifthText(def!.detail)]] as const;
 cards.replaceChildren(...rows.map(([value,title,detail])=>{
   const b=document.createElement('button');b.type='button';b.dataset.march=value;b.setAttribute('aria-pressed',String(selectedMarch===value));
   const name=document.createElement('b');name.textContent=title;const note=document.createElement('small');note.textContent=detail;b.append(name,note);
   b.onclick=()=>{selectedMarch=value;cards.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    $('fifthMapArt').innerHTML=fifthMapBriefing(stage,displayLocale()!=='ru-RU',{...p!,marches:{...p!.marches,[stage]:value}});
    ($('fifthMapBrief') as HTMLDetailsElement).open=true;
   };return b;
 }));
}
function renderFifthRouteCards(m:ReturnType<typeof fifthMission>,p:FifthCheckpoint|null,route:boolean){
  const tactical=!!m?.choice;
  const rows=tactical?[
    ['provisions',F('Взять припасы','Take supplies'),F(`+${suppliesGold(m!)} золота на старте этапа`,`+${suppliesGold(m!)} gold at the start`)],
    ['scouts',F('Послать разведчиков','Send scouts'),F('У первого отряда меньше здоровья','The opening enemies have less health')],
  ]:[
    ['short',F('Тропа кузнеца','Blacksmith’s shortcut'),F(`Обоз на ${Math.round((ESCORT_SHORT_SPEED/ESCORT_SHELTER_SPEED-1)*100)}% быстрее. Тяжёлый страж в последней засаде.`,`Caravan ${Math.round((ESCORT_SHORT_SPEED/ESCORT_SHELTER_SPEED-1)*100)}% faster. Armored guard in the final ambush.`)],
    ['sheltered',F('Тропа лекаря','Healer’s sheltered path'),F(`Засады легче. В бою рядом с обозом: +${Math.round(ESCORT_SHELTER_HEAL*100)}% ОЗ/с.`,`Lighter ambushes. In combat near caravan: +${Math.round(ESCORT_SHELTER_HEAL*100)}% HP/s.`)],
  ];
  fifthRoute.replaceChildren(...rows.map(([value,title])=>new Option(title,value)));
  fifthRoute.value=tactical?(p?.tactic??'provisions'):(p?.path??'short');
  $('fifthRouteCards').replaceChildren(...(tactical||route?rows.map(([value,title,detail])=>{
    const button=document.createElement('button');button.type='button';button.dataset.choice=value;
    button.setAttribute('aria-pressed',String(fifthRoute.value===value));
    const name=document.createElement('b');name.textContent=title;
    const note=document.createElement('small');note.textContent=detail;
    button.append(name,note);
    button.onclick=()=>{
      fifthRoute.value=value;
      $('fifthRouteCards').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      if(route&&p){$('fifthMapArt').innerHTML=fifthMapBriefing(p.stage,displayLocale()!=='ru-RU',{...p,path:value==='sheltered'?'sheltered':'short'});($('fifthMapBrief') as HTMLDetailsElement).open=true;}
    };
    return button;
  }):[]));
}
const frostTime=(ms:number)=>(ms/1000).toLocaleString(displayLocale(),{maximumFractionDigits:1})+F(' с','s');
const replayScoreText=(s:ReplayScore)=>F(`падений: ${s.falls} · ${frostTime(s.ms)}`,`falls: ${s.falls} · ${frostTime(s.ms)}`);
function storyChallengeLabel(goal:StoryChallengeGoal){
 const title=fifthMission(goal.stage)?.title??stages[goal.stage],name=title?F(title.ru,title.en):String(goal.stage+1);
 const reason={alternate:F('Новый маршрут','New route'),safer:F('Без падений','Flawless'),first:F('Новое испытание','New challenge'),retry:F('Реванш без падений','Flawless retry')}[goal.reason];
 const variant=campaignVariantName(goal.choice);
 return reason+' · '+name+(variant?' · '+variant:'');
}
function savedCampaignRecords(){try{return readCampaignRecords(store().getItem(STORY_CAMPAIGN_RECORD_KEY));}catch{return {};}}
function recordMainCampaignClear(b:FifthBattle){
 if(fifthCampaignRecorded||b.practice||b.checkpoint.sunken||detachedStoryStage!==null||fifthReplayReturn)return;
 fifthCampaignRecorded=true;
 const id=campaignRecordId(b.checkpoint,b.smith,b.healer);
 if(!id)return;
 const prev=b.checkpoint.openingRecap,score={falls:run.deaths+(prev?.falls??0),ms:Math.max(1,Math.round(b.g.tick*b.g.dt*1000)+(prev?.ms??0))};
 try{
   const next=improveCampaignRecord(savedCampaignRecords(),id,score);
   if(next){store().setItem(STORY_CAMPAIGN_RECORD_KEY,JSON.stringify({version:1,scores:next}));fifthCampaignBest=true;}
 }catch{}
}
function campaignVariantName(id:string){
 const names:Record<string,string>={same:'',short:F('тропа кузнеца','Blacksmith route'),sheltered:F('тропа лекаря','Healer route'),ridge:F('гребень','Ridge'),both:F('оба спасены','Both rescued'),smith:F('кузнец','Blacksmith'),healer:F('лекарь','Healer'),provisions:F('припасы','Supplies'),scouts:F('разведка','Scouts'),flank:F('обход','Flank'),'flank-provisions':F('обход + припасы','Flank + supplies'),'flank-scouts':F('обход + разведка','Flank + scouts')};
 return names[id]??'';
}
function savedReplayRecords(){try{return readReplayRecords(store().getItem(STORY_REPLAY_RECORD_KEY));}catch{return {};}}
function logReplayWin(p:FifthCheckpoint,score:ReplayScore){
  try{
    const id=replayRecordId(p),next=improveReplayRecord(savedReplayRecords(),id,score);
    if(!next)return false;
    store().setItem(STORY_REPLAY_RECORD_KEY,JSON.stringify({version:1,scores:next}));
    return true;
  }catch{return false;}
}

const SIEGE_PRACTICE_KEY='lb_siege_practice_v1';
const RIFT_PRACTICE_KEY='lb_rift_practice_v1';
function practiceResultDetails(stage:number){
  if(stage===6)return {
    title:F('Владыка разлома','Rift Lord'),key:RIFT_PRACTICE_KEY,
    tip:F('Когда появится красное кольцо, выйди из него и дождись вспышки, прежде чем атаковать.','When the red ring appears, step outside and wait for the flare before attacking.')
  };
  if(stage===9)return {
    title:F('Осадный сокрушитель','Siege Breaker'),key:SIEGE_PRACTICE_KEY,
    tip:F('Когда босс поднимает щит, обойди его и бей из зелёного сектора.','When the boss raises its shield, flank it and attack from the green sector.')
  };
  return {
    title:F('Ледяной титан','Frost Titan'),key:FROST_RECORD_KEY,
    tip:F('Вымани топот и выйди из красного круга. После промаха Титан получит больше урона.','Bait the stomp and leave the red circle. The Titan takes more damage after it misses.')
  };
}
function practiceBest(hero:string,key=FROST_RECORD_KEY){try{return readFrostRecords(store().getItem(key))[hero];}catch{return undefined;}}
function logPracticeWin(hero:string,ms:number,key=FROST_RECORD_KEY){
  try{
    const next=improveFrostRecord(readFrostRecords(store().getItem(key)),hero,ms);
    if(!next)return false;
    store().setItem(key,JSON.stringify({version:1,byHero:next}));return true;
  }catch{return false;}
}
function renderFifthRecap(){
  const battle=fifthBreak&&fifth?.g===game?fifth:null;
  $('fifthRecap').hidden=!battle;
  if(!battle)return;
  const g=battle.g,previous=battle.checkpoint.openingRecap,seconds=Math.max(0,Math.floor(g.tick*g.dt+(previous?.ms??0)/1000));
  const title=battle.checkpoint.sunken?fifthText(SUNKEN_NAME):fifthName(battle.checkpoint.stage);
  T('fifthRecapTitle',F('Итог: ','Result: ')+title);
  const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const pairs=[
    [F('Время боя','Battle time'),time],
    [F('Побеждено врагов','Enemies defeated'),(g.kills+(previous?.kills??0)).toLocaleString(displayLocale())],
    [F('Падений героя','Hero falls'),(run.deaths+(previous?.falls??0)).toLocaleString(displayLocale())],
  ];
  $('fifthRecapStats').replaceChildren(...pairs.map(([name,value])=>{
    const row=document.createElement('div'),label=document.createElement('dt'),number=document.createElement('dd');
    label.textContent=name;number.textContent=value;row.append(label,number);return row;
  }));
}
function renderReplayFollowups(){
  const parent=$('fifthReplayFollowup'),p=fifthLastReplay;
  parent.hidden=!p;
  if(!p){parent.replaceChildren();return;}
  parent.setAttribute('aria-label',F('Ещё раз пройти этап','Replay this stage again'));
  const labels={
    same:F('Повторить этот этап','Replay this stage'),short:F('Короткая тропа','Shortcut'),
    sheltered:F('Укрытая тропа','Sheltered route'),provisions:F('Припасы','Supplies'),scouts:F('Разведка','Scouts'),flank:F('Обход','Flank'),
    'flank-provisions':F('Обход: припасы','Flank: supplies'),'flank-scouts':F('Обход: разведка','Flank: scouts')
  };
  parent.replaceChildren(...fifthReplayFollowups(p).map((choice,i)=>{
    const button=document.createElement('button');button.type='button';button.dataset.followup=choice;
    if(i===0)button.className='go';
    button.textContent=choice==='same'?labels.same:
      (i===0?F('Ещё раз: ','Again: '):F('Попробовать: ','Try: '))+labels[choice];
    button.onclick=()=>runFifth(fifthReplayWithChoice(p,choice),false,p.stage);
    return button;
  }));
}
function renderFifthEnding(p:FifthCheckpoint|null){
  const section=$('fifthEnding'),ending=p?fifthEnding(p):null;
  section.hidden=!ending||!!fifthPracticeRetry||!!fifthLastReplay;
  const list=$('fifthEndingList');
  if(section.hidden||!ending){list.replaceChildren();return;}
  T('fifthEndingLabel',F('Как твои решения изменили поход','How your choices changed the journey'));
  const allies={
    none:F('Последний обоз дошёл без помощи союзников из леса.','The Last Convoy made it without help from the forest allies.'),
    smith:F('Спасён кузнец.','You rescued the blacksmith.'),
    healer:F('Спасён лекарь.','You rescued the healer.'),
    both:F('Спасены кузнец и лекарь.','You rescued the blacksmith and the healer.')
  };
  const help=ending.helped==='smith'?F('Кузнец укрепил колёса последнего обоза.','The blacksmith reinforced the Last Convoy’s wheels.'):
    ending.helped==='healer'?F('Лекарь помогал у последнего обоза.','The healer supported the Last Convoy.'):'';
  const effects={
    armory:F('Оружейная: меньше брони у тяжёлого стража в засаде на обоз.','Armory: less armor on the heavy guard in the convoy ambush.'),
    beacon:F('Четвёртый огонь: у паромщика открылась возможность выманить засаду.','Fourth beacon: you unlocked the option to draw out the Ferryman ambush.'),
    water:F('Запас воды: укрытия восстанавливали больше здоровья.','Reserve water: shelters restored more health.'),
    crossing:F('Сорванная засада: обоз на дороге домой не встретил катапульту у поста.','Ambush broken: no catapult at the guard post on the Road Home.'),
    reserve:F('Рассечённая колонна: во второй атаке финала не было катапульты.','Split column: no catapult in the finale’s second attack.'),
    anchor:F('Потайной якорь: у печати Капитана одним стражем меньше.','Hidden anchor: one fewer guard at the Captain’s ward.')
  };
  list.replaceChildren(...[[allies[ending.rescued],help].filter(Boolean).join(' '),...ending.effects.map(k=>effects[k])].map(line=>{
    const item=document.createElement('li');item.textContent=line;return item;
  }));
}
function openFifth(){
  syncIdleStoryStorage();renderFifthRecap();
  const p=fifthMemory, stage=p?.stage??0, m=fifthMission(stage), choice=m?.choice, pickRoute=!!(p?.stage===2&&p.smith&&p.healer);
  const reward=$('fifthReward') as HTMLSelectElement;
  $('fifthRewardLabel').hidden=!(p?.guided&&stage===1&&(p.smith||p.healer));
  $('fifthRewardPrompt').textContent=F('Выбери награду за спасение','Choose a rescue reward');
  const bootMods=content.items.find(i=>i.id==='boots')?.mods??{},helmMods=content.items.find(i=>i.id==='iron_helm')?.mods??{};
  const rewards=[
    ['boots',F('Сапоги','Boots'),F(`Бесплатно · +${bootMods.moveSpeed??0} к скорости бега`,`Free · +${bootMods.moveSpeed??0} move speed`)],
    ['iron_helm',F('Железный шлем','Iron Helm'),F(`Бесплатно · +${helmMods.armor??0} брони · +${helmMods.str??0} силы`,`Free · +${helmMods.armor??0} armor · +${helmMods.str??0} strength`)],
  ] as const;
  reward.replaceChildren(...rewards.map(([id,name])=>new Option(name,id)));
  reward.value=p?.openingReward??'boots';
  const cards=$('fifthRewardCards');
  cards.replaceChildren(...(!$('fifthRewardLabel').hidden?rewards.map(([id,name,detail])=>{
    const button=document.createElement('button');button.type='button';button.dataset.reward=id;
    button.setAttribute('aria-pressed',String(reward.value===id));
    const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.innerHTML=itemIcon(id);
    const title=document.createElement('b');title.textContent=name;
    const note=document.createElement('small');note.textContent=detail;
    button.append(icon,title,note);
    button.onclick=()=>{
      reward.value=id;
      cards.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    };
    return button;
  }):[]));
  const won=stage>=FIFTH_TOTAL;
  $('fifthOv').dataset.between=fifthBreak?'1':'0';
  $('fifthTitle').textContent=fifthBreak?
    fifthBreak.outcome==='lost'?F('Можно повторить','Try again'):
    fifthBreak.outcome==='replay'?fifthText(SUNKEN_NAME):
    won?F('Кампания пройдена','Campaign complete'):F('Этап пройден','Stage cleared'):
    F('Пятый удар','The Fifth Strike');
  $('fifthPractice').hidden=!!fifthBreak||!(p&&p.stage>=2&&p.carry&&!p.sunken);
  const best=p?practiceBest(p.hero):undefined;
  const siegeBest=p?practiceBest(p.hero,SIEGE_PRACTICE_KEY):undefined;
  const riftBest=p?practiceBest(p.hero,RIFT_PRACTICE_KEY):undefined;
  $('fifthRiftPractice').hidden=!!fifthBreak||!(p&&p.stage>=7&&p.carry&&!p.sunken);
  $('fifthRiftPractice').textContent=F('Тренировка: Владыка разлома','Practice: Rift Lord')+
    (riftBest?F(` · рекорд ${frostTime(riftBest)}`,` · best ${frostTime(riftBest)}`):'');
  $('fifthRiftPractice').title=F('Отдельный бой. Сюжетное сохранение не изменится.','Separate fight. The story save is unchanged.');
  $('fifthSiegePractice').hidden=!!fifthBreak||!(p&&p.stage>=7&&p.carry&&!p.sunken);
  $('fifthSiegePractice').textContent=F('Тренировка: Осадный сокрушитель','Practice: Siege Breaker')+
    (siegeBest?F(` · рекорд ${frostTime(siegeBest)}`,` · best ${frostTime(siegeBest)}`):'');
  $('fifthSiegePractice').title=F('Отдельный бой. Сюжетное сохранение не изменится.','Separate fight. The story save is unchanged.');
  $('fifthPractice').textContent=F('Тренировка: Ледяной титан','Practice: Frost Titan')+
    (best?F(` · рекорд ${frostTime(best)}`,` · best ${frostTime(best)}`):'');
  $('fifthPractice').title=F('Отдельный бой. Не меняет сюжет, золото и снаряжение.','Separate fight. Story, gold, and equipment are unchanged.');
  $('fifthExplore').hidden=!!fifthBreak||!(p&&p.stage>SUNKEN_STAGE);
  $('fifthExplore').textContent=fifthText(SUNKEN_NAME);
  const mapChapter=fifthMapChapter(stage);
  $('fifthMapBrief').hidden=won||!mapChapter||!!fifthPracticeRetry||!!fifthLastReplay;
  const isKeep=!!p?.sunken, english=displayLocale()!=='ru-RU';
  $('fifthMapTitle').textContent=isKeep?F('Карта: Затопленная крепость','Map: Sunken Keep'):
    F('Карта текущего этапа: ','Current mission map: ')+t(mapChapter?.name??'');
  $('fifthMapArt').innerHTML=$('fifthMapBrief').hidden?'':isKeep?sunkenKeepBriefing(english):fifthMapBriefing(stage,english,p?{...p,path:pickRoute?(p.path??'short'):p.path}:undefined);
  $('fifthKeepBrief').hidden=isKeep||stage<SUNKEN_STAGE||!!fifthBreak||!!fifthPracticeRetry||!!fifthLastReplay;
  $('fifthKeepTitle').textContent=F('Дополнительная карта: Затопленная крепость','Optional map: Sunken Keep');
  $('fifthKeepArt').innerHTML=$('fifthKeepBrief').hidden?'':sunkenKeepBriefing(english);
  renderFifthEnding(p);
  const ending=stage>=FIFTH_TOTAL?fifthMission(FIFTH_TOTAL-1)?.after:undefined;
  $('fifthIntro').textContent=p?.sunken?fifthText(SUNKEN_NAME)+'\n'+F('Три острова занял осадный резерв. Иди по мостам и зачисти все метки.','The siege reserve holds three islands. Cross the bridges and clear every marked site.'):(stage<FIFTH_TOTAL ? fifthChapter(stage)+' · '+fifthName(stage)+'\n' : '')+fifthCopy(stage)+(ending?'\n\n'+fifthText(ending):'');
  if(p?.openingSaved)$('fifthIntro').textContent=(fifthStorageLimited?F('Кузнец спасён. В этой вкладке можно продолжить с лекаря или забрать награду.','The blacksmith is rescued. In this tab, rescue the healer or claim the reward.'):F('Кузнец спасён: контрольная точка сохранена. Можно спасти лекаря или забрать награду и отправиться к Бастиону.','The blacksmith is rescued: checkpoint saved. Rescue the healer or claim the reward and head to the Bastion.'));
  const routeAid=p?marchAid(stage,p.marches):null;if(routeAid)$('fifthIntro').textContent+='\n\n'+fifthText(routeAid.description);
  const finaleAid=p?lastConvoyAid(p):null;
  if(finaleAid)$('fifthIntro').textContent+='\n\n'+(finaleAid==='smith'?
    F('Спасённый кузнец укрепил колёса: обоз идёт на 20% быстрее.','The rescued blacksmith reinforced the wheels: the convoy moves 20% faster.'):
    F('Спасённый лекарь снова с вами: в засадах его лечение рядом с обозом вдвое сильнее.','The rescued healer is back: healing near the caravan doubles during ambushes.'));
  if(p&&hasFourthBeacon(p))$('fifthIntro').textContent+='\n\n'+F('Четвёртый огонь выдаёт засаду на настиле. Можно выманить отряд до подхода обоза.','The fourth beacon reveals the causeway ambush. You can draw the patrol out before the convoy arrives.');
  if(p&&forgeArmoryAid(p))$('fifthIntro').textContent+='\n\n'+F('Ты зачистил оружейную. Тяжёлый страж во второй засаде остался без части брони.','You cleared the armory. The heavy guard in the second ambush lost part of its armor.');
  if(p&&oasisWaterAid(p))$('fifthIntro').textContent+='\n\n'+F('Запас воды уцелел: в убежищах восстановится 35% здоровья вместо 25%.','The reserve water is safe: shelters restore 35% health instead of 25%.');
  if(p&&roadHomeScouts(p))$('fifthIntro').textContent+='\n\n'+F('Ты сорвал засаду на переправе. У караульного поста не осталось катапульты, но дорогу держат стрелки.','You broke the ambush at the crossing. The guard post lost its catapult, but marksmen still hold the road.');
  if(p&&brokeSiegeReserve(p))$('fifthIntro').textContent+='\n\n'+F('Ты разбил резерв у ворот. Во второй атаке финала катапульту заменят стрелки.','You broke the reserve at the gate. Marksmen replace the catapult in the finale’s second attack.');
  if(p&&openedCaptainWard(p))$('fifthIntro').textContent+='\n\n'+F('Ты разрушил потайной якорь: у печати Капитана остался один страж вместо двух.','You broke the hidden anchor: the Captain’s ward has one guard instead of two.');
  $('fifthProgress').textContent=F(`Пройдено этапов: ${stage} из ${FIFTH_TOTAL} · 7 глав`,`Missions complete: ${stage} of ${FIFTH_TOTAL} · 7 chapters`);
  $('fifthProgress').textContent+=' · '+F(`звёзды: ${p?.stars?.length??0}/${FIFTH_BONUSES}`,`side objective stars: ${p?.stars?.length??0}/${FIFTH_BONUSES}`);
  $('fifthBonusLabel').hidden=!!p?.sunken||!m?.bonus;
  fifthBonus.checked=!!p?.bonusRequested;
  $('fifthBonusText').textContent=m?.bonus?F('Дополнительное поручение: ','Side objective: ')+fifthText(stage===SUNKEN_STAGE?SUNKEN_NAME:m.bonus.title)+' · +'+m.bonus.reward.toLocaleString(displayLocale())+F(' золота и звезда',' gold and a star'):'';
  if(stage===FOURTH_BEACON_STAGE&&m?.bonus)$('fifthBonusText').textContent+=' · '+F('Откроет ранний перехват засады у паромщика.','Unlocks an early intercept in the Ferryman escort.');
  if(stage===FORGE_ARMORY_STAGE&&m?.bonus)$('fifthBonusText').textContent+=' · '+F('Ослабляет тяжёлого стража в следующей засаде.','Weakens the heavy guard in the next convoy ambush.');
  if(stage===RESERVE_WATER_STAGE&&m?.bonus)$('fifthBonusText').textContent+=' · '+F('Следующие убежища восстановят 35% здоровья вместо 25%.','The next shelters restore 35% health instead of 25%.');
  if(stage===BROKEN_AMBUSH_STAGE&&m?.bonus)$('fifthBonusText').textContent+=' · '+F('Убирает катапульту с дороги обоза в «Дороге домой».','Removes a catapult from the convoy’s path in The Road Home.');
  if(stage===SIEGE_RESERVE_STAGE&&m?.bonus)$('fifthBonusText').textContent+=' · '+F('Убирает катапульту из второй атаки финала.','Removes the catapult from the finale’s second attack.');
  if(stage===HIDDEN_ANCHOR_STAGE&&m?.bonus)$('fifthBonusText').textContent+=' · '+F('В финале одним стражем у печати Капитана меньше.','Removes one guard from the Captain’s ward in the finale.');
  $('fifthJournal').hidden=!!fifthBreak;
  $('fifthJournalTitle').textContent=F('Главы кампании','Campaign chapters');
  const groups=new Map<string,{first:number;last:number}>();
  for(let i=0;i<FIFTH_TOTAL;i++){
    const key=fifthChapter(i), old=groups.get(key);
    if(old)old.last=i;else groups.set(key,{first:i,last:i});
  }
  const replayRecords=savedReplayRecords(),campaignRecords=savedCampaignRecords();
  const previouslyOpen=new Set(Array.from($('fifthJournalList').querySelectorAll<HTMLDetailsElement>('details[open]')).map(d=>d.dataset.chapter));
  $('fifthJournalList').replaceChildren(...Array.from(groups,([name,{first,last}])=>{
    const li=document.createElement('li'), complete=stage>last, current=stage>=first&&stage<=last;
    const section=document.createElement('details');section.dataset.chapter=String(first);
    section.open=current||previouslyOpen.has(String(first));
    const summary=document.createElement('summary');
    const total=last-first+1,done=Math.max(0,Math.min(total,stage-first));
    const clean=p?campaignCleanCount(campaignRecords,p.hero,first,last):0;
    summary.textContent=name+' · '+done+'/'+total+(clean?F(` · без падений ${clean}/${total}`,` · flawless ${clean}/${total}`):'');
    if(current)li.setAttribute('aria-current','step');
    if(complete)li.dataset.done='1';
    const list=document.createElement('ol');
    list.start=first+1;
    for(let i=first;i<=last;i++){
      const row=document.createElement('li');row.className='fifthMissionItem';
      const title=document.createElement('span');title.textContent=fifthName(i);
      const status=document.createElement('small');
      status.textContent=i<stage?F('Пройдено','Completed'):i===stage?F('Далее','Next'):F('Впереди','Upcoming');
      if(i===stage)row.setAttribute('aria-current','step');
      if(p?.stars?.includes(i))status.textContent+=' ★';
      if(i<stage&&marchChoice(i,p?.marches)==='flank')status.textContent+=' · '+fifthText(marchDef(i)!.name);
      row.append(title,status);
      if(p){
        const scores=campaignStageRecords(campaignRecords,p.hero,i);
        for(const {variant,score} of scores){
          const record=document.createElement('small');record.className='fifthCampaignBest';
          record.textContent=F('Кампания: ','Campaign: ')+(campaignVariantName(variant)?campaignVariantName(variant)+' · ':'')+
            (score.falls===0?F('Без падений','Flawless'):F(`Падений: ${score.falls}`,`Falls: ${score.falls}`))+' · '+frostTime(score.ms);
          row.append(record);
        }
      }
      const replay=storyReplayBase(p,i,readStoryEntries(store().getItem(STORY_SNAPSHOTS_KEY))??emptyStoryEntries());
      if(replay){
        const names={
          same:F('Повторить','Replay'),short:F('Повтор: короткая тропа','Replay: shortcut'),
          sheltered:F('Повтор: укрытая тропа','Replay: sheltered route'),
          provisions:F('Повтор: припасы','Replay: supplies'),scouts:F('Повтор: разведка','Replay: scouts'),flank:F('Повтор: обход','Replay: flank'),
          'flank-provisions':F('Обход: припасы','Flank: supplies'),'flank-scouts':F('Обход: разведка','Flank: scouts')
        };
        const variants=fifthReplayChoices(replay);
        const buttons=variants.map(choice=>{
          const again=document.createElement('button');
          again.type='button';again.className='fifthStageReplay';again.dataset.replay=String(i);again.dataset.replayChoice=choice;
          again.textContent=names[choice];
          again.setAttribute('aria-label',names[choice]+' · '+fifthName(i));
          const selected=fifthReplayWithChoice(replay,choice);
          const best=replayRecords[replayRecordId(selected)];
          again.title=replay.replayOrigin==='entry'?F('С оригинальным снаряжением в начале этапа, без наград.','Original entry gear, no rewards.'):F('С текущим снаряжением, без наград и изменения сюжета.','Current gear; no rewards or changes to story progress.');
          if(replay.replayOrigin==='entry')again.textContent+=' · '+F('оригинал','original');
          if(best){
            const score=document.createElement('span');score.className='fifthReplayBest';
            score.textContent=F('Лучший: ','Best: ')+replayScoreText(best);
            again.append(score);
            again.setAttribute('aria-label',again.getAttribute('aria-label')+' · '+score.textContent);
          }
          again.onclick=()=>{fifthReplayReturn=null;runFifth(selected,false,i);};
          return again;
        });
        if(variants.length>1){
          const picks=document.createElement('div');picks.className='fifthReplayChoices';
          picks.setAttribute('role','group');picks.setAttribute('aria-label',F('Вариант повтора: ','Replay option: ')+fifthName(i));
          picks.append(...buttons);row.append(picks);
        }else row.append(...buttons);
      }
      list.append(row);
    }
    section.append(summary,list);li.append(section);return li;
  }));
  $('fifthJournal').querySelector('.fifthReplayHint')?.remove();
  $('fifthJournal').querySelector('.fifthStoryChallenge')?.remove();
  if(p&&!fifthBreak){
    const challenge=storyChallengePlan(p.hero,p,campaignRecords,replayRecords,readStoryEntries(store().getItem(STORY_SNAPSHOTS_KEY))??emptyStoryEntries());
    if(challenge.available){
      const card=document.createElement('section');card.className='fifthStoryChallenge';
      const title=document.createElement('b');title.textContent=F('Варианты без падений: ','Flawless variants: ')+challenge.covered+'/'+challenge.available;card.append(title);
      const goal=challenge.next;
      if(goal){const button=document.createElement('button');button.type='button';button.dataset.storyChallenge=String(goal.stage);button.dataset.choice=goal.choice;button.textContent=storyChallengeLabel(goal);
        button.onclick=()=>{
          const fresh=storyChallengePlan(p.hero,readFifth(store().getItem(FIFTH_KEY)),savedCampaignRecords(),savedReplayRecords(),readStoryEntries(store().getItem(STORY_SNAPSHOTS_KEY))??emptyStoryEntries()).next;
          if(!fresh||fresh.stage!==goal.stage||fresh.choice!==goal.choice){openFifth();return;}
          fifthReplayReturn=null;runFifth(fresh.checkpoint,false,fresh.stage);
        };card.append(button);}
      else{const done=document.createElement('small');done.textContent=F('Все открытые варианты пройдены без падений.','All unlocked variants cleared flawlessly.');card.append(done);}
      $('fifthJournalList').before(card);
    }
  }
  if(p?.stage&&p.stage>0&&!fifthBreak){
    const replayHint=document.createElement('p');replayHint.className='fifthReplayHint';
    replayHint.textContent=F('Повторы сохраняют исходное снаряжение с момента входа, если оно записано. Для старых этапов используется текущий комплект. Награды и прогресс не меняются.','Replays use original entry equipment when recorded, otherwise current gear. Rewards and story progress remain unchanged.');
    $('fifthJournalList').before(replayHint);
  }
  renderReplayFollowups();
  $('fifthStatus').textContent=(fifthNotice||(!fifthStorageLimited?F('Контрольная точка сохраняется между этапами.','A checkpoint is saved between stages.'):'') )+(fifthStorageLimited?(fifthStorageConflict?F(' Другая вкладка изменила сохранение. Её прогресс не перезаписан. Перезагрузите игру, чтобы открыть сохранённую версию.',' Another tab changed the save. Its progress is safe. Reload to open the saved version.'):F(' Прогресс только в этой вкладке. Не закрывайте её.',' Progress lasts only in this tab. Do not close it.')):'');
  $('fifthPick').hidden=!!p;
  $('fifthRouteLabel').hidden=!!p?.sunken||!(pickRoute||choice);
  $('fifthRoutePrompt').textContent=choice?fifthText(choice.prompt):F('Маршрут каравана','Caravan route');
  renderFifthRouteCards(m,p,pickRoute);renderFifthMarch(p);
  $('fifthPlay').hidden=stage>=FIFTH_TOTAL;
  $('fifthPlay').textContent=fifthBreak?(fifthBreak.outcome==='lost'?F('Повторить этап','Retry stage'):F('Продолжить','Continue')):
    stage===0?(p?.openingSaved?F('Продолжить спасение','Continue rescue'):F('Играть: спасение кузнеца','Play: rescue the blacksmith')):F('Начать этап','Start stage');
  $('fifthReset').textContent=F('Начать заново','Restart story');$('fifthReset').hidden=!!fifthBreak||!p;
  $('fifthClose').textContent=F('В меню','Main menu');
  const current=fifthHero.value;
  fifthHero.replaceChildren(...Object.entries(content.heroes).map(([id,h])=>new Option(t(h.name),id)));
  if(current&&Object.hasOwn(content.heroes,current))fifthHero.value=current;
  if(!p)renderStoryStarters();
  renderStoryRoster(p);
  $('fifthRematch').hidden=!fifthPracticeRetry;
  T('fifthRematch',F('Повторить бой','Fight again'));
  $('fifthProgress').hidden=!!fifthPracticeRetry;
  if(fifthPracticeRetry){
    const details=practiceResultDetails(fifthPracticeRetry.stage);
    const best=practiceBest(fifthPracticeRetry.hero,details.key);
    T('fifthTitle',details.title);
    T('fifthIntro',fifthPracticeFell?F('На следующую попытку: ','For your next attempt: ')+details.tip:F('Результат тренировки','Practice result'));
    $('fifthProgress').hidden=best===undefined;
    if(best!==undefined)T('fifthProgress',F('Личный рекорд: ','Personal best: ')+frostTime(best));
    T('fifthClose',F('К главам','Back to chapters'));
    for(const id of ['fifthPractice','fifthSiegePractice','fifthRiftPractice','fifthExplore','fifthMapBrief','fifthJournal','fifthPlay','fifthReset','fifthRouteLabel','fifthMarchLabel','fifthRewardLabel','fifthBonusLabel'])
      $(id).hidden=true;
  }
  $('fifthOv').hidden=false;$('start').inert=true;showFifthCountdown();
  const followup=$('fifthReplayFollowup').querySelector('button');
  if(!$('fifthEnding').hidden){
    $('fifthOv').querySelector<HTMLElement>('.realmCard')?.scrollTo(0,0);
    $('fifthTitle').focus({preventScroll:true});
  }else (followup??$(fifthPracticeRetry?'fifthRematch':stage<FIFTH_TOTAL?'fifthPlay':'fifthClose')).focus();
}
function closeFifth(){
  $('fifthOv').hidden=true;$('start').inert=false;$('fifthBtn').focus();
}
function clearFifthBattle(){
  activeGauntletFight=null;
  fifthBreak=null;detachedStoryStage=null;fifthReplayReturn=null;storyAimRing=null;
  fifth=null;game=null;acc=0;joy=null;shopOpen=null;
  document.body.classList.remove('fifthActive','academyActive');
  $('fifthObjective').hidden=true;$('pauseOv').hidden=true;
  $('start').hidden=false;$('end').hidden=true;setPaused(false);showResume();
}
function leaveFifth(){clearFifthBattle();openFifth();}
function showFifthCountdown(){
  const seconds=fifthBreak?.remaining;
  $('fifthAuto').hidden=seconds==null;
  $('fifthHold').hidden=seconds==null;
  if(seconds!=null){
    T('fifthAuto',F(`Следующий этап через ${Math.ceil(seconds)} с`,`Next stage in ${Math.ceil(seconds)}s`));
    T('fifthHold',F('Не спешить','Wait here'));
  }
}
function showFifthBreak(outcome:'won'|'lost'|'replay'){
  const p=fifthMemory,stage=p?.stage??0, incoming=fifthMission(stage);
  const decision=(p?.guided&&stage===1&&(p.smith||p.healer))||(stage===2&&p?.smith&&p.healer)||!!incoming?.choice||!!incoming?.bonus||!!marchDef(stage);
  // Hold for a choice or a chapter boundary. Within a chapter, keep the action moving.
  const sameChapter=fifth&&p&&fifthChapter(fifth.checkpoint.stage)===fifthChapter(stage);
  fifthBreak={outcome,remaining:outcome==='won'&&stage<FIFTH_TOTAL&&!decision&&sameChapter?5:null};
  paused=true;setAudioPaused(true);acc=0;joy=null;shopOpen=shopWant=null;touches.clear();pendingTap=null;pinch=null;
  $('shop').hidden=true;$('pauseOv').hidden=true;$('fifthObjective').hidden=true;
  openFifth();
}
function finishFifth(){
  if(!fifth||fifthBreak)return;
  if(fifth.academy){
    if(activeGauntletFight){finishGauntlet(fifth,activeGauntletFight);return;}
    if(fifth.regionalBoss){
      const hero=fifth.checkpoint.hero,boss=fifth.regionalBoss,tier=fifth.regionalTier,won=fifth.result==='won',ms=Math.max(1,Math.round(fifth.g.tick*fifth.g.dt*1000));
      selectedRegionalTier=tier;let gained=0,masteryGain=0;
      if(won){
        const collection=isCrystalTrial(boss)?crystalRegionalCollection:regionalCollection,old=readRegionalCurrent(),before=collection(old,hero).stars,beforeMastery=journeyProgress(readMastery(),hero,readJourneySources()).crystal,next=regionalWin(old,hero,boss,ms,tier);
        if(next){regionalMemory=next;try{store().setItem(REGIONAL_ACADEMY_KEY,JSON.stringify({version:1,best:next}));}catch{academyStorageFailed=true;}}
        gained=collection(readRegionalCurrent(),hero).stars-before;masteryGain=journeyProgress(readMastery(),hero,readJourneySources()).crystal-beforeMastery;
        academyNotice=regionalTierLabel(tier)+' · '+F('Победа за ','Victory in ')+frostTime(ms)+(next?F(' · новый рекорд!',' · new best!'):'');
      }else academyNotice=fifth.result==='lost'?F('Испытание не пройдено. Попробуй выйти из опасной зоны вовремя.','Trial not cleared. Try escaping the danger zone in time.'):F('Испытание завершено досрочно.','Trial left early.');
      regionalFollowup={hero,boss,tier,won,gained,masteryGain};
      clearFifthBattle();masterySelect.value=hero;renderMastery();openAcademy();academyPicker.value=hero;renderAcademy();$('academyRegionalFollowup').scrollIntoView({block:'nearest'});return;
    }
    if(fifth.titanBoss){const hero=fifth.checkpoint.hero,boss=fifth.titanBoss,ms=Math.max(1,Math.round(fifth.g.tick*fifth.g.dt*1000));
      if(fifth.result==='won'){const before=journeyProgress(readMastery(),hero,readJourneySources()).titans,next=titanTrialWin(readTitanCurrent(),hero,boss,ms);if(next){titanMemory=next;try{store().setItem(TITAN_ACADEMY_KEY,JSON.stringify({version:1,best:next}));}catch{academyStorageFailed=true;}}academyNotice=F('Победа над титаном за ','Titan defeated in ')+frostTime(ms)+(next?F(' · новый рекорд!',' · new best!'):'');const gained=journeyProgress(readMastery(),hero,readJourneySources()).titans-before;if(gained>0)academyNotice+=F(` · Путь героя +${gained} ОМ`,` · Hero journey +${gained} MP`);}
      else academyNotice=F('Испытание титана не пройдено. Попробуй другую тактику.','Titan trial not cleared. Try another tactic.');
      clearFifthBattle();masterySelect.value=hero;renderMastery();openAcademy();return;
    }
    const stage=academyStage(fifth.checkpoint.stage)!,hero=fifth.checkpoint.hero;
    if(fifth.result==='won'){
      const before=journeyProgress(readMastery(),hero,readJourneySources()).academy,ms=Math.max(1,Math.round(fifth.g.tick*fifth.g.dt*1000)),next=academyWin(readAcademyCurrent(),hero,stage,ms);
      if(next){academyMemory=next;try{store().setItem(ACADEMY_KEY,JSON.stringify({version:3,best:next}));}catch{academyStorageFailed=true;}}
      academyNotice=F('Победа за ','Victory in ')+frostTime(ms)+(next?F(' · новый рекорд!',' · new best!'):'');
      const gained=journeyProgress(readMastery(),hero,readJourneySources()).academy-before;if(gained>0)academyNotice+=F(` · Путь героя +${gained} ОМ`,` · Hero journey +${gained} MP`);
    }else academyNotice=fifth.result==='lost'?F('Испытание не пройдено. Попробуй другую тактику.','Trial failed. Try a different tactic.'):F('Испытание прервано. Рекорд не изменился.','Trial left. Your record is unchanged.');
    clearFifthBattle();openAcademy();return;
  }
  if(detachedStoryStage!==null){
    const label=fifthName(detachedStoryStage);
    if(fifth.result==='won'){
      const score={falls:run.deaths,ms:Math.max(1,Math.round(fifth.g.tick*fifth.g.dt*1000))};
      const best=logReplayWin(fifth.checkpoint,score);
      fifthNotice=F(`Повтор пройден: ${label}. `,`Replay cleared: ${label}. `)+replayScoreText(score)+'. '+
        (best?F('Личный рекорд в этом варианте. ','Personal best for this option. '):'');
    }else fifthNotice=F(`Повтор завершён: ${label}. `,`Replay ended: ${label}. `);
    fifthNotice+=F('Сюжет и награды не изменились.','Story progress and rewards are unchanged.');
    fifthLastReplay=fifth.checkpoint;
    leaveFifth();return;
  }
  if(fifth.practice){
    fifthPracticeFell=fifth.result==='lost';
    if(fifth.result==='won'){
      fifthPracticeRetry=fifth.checkpoint;
      const ms=Math.max(1,Math.round(fifth.g.tick*fifth.g.dt*1000));
      const siege=fifth.practiceBoss==='siege_breaker',rift=fifth.practiceBoss==='rift_lord';
      const best=logPracticeWin(fifth.checkpoint.hero,ms,practiceResultDetails(fifth.checkpoint.stage).key);
      fifthNotice=(siege?F(`Сокрушитель повержен за ${frostTime(ms)}.`,`Siege Breaker defeated in ${frostTime(ms)}.`):
        rift?F(`Владыка разлома повержен за ${frostTime(ms)}.`,`Rift Lord defeated in ${frostTime(ms)}.`):F(`Титан повержен за ${frostTime(ms)}.`,`Titan defeated in ${frostTime(ms)}.`))+
        (best?F(' Новый личный рекорд!',' New personal best!'):'')+
        F(' Прогресс сюжета не изменился.',' Story progress is unchanged.');
    }else {
      if(fifth.result==='lost')fifthPracticeRetry=fifth.checkpoint;
      fifthNotice=F('Тренировка окончена. Прогресс сюжета не изменился.','Practice ended. Story progress is unchanged.');
    }
    leaveFifth();return;
  }
  if(fifthReplayReturn){
    const base=fifthReplayReturn;fifthReplayReturn=null;
    const earned=fifth.bonusDone&&!base.stars?.includes(SUNKEN_STAGE);
    const carry=earned?base.carry?.map(s=>({...s,gold:s.gold+(fifth!.mission?.bonus?.reward??0)})):base.carry;
    if(earned)rememberFifth({...base,carry,stars:[...(base.stars??[]),SUNKEN_STAGE]});
    fifthNotice=fifth.bonusDone?F('Крепость зачищена.','The keep is clear.'):F('Экспедиция завершена. Сюжетный прогресс сохранён.','Trip ended. Story progress is unchanged.');
    showFifthBreak('replay');return;
  }
  const next=fifth.nextCheckpoint();
  const mission=fifth.mission;
  fifthNotice=next?(next.stage>=FIFTH_TOTAL?F('Кампания пройдена.','Campaign complete.'):
    [mission?.after?fifthText(mission.after):!(mission)?F('Этап пройден. Снаряжение и золото сохранены.','Stage cleared. Gear and gold carried over.'):'',
      mission?F(`Награда: +${(mission.reward+(fifth.bonusDone?mission.bonus?.reward??0:0)).toLocaleString(displayLocale())} золота.`,`Reward: +${(mission.reward+(fifth.bonusDone?mission.bonus?.reward??0:0)).toLocaleString(displayLocale())} gold.`):''].filter(Boolean).join(' ')):
    F('Этап не пройден. Можно начать с той же контрольной точки.','Stage failed. Retry from the same checkpoint.');
  if(next&&fifth.intercepts){
    const gold=fifth.intercepts*INTERCEPT_GOLD;
    fifthNotice+=' '+F(`Перехваты: +${gold} золота.`,`Intercept bonuses: +${gold} gold.`);
  }
  if(next){recordMainCampaignClear(fifth);if(fifthCampaignBest)fifthNotice+=' '+F('Личный результат кампании сохранён.','Personal campaign record saved.');rememberFifth(next);}
  showFifthBreak(next?'won':'lost');
}
let quickLearnGame:Game|null=null,quickLearnTick=-1;
const shortStoryScreen=matchMedia('(pointer:coarse) and (max-height:400px) and (orientation:landscape)');
function storySuggestedSkill(b:FifthBattle):SkillKey|undefined{
  const g=b.g,h=g.hero;
  if(b.openingGuided||h.points<=0||!g.w.alive[g.heroId]||fifthBreak||g.state!=='playing')return;
  return h.def.skillOrder.find((key):key is SkillKey=>KEYS.includes(key as SkillKey)&&canLearn(h,key,g.c));
}
let academyTargetGame:Game|null=null,academyAim:{boss:AcademyTarget|null;support:AcademyTarget|null}={boss:null,support:null},academyPress:{key:'boss'|'support';target:AcademyTarget|null;game:Game|null}|null=null;
function renderAcademyTargetControls(b:FifthBattle,danger:boolean){
 const g=b.g,enabled=b.academy&&b.practice&&!b.result;academyTargetGame=enabled?g:null;academyAim=enabled?academyTargets(g,b.boss):{boss:null,support:null};
 for(const key of ['boss','support'] as const){
  const el=$(key==='boss'?'academyTargetBoss':'academyTargetAdd') as HTMLButtonElement,target=academyAim[key];el.hidden=!target;
  el.disabled=!target||danger||paused||!!shopOpen||mapExpanded;
  if(!target)continue;
  const def=g.c.enemies[g.enemyTypes[g.w.type[target.id]]],focused=g.focusedEnemy()===target.id;
  const label=key==='boss'?F('К боссу','To boss'):target.kind==='healer'?F('К лекарю','To healer'):F('К свите','To add');
  T(el.id,focused?F('✓ ','✓ ')+label:label);el.classList.toggle('on',focused);
  const full=label+' · '+(def?t(def.name):F('Враг','Enemy'));
  if(el.title!==full){el.title=full;el.setAttribute('aria-label',full);}
 }
}
for(const key of ['boss','support'] as const){
 const el=$(key==='boss'?'academyTargetBoss':'academyTargetAdd') as HTMLButtonElement;
 el.addEventListener('pointerdown',()=>{academyPress={key,target:academyAim[key],game:academyTargetGame};});
 el.addEventListener('pointercancel',()=>{academyPress=null;});
 el.addEventListener('click',e=>{
  const rendered=academyAim[key],pressed=academyPress;academyPress=null;
  const g=game,b=fifth;if(el.disabled||!g||!b||b.g!==g||!b.academy||!b.practice||g!==academyTargetGame||paused||shopOpen||mapExpanded||dodgeWarning(g)||!rendered)return;
  if(e.detail>0&&pressed&&(pressed.key!==key||pressed.game!==g||pressed.target?.id!==rendered.id||pressed.target?.gen!==rendered.gen))return;
  const fresh=academyTargets(g,b.boss)[key];if(!fresh||fresh.id!==rendered.id||fresh.gen!==rendered.gen||!liveAcademyTarget(g,fresh))return;
  groundGuide=null;shopWant=null;sendCmd({t:'attack',target:fresh.id});
 });
}
const storyControls:Record<StoryControl,string>={healer:'fifthGoHealer',intercept:'fifthIntercept',guard:'fifthGoGuard',siege:'fifthTargetSiege',escort:'fifthCatchWagon'};
type StoryPress={game:Game;action:StoryAction|null};
const storyRendered=new Map<StoryControl,StoryPress>(),storyPressed=new Map<StoryControl,StoryPress>();
function bindStoryControl(key:StoryControl){
 const el=$(storyControls[key]);
 el.addEventListener('pointerdown',()=>{
   const shown=storyRendered.get(key);storyPressed.delete(key);
   if(shown&&!el.hidden)storyPressed.set(key,shown);
 });
 el.addEventListener('pointercancel',()=>storyPressed.delete(key));
 el.addEventListener('click',e=>{
   const pressed=storyPressed.get(key),shown=storyRendered.get(key);storyPressed.delete(key);
   const b=fifth,g=game;
   if(!b||!g||b.g!==g||paused||shopOpen||mapExpanded||el.hidden||!shown||shown.game!==g)return;
   if(key==='intercept'&&b.checkpoint.stage===3&&dodgeWarning(g))return;
   const fresh=storyControlAction(b,key);
   // A fresh keyboard activation needs no pointer-down. Physical clicks do:
   // the label and target must still describe the same action on release.
   if(!sameStoryAction(shown.action,fresh)||e.detail>0&&(!pressed||pressed.game!==g||!sameStoryAction(pressed.action,fresh))){
     tip(F('Цель изменилась. Нажми ещё раз.','Target changed. Tap again.'),1.5);return;
   }
   if(!fresh)return;
   if(fresh.kind==='ambush')goStoryObjective(fresh.point);
   else if('target' in fresh){groundGuide=null;shopWant=null;sendCmd({t:'attack',target:fresh.target.id});}
   else goStoryObjective(fresh.point,key==='healer'?b.optionalHealer??undefined:undefined);
 });
}
for(const key of Object.keys(storyControls) as StoryControl[])bindStoryControl(key);
let passPrepGame:Game|null=null,passPrepKey='',passPrepOffer:QuickBuyChoice|null=null;
function passPrepQuote(b:FifthBattle){
 const g=b.g;
 if(!b.passPreparing||!g.inPlaza())return null;
 const k=JSON.stringify([g.gold,g.hero.items,g.hero.backpack,g.hero.itemLevels,g.hero.level,g.hero.skills,g.hero.statBuys,g.hero.pointStats,g.hero.bookStats,g.equipmentStyle,g.atShop('forge',true),g.atShop('arcane',true)]);
 if(passPrepGame!==g||passPrepKey!==k){passPrepGame=g;passPrepKey=k;passPrepOffer=pickPassPrep(g);}
 return passPrepOffer;
}
type PassPrepIntent={game:Game;item:string;cost:number;kind:string};
let prepShown:PassPrepIntent|null=null,prepPressed:PassPrepIntent|null=null,prepBuyTick=-1,prepBuyGame:Game|null=null;
const prepButton=$('fifthPrepareGear');
prepButton.addEventListener('pointerdown',()=>{prepPressed=prepShown;});
prepButton.addEventListener('pointercancel',()=>{prepPressed=null;});
prepButton.addEventListener('click',e=>{
 const pressed=prepPressed,shown=prepShown;prepPressed=null;
 const b=fifth,g=game;if(!b||!g||b.g!==g||!shown||shown.game!==g||paused||shopOpen||mapExpanded||!b.passPreparing)return;
 const choice=passPrepQuote(b);
 if(!choice||choice.item.id!==shown.item||choice.cost!==shown.cost||choice.kind!==shown.kind||
   e.detail>0&&(!pressed||pressed.game!==g||pressed.item!==shown.item||pressed.cost!==shown.cost||pressed.kind!==shown.kind)||prepBuyGame===g&&prepBuyTick===g.tick)return;
 prepBuyGame=g;prepBuyTick=g.tick;
 sendCmd({t:'buy',plaza:true,item:choice.item.id,...(choice.keep?{keep:choice.keep}:{})});
});
function renderFifthHud(b:FifthBattle){
  $('fifthStorageWarning').hidden=!fifthStorageLimited||b.practice||detachedStoryStage!==null;
  T('fifthStorageWarning',fifthStorageConflict?F('Сохранение в другой вкладке. Перезагрузите игру.','Save changed in another tab. Reload the game.'):F('Прогресс только в этой вкладке.','Progress lasts only in this tab.'));
  const stage=b.checkpoint.stage;
  const m=b.mission;
  T('fifthStage',detachedStoryStage!==null?F('Повтор · ','Replay · ')+fifthName(detachedStoryStage):b.practice?(b.regionalBoss?F('Региональный босс: ','Regional boss: ')+F(regionalName(b.regionalBoss).ru,regionalName(b.regionalBoss).en)+' · '+regionalTierLabel(b.regionalTier):b.titanBoss?(activeGauntletFight?F(`Марафон ${activeGauntletFight.cleared+1}/5: `,`Gauntlet ${activeGauntletFight.cleared+1}/5: `):F('Испытание титана: ','Titan trial: '))+t(HUNT_BOSS_NAMES[b.titanBoss].ru):b.practiceBoss==='siege_breaker'?F('Тренировка: Осадный сокрушитель','Practice: Siege Breaker'):b.practiceBoss==='rift_lord'?F('Тренировка: Владыка разлома','Practice: Rift Lord'):F('Тренировка: Ледяной титан','Practice: Frost Titan')):b.checkpoint.sunken?fifthText(SUNKEN_NAME):fifthName(stage));
  const refugeHeal=Math.round(100*(REFUGE_HEAL_SHARE+(oasisWaterAid(b.checkpoint)?RESERVE_WATER_HEAL_EXTRA:0)));
  const keepTarget=b.checkpoint.sunken?keepEncounters[b.wave-1]:undefined;
  const status=keepTarget?`${b.wave}/${keepEncounters.length} · ${fifthText(keepTarget.label)} · `+
    (b.remaining()?F(`Врагов: ${b.remaining()}`,`Enemies: ${b.remaining()}`):F('Подойди к метке по мостам.','Follow the bridges to the marker.')):m&&b.bonusActive&&m.bonus?[fifthPrimarySaved?F('Основной бой сохранён.','Main battle saved.'):'',fifthText(m.bonus.objective),b.ward?F('Освободи голубую печать','Break the blue ward'):b.remaining()?F(`Врагов: ${b.remaining()}`,`Enemies: ${b.remaining()}`):F('Подойди к зелёной метке','Approach the green marker')].filter(Boolean).join(' · ')
   :m? [fifthText(m.objective), m.kind==='escort'?F(b.remaining()?'Устрани засаду':'Держись рядом с караваном',b.remaining()?'Clear the ambush':'Stay near the caravan'):
     b.ward?F('Босс под печатью. Зачисти голубую метку и удерживай её.','The boss is warded. Clear the blue marker and hold it.'):
     b.remaining()?F(`Врагов: ${b.remaining()}`,`Enemies: ${b.remaining()}`):(m.kind==='capture'&&b.site)?F('Удерживай отмеченную точку','Hold the marked point'):
     m.kind==='refuge'&&b.site?F(`Подойди к метке · восстановится ${refugeHeal}% здоровья`,`Approach the marker · restore ${refugeHeal}% health`):
     m.kind==='assault'&&b.site?F('Подойди к метке','Approach the marker'):F(`Готовься: ${Math.ceil(b.wait)} с`,`Starts in ${Math.ceil(b.wait)}s`)].join(' · ')
   :stage===0?F(`Зачисти метки и подойди к уцелевшим: ${b.supports()}/2 · ${Math.ceil(b.clock)} с`,
    `Clear the markers and approach the survivors: ${b.supports()}/2 · ${Math.ceil(b.clock)}s`)
    :stage===2?F((b.routeName==='short'?'Короткая тропа кузнеца':b.routeName==='sheltered'?'Укрытая тропа лекаря':'Дорога по гребню')+
      (b.remaining()?' · Устрани засаду':' · Держись рядом с караваном'),
      (b.routeName==='short'?'Blacksmith’s shortcut':b.routeName==='sheltered'?'Healer’s sheltered path':'Ridge road')+
      (b.remaining()?' · Clear the ambush':' · Stay near the caravan'))
    :F(`Нападение ${b.wave}/${stage===1?2:3}`,`Attack ${b.wave}/${stage===1?2:3}`)+(b.remaining()?F(` · врагов ${b.remaining()}`,` · ${b.remaining()} enemies`):F(` · готовься ${Math.ceil(b.wait)} с`,` · starts in ${Math.ceil(b.wait)}s`));
  const warning=b.defenseWarning,incoming=b.incomingAttack,defenseTarget=b.firstDefenseTarget,passWarning=b.passWarning,passTarget=b.passTarget;
  const attackPreview=incoming?[
    fifthText(incoming.label)+F(` · через ${Math.ceil(b.wait)} с`,` · in ${Math.ceil(b.wait)}s`),
    incoming.siege?F(`Катапульт: ${incoming.siege}`,`Catapults: ${incoming.siege}`):'',
    incoming.boss?F('В отряде босс','Boss in the attack'):''
  ].filter(Boolean).join(' · '):null;
  const defense=stage===1?(warning?[
    F(`${fifthText(warning.name)} · атака через ${Math.ceil(b.wait)} с.`,`${fifthText(warning.name)} · attack in ${Math.ceil(b.wait)}s.`),
    warning.siege?F('Катапульта бьёт издали. Перехвати её, пока прикрытие не дошло до ворот.','The catapult hits from afar. Intercept it before its escort reaches the gate.'):
      F('Гончая бежит первой. Перехват до линии у ворот: +75 золота.','The hound leads the rush. Intercept before the gate line: +75 gold.')
  ].join(' '):F(
    `Атака ${b.wave}/2 · врагов ${b.remaining()}. ${b.defenseSiege?'Катапульта бьёт по Бастиону. Перехвати катапульту первой.':b.interceptBreached?'Враг пересёк линию. Отбей атаку.':'Удержи врагов за линией у ворот.'}`,
    `Attack ${b.wave}/2 · enemies: ${b.remaining()}. ${b.defenseSiege?'The catapult is targeting the Bastion. Intercept the catapult first.':b.interceptBreached?'An enemy crossed the line. Repel the attack.':'Keep enemies outside the gate line.'}`))+
    (b.intercepts?F(` Получено: +${b.intercepts*INTERCEPT_GOLD} золота.`,` Earned: +${b.intercepts*INTERCEPT_GOLD} gold.`):''):null;
  const passText=stage===3&&!b.practice?(b.passPreparing?F(`Подготовка: ${Math.ceil(b.wait)} с · экипировка ${b.g.hero.items.length}/9. Купи предметы или начни бой.`,`Prepare: ${Math.ceil(b.wait)}s · equipment ${b.g.hero.items.length}/9. Buy gear or start battle.`):passWarning?
    passWarning.boss?F(`Ледяной Титан появится через ${Math.ceil(b.wait)} с. Подготовься к удару.`,`Frost Titan arrives in ${Math.ceil(b.wait)}s. Prepare to dodge.`):
    F(`Нападение ${b.wave+1}/3 · через ${Math.ceil(b.wait)} с. Перехвати врагов.`,`Attack ${b.wave+1}/3 · in ${Math.ceil(b.wait)}s. Intercept enemies.`):
    F(`Нападение ${b.wave}/3 · врагов ${b.remaining()}`,`Attack ${b.wave}/3 · ${b.remaining()} enemies`)):null;
  const escort=b.escortStatus, ferry=b.ferryAmbush;
  const escortText=escort?F(`Путь ${escort.leg}/${escort.total} · `,`Route ${escort.leg}/${escort.total} · `)+(
    escort.state==='ambush'?F(`Караван ждёт: врагов ${escort.enemies}`,`Caravan stopped: ${escort.enemies} enemies`):
    escort.state==='waiting'?F(`Караван ждёт тебя · ${Math.round(escort.distance)} м`,`Caravan is waiting · ${Math.round(escort.distance)} m`):
    escort.state==='fallen'?F('Караван ждёт возрождения','Caravan is waiting for you to respawn'):
    F('Караван идёт. Держись рядом.','Caravan moving. Stay close.'))+
    (escort.state==='ambush'&&b.wave===2&&forgeArmoryAid(b.checkpoint)?F(` · У тяжёлого стража −${ARMORY_ARMOR_REDUCTION} брони`,` · Heavy guard: −${ARMORY_ARMOR_REDUCTION} armor`):'')+
    (escort.state==='ambush'&&b.wave===3&&roadHomeScouts(b.checkpoint)?F(' · Катапульта разбита у переправы',' · Catapult lost at the crossing'):'')+
    (escort.fieldAid?F(' · Лекарь помогает в бою',' · Healer is helping in combat'):
      escort.finaleAid==='smith'&&escort.state==='moving'?F(' · Колёса кузнеца: +20% к ходу обоза',' · Blacksmith wheels: +20% wagon speed'):''):null;
  const convoyProgress=$('fifthConvoyProgress') as HTMLProgressElement;
  convoyProgress.hidden=!escort;
  if(escort){
    if(convoyProgress.max!==escort.total)convoyProgress.max=escort.total;
    if(convoyProgress.value!==escort.leg)convoyProgress.value=escort.leg;
    const label=F('Путь каравана','Caravan route progress');
    if(convoyProgress.getAttribute('aria-label')!==label)convoyProgress.setAttribute('aria-label',label);
  }
  const capture=b.captureStatus;
  const captureText=capture?F(`Точка ${capture.step}/${capture.total} · `,`Point ${capture.step}/${capture.total} · `)+(
    capture.guards?F(`Убери стражей: ${capture.guards}`,`Defeat the guards: ${capture.guards}`):
    capture.nearby?F('Оставайся внутри круга, пока шкала не заполнится','Stay inside the ring until the bar fills'):
    F('Путь свободен. Войди в зелёный круг','Area clear. Enter the green ring')):null;
  const captureBar=$('fifthCaptureProgress') as HTMLProgressElement;
  captureBar.hidden=!capture||capture.guards>0;
  if(capture){
    const v=Math.round(capture.progress*100), label=F('Захват точки','Capture progress');
    if(captureBar.value!==v)captureBar.value=v;
    if(captureBar.getAttribute('aria-label')!==label)captureBar.setAttribute('aria-label',label);
  }
  $('fifthGoCapture').hidden=!b.readySite;
  T('fifthGoCapture',capture?F('К точке','Move to point'):F('К метке','Move to marker'));
  const boss=b.boss&&b.alive(b.boss)?b.boss:null;
  const ward=b.wardStatus;
  const danger=!!boss&&dodgeWarning(b.g);
  renderAcademyTargetControls(b,danger);
  const lateSiege=b.mission&&!b.bonusActive&&!ward&&!danger&&!!b.g.w.alive[b.g.heroId]?b.defenseSiege:null;
  $('fifthTargetSiege').hidden=!lateSiege;
  T('fifthTargetSiege',F('Атаковать катапульту','Target catapult'));
  const bossId=boss?b.g.enemyTypes[b.g.w.type[boss.id]]:null;
  const titan=bossId==='frost_titan',exposed=titan&&boss?b.g.storyTitanOpening(boss.id):0;
  const siege=boss&&bossId==='siege_breaker'?b.g.storySiegePanel(boss.id):null;
  const charged=!!ward&&!ward.guards&&b.stormTargetsWard;
  const echo=b.g.storyCaptainEcho?.mark;
  const captainOpen=boss?b.g.storyCaptainOpening(boss.id):0;
  const fireRing=b.g.storyRiftMark();
  const bog=bossId==='bog_matron'?b.g.storyBog:null;
  const bogSnared=!!bog&&bog.snareUntil>b.g.tick;
  const cue=fireRing?(danger?F('Владыка разжигает огненное кольцо. Выйди из круга!','The Rift Lord is stoking a fire ring. Leave the circle!'):
    F('Не заходи в огненное кольцо до вспышки.','Stay outside the fire ring until it flares.')):echo?(danger?F('Отголосок Капитана! Уйди из отмеченного места.','Captain’s echo! Leave the marked spot.'):
    F('Не возвращайся в красный круг до удара.','Stay outside the red circle until the echo strikes.')):
    captainOpen>0?F(`Капитан открыт! +25% урона героем · ${Math.ceil(captainOpen)} с`,`Captain exposed! +25% hero damage · ${Math.ceil(captainOpen)}s`):
    danger?(charged?F('Молния метит в печать! Выйди из красного круга.','Lightning is targeting the ward! Leave the red circle.'):
    bog?F('Выйди из круга: он замедлит гончих, которые в нём останутся.','Leave the circle: hounds left inside will be slowed.'):
    b.g.canDodge()?F('Удар близко! Уклоняйся за красный круг.','Impact soon! Dodge out of the red circle.'):
    F('Удар близко! Выходи из красного круга.','Impact soon! Move out of the red circle.')):
    bogSnared?F('Гончие увязли: двигайся или добивай их.','The hounds are bogged down: move or finish them off.'):
    b.stormOpenedWard?F('Молния разбила печать. Теперь босс уязвим.','Lightning broke the ward. The boss is vulnerable.'):ward?(
    ward.guards?F(`Босс защищён. Стражей у голубой печати: ${ward.guards}.`,`Boss protected. Blue ward guards: ${ward.guards}.`):
    ward.nearby?F('Держи печать, пока не заполнится шкала.','Hold the ward until the bar fills.'):
    charged?F('Не стой под молнией: она разобьёт печать.','Stay clear of the lightning: it will break the ward.'):
    bossId==='storm_regent'?F('Удержи печать или наведи на неё молнию и отойди.','Hold the ward, or bait lightning onto it and move away.'):
    F('Стражи побеждены. Встань на голубую метку.','Guards defeated. Stand on the blue marker.')):
    exposed>0?F(`Титан открыт! +30% урона героем · ${Math.ceil(exposed)} с`,`Titan exposed! +30% hero damage · ${Math.ceil(exposed)}s`):
    titan?F('Вымани удар титана и выйди из красного круга. Промах откроет его для контратаки.','Bait the Titan’s stomp and leave the red circle. A miss opens a counterattack.'):

    siege?siege.rear?F('Ты за щитом. Бей: броня не защищает от удара с тыла.','You are behind the shield. Strike from the rear to bypass its armor.'):
      F(`Щит поднят · ${Math.ceil(siege.seconds)} с. Обойди в зелёный сектор или подожди.`,`Shield up · ${Math.ceil(siege.seconds)}s. Flank into the green sector or wait.`):
    bossId==='siege_breaker'?F('Выходи из красных кругов. Когда поднимет щит, обходи с тыла.','Leave red circles. When the shield rises, flank from the rear.'):(b.titanBoss||b.regionalBoss)&&boss?F(codexAdvice(codexRoster[(b.regionalBoss??b.titanBoss)!])[1]?.ru??'',codexAdvice(codexRoster[(b.regionalBoss??b.titanBoss)!])[1]?.en??''):'';
  const cueMode=danger?'danger':ward?'ward':exposed>0||captainOpen>0||siege?.rear||b.stormOpenedWard||bogSnared?'opening':siege?'shield':'';
  if($('fifthObjective').dataset.bossCue!==cueMode)$('fifthObjective').dataset.bossCue=cueMode;
  $('fifthBossCue').hidden=!cue;T('fifthBossCue',cue);
  $('fifthGoWard').hidden=danger||!ward?.eligible||ward.nearby||ward.guards>0;
  T('fifthGoWard',F('К печати','Move to ward'));
  const wardBar=$('fifthWardProgress') as HTMLProgressElement;
  wardBar.hidden=!ward||!!ward.guards;
  if(ward){
    const v=Math.round(ward.progress*100),label=F('Открытие голубой печати','Opening the blue ward');
    if(wardBar.value!==v)wardBar.value=v;
    if(wardBar.getAttribute('aria-label')!==label)wardBar.setAttribute('aria-label',label);
  }
  const escortAction=storyControlAction(b,'escort');
  $('fifthCatchWagon').hidden=!escortAction;
  T('fifthCatchWagon',escortAction?.kind==='ambush'?F('К засаде','Move to ambush'):escortAction?.kind==='attack'?
    F('Атаковать врага','Attack enemy'):escort?.far?F('Догнать караван','Catch up to caravan'):F('К каравану','Move to caravan'));
  const skill=danger?undefined:storySuggestedSkill(b);
  $('fifthLearn').hidden=!skill;
  if(skill){
    const name=t(names[b.g.ability(skill)!.id]??b.g.ability(skill)!.id);
    const next=(b.g.hero.skills[skill]??0)+1;
    T('fifthLearn',F(`Умение: ${name} ${next}`,`Skill: ${name} ${next}`));
  }
  const guide=b.openingGuided,firstGuard=b.openingGuard;
  const firstAbility=b.g.ability('Q'),firstGap=firstGuard?b.g.w.gap(b.g.heroId,firstGuard.id):Infinity;
  const canFirstCast=!!firstGuard&&!!firstAbility?.effects&&firstGap<=Math.max(3,b.g.w.range[b.g.heroId]+1)&&b.g.cds.Q<=0;
  $('fifthGoGuard').hidden=!firstGuard;
  T('fifthGoGuard',firstGap<=b.g.w.range[b.g.heroId]+.5?F('Атаковать стража','Attack guard'):F('К стражу','Approach guard'));
  $('fifthFirstCast').hidden=!canFirstCast;
  T('fifthFirstCast',F('Умение: ','Ability: ')+t(names[firstAbility?.id??'']??firstAbility?.id??''));
  const mobile=matchMedia('(pointer: coarse)').matches;
  const guideText=!b.openingMoved?(mobile?F('Первый бой: коснись земли или нажми «К стражу». Таймера пока нет.','First fight: tap the ground or choose Approach guard. No timer yet.'):F('Первый бой: кликни по земле или нажми «К стражу». Таймера пока нет.','First fight: click the ground or choose Approach guard. No timer yet.')):
    b.openingGuardAlive?(mobile?F('Победи стража: коснись врага или используй первое умение.','Defeat the guard: tap the enemy or use your first ability.'):F('Победи стража: кликни по врагу. Умение — клавиша 1.','Defeat the guard: click the enemy. Use ability 1.')):
      F('Враг побеждён. Подойди к кузнецу у золотой метки.','Enemy defeated. Approach the blacksmith at the gold marker.');
  const healer=b.healerRescue;
  const healerGoal=healer?healer.remaining?
    F(`Лекарь: стражей ${healer.remaining}`,`Healer: ${healer.remaining} guards`):
    F('Лекарь свободен — подойди к нему','Healer free — approach to rescue'):null;
  const compactJourney=shortStoryScreen.matches&&!b.practice&&(stage<=1||!!escort||b.passPreparing);
  $('fifthObjective').dataset.journey=compactJourney?'1':'0';
  const compactIntro=compactJourney&&stage===0?(guide?(!b.openingMoved?
    F('Коснись земли или потяни слева.','Tap the ground or drag on the left.'):
    b.openingGuardAlive?F('Коснись врага, чтобы атаковать.','Tap the enemy to attack.'):
      F('Подойди к кузнецу у золотой метки.','Approach the blacksmith at the gold marker.')):
    b.supports()?F(`Спасено: ${b.supports()}/2 · ${healerGoal??F("К кузнецу","Find the blacksmith")} · ${Math.ceil(b.clock)} с`,`Rescued: ${b.supports()}/2 · ${healerGoal??F("К кузнецу","Find the blacksmith")} · ${Math.ceil(b.clock)}s`):
      F(`Зачисти золотые метки · ${Math.ceil(b.clock)} с`,`Clear the gold markers · ${Math.ceil(b.clock)}s`)):null;
  $('fifthObjective').dataset.guide=guide?'1':'0';
  T('fifthTask',compactIntro??(b.academy?F(`Одна жизнь · осталось ${Math.max(0,Math.ceil(ACADEMY_LIMIT-b.g.tick*b.g.dt))} с · победи босса`,`One life · ${Math.max(0,Math.ceil(ACADEMY_LIMIT-b.g.tick*b.g.dt))}s left · defeat the boss`):b.practice?F(`Победи босса · ${frostTime(Math.floor(b.g.tick*b.g.dt)*1000)}. Сюжет не изменится.`,`Defeat the boss · ${frostTime(Math.floor(b.g.tick*b.g.dt)*1000)}. Story is unchanged.`):guide?guideText:stage===0&&b.supports()?F(`Спасено: ${b.supports()}/2. ${healerGoal??""}. Лекарь будет лечить у Бастиона и откроет запасной путь каравану. Можно уйти сейчас · ${Math.ceil(b.clock)} с`,`Rescued: ${b.supports()}/2. ${healerGoal??""}. The healer restores health near the Bastion and unlocks a second caravan route. You can leave now · ${Math.ceil(b.clock)}s`):defense??passText??attackPreview??(ferry?F('Четвёртый огонь: засада отмечена голубым.','Fourth beacon: the ambush is marked in blue.')+(ferry.ready?' '+F('Её можно выманить.','You can draw it out.'):''):escortText)??captureText??status));
  const prep=passPrepQuote(b);
  prepShown=prep?{game:b.g,item:prep.item.id,cost:prep.cost,kind:prep.kind}:null;
  prepButton.hidden=!prep;
  if(prep){const health=Math.round(prep.delta.hp??0),armor=Math.round((prep.delta.armor??0)*10)/10;
    T('fifthPrepareGear',F(`Купить ${t(prep.item.name)} · ${prep.cost} з.`,`Buy ${t(prep.item.name)} · ${prep.cost} g`));
    prepButton.title=[health?F(`+${health} ОЗ`,`+${health} HP`):'',armor?F(`+${armor} брони`,`+${armor} armor`):''].filter(Boolean).join(' · ');
  }
  $('fifthCallAttack').hidden=!incoming&&!ferry?.ready&&!b.passPreparing;
  T('fifthCallAttack',b.passPreparing?F('Начать бой','Start battle'):ferry?.ready?F('Выманить засаду','Draw out ambush'):F('Начать атаку','Start the attack'));
  $('fifthIntercept').hidden=(!warning&&!defenseTarget&&!passWarning&&!passTarget)||(stage===3&&danger);
  T('fifthIntercept',warning||passWarning?F('К месту атаки','Move to intercept'):
    b.defenseSiege?F('Атаковать катапульту','Attack catapult'):
    passTarget&&boss?passTarget.id===boss.id?F('Атаковать Титана','Attack Titan'):F('Убрать свиту','Clear guards'):
    F('Перехватить врага','Intercept enemy'));
  $('fifthSkipGuide').hidden=!guide;
  T('fifthSkipGuide',compactJourney?F('Без подсказок','Skip tips'):F('Пропустить подсказки','Skip tips'));
  $('fifthGoSmith').hidden=!b.openingSmith;
  T('fifthGoSmith',F('К кузнецу','Move to blacksmith'));
  $('fifthGoHealer').hidden=!healer;
  T('fifthGoHealer',healer?.target?F('Атаковать стража лекаря','Attack healer guard'):healer?.remaining?F('К лекарю','Move to healer'):F('Спасти лекаря','Rescue healer'));
  for(const key of Object.keys(storyControls) as StoryControl[]){
    storyRendered.set(key,{game:b.g,action:$(storyControls[key]).hidden?null:storyControlAction(b,key)});
  }
  $('fifthEvac').hidden=!b.bonusActive&&(stage!==0||(!b.supports()&&b.clock>105));
  T('fifthEvac',b.bonusActive?F('Уйти без звезды','Leave without the star'):b.supports()?(b.checkpoint.guided?(compactJourney?F('К награде','Reward'):F('Забрать награду','Claim reward')):(compactJourney?F('Эвакуация','Evacuate'):F('Увести спасённых','Evacuate survivors'))):F('Отступить без спасённых','Retreat without rescues'));
}
function fifthMarkerScreen(m:Marker,project?:(x:number,y:number)=>{x:number;y:number}){
  const g=game!;
  const at=project?project(m.x,m.y):view3d&&r3d?r3d.project(m.x,m.y,1):
    {x:W/2+(m.x-g.w.x[g.heroId])*scale(),y:H/2+(m.y-g.w.y[g.heroId])*scale()};
  const inset=W<600?58:88;
  return {at,x:Math.max(inset,Math.min(W-inset,at.x)),y:Math.max(111,Math.min(H-(W<600?166:119),at.y))};
}
function drawRaidPanels(c:CanvasRenderingContext2D,g:Game,project:(x:number,y:number)=>{x:number;y:number}){
  const panels=g.raidPanels();if(!panels.length)return;
  c.save();c.setTransform(dpr,0,0,dpr,0,0);
  for(const p of panels){
    const angle=Math.atan2(-p.dy,-p.dx),side=Math.acos(.32);
    c.strokeStyle='#b9f0a4';c.fillStyle=p.rear?'#9ce78168':'#9ce78138';c.lineWidth=2;
    for(const r of [5.4,2.5])for(let i=0;i<=24;i++){
      const t=angle+side*(r<3?1-2*i/24:2*i/24-1),at=project(p.x+r*Math.cos(t),p.y+r*Math.sin(t));
      if(r>3&&i===0){c.beginPath();c.moveTo(at.x,at.y);}else c.lineTo(at.x,at.y);
    }
    c.closePath();c.fill();c.stroke();
  }
  c.restore();
}
function drawFifthMarkers(c:CanvasRenderingContext2D,project:(x:number,y:number)=>{x:number;y:number}){
  if(!fifth)return;
  const labels:Record<Marker['label'],string>={
    smith:F('Кузнец','Blacksmith'),healer:F('Лекарь','Healer'),wagon:F('Караван','Caravan'),boss:F('Противник','Boss'),site:F('Цель','Objective'),ward:F('Печать','Ward'),attack:F('Нападение','Attack'),siege:F('Катапульта','Catapult')
  };
  c.save();c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.font='bold 13px system-ui';c.lineWidth=3;
  if(fifth.checkpoint.stage===1&&!fifthBreak){
    const g=fifth.g,x=g.w.x[g.bastionId],y=g.w.y[g.bastionId];
    c.save();c.strokeStyle=fifth.interceptBreached?'#bdb8a580':'#f2cb73bb';c.lineWidth=2;c.setLineDash([7,5]);c.beginPath();
    for(let i=0;i<=48;i++){
      const a=i*2*Math.PI/48,p=project(x+INTERCEPT_RADIUS*Math.cos(a),y+INTERCEPT_RADIUS*Math.sin(a));
      if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);
    }
    c.stroke();c.restore();
  }
  const capture=fifth.captureStatus, ward=fifth.wardStatus, zone=ward??capture;
  if(zone&&!fifthBreak){
    const radius=ward?BOSS_WARD_RADIUS:CAPTURE_RADIUS;
    const ring=(fraction:number)=>{
      const steps=36,n=Math.ceil(steps*fraction);
      c.beginPath();for(let i=0;i<=n;i++){
        const a=-Math.PI/2+Math.PI*2*Math.min(i/steps,fraction);
        const at=project(zone.point.x+radius*Math.cos(a),zone.point.y+radius*Math.sin(a));
        if(i)c.lineTo(at.x,at.y);else c.moveTo(at.x,at.y);
      }c.stroke();
    };
    c.save();c.strokeStyle=ward?'#88dfffe3':zone.guards?'#f6b5639e':'#97e5a6bf';c.lineWidth=2;c.setLineDash(zone.guards?[5,5]:[]);
    ring(1);if(zone.progress>0){c.setLineDash([]);c.strokeStyle=ward?'#c4f4ff':'#d8ffb0';c.lineWidth=4;ring(zone.progress);}
    c.restore();
  }
  const boss=fifth.boss,shield=boss?fifth.g.storySiegePanel(boss.id):null;
  if(shield&&!fifthBreak){
    const angle=Math.atan2(-shield.dy,-shield.dx),side=Math.acos(.32);
    c.save();c.strokeStyle='#b9f0a4';c.fillStyle=shield.rear?'#9ce78152':'#9ce78130';c.lineWidth=2;
    for(const r of [5.2,2.5]){
      const reverse=r<3;
      for(let i=0;i<=24;i++){
        const t=angle+side*(reverse?1-2*i/24:2*i/24-1);
        const at=project(shield.x+r*Math.cos(t),shield.y+r*Math.sin(t));
        if(!reverse&&!i){c.beginPath();c.moveTo(at.x,at.y);}else c.lineTo(at.x,at.y);
      }
    }
    c.closePath();c.fill();c.stroke();c.restore();
  }
  for(const m of fifth.markers()){
    const {at,x,y}=fifthMarkerScreen(m,project);
    const off=Math.hypot(x-at.x,y-at.y)>8;
    if(fifth.academy&&m.label==='boss'&&!off)continue; // the boss model and HUD already name the target
    if(off){
      const a=Math.atan2(at.y-y,at.x-x),ux=Math.cos(a),uy=Math.sin(a);
      c.fillStyle=m.color;c.strokeStyle='#18131f';
      c.beginPath();c.moveTo(x+ux*15,y+uy*15);c.lineTo(x+ux*5-uy*6,y+uy*5+ux*6);
      c.lineTo(x+ux*5+uy*6,y+uy*5-ux*6);c.closePath();c.stroke();c.fill();
    }
    c.fillStyle=m.color;c.strokeStyle='#18131f';
    if(m.label==='wagon'){
      c.save();c.translate(x,y);c.lineWidth=2;
      const k=off ? .72 : view3d ? 1.06 : 1.15;c.scale(k,k);
      c.fillStyle='#77462f';c.fillRect(-14,-5,28,10);c.strokeRect(-14,-5,28,10);
      c.fillStyle='#f3c672';c.beginPath();c.moveTo(-11,-4);c.lineTo(-7,-12);c.lineTo(7,-12);c.lineTo(11,-4);c.closePath();c.fill();c.stroke();
      for(const q of [-8,8]){c.fillStyle='#bc9263';c.beginPath();c.arc(q,5,4,0,Math.PI*2);c.fill();c.stroke();}
      c.restore();c.fillStyle=m.color;
    }else{c.beginPath();c.moveTo(x,y-7);c.lineTo(x+7,y);c.lineTo(x,y+7);c.lineTo(x-7,y);c.closePath();c.fill();c.stroke();}
    const label=m.name?fifthText(m.name):labels[m.label];const rise=m.label==='wagon'?18:12;
    c.strokeText(label,x,y-rise,140);c.fillText(label,x,y-rise,140);
  }
  c.restore();
}
let academyMemory:AcademyRecords={},academyNotice='';
let activeGauntletFight:GauntletRun|null=null,gauntletFallback:GauntletRun|null|undefined,gauntletBestMemory:GauntletRecords={},gauntletFriend:GauntletShare|null=null;
try{gauntletFriend=parseGauntletShare(new URL(location.href).searchParams.get(GAUNTLET_SHARE_PARAM));}catch{}
function readActiveGauntlet(){if(gauntletFallback!==undefined)return gauntletFallback;try{return readGauntlet(store().getItem(TITAN_GAUNTLET_ACTIVE_KEY));}catch{return null;}}
function writeActiveGauntlet(run:GauntletRun|null){try{if(run)store().setItem(TITAN_GAUNTLET_ACTIVE_KEY,JSON.stringify({version:1,...run}));else store().removeItem(TITAN_GAUNTLET_ACTIVE_KEY);gauntletFallback=undefined;}catch{gauntletFallback=run;academyStorageFailed=true;}dispatchEvent(new Event('lb-adventure-refresh'));}
function readGauntletBest(){let saved:GauntletRecords={};try{saved=gauntletRecords(store().getItem(TITAN_GAUNTLET_KEY));}catch{academyStorageFailed=true;}return mergeGauntletRecords(saved,gauntletBestMemory);}
function writeGauntletBest(scores:GauntletRecords){gauntletBestMemory=scores;try{store().setItem(TITAN_GAUNTLET_KEY,JSON.stringify({version:1,best:scores}));}catch{academyStorageFailed=true;}}
function launchGauntlet(run:GauntletRun){const boss=nextGauntletBoss(run);if(!boss||run.phase!=='ready')return;academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(titanCheckpoint(run.hero,boss),true,null,true,boss,run);}
function finishGauntlet(trial:FifthBattle,run:GauntletRun){
 const current=readActiveGauntlet(),g=trial.g,boss=trial.titanBoss,hero=run.hero;
 if(!current||JSON.stringify(current)!==JSON.stringify(run)){academyNotice=F('Контрольная точка изменилась в другой вкладке. Результат не записан.','Checkpoint changed in another tab. Result not recorded.');}
 else if(trial.result==='won'&&boss){
  const next=advanceGauntlet(run,boss,Math.max(0,Math.min(1,g.w.hp[g.heroId]/g.w.maxHp[g.heroId])),Math.max(0,Math.min(1,g.mana/g.maxMana())),Math.max(1,Math.min(180000,Math.round(g.tick*g.dt*1000))));
  if(next){const best=readGauntletBest(),improved=betterGauntlet(next.score,best[hero]);if(improved)writeGauntletBest({...best,[hero]:next.score});writeActiveGauntlet(next.next);
   academyNotice=next.next?F(`Побед ${next.score.cleared}/5. Выбери отдых перед следующим титаном.`,`${next.score.cleared}/5 defeated. Choose a rest before the next Titan.`):F('Все пять титанов повержены! ','All five Titans defeated! ')+frostTime(next.score.ms)+(improved?F(' · новый рекорд!',' · new best!'):'');
  }else academyNotice=F('Не удалось записать бой. Контрольная точка сохранена.','Could not record the fight. Checkpoint retained.');
 }else if(trial.result==='lost'){writeActiveGauntlet(null);academyNotice=F(`Герой пал. Марафон завершён: ${run.cleared}/5. Рекорд сохранён.`,`Hero fell. Gauntlet ended: ${run.cleared}/5. Best score preserved.`);}
 else academyNotice=F('Марафон сохранён перед боем. Можно вернуться к нему.','Gauntlet saved before the fight. You can return.');
 clearFifthBattle();openAcademy();academyPicker.value=hero;renderAcademy();$('titanGauntletPanel').scrollIntoView({block:'nearest'});
}
function renderGauntletPanel(hero:string,titans:TitanRecords){
 const panel=$('titanGauntletPanel'),active=readActiveGauntlet(),best=readGauntletBest()[hero],unlocked=gauntletUnlocked(hero,titans),invited=gauntletFriend?.hero===hero;
 panel.replaceChildren();
 const heading=document.createElement('h3');heading.textContent=F('Марафон титанов','Titan gauntlet');panel.append(heading);
 const p=(text:string)=>{const x=document.createElement('p');x.textContent=text;panel.append(x);};
 const btn=(key:string,label:string,action:()=>void,disabled=false)=>{const x=document.createElement('button');x.type='button';x.dataset.gauntlet=key;x.textContent=label;x.disabled=disabled;x.onclick=action;panel.append(x);};
 p(F('Пять боёв подряд. Одна жизнь, ОЗ и мана переносятся, перезарядки сбрасываются. Контрольная точка перед каждым боем остаётся в этом браузере.','Five consecutive fights. One life; HP and mana carry over, cooldowns reset. Checkpoint before each fight stays in this browser.'));
 p(best?F(`Рекорд: ${best.cleared}/5 · `,`Best: ${best.cleared}/5 · `)+frostTime(best.ms)+F(` · ОЗ ${Math.round(best.hp/100)}%`,` · HP ${Math.round(best.hp/100)}%`):F('Рекорда пока нет.','No record yet.'));
 if(active&&active.hero!==hero){p(F('Продолжается марафон: ','Active gauntlet: ')+t(content.heroes[active.hero].name));btn('switch',F('Вернуться к этому герою','Return to that hero'),()=>{academyPicker.value=active.hero;renderAcademy();});return;}
 if(!active){btn('start',invited?F('Принять вызов друга','Accept friend challenge'):unlocked?F('Начать марафон','Start gauntlet'):F('Победи трёх разных титанов для доступа','Defeat three different Titans to unlock'),()=>{if(readActiveGauntlet())return;const next=startGauntlet(hero,readTitanCurrent(),gauntletFriend?.hero);if(next){writeActiveGauntlet(next);launchGauntlet(next);}},!unlocked&&!invited);return;}
 const boss=nextGauntletBoss(active)!;
 p(F(`Пройдено ${active.cleared}/5 · ОЗ ${Math.round(active.hp/100)}% · Мана ${Math.round(active.mana/100)}%`,`Cleared ${active.cleared}/5 · HP ${Math.round(active.hp/100)}% · Mana ${Math.round(active.mana/100)}%`));
 p(F('Следующий: ','Next: ')+F(HUNT_BOSS_NAMES[boss].ru,HUNT_BOSS_NAMES[boss].en));
 if(active.phase==='rest'){const choose=(rest:GauntletRest)=>{const current=readActiveGauntlet();if(!current||current.hero!==hero||current.cleared!==active.cleared)return;const next=restGauntlet(current,rest);if(next){writeActiveGauntlet(next);launchGauntlet(next);}};
  btn('heal',F(`ОЗ +${GAUNTLET_HP_REST/100}% → ${Math.round(Math.min(GAUNTLET_FULL,active.hp+GAUNTLET_HP_REST)/100)}%`,`HP +${GAUNTLET_HP_REST/100}% → ${Math.round(Math.min(GAUNTLET_FULL,active.hp+GAUNTLET_HP_REST)/100)}%`),()=>choose('heal'));
  btn('mana',F(`Мана +${GAUNTLET_MANA_REST/100}% → ${Math.round(Math.min(GAUNTLET_FULL,active.mana+GAUNTLET_MANA_REST)/100)}%`,`Mana +${GAUNTLET_MANA_REST/100}% → ${Math.round(Math.min(GAUNTLET_FULL,active.mana+GAUNTLET_MANA_REST)/100)}%`),()=>choose('mana'));
 }else btn('continue',F('Продолжить бой','Continue fight'),()=>{const current=readActiveGauntlet();if(current&&current.hero===hero&&current.phase==='ready')launchGauntlet(current);});
 btn('abandon',F('Завершить марафон','Abandon gauntlet'),()=>{if(confirm(F('Завершить текущий марафон? Личный рекорд останется.','Abandon this gauntlet? Your best score remains.'))){writeActiveGauntlet(null);renderAcademy();}});
}


function renderGauntletShare(hero:string){
 const panel=$('gauntletShareContent'),details=$('gauntletSharePanel') as HTMLDetailsElement,own=readGauntletBest()[hero];
 T('gauntletShareTitle',F('Марафон с друзьями','Gauntlet with friends'));panel.replaceChildren();
 const p=(text:string,cls='')=>{const row=document.createElement('p');row.className=cls;row.textContent=text;panel.append(row);return row;};
 const button=(key:string,label:string,action:()=>void)=>{const b=document.createElement('button');b.type='button';b.dataset.gauntletShare=key;b.textContent=label;b.onclick=action;panel.append(b);return b;};
 p(F('Одинаковый герой и правила. По ссылке можно сразу принять вызов. Сначала сравнивают число боссов, затем время, потом оставшиеся ОЗ. Ссылки содержат личный результат, а не подтверждённый сервером рейтинг.','Same hero and rules. A link lets you accept the challenge immediately. Compare bosses cleared, then time, then remaining HP. Links carry a personal result, not a server-verified ranking.'));
 if(own){const link=gauntletShareLink(location.href,hero,own);if(link){const out=document.createElement('input');out.readOnly=true;out.value=link;out.setAttribute('aria-label',F('Ссылка на мой результат','My result link'));out.dataset.gauntletLink='1';panel.append(out);
  const status=document.createElement('p');status.setAttribute('role','status');status.id='gauntletCopyStatus';
  button('copy',F('Копировать ссылку другу','Copy result link'),()=>{out.focus();out.select();const success=()=>status.textContent=F('Ссылка скопирована.','Link copied.');const fallback=()=>{out.focus();out.select();status.textContent=F('Ссылка выделена, скопируй её.','Link selected; copy it.');};if(navigator.clipboard?.writeText)navigator.clipboard.writeText(link).then(success,fallback);else fallback();});panel.append(status);
 }}else p(F('После первого побеждённого босса марафона появится ссылка на результат.','Your result link appears after defeating the first Gauntlet boss.'));
 if(gauntletFriend){const friend=gauntletFriend,score=friend.score;details.open=true;
  p(F('Результат друга: ','Friend result: ')+t(content.heroes[friend.hero].name)+' · '+score.cleared+'/5 · '+frostTime(score.ms)+F(` · ОЗ ${Math.round(score.hp/100)}%`,` · HP ${Math.round(score.hp/100)}%`),'friendScore');
  if(hero!==friend.hero)button('match',F('Сравнить этим героем','Compare with this hero'),()=>{academyPicker.value=friend.hero;renderAcademy();$('gauntletSharePanel').scrollIntoView({block:'nearest'});});
  else{const state=compareGauntletShare(own,friend);const label={unplayed:F('У тебя пока нет результата этим героем.','You have no result with this hero yet.'),ahead:F('Твой результат лучше.','Your result is ahead.'),behind:F('Результат друга лучше. Попробуй превзойти.','Your friend is ahead. Try to beat it.'),tied:F('Результаты равны.','Results are tied.')}[state];const compare=p(label,'friendCompare');compare.dataset.compare=state;}
  button('clear',F('Убрать сравнение','Clear comparison'),()=>{gauntletFriend=null;try{const u=new URL(location.href);u.searchParams.delete(GAUNTLET_SHARE_PARAM);history.replaceState(history.state,'',u.href);}catch{}renderGauntletShare(hero);});
 }
 const input=document.createElement('input');input.type='text';input.maxLength=500;input.placeholder=F('Вставь ссылку или код друга','Paste friend link or code');input.setAttribute('aria-label',input.placeholder);input.dataset.gauntletFriendInput='1';panel.append(input);
 const error=document.createElement('p');error.setAttribute('role','status');
 button('compare',F('Сравнить','Compare'),()=>{const parsed=parseGauntletShareInput(input.value);if(!parsed){error.textContent=F('Не удалось распознать результат. Проверь ссылку или код.','Result not recognized. Check the link or code.');return;}gauntletFriend=parsed;academyPicker.value=parsed.hero;renderAcademy();$('gauntletSharePanel').scrollIntoView({block:'nearest'});});panel.append(error);
}

let selectedRegionalTier:RegionalTier='practice';
let regionalFollowup:{hero:string;boss:RegionalBoss;tier:RegionalTier;won:boolean;gained:number;masteryGain?:number}|null=null;
function renderRegionalFollowup(hero:string){
 const f=regionalFollowup,box=$('academyRegionalFollowup');box.hidden=!f||f.hero!==hero;if(box.hidden||!f)return;
 const name=regionalName(f.boss),next=f.won?nextRegionalMedal(readRegionalCurrent(),hero,f.boss):null;
 T('regionalResultTitle',(f.won?F('Победа: ','Victory: '):F('Попытка: ','Attempt: '))+F(name.ru,name.en)+' · '+regionalTierLabel(f.tier));
 const result=f.won?(f.tier==='practice'?F('Тренировка пройдена; за этот бой звёзды сложности не начисляются.','Practice cleared; this fight awards no difficulty medals.'):f.gained?F('Новые звёзды: +','New medals: +')+f.gained:F('Ранее полученные звёзды сохранены.','Previously earned medals retained.')):F('Можно повторить в удобном темпе.','Retry at your own pace.');
 T('regionalResultText',result+(f.masteryGain?F(' · Путь героя +',' · Hero journey +')+f.masteryGain+F(' ОМ',' MP'):'')+(f.won&&!next?F(' Все звёзды этого босса получены.',' All medals for this boss earned.'):'')+(academyStorageFailed?F(' Сохранение может быть только в этой вкладке.',' Progress may last only in this tab.'):''));
 const nextBtn=$('regionalNextMedal') as HTMLButtonElement,retry=$('regionalRetry') as HTMLButtonElement;nextBtn.hidden=!next;nextBtn.textContent=next?F('Следующая сложность: ','Next difficulty: ')+regionalTierLabel(next):'';retry.textContent=F('Повторить бой','Rematch');
}
function launchRegionalFollowup(advance:boolean){
 const f=regionalFollowup;if(!f||academyPicker.value!==f.hero||$('academyOv').hidden)return;
 const tier=advance&&f.won?nextRegionalMedal(readRegionalCurrent(),f.hero,f.boss):f.tier;if(!tier)return;
 selectedRegionalTier=tier;academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(regionalCheckpoint(f.hero,f.boss),true,null,true,undefined,undefined,f.boss,tier);
}
$('regionalNextMedal').onclick=()=>launchRegionalFollowup(true);
$('regionalRetry').onclick=()=>launchRegionalFollowup(false);

function regionalTierLabel(tier:RegionalTier){return tier==='practice'?F('Обычная тренировка','Standard practice'):tier==='easy'?F('Лёгкий','Easy'):tier==='normal'?F('Средний','Normal'):tier==='hard'?F('Сложный','Hard'):F('Ад','Hell');}
function readRegionalCurrent(){let saved:RegionalRecords={};try{saved=regionalRecords(store().getItem(REGIONAL_ACADEMY_KEY));}catch{academyStorageFailed=true;}for(const [id,ms] of Object.entries(regionalMemory))saved[id]=Math.min(saved[id]??Infinity,ms);return saved;}
function readTitanCurrent(){let saved:TitanRecords={};try{saved=titanTrialRecord(store().getItem(TITAN_ACADEMY_KEY));}catch{academyStorageFailed=true;}for(const [id,ms] of Object.entries(titanMemory))saved[id]=Math.min(saved[id]??Infinity,ms);return saved;}
const academyPicker=$('academyHero') as HTMLSelectElement;
function readAcademyOld(){try{return academyHistory(readAcademy(store().getItem(ACADEMY_OLD_KEY)),readAcademy(store().getItem(ACADEMY_V2_KEY)));}catch{academyStorageFailed=true;return {};}}
function readAcademyCurrent(){
  let saved:AcademyRecords={};try{saved=readAcademy(store().getItem(ACADEMY_KEY));}catch{academyStorageFailed=true;}
  for(const [id,ms] of Object.entries(academyMemory))saved[id]=Math.min(saved[id]??Infinity,ms);
  return saved;
}
function renderAcademy(){
  const previous=academyPicker.value;
  academyPicker.replaceChildren(...ACADEMY_HEROES.map(id=>new Option(t(content.heroes[id].name),id)));
  academyPicker.value=ACADEMY_HEROES.includes(previous)?previous:ACADEMY_HEROES[0];
  const h=academyPicker.value,records=readAcademyCurrent(),old=readAcademyOld(),cleared={...old,...records},count=ACADEMY_BOSSES.filter(s=>cleared[academyId(h,s)]).length;
  const total=Object.keys(cleared).length,max=ACADEMY_HEROES.length*ACADEMY_BOSSES.length,oldCount=ACADEMY_BOSSES.filter(s=>old[academyId(h,s)]&&!records[academyId(h,s)]).length;
  T('academyTitle',F('Академия героев','Hero Academy'));
  T('academyIntro',F('Классическая академия, титаны и региональная арена с четырьмя сложностями. Одна жизнь, три минуты, фиксированное снаряжение. Первые победы дают очки Пути героя.','Three classic and five new Titan trials per hero. One life, three minutes, fixed starting gear. First victories grant Hero Journey points.'));
  T('academyHeroLabel',F('Герой','Hero'));
  renderRegionalFollowup(h);
  ($('academyPortrait') as HTMLImageElement).src=previews[h];
  T('academyHeroName',t(content.heroes[h].name)+' · '+F('Уровень 12','Level 12'));
  const build=academyCheckpoint(h,3).carry![0].hero;
  T('academyHeroBuild',build.items.map(id=>t(content.items.find(it=>it.id===id)?.name??id)).join(' · '));
  T('academySkills',F('Ранги умений: ','Skill ranks: ')+Object.entries(build.skills).map(([k,v])=>k+' '+v).join(' · '));
  T('academyProgress',F(`Герой: ${count}/3 · Академия: ${total}/${max}`,`Hero: ${count}/3 · Academy: ${total}/${max}`)+(count===3?F(' · Знак мастера',' · Master seal'):'')+(oldCount?F(` · Прежняя арена: ${oldCount}/3`,` · Previous court: ${oldCount}/3`):''));
  const track=$('academyTrack') as HTMLProgressElement;track.max=max;track.value=total;
  const icons={3:'❄',6:'◈',9:'◉'};
  $('academyTrials').replaceChildren(...ACADEMY_BOSSES.map(stage=>{
    const details=practiceResultDetails(stage),best=records[academyId(h,stage)];
    const button=document.createElement('button');button.type='button';button.dataset.stage=String(stage);button.dataset.cleared=cleared[academyId(h,stage)]?'1':'0';
    const icon=document.createElement('span');icon.className='trialIcon';icon.textContent=icons[stage];icon.setAttribute('aria-hidden','true');
    const text=document.createElement('span'),title=document.createElement('b'),tip=document.createElement('small'),record=document.createElement('small');
    title.textContent=details.title;tip.textContent=details.tip+(stage===6?F(' Сначала разбери призванную свиту.',' Clear summoned guards first.'):'')+(h==='assassin'&&stage!==3?F(' При низком здоровье отступи и используй невидимость для восстановления.',' When low on health, disengage and use stealth to recover.'):'');record.className='trialBest';record.textContent=best?F('Рекорд арены: ','Court best: ')+frostTime(best):F('Начать испытание','Start trial');
    text.append(title,tip,record);
    const oldBest=old[academyId(h,stage)];
    if(oldBest){const previousBest=document.createElement('small');previousBest.textContent=F('Рекорд прежней арены: ','Previous court best: ')+frostTime(oldBest);text.append(previousBest);}
    button.append(icon,text);button.onclick=()=>{
      academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(academyCheckpoint(h,stage),true,null,true);
    };return button;
  }));
  const titans=readTitanCurrent(),titanCount=HUNT_BOSS_IDS.filter(id=>titans[titanTrialId(h,id)]).length;
  const heading=document.createElement('h3');heading.textContent=F('Испытания титанов','Titan trials')+' · '+titanCount+'/5 · '+Object.keys(titans).length+'/110'+(titanCount===5?F(' · Знак охотника',' · Hunter seal'):'');$('academyTrials').append(heading);
  for(const boss of HUNT_BOSS_IDS){const button=document.createElement('button'),name=HUNT_BOSS_NAMES[boss],best=titans[titanTrialId(h,boss)],icon=document.createElement('span'),body=document.createElement('span'),title=document.createElement('b'),tip=document.createElement('small'),record=document.createElement('small');
    button.type='button';button.dataset.titan=boss;button.dataset.cleared=best?'1':'0';icon.className='trialIcon';icon.textContent='◆';icon.style.color='#'+name.color.toString(16).padStart(6,'0');title.textContent=F(name.ru,name.en);const advice=codexAdvice(codexRoster[boss]);tip.textContent=advice.slice(1,3).map(a=>F(a.ru,a.en)).join(' ');record.className='trialBest';record.textContent=best?F('Рекорд: ','Best: ')+frostTime(best):F(`Начать испытание · +${titanCount===4?TITAN_TRIAL_XP+TITAN_SEAL_XP:TITAN_TRIAL_XP} ОМ`,`Start trial · +${titanCount===4?TITAN_TRIAL_XP+TITAN_SEAL_XP:TITAN_TRIAL_XP} MP`);body.append(title,tip,record);button.append(icon,body);button.onclick=()=>{academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(titanCheckpoint(h,boss),true,null,true,boss);};$('academyTrials').append(button);
  }
  const region=readRegionalCurrent(),tier=selectedRegionalTier,regionCount=REGIONAL_BOSSES.filter(b=>region[regionalId(h,b,tier)]).length,regionHead=document.createElement('h3');regionHead.id='regionalArenaHead';regionHead.textContent=F('Региональная арена','Regional arena')+' · '+regionCount+'/8';$('academyTrials').append(regionHead);
  const collection=regionalCollection(region,h),roster=regionalRoster(region),summary=document.createElement('section');summary.className='regionalCollection';summary.id='regionalCollection';
  const title=document.createElement('b'),bar=document.createElement('progress'),details=document.createElement('small'),scope=document.createElement('small');title.textContent=regionalTitle(collection.rank)+' · '+collection.stars+'/32 ★';bar.max=32;bar.value=collection.stars;bar.setAttribute('aria-label',F('Медали героя','Hero medals'));
  details.textContent=F('Медали за высшую пройденную сложность каждого босса. Победы записываются отдельно.','Medals reflect the highest cleared tier of each boss. Wins are recorded separately.');
  scope.textContent=F('Все герои: ','All heroes: ')+roster.stars+'/'+Object.keys(content.heroes).length*32+' ★ · '+F('легенд ','legends ')+roster.legends+'/'+Object.keys(content.heroes).length;summary.append(title,bar,details,scope);
  if(collection.next){const goal=collection.next,name=regionalName(goal.boss),button=document.createElement('button');button.type='button';button.className='regionalNext';button.dataset.regionalNext=goal.boss;button.textContent=F('Следующая цель: ','Next goal: ')+F(name.ru,name.en)+' · '+regionalTierLabel(goal.tier);button.onclick=()=>{selectedRegionalTier=goal.tier;academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(regionalCheckpoint(h,goal.boss),true,null,true,undefined,undefined,goal.boss,goal.tier);};summary.append(button);}
  else {const complete=document.createElement('small');complete.textContent=F('Все знаки сложности получены. Можно улучшать время боя.','Every difficulty medal earned. Improve your best times.');summary.append(complete);}
  $('academyTrials').append(summary);
  const tierLabel=document.createElement('label'),tierSelect=document.createElement('select');tierLabel.className='regionalTierSelect';tierLabel.textContent=F('Сложность ','Difficulty ');tierSelect.id='regionalDifficulty';tierSelect.replaceChildren(...REGIONAL_TIERS.map(tier=>new Option(regionalTierLabel(tier),tier)));tierSelect.value=tier;tierSelect.onchange=()=>{selectedRegionalTier=parseRegionalTier(tierSelect.value)??'practice';renderAcademy();$('regionalDifficulty').scrollIntoView({block:'center'});$('regionalDifficulty').focus({preventScroll:true});};tierLabel.append(tierSelect);$('academyTrials').append(tierLabel);
  const tierNote=document.createElement('small'),scale=regionalScaling(h,tier);tierNote.textContent=tier==='practice'?F('Обычная тренировка · отдельные рекорды','Standard practice · separate records'):F('Фиксированный баланс героя: здоровье босса ×'+scale.hp+', урон ×'+scale.damage+' · отдельный рекорд','Fixed hero balance: boss HP ×'+scale.hp+', damage ×'+scale.damage+' · separate record');$('academyTrials').append(tierNote);
  for(const boss of REGIONAL_BOSSES){const button=document.createElement('button'),name=regionalName(boss),best=region[regionalId(h,boss,tier)],icon=document.createElement('span'),body=document.createElement('span'),title=document.createElement('b'),tip=document.createElement('small'),record=document.createElement('small');
    button.type='button';button.dataset.regional=boss;button.dataset.cleared=best?'1':'0';icon.className='trialIcon';icon.textContent='⚔';title.textContent=F(name.ru,name.en);tip.textContent=codexAdvice(codexRoster[boss]).slice(1,3).map(a=>F(a.ru,a.en)).join(' ');record.className='trialBest';record.textContent=(best?F('Рекорд: ','Best: ')+frostTime(best):F('Отдельная тренировка · 1 жизнь','Separate practice · 1 life'))+' · '+('★'.repeat(collection.medals[boss])+'☆'.repeat(4-collection.medals[boss]));body.append(title,tip,record);button.append(icon,body);button.onclick=()=>{academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(regionalCheckpoint(h,boss),true,null,true,undefined,undefined,boss,tier);};$('academyTrials').append(button);
  }
  const crystal=crystalRegionalCollection(region,h),crystalHead=document.createElement('h3');crystalHead.id='crystalAcademyHead';crystalHead.textContent=F('Хрустальные хранители','Crystal Wardens')+' · '+crystal.stars+'/16 ★';$('academyTrials').append(crystalHead);
  const crystalNote=document.createElement('small');crystalNote.textContent=F('Четыре отдельные дуэли, один бой без потери сюжетного прогресса. Медали прежней арены сохраняются.','Four separate duels with no story progress loss. Existing regional medals are kept.');$('academyTrials').append(crystalNote);
  if(crystal.next){const goal=crystal.next,b=document.createElement('button'),n=regionalName(goal.boss);b.type='button';b.className='regionalNext';b.dataset.crystalNext=goal.boss;b.textContent=F('Следующая цель: ','Next goal: ')+F(n.ru,n.en)+' · '+regionalTierLabel(goal.tier);b.onclick=()=>{selectedRegionalTier=goal.tier;academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(regionalCheckpoint(h,goal.boss),true,null,true,undefined,undefined,goal.boss,goal.tier);};$('academyTrials').append(b);}
  for(const boss of CRYSTAL_TRIAL_BOSSES){const button=document.createElement('button'),name=regionalName(boss),best=region[regionalId(h,boss,tier)],icon=document.createElement('span'),body=document.createElement('span'),title=document.createElement('b'),tip=document.createElement('small'),record=document.createElement('small');
    button.type='button';button.dataset.regional=boss;button.dataset.crystalTrial=boss;button.dataset.cleared=best?'1':'0';icon.className='trialIcon';icon.textContent='◆';icon.style.color='#'+CRYSTAL_WARDEN_NAMES[boss].color.toString(16).padStart(6,'0');title.textContent=F(name.ru,name.en);tip.textContent=bossHint(boss)+(tier==='practice'?'':F(' · ОЗ ×',' · HP ×')+regionalTrialScaling(h,boss,tier).hp.toFixed(2));record.className='trialBest';record.textContent=(best?F('Рекорд: ','Best: ')+frostTime(best):F('Отдельная тренировка · 1 жизнь','Separate practice · 1 life'))+' · '+('★'.repeat(crystal.medals[boss])+'☆'.repeat(4-crystal.medals[boss]));body.append(title,tip,record);button.append(icon,body);button.onclick=()=>{academyNotice='';$('academyOv').hidden=true;$('start').inert=false;runFifth(regionalCheckpoint(h,boss),true,null,true,undefined,undefined,boss,tier);};$('academyTrials').append(button);
  }
  renderGauntletPanel(h,titans);renderGauntletShare(h);
  T('academyResult',academyNotice+(academyStorageFailed?F(' Рекорды сохраняются только до закрытия вкладки.',' Records last only until this tab closes.'):''));
  T('academyRegionalJump',F('Региональная арена · 8 боссов','Regional arena · 8 bosses'));
  T('academyClose',F('В меню','Main menu'));
}
function openAcademy(){academyStorageFailed=academyStorageFailed||!canPersistRun();renderAcademy();$('academyOv').hidden=false;$('start').inert=true;academyPicker.focus();}
function closeAcademy(){$('academyOv').hidden=true;$('start').inert=false;$('academyBtn').focus();}
$('academyBtn').onclick=()=>{regionalFollowup=null;academyNotice='';openAcademy();};
$('academyRegionalJump').onclick=()=>{$('regionalArenaHead').scrollIntoView({block:'start'});};
$('academyClose').onclick=closeAcademy;academyPicker.onchange=()=>{regionalFollowup=null;academyNotice='';renderAcademy();};
$('academyOv').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeAcademy();}});
$('fifthBtn').onclick=()=>{fifthNotice='';openFifth();};
const exitFifthSheet=()=>{
  fifthLastReplay=null;
  if(fifthPracticeRetry){fifthPracticeRetry=null;openFifth();return;}
  if(fifthBreak)clearFifthBattle();closeFifth();
};
$('fifthRematch').onclick=()=>{
  const p=fifthPracticeRetry;
  if(p){fifthPracticeRetry=null;runFifth(p,true);}
};
$('fifthClose').onclick=exitFifthSheet;
$('fifthHold').onclick=()=>{if(fifthBreak){fifthBreak.remaining=null;showFifthCountdown();$('fifthPlay').focus();}};
$('fifthReset').onclick=()=>{
  if(!confirm(F('Начать историю текущего героя заново? Другие герои и рекорды сохранятся.','Restart this hero’s story? Other heroes and records will be kept.')))return;
  fifthNotice='';fifthLastReplay=null;rememberFifth(null);openFifth();
};
$('fifthPlay').onclick=continueFifth;
function continueFifth(){
  if(syncIdleStoryStorage()){openFifth();return;}
  const hero=fifthHero.value;
  if(!fifthMemory&&storyForHero(store(),hero)){selectStoryHero(hero);return;}
  let p=fifthMemory??{version:1,guided:true,hero,seed:Math.floor(Math.random()*1e9),stage:0,smith:false,healer:false} satisfies FifthCheckpoint;
  if(p.stage>=FIFTH_TOTAL||!Object.hasOwn(content.heroes,p.hero))return;
  if(p.stage===1&&p.guided&&(p.smith||p.healer))p={...p,openingReward:($('fifthReward') as HTMLSelectElement).value==='iron_helm'?'iron_helm':'boots'};
  if(p.stage===2&&p.smith&&p.healer)p={...p,path:fifthRoute.value==='sheltered'?'sheltered':'short'};
  if(!p.sunken&&marchDef(p.stage))p={...p,marches:{...p.marches,[p.stage]:selectedMarch}};
  if(!p.sunken&&fifthMission(p.stage)?.choice)p={...p,tactic:fifthRoute.value==='scouts'?'scouts':'provisions'};
  if(!p.sunken&&fifthMission(p.stage)?.bonus)p={...p,bonusRequested:fifthBonus.checked};
  fifthReplayReturn=null;rememberFifth(p);runFifth(p);
}
$('fifthExplore').onclick=()=>{
  const p=fifthMemory;if(!p||p.stage<=SUNKEN_STAGE)return;
  fifthReplayReturn=p;
  runFifth({...p,stage:SUNKEN_STAGE,sunken:true,bonusRequested:true});
};
$('fifthPractice').onclick=()=>{
  const p=fifthMemory;
  if(!p||p.stage<2||!p.carry||p.sunken)return;
  fifthReplayReturn=null;
  runFifth({...p,stage:3,bonusRequested:undefined,sunken:undefined},true);
};
$('fifthRiftPractice').onclick=()=>{
  const p=fifthMemory;
  if(!p||p.stage<7||!p.carry||p.sunken)return;
  fifthReplayReturn=null;
  runFifth({...p,stage:6,bonusRequested:undefined,sunken:undefined},true);
};
$('fifthSiegePractice').onclick=()=>{
  const p=fifthMemory;
  if(!p||p.stage<7||!p.carry||p.sunken)return;
  fifthReplayReturn=null;
  runFifth({...p,stage:9,bonusRequested:undefined,sunken:undefined},true);
};
function runFifth(p:FifthCheckpoint,practice=false,replayStage:number|null=null,academy=false,titanBoss?:HuntBossId,gauntlet?:GauntletRun,regionalBoss?:RegionalBoss,regionalTier:RegionalTier='practice'){
  regionalFollowup=null;
  if(transport)leaveRoom();
  stopTracking();fifthNotice='';fifthBreak=null;fifthLastReplay=null;
  if(!practice)fifthStorageLimited=!canPersistRun()||fifthStorageLimited;
  try{fifth=new FifthBattle(p,practice,academy,titanBoss,regionalBoss,regionalTier);}catch{
    fifthNotice=F('Не удалось открыть контрольную точку. Можно начать историю заново.','The checkpoint could not be loaded. You can restart the story.');
    clearFifthBattle();if(academy){academyNotice=F('Не удалось открыть испытание.','Could not open the trial.');openAcademy();}else openFifth();return;
  }
  if(!practice&&!academy&&replayStage===null&&!fifthReplayReturn&&!p.sunken&&!p.openingSaved){
    try{const old=readStoryEntries(store().getItem(STORY_SNAPSHOTS_KEY));if(old){const next=captureStoryEntry(old,p);if(next!==old)store().setItem(STORY_SNAPSHOTS_KEY,JSON.stringify(next));}}catch{/* Optional replay history must not stop a campaign. */}
  }
  detachedStoryStage=replayStage;fifthPrimarySaved=false;fifthCampaignRecorded=false;fifthCampaignBest=false;
  closeFifth();unlockAudio();
  game=fifth.g;activeGauntletFight=gauntlet??null;if(gauntlet){game.w.hp[game.heroId]=Math.max(1,game.w.maxHp[game.heroId]*gauntlet.hp/GAUNTLET_FULL);game.mana=game.maxMana()*gauntlet.mana/GAUNTLET_FULL;}float=[];rings=[];bolts=[];joy=null;acc=0;speed=1;tut.step=-1;
  run.dmg=run.gold=run.deaths=0;run.start=performance.now();
  document.body.classList.add('fifthActive');document.body.classList.toggle('academyActive',academy);
  $('start').hidden=true;$('end').hidden=true;$('fifthObjective').hidden=false;
  $('fifthExit').textContent=academy?F('К испытаниям','Back to trials'):F('К этапам','Story menu');$('fifthEvac').textContent=F('Увести спасённых','Evacuate survivors');
  shopOpen=null;shopWant=null;shopKey='';
  buildSkills();setPaused(false);renderFifthHud(fifth);
}
$('fifthLearn').onclick=()=>{
  if(!fifth||paused||shopOpen||$('fifthLearn').hidden)return;
  const g=fifth.g,skill=storySuggestedSkill(fifth);
  if(!skill||(quickLearnGame===g&&quickLearnTick===g.tick))return;
  quickLearnGame=g;quickLearnTick=g.tick;sendCmd({t:'learn',key:skill});
};
$('fifthFirstCast').onclick=()=>{if(fifth?.openingGuard&&!paused&&!shopOpen&&!$('fifthFirstCast').hidden)cast('Q');};
$('fifthGoSmith').onclick=()=>{const smith=fifth?.openingSmith;if(smith)goStoryObjective(smith);};
$('fifthGoWard').onclick=()=>{
  const ward=fifth?.wardStatus;
  if(!ward?.eligible||ward.guards||ward.nearby||paused||shopOpen||dodgeWarning(fifth!.g))return;
  goStoryObjective(ward.point);
};
$('fifthGoCapture').onclick=()=>{
  const site=fifth?.readySite;
  if(site)goStoryObjective(site);
};
$('fifthCallAttack').onclick=()=>{
  if(paused||shopOpen||!fifth||!fifth.startPassAttack()&&!fifth.pullFerryAmbush()&&!fifth.callIncomingAttack())return;
  renderFifthHud(fifth);
};
$('fifthSkipGuide').onclick=()=>{fifth?.startOpeningCountdown();if(fifth)renderFifthHud(fifth);};
$('fifthEvac').onclick=()=>{
  if(fifth?.bonusActive){fifth.skipBonus();if(fifth.result)finishFifth();return;}
  if(!fifth || (!fifth.supports()&&!confirm(F('Отступить? В горах караван пойдёт по опасной дороге без помощи.','Retreat? Without help, the caravan will take the dangerous ridge road.'))))return;
  fifth.evacuate();if(fifth.result)finishFifth();
};
$('fifthExit').onclick=()=>{if(fifth?.practice||detachedStoryStage!==null){finishFifth();return;}if(fifth?.bonusActive){fifth.skipBonus();finishFifth();return;}fifthNotice=fifthMemory?.openingSaved?F('Кузнец спасён. Продолжить можно с этой точки.','Blacksmith rescued. You can continue from here.'):F('Текущий этап начнётся заново. Пройденные этапы сохранены.','The current stage will restart. Completed stages are saved.');leaveFifth();};
$('fifthOv').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();exitFifthSheet();}});
addEventListener('storage',e=>{if((e.key===FIFTH_KEY||e.key===STORY_ROSTER_KEY)&&!fifth){syncIdleStoryStorage();refreshStoryLaunch();if(!$('fifthOv').hidden)openFifth();}});
addEventListener('lb-language-change',()=>{
  if(!$('fifthOv').hidden)openFifth();
  refreshStoryLaunch();
  if(fifth){$('fifthExit').textContent=fifth.academy?F('К испытаниям','Back to trials'):F('К этапам','Story menu');renderFifthHud(fifth);}
  if(!$('academyOv').hidden)renderAcademy();
});


// ---------- asynchronous friend expeditions: no server or permanent power advantage ----------
let friendOpponent:{challenge:FriendChallenge;score:ChallengeScore}|undefined,friendLast:{challenge:FriendChallenge;score:ChallengeScore}|undefined;
const challengeInputs=['challengeVersion','challengeHero','challengeDiff','challengeRoute','challengeSeed'];
function friendFields():FriendChallenge|undefined{
 return parseChallenge('v'+selectValue('challengeVersion')+'.'+selectValue('challengeHero')+'.'+selectValue('challengeDiff')+'.'+selectValue('challengeRoute')+'.'+($('challengeSeed') as HTMLInputElement).value);
}
function friendSet(c:FriendChallenge){for(const [id,v] of [['challengeVersion',String(c.version)],['challengeHero',c.hero],['challengeDiff',c.difficulty],['challengeRoute',c.route],['challengeSeed',String(c.seed)]])($(id) as HTMLInputElement|HTMLSelectElement).value=v;}
function friendRandom(){return crypto.getRandomValues(new Uint32Array(1))[0]%1000000000;}
function friendScore(s:ChallengeScore){return F(`Отбито волн ${s.wave}/10 · ${s.won?'победа':'поражение'} · Бастион ${s.wall}% · падений ${s.falls} · ${Math.floor(s.ticks/content.combat.tickRate)} с`,`Waves cleared ${s.wave}/10 · ${s.won?'victory':'defeat'} · Bastion ${s.wall}% · falls ${s.falls} · ${Math.floor(s.ticks/content.combat.tickRate)} s`);}
function friendLocal(){return readChallengeRecords(store().getItem(FRIEND_CHALLENGE_KEY));}
function friendLink(c:FriendChallenge,score?:ChallengeScore){const u=new URL(location.href);u.hash='';u.search='';u.searchParams.set('challenge',challengeCode(c));if(score)u.searchParams.set('result',challengeResultCode(c,score));return u.href;}
function friendParse(raw:string){
 const direct=parseChallengeResult(raw);if(direct)return direct;
 const code=parseChallenge(raw);if(code)return {challenge:code};
 try{const u=new URL(raw);if(u.protocol!=='https:'&&u.protocol!=='http:'&&u.protocol!=='file:')return;const c=parseChallenge(u.searchParams.get('challenge')),r=parseChallengeResult(u.searchParams.get('result'));if(c&&(!r||challengeCode(r.challenge)===challengeCode(c)))return r??{challenge:c};}catch{}
 return;
}
function friendText(){
 T('friendChallengeTitle',F('Лига и друзья','League & friends'));T('friendChallengeClose',F('Закрыть','Close'));
 T('friendChallengeIntro',F('Отправьте ссылку другу: один герой, карта, сложность и одинаковые противники. Постоянные статы не влияют. Результаты сравниваются по ссылке, без глобального рейтинга.','Send a link to a friend: same hero, map, difficulty and enemy seed. Permanent stats do not apply. Compare results by link, not a global leaderboard.'));
 T('challengeVersionLabel',F('Правила','Rules'));const options=($('challengeVersion') as HTMLSelectElement).options;options[0].textContent=F('v2 · баланс v21','v2 · balance v21');options[1].textContent=F('v1 · классика','v1 · classic');
 T('challengeHeroLabel',F('Герой','Hero'));T('challengeDiffLabel',F('Сложность','Difficulty'));T('challengeRouteLabel',F('Регион','Region'));T('challengeSeedLabel',F('Код боя','Battle seed'));
 T('challengeRandom',F('Новый код','New seed'));T('challengeCopy',F('Поделиться ссылкой','Share link'));T('challengeImportLabel',F('Ссылка или код друга','Friend link or code'));T('challengeLoad',F('Открыть испытание','Open challenge'));T('challengeStart',F('Начать бой','Start battle'));T('challengeResume',F('Продолжить сохранённое испытание','Resume saved challenge'));T('challengeResultCopy',F('Поделиться результатом','Share result'));
}
function leagueMedalName(m:number){return [F('Без медали','No medal'),F('Бронза','Bronze'),F('Серебро','Silver'),F('Золото','Gold')][m]??'';}
function renderLeague(c:FriendChallenge|undefined,rows:ReturnType<typeof friendLocal>){
 const medals=leagueProgress(rows),selected=c?challengeCode(c):'',spot=leagueSpotlight(Date.now()).code;
 T('leagueSummary',F('Лига испытаний','Challenge league')+' · '+medals.reduce<number>((a,b)=>a+b,0)+'/36 '+F('звёзд','stars'));
 T('leagueIntro',F('12 боёв в трёх кубках. Бронза: 7 волн, серебро: победа, золото: победа с указанным здоровьем Бастиона. Все испытания доступны всегда, медали не сгорают и не усиливают героя.','12 battles in three cups. Bronze: 7 waves, silver: victory, gold: victory with the listed Bastion HP. All trials stay available; medals never expire or boost combat stats.'));
 const names=[F('Кубок дозорного','Watch Cup'),F('Кубок ветерана','Veteran Cup'),F('Кубок легенд','Legend Cup')];
 Hh('leagueTrials',names.map((name,cup)=>'<h3>'+name+' · '+medals.slice(cup*4,cup*4+4).reduce<number>((a,b)=>a+b,0)+'/12</h3>'+LEAGUE_TRIALS.map((x,i)=>{if(x.cup!==cup)return '';const spec=parseChallenge(x.code)!;return '<button type="button" data-league="'+x.code+'" aria-pressed="'+(selected===x.code)+'"><span><b>'+escapeHtml(F(x.ru,x.en))+(spot===x.code?' <small class="spotlight">'+F('На этой неделе','This week')+'</small>':'')+'</b><small>'+escapeHtml(t(content.heroes[spec.hero].name)+' · '+routeName(spec.route)+' · '+t(content.difficulty[spec.difficulty].name))+'</small><small>'+F('Золото: Бастион ≥','Gold: Bastion ≥')+x.gold+'%</small></span><span data-medal="'+medals[i]+'">'+('★'.repeat(medals[i])+'☆'.repeat(3-medals[i]))+'<br>'+leagueMedalName(medals[i])+'</span></button>';}).join('')).join(''));
}
$('leagueTrials').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-league]'),c=parseChallenge(b?.dataset.league);if(!c)return;friendOpponent=undefined;friendSet(c);($('leaguePanel') as HTMLDetailsElement).open=false;renderFriendChallenge();$('challengePreview').scrollIntoView({block:'nearest'});};
function renderHeroLeague(c:FriendChallenge|undefined,rows:ReturnType<typeof friendLocal>){
 const medals=heroLeagueProgress(rows),selected=c?challengeCode(c):'',stars=medals.reduce<number>((a,b)=>a+b,0);
 T('heroLeagueTitle',F('Лига героев','Hero league')+' · '+stars+'/'+HERO_LEAGUE_TRIALS.length*3+' ★');
 T('heroLeagueIntro',F('Каждый герой — отдельный бой на новом балансе. Четыре кубка, шесть регионов. Бронза за 7 волн, серебро за победу, золото за сохранность Бастиона. Все доступны сразу и без срока.','One trial per hero on the new balance. Four cups, six regions. Bronze for 7 waves, silver for victory, gold for Bastion HP. All are available immediately without expiration.'));
 Hh('heroLeagueTrials',DIFFICULTY_IDS.map(tier=>{const trials=HERO_LEAGUE_TRIALS.filter(x=>x.tier===tier),count=trials.reduce((n,x)=>n+heroLeagueMedal(x.code,rows.find(r=>r.code===x.code)?.score),0);
 return '<h3>'+escapeHtml(t(content.difficulty[tier].name))+' · '+count+'/'+trials.length*3+' ★</h3>'+trials.map(x=>{const spec=parseChallenge(x.code)!,earned=heroLeagueMedal(x.code,rows.find(r=>r.code===x.code)?.score);
 return '<button type="button" data-hero-league="'+x.code+'" aria-pressed="'+(selected===x.code)+'"><span><b>'+escapeHtml(t(content.heroes[spec.hero].name))+'</b><small>'+escapeHtml(routeName(spec.route))+' · '+F('Золото: Бастион ≥','Gold: Bastion ≥')+x.gold+'%</small></span><span data-medal="'+earned+'">'+('★'.repeat(earned)+'☆'.repeat(3-earned))+'<br>'+leagueMedalName(earned)+'</span></button>';}).join('');}).join(''));
}
$('heroLeagueTrials').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-hero-league]'),c=parseChallenge(b?.dataset.heroLeague);if(!c)return;friendOpponent=undefined;friendSet(c);($('heroLeaguePanel') as HTMLDetailsElement).open=false;renderFriendChallenge();$('challengePreview').scrollIntoView({block:'nearest'});};
function renderFriendChallenge(){
 friendText();const c=friendFields(),saved=savedRun(true,true),rows=friendLocal();renderLeague(c,rows);renderHeroLeague(c,rows);
 T('challengePreview',c?F(`${t(content.heroes[c.hero].name)} · ${routeName(c.route)} · ${t(content.difficulty[c.difficulty].name)} · 10 волн. Нулевые постоянные бонусы.`,`${t(content.heroes[c.hero].name)} · ${routeName(c.route)} · ${t(content.difficulty[c.difficulty].name)} · 10 waves. Zero permanent bonuses.`):F('Укажите корректный код испытания.','Enter a valid challenge seed.'));
 if(c)$('challengePreview').textContent+=' · '+(c.version===2?F('Баланс героев v21','Hero balance v21'):F('Классические правила v1','Classic v1 rules'));
 const trial=c?leagueTrial(challengeCode(c)):undefined;if(trial)$('challengePreview').textContent+=' · '+F(trial.ru,trial.en)+' · '+F('Золото: победа и Бастион ≥','Gold: victory and Bastion ≥')+trial.gold+'%';
 const heroTrial=c?heroLeagueTrial(challengeCode(c)):undefined;if(heroTrial)$('challengePreview').textContent+=' · '+F('Лига героев · Золото: победа и Бастион ≥','Hero league · Gold: victory and Bastion ≥')+heroTrial.gold+'%';
 const old=c?rows.find(x=>x.code===challengeCode(c)):undefined,r=friendOpponent&&c&&challengeCode(friendOpponent.challenge)===challengeCode(c)?friendOpponent:undefined;
 const comparison=[old?F('Личный рекорд: ','Personal best: ')+friendScore(old.score):'',r?F('Результат друга (со слов игрока): ','Friend result (self-reported): ')+friendScore(r.score):'',old&&r?(compareChallenge(old.score,r.score)<0?F('Ваш результат лучше.','Your result is better.'):compareChallenge(old.score,r.score)>0?F('Результат друга лучше.','Your friend scored better.'):F('Ничья.','Tie.')):''].filter(Boolean);
 T('challengeComparison',comparison.join('\n'));$('challengeComparison').style.whiteSpace='pre-line';$('challengeResume').hidden=!saved;
 T('challengeSaved',!canPersistRun()?F('Сохранение недоступно: результаты остаются только в этой вкладке.','Storage unavailable: results stay in this tab.'):saved?F('Есть незавершённое испытание. Обычный поход и кампания хранятся отдельно.','An unfinished challenge exists. Regular expedition and campaign saves are separate.'):'');
 ($('challengeStart') as HTMLButtonElement).disabled=!c;($('challengeCopy') as HTMLButtonElement).disabled=!c;
}
function openFriendChallenge(c?:FriendChallenge){
 const h=$('challengeHero') as HTMLSelectElement,d=$('challengeDiff') as HTMLSelectElement,r=$('challengeRoute') as HTMLSelectElement;
 if(!h.options.length){h.innerHTML=Object.entries(content.heroes).map(([id,v])=>'<option value="'+id+'">'+escapeHtml(t(v.name))+'</option>').join('');d.innerHTML=DIFFICULTY_IDS.map(id=>'<option value="'+id+'">'+escapeHtml(t(content.difficulty[id].name))+'</option>').join('');r.innerHTML=EXPEDITION_ROUTES.map(x=>'<option value="'+x.id+'">'+escapeHtml(routeName(x.id))+'</option>').join('');}
 ($('leaguePanel') as HTMLDetailsElement).open=false;($('heroLeaguePanel') as HTMLDetailsElement).open=!c;if(c)friendSet(c);else if(!friendFields())friendSet({version:2,hero:'mage',difficulty:'normal',route:'meadow',seed:friendRandom()});
 T('challengeMessage','');$('friendChallengeOv').hidden=false;$('start').inert=true;renderFriendChallenge();$('friendChallengeClose').focus();
}
function closeFriendChallenge(){ $('friendChallengeOv').hidden=true;$('start').inert=false;$('friendChallengeBtn').focus(); }
async function shareFriend(c:FriendChallenge,score?:ChallengeScore){
 const link=friendLink(c,score),status=$($('friendChallengeOv').hidden?'endChallengeStatus':'challengeMessage');try{if(navigator.share){await navigator.share({title:F('Последний бастион — испытание','Last Bastion — challenge'),url:link});return;}if(navigator.clipboard){await navigator.clipboard.writeText(link);status.textContent=F('Ссылка скопирована.','Link copied.');return;}}catch{}
 const input=$($('friendChallengeOv').hidden?'endChallengeLink':'challengeImport') as HTMLInputElement;input.hidden=false;input.value=link;input.focus();input.select();status.textContent=F('Скопируйте ссылку из поля.','Copy the link from the field.');
}
function finishFriendChallenge(g:Game,won:boolean){
 const c=challengeSpecFromRun(g.seed,g.heroClassOf(0),g.difficultyId,g.expedition);if(!c){persist(true);return;}
 const score:ChallengeScore={wave:won?10:Math.max(0,Math.min(10,g.clearedWave)),won,wall:Math.floor(Math.max(0,Math.min(100,100*g.w.hp[g.bastionId]/g.w.maxHp[g.bastionId]))),falls:g.battleReview().falls,ticks:g.tick};
 const rows=friendLocal(),updated=recordChallenge(rows,challengeCode(c),score,Date.now());let saved=true;try{store().setItem(FRIEND_CHALLENGE_KEY,JSON.stringify({version:1,records:updated}));}catch{saved=false;}
 friendLast={challenge:c,score};$('endChallengeLink').hidden=true;T('endChallengeStatus','');persist(true);
 for(const id of ['endStory','endContract','endRoute','endGrand','endGuildPatrol','endFeats','nextMap','retryChapter'])$(id).hidden=true;
 $('endT').textContent=won?F('Испытание выиграно!','Challenge won!'):F('Испытание завершено','Challenge finished');
 $('endHero').innerHTML=(previews[c.hero]?'<img src="'+previews[c.hero]+'" alt="">':'')+'<span><b>'+escapeHtml(t(content.heroes[c.hero].name))+'</b><small>'+escapeHtml(routeName(c.route))+'</small></span>';
 const league=leagueTrial(challengeCode(c)),heroTrial=heroLeagueTrial(challengeCode(c)),leagueEarned=league?F(league.ru,league.en)+' · '+leagueMedalName(leagueMedal(league.code,score))+' · ':heroTrial?F('Лига героев','Hero league')+' · '+leagueMedalName(heroLeagueMedal(heroTrial.code,score))+' · ':'';
 T('endChallengeText',leagueEarned+friendScore(score)+' · '+(!saved?F('Не удалось сохранить; поделитесь ссылкой','Could not save; share your result link'):!canPersistRun()?F('Только в этой вкладке','Only in this tab'):updated!==rows?F('Личный рекорд','Personal best'):F('Личный рекорд не улучшен','Personal best unchanged')));
 $('endChallenge').hidden=false;$('challengeResultCopy').textContent=F('Поделиться результатом','Share result');$('endS').innerHTML='';
 renderBattleReview(g,won);renderSkillReview(g);$('again').textContent=F('К испытаниям','Back to challenges');$('again').classList.add('go');$('end').hidden=false;bannerT=0;$('banner').style.opacity='0';
}
$('friendChallengeBtn').onclick=()=>openFriendChallenge();
$('friendChallengeClose').onclick=closeFriendChallenge;
for(const id of challengeInputs)$(id).addEventListener('change',renderFriendChallenge);
$('challengeRandom').onclick=()=>{($('challengeSeed') as HTMLInputElement).value=String(friendRandom());friendOpponent=undefined;renderFriendChallenge();};
$('challengeLoad').onclick=()=>{const parsed=friendParse(($('challengeImport') as HTMLInputElement).value.trim());if(!parsed){T('challengeMessage',F('Ссылка или код не распознаны.','Invalid link or code.'));return;}friendOpponent='score' in parsed?{challenge:parsed.challenge,score:parsed.score}:undefined;friendSet(parsed.challenge);T('challengeMessage','');renderFriendChallenge();};
$('challengeCopy').onclick=()=>{const c=friendFields();if(c)void shareFriend(c);};
$('challengeResultCopy').onclick=()=>{if(friendLast)void shareFriend(friendLast.challenge,friendLast.score);};
$('challengeStart').onclick=()=>{const c=friendFields();if(!c)return;
 if(savedRun(true,true)&&!confirm(F('Заменить только незавершённое испытание? Обычные сохранения не изменятся.','Replace only the unfinished challenge? Regular saves will not change.')))return;
 if(transport)leaveRoom();clearSave(true,true);closeFriendChallenge();unlockAudio();run.dmg=run.gold=run.deaths=0;run.start=performance.now();
 startRun({seed:c.seed,hero:c.hero,difficulty:c.difficulty,endless:false,adaptive:false,waves:EXPEDITION_WAVES,expedition:challengeRun(c)});
};
$('challengeResume').onclick=async()=>{const b=$('challengeResume') as HTMLButtonElement;b.disabled=true;try{
 if(transport)leaveRoom();unlockAudio();const g=await resume(k=>b.textContent=F('Загрузка ','Loading ')+Math.round(k*100)+'%',true,true);if(!g){T('challengeMessage',F('Сохранение испытания не открылось.','Challenge save could not open.'));return;}
 game=g;float=[];run.dmg=run.gold=run.deaths=0;run.start=performance.now();closeFriendChallenge();$('start').hidden=true;$('end').hidden=true;tut.step=-1;buildSkills();setPaused(true);
 }finally{b.disabled=false;renderFriendChallenge();}};
addEventListener('lb-language-change',()=>{if(!$('friendChallengeOv').hidden){const c=friendFields();($('challengeHero') as HTMLSelectElement).innerHTML='';openFriendChallenge(c);}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('friendChallengeOv').hidden){e.preventDefault();e.stopImmediatePropagation();closeFriendChallenge();}},{capture:true});
queueMicrotask(()=>{if(location.hash)return;const p=new URLSearchParams(location.search),c=parseChallenge(p.get('challenge')),r=parseChallengeResult(p.get('result'));if(c){if(r&&challengeCode(c)===challengeCode(r.challenge))friendOpponent=r;openFriendChallenge(c);}});


// A short list of actual checkpoints and a single contextual goal reduces the
// number of menu decisions, without replacing or starting other modes.
let guideHeroChoice:string|undefined;
function currentAdventureGuide(){
 const history=readHistory(store().getItem(HISTORY_KEY)),profile=loadExpedition(),grand=loadGrand(),story=fifthMemory,defense=savedRun(),expedition=savedRun(true);
 const preferred=guideHeroChoice??(history[0]?.hero??story?.hero??(grand&&preferredGrand(grand)?.hero)??Object.keys(profile.heroes).sort((a,b)=>heroBuild(profile,b).xp-heroBuild(profile,a).xp)[0]??'warrior');
 return adventureGuide({defense,expedition,chapter:nextRun(),story,storyTotal:FIFTH_TOTAL,grand:grand?preferredGrand(grand):null,gauntlet:readActiveGauntlet(),preferred,fresh:!$('quickStart').hidden,profile,academy:{...readAcademyOld(),...readAcademyCurrent()},titans:readTitanCurrent(),regional:readRegionalCurrent(),gauntletBest:readGauntletBest()});
}
function adventureLabel(g:AdventureGoal){
 const hero=t(content.heroes[g.hero].name),n=g.progress??0;
 switch(g.action){
 case 'resume-defense':return [F('Продолжить оборону','Resume defense'),hero+F(' · волна ',' · wave ')+n];
 case 'resume-expedition':return [F('Продолжить поход','Resume expedition'),hero+F(' · волна ',' · wave ')+n];
 case 'chapter-checkpoint':return [F('К сохранённой главе','Saved chapter'),hero+F(' · глава ',' · chapter ')+n];
 case 'story':return [F('Продолжить сюжет','Continue story'),hero+' · '+fifthName(n)+F(' · этап ',' · stage ')+(n+1)+'/'+FIFTH_TOTAL];
 case 'grand':return [n?F('Продолжить Великий поход','Continue Grand Expedition'):F('Великий поход','Grand Expedition'),hero+' · '+n+'/6 '+F('рубежей','frontiers')];
 case 'gauntlet':return [F('Марафон титанов','Titan gauntlet'),hero+' · '+n+'/5 '+F('боссов','bosses')];
 case 'expedition':return [F('Новая земля: ','New land: ')+routeName(g.route??'meadow'),hero+' · '+F('постоянный опыт и характеристики','permanent XP and attributes')];
 case 'academy':return [F('Испытать героя в Академии','Train in the Academy'),hero+' · '+n+'/3 '+F('боссов','bosses')];
 case 'titans':return [F('Испытания титанов','Titan trials'),hero+' · '+n+'/5 '+F('побед · мастерство','wins · mastery')];
 case 'crystal':return [F('Хрустальные хранители','Crystal Wardens'),hero+' · '+n+'/4 '+F('побед · мастерство','wins · mastery')];
 case 'new-story':return [F('Начать сюжет','Start the story'),F('Семь глав · обучение в бою','Seven chapters · learn in battle')];
 }
}
function actAdventure(goal:AdventureGoal){
 const fresh=currentAdventureGuide(),found=[...fresh.active,...(fresh.goal?[fresh.goal]:[])].find(g=>g.action===goal.action&&g.hero===goal.hero&&g.progress===goal.progress&&g.route===goal.route);
 if(!found){renderAdventureGuide();return;} // never act on a stale checkpoint
 switch(goal.action){
 case 'resume-defense':document.getElementById('resumeGo')?.click();break;
 case 'resume-expedition':realmHero.value=goal.hero;openRealm();$('realmResume').click();break;
 case 'chapter-checkpoint':document.getElementById('nextGo')?.click();break;
 case 'story':case 'new-story':openFifth();if(!fifthMemory){fifthHero.value=goal.hero;syncStarterChoice();}break;
 case 'grand':{const grand=loadGrand(),trail=grand&&grandHero(grand,goal.hero).trail;realmHero.value=goal.hero;if(trail)realmDiff.value=grandDifficulty(trail.tier);openRealm();$('grandJourney').scrollIntoView({block:'start'});break;}
 case 'expedition':realmHero.value=goal.hero;selectedRoute=goal.route??'meadow';selectedContract=undefined;openRealm();$('realmWorld').setAttribute('open','');renderRealmWorld();$('realmWorld').scrollIntoView({block:'nearest'});break;
 case 'crystal':openAcademy();academyPicker.value=goal.hero;selectedRegionalTier=crystalRegionalCollection(readRegionalCurrent(),goal.hero).next?.tier??'practice';renderAcademy();$('crystalAcademyHead').scrollIntoView({block:'start'});break;
 case 'academy':case 'titans':case 'gauntlet':openAcademy();academyPicker.value=goal.hero;renderAcademy();(goal.action==='gauntlet'?$('titanGauntletPanel'):goal.action==='titans'?$('academyTrials').querySelector<HTMLElement>('[data-titan][data-cleared="0"]')??$('academyTrials'):$('academyTrials').querySelector<HTMLElement>('[data-stage][data-cleared="0"]')??$('academyTrials')).scrollIntoView({block:'nearest'});break;
 }
}
function renderAdventureGuide(){
 const plan=currentAdventureGuide(),goals=plan.active.length?plan.active:plan.goal?[plan.goal]:[],panel=$('adventureGuide');panel.hidden=!goals.length;if(!goals.length)return;
 T('adventureGuideTitle',plan.active.length?F('Продолжить приключение','Continue your adventure'):F('Следующее приключение','Next adventure'));
 T('adventureGuideIntro',plan.active.length?F('Твои сохранённые приключения. Выбери любое, остальные останутся.','Your saved adventures. Choose any; the others stay saved.'):F('Одна ближайшая цель для героя. Все режимы доступны ниже.','One next goal for your hero. All modes are still available below.'));
 $('adventureGuideActions').replaceChildren(...goals.map(goal=>{const [title,detail]=adventureLabel(goal),b=document.createElement('button'),name=document.createElement('b'),sub=document.createElement('small');b.type='button';b.dataset.adventure=goal.action;b.dataset.hero=goal.hero;name.textContent=title;sub.textContent=detail;b.append(name,sub);b.onclick=()=>actAdventure(goal);return b;}));
}
masterySelect.addEventListener('change',()=>{guideHeroChoice=masterySelect.value;renderAdventureGuide();});
addEventListener('lb-adventure-refresh',renderAdventureGuide);addEventListener('lb-menu-refresh',renderAdventureGuide);addEventListener('lb-language-change',renderAdventureGuide);addEventListener('storage',renderAdventureGuide);renderAdventureGuide();

// A shared result only opens the comparison; it never starts a fight or alters a record.
if(gauntletFriend){openAcademy();academyPicker.value=gauntletFriend.hero;renderAcademy();$('gauntletSharePanel').scrollIntoView({block:'nearest'});}
