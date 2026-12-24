import {readAdventureLedger,recordCaravanWin,type AdventureWrite} from '../../core/src/forgottenAdventureLedger';
import {adventureAlbumHtml} from './forgottenAdventureAlbum';
import {flCanSpendSpeedSoul} from '../../core/src/forgottenSpeedEconomy';
import {flGearHasBenefit} from '../../core/src/forgottenLands';
import {flSpeedStatPurchaseText} from './forgottenGearDisplay';
import {createEastwoodCaravan,eastwoodAvailable} from '../../core/src/forgottenEastwoodCaravan';
import {mountEastwoodCaravan} from './forgottenEastwoodCaravanView';
import {flStaffSpecializationCard} from './forgottenStaffSpecializationView';
import {flSpecializeStaff} from '../../core/src/forgottenLands';
import type {FlStaffChoice} from '../../core/src/forgottenStaffSpecialization';
import {flEquippedRange} from '../../core/src/forgottenLands';
import {regionMapDestination} from './forgottenMapDestination';
import {greenContactShadowPlan,makeGreenContactShadowStamp,paintGreenContactShadows,type GreenContactShadow} from './forgottenGreenContactShadow';
import {GreenWaterClock,paintGreenWaterSurface} from './forgottenGreenWaterMotion';
import {paintGreenShoreline} from './forgottenGreenShoreline';
import {flReadExpeditionPassport} from '../../core/src/forgottenExpeditionPassport';
import {renderExpeditionPassport} from './forgottenExpeditionPassportView';
import {flMigrateWorld} from '../../core/src/forgottenWorldTransition';
import {paintGreenHubPaving,paintGreenHubVerge} from './forgottenGreenHubPaving';
import {acquireForgottenWriterLock} from './forgottenWriterLock';
import {FL_CHAOS_COMBAT_ADAPTER,type FlChaosLandsCombatSnapshot,type FlChaosHero} from '../../core/src/forgottenChaosLandsCombat';
import {createChaosLandsView} from './forgottenChaosLandsView';
import {FL_FIRE_COMBAT_ADAPTER,type FlFireLandsCombatSnapshot,type FlFireHero} from '../../core/src/forgottenFireLandsCombat';
import {createFireLandsView} from './forgottenFireLandsView';
import {renderHealthHud,renderPauseButton} from './forgottenHudStatus';
import {FL_FROST_COMBAT_ADAPTER,type FlFrostMountainsCombatSnapshot,type FlFrostHero} from '../../core/src/forgottenFrostMountainsCombat';
import {createFrostMountainsView} from './forgottenFrostMountainsView';
import {flLegacyStart,flCommitLegacyGreen,type FlLegacyLease} from '../../core/src/forgottenLegacyStorage';
import {flWeaponDisplay,flGearDisplay,flEarnedLegendaryCard,flWeaponProgress} from './forgottenGearDisplay';
import {createDeadForestView} from './forgottenDeadForestView';
import {setAudioRegionQuiet} from './sfx';
import {FL_DF_COMBAT_ADAPTER,type FlDeadForestCombatSnapshot,type FlDfHero} from '../../core/src/forgottenDeadForestCombat';
import {flOpenRebirthStorage,flCommitRebirthStorage,flRebirthGreenTravelSession,flRebirthActive,flRebirthCycle,flPreviewRebirth,flPrepareRebirthCandidate,type FlRebirthWorld,type FlRebirthBoon,type FlRebirthConfirm} from '../../core/src/forgottenRebirthWorld';
import {FL_MARSH_COMBAT_ADAPTER,type FlCursedMarshCombatSnapshot,type FlMarshHero} from '../../core/src/forgottenCursedMarshCombat';
import {createCursedMarshView} from './forgottenCursedMarshView';
import {FL_LIFESTEAL_MAX_STAT,flCanSpendLifesteal} from '../../core/src/forgottenCombatRules';
import {flRestoreChaosWorldGreen,flChaosRebirthEligible,type FlChaosCapture,type FlChaosRegion} from '../../core/src/forgottenChaosWorld';
import {type FlStorageSession} from '../../core/src/forgottenWorldStorage';
import {FL_CM_COMBAT_ADAPTER,type FlCrystalMinesCombatSnapshot,type FlCmHero} from '../../core/src/forgottenCrystalMinesCombat';
import {createCrystalMinesView} from './forgottenCrystalMinesView';
import {flCanLeaveGreen} from '../../core/src/forgottenWorldSave';
import {flPetTick,flPetWard,flPetPotionRequest,flPetPotionResult,FL_PET_GEAR,flPetEquip,flPetUpgrade,type FlPetGear,type FlPet} from '../../core/src/forgottenPetEquipment';
import {ForgottenMobMotion} from './forgottenMobMotion';
import {ForgottenCombatFx,sampleCombatHit,type HitMotion} from './forgottenCombatFx';
import {FL_CONTRACT_BY_ID,flContractBoard,flContractStats,flAcceptContract,flCancelContract,flClaimContract,flContractProgress,flContractObjectiveText,type FlContract} from '../../core/src/forgottenLandsContracts';
import {FL_LANDMARKS} from '../../core/src/forgottenLandmarks';
import {FL_WATCH,flWatchActive,flWatchEligible,flWatchSatisfied,flWatchGoal} from '../../core/src/forgottenLandsWatch';
import {ForgottenStepMotion} from './forgottenMotion';
import {ForgottenFrameClock} from './forgottenFrameClock';
import {FORGOTTEN_ART,type ForgottenSprite} from './forgottenArt';
import {FL_REGIONS,FL_WIDTH,FL_HEIGHT,FL_WEAPONS,FL_GEAR,FL_STATS,FL_MOBS,FL_BOSS_STRIKES,FL_OBJECTS,FL_QUESTS,FL_HOME,
 serializeForgottenLands,flTerrain,flPath,flCombatReach,flWalkable,flDistance,flMove,flDash,flMoveInterval,flStep,flLevel,flMaxHp,flEffective,flAvailableMobs,flQuestReady,flInteract,flClaimWatchQuest,flBuy,flEquip,flPotion,flUpgradeWeapon,flSpendSoul,flAbility,flTeleport,flStartRaid,flFortify,flSetPeriodicRaids,flPeriodicRaidStatus,FL_PERIODIC_RAID_INTERVAL,
 type FlState,type FlPoint,type FlMob,type FlObject,type FlObjectId,type FlWeaponId,type FlGear,type FlStat} from '../../core/src/forgottenLands';
type Intent={kind:'ground';p:FlPoint}|{kind:'mob';id:string}|{kind:'object';id:FlObjectId};
type Panel='caravan'|'contracts'|'journal'|'gear'|'stats'|'base'|'map'|'regions'|'passport'|'';
const TICK=135;
const palette={grass:'#5c7e3e',road:'#b2996b',water:'#287da0',rock:'#858a78',ruin:'#827563',forest:'#456c35',bridge:'#9d7946',cliff:'#74776d'};
export function installForgottenLands(button:HTMLButtonElement,home:HTMLElement,F:(ru:string,en:string)=>string){
 const adapter=FL_DF_COMBAT_ADAPTER,cmAdapter=FL_CM_COMBAT_ADAPTER,marshAdapter=FL_MARSH_COMBAT_ADAPTER,winterAdapter=FL_FROST_COMBAT_ADAPTER,fireAdapter=FL_FIRE_COMBAT_ADAPTER,chaosAdapter=FL_CHAOS_COMBAT_ADAPTER;
 type World=FlRebirthWorld<FlDeadForestCombatSnapshot,FlCrystalMinesCombatSnapshot,FlCursedMarshCombatSnapshot,FlFrostMountainsCombatSnapshot,FlFireLandsCombatSnapshot,FlChaosLandsCombatSnapshot>;
 type WorldCapture=FlChaosCapture<FlDeadForestCombatSnapshot,FlCrystalMinesCombatSnapshot,FlCursedMarshCombatSnapshot,FlFrostMountainsCombatSnapshot,FlFireLandsCombatSnapshot,FlChaosLandsCombatSnapshot>;
 let caravanView:ReturnType<typeof mountEastwoodCaravan>|null=null,caravanEntrySnapshot:string|null=null,caravanAlbumStatus:AdventureWrite|null=null;
 const caravanAlbumStore={getItem:(key:string)=>localStorage.getItem(key),setItem:(key:string,value:string)=>localStorage.setItem(key,value)};const readCaravanAlbum=()=>readAdventureLedger(caravanAlbumStore);
 let worldSession:FlStorageSession<World>|null=null,pet:FlPet|null=null,releaseLock:(()=>void)|null=null,launching=false,cancelPendingLock:(()=>void)|null=null;
 let lastSaved:string|null=null,legacyLease:FlLegacyLease|null=null,saveBlocked=false,saveConflict=false;
 let shownLandmarks=0,trackWatch=false,trackContract=false,holding=false,holdTarget:string|null=null,cameraZoom=1,lastDir={x:1,y:0},manualNext=0;
 const keys=new Set<string>();let fieldJoy:{id:number;x:number;y:number;cx:number;cy:number;far:boolean;eligible:boolean;capture:Intent|null;t0:number}|null=null;
 const fieldTouches=new Map<number,{x:number;y:number}>();let fieldPinch:{d0:number;zoom:number}|null=null;
 let state:FlState|null=null,intent:Intent|null=null,loop:number|undefined,active=false,panel:Panel='',paused=false,storageError=false,uiKey='',lastNote='',mapView=false;
 const frameClock=new ForgottenFrameClock(TICK,3);
 const root=document.createElement('section');root.id='flWorld';root.hidden=true;root.setAttribute('aria-label',F('Забытые земли','Forgotten Lands'));
 root.innerHTML=`<div id="flHead"><button id="flBack" type="button">‹</button><div><b id="flTitle"></b><small id="flSubtitle"></small></div><button id="flPause" type="button" data-pause-icon aria-pressed="false"></button></div>
 <div id="flHud"><div id="flHp"></div><div id="flMoney"></div><div id="flWeaponsHud"></div><div id="flAlert" role="status"></div></div>
 <div id="flStage"><canvas id="flCanvas" tabindex="0" aria-label="World map"></canvas><canvas id="flFx" aria-hidden="true"></canvas><canvas id="flMini" tabindex="0" role="button" aria-controls="flPanel" aria-label="Minimap"></canvas><div id="flMarker"></div><div id="flFloatingJoy" hidden aria-hidden="true"><i></i></div></div>
 <div id="flQuest"><div><b id="flQuestTitle"></b><small id="flQuestText"></small></div><button id="flGuide" type="button"></button></div>
 <div id="flControls"><div id="flDpad"><button data-dir="0,-1">↑</button><button data-dir="-1,0">←</button><button data-dir="1,0">→</button><button data-dir="0,1">↓</button><button id="flStick" aria-label="Joystick">●</button></div><div id="flActions"><button id="flAttack" type="button"></button><button id="flDodge" type="button"></button><button id="flHold" type="button"></button><button id="flInteract" type="button"></button><button id="flPotion" type="button"></button><button id="flAbility" type="button"></button><button id="flReturn" type="button"></button></div></div>
 <nav id="flNav"><button data-panel="journal">▤</button><button data-panel="gear">⚔</button><button data-panel="stats">★</button><button data-panel="base">▣</button><button data-panel="map">◉</button><button data-panel="regions">◆</button></nav>
 <section id="flPanel" aria-labelledby="flPanelTitle" hidden><header><b id="flPanelTitle"></b><button id="flPanelClose">×</button></header><div id="flPanelBody"></div></section>
 <div id="flToast" role="status"></div>`;
 document.body.append(root);
 const style=document.createElement('style');style.textContent=`
 #flWorld{position:fixed;inset:0;z-index:450;display:grid;grid-template-rows:auto auto minmax(105px,1fr) auto auto auto;overflow:hidden;background:radial-gradient(at 50% 0,#394a32,#14231c);color:#ffecd0;font:13px/1.3 system-ui;touch-action:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);box-sizing:border-box}
 #flWorld[hidden],#flPanel[hidden]{display:none} #flWorld button{color:#fff0d0;background:linear-gradient(#4b5a42,#2a3c2f);border:1px solid #a99b69;border-radius:8px;padding:6px 8px;min-height:38px;min-width:36px;margin:0;cursor:pointer;font:600 12px/1.15 system-ui}#flWorld button:disabled{opacity:.4;cursor:default}#flWorld button:focus-visible{outline:2px solid #ffd76c;outline-offset:1px}
 #flHead{display:flex;gap:8px;align-items:center;padding:5px 8px;border-bottom:1px solid #82714e;background:#1d2d23}#flHead>div{flex:1}#flHead b{font-size:16px}#flHead small,#flQuest small{display:block;color:#c2d5b7;font-size:11px}#flHud{padding:4px 8px;display:grid;grid-template-columns:1fr auto;gap:3px 9px;background:#1a2a20}#flHp{font-weight:700;color:#c0eeb6}#flMoney{font-size:12px;color:#f6d69b;text-align:right}#flWeaponsHud{grid-column:1/-1;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}#flWeaponsHud button{min-height:25px;min-width:0;font-size:10px;padding:3px 2px;position:relative;overflow:hidden;white-space:nowrap}#flWeaponsHud button[data-locked=true]{opacity:.5;background:#273429}#flWeaponsHud button[data-cd=true]{border-color:#607452;color:#c0b28e}#flWeaponsHud button[data-crit-charged=true]{border-color:#ffda79;box-shadow:inset 0 0 0 1px #ffda79}#flWeaponsHud button[data-crit-charged=true]::after{content:'';position:absolute;top:2px;right:3px;width:5px;height:5px;background:#ffda79;border-radius:50%}#flWorld [data-weapon-progress]{display:block;color:#cedeb5;font-weight:600;overflow-wrap:anywhere}#flWorld [data-weapon-progress][data-crit-charged=true]{color:#ffda79}#flAlert{grid-column:1/-1;color:#ffe2a5;font-size:11px}#flAlert:empty{display:none}
 #flWorld [data-pause-icon]{display:grid;place-items:center}#flWorld [data-pause-icon]::before{content:'';display:block;width:12px;height:14px;background:linear-gradient(to right,currentColor 0 34%,transparent 34% 66%,currentColor 66% 100%)}#flWorld [data-pause-icon][aria-pressed=true]::before{width:0;height:0;background:none;border-top:7px solid transparent;border-bottom:7px solid transparent;border-left:12px solid currentColor;margin-left:2px}
 #flWorld [data-health-track]{height:7px;background:#18231c;border:1px solid #87917c;border-radius:5px;box-sizing:border-box;overflow:hidden}#flWorld [data-health-fill]{height:100%;border-radius:3px;background:#52dc83}#flWorld [data-health-fill][data-health-tone=warning]{background:#eeb94e}#flWorld [data-health-fill][data-health-tone=critical]{background:#ef685e}
 #flStage{position:relative;min-height:0;overflow:hidden;isolation:isolate;background:#203b29}#flCanvas{position:relative;inset:auto;display:block;width:100%;height:100%;touch-action:none;cursor:crosshair}#flFx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#flMini{position:absolute;inset:auto 6px auto auto;right:6px;top:6px;width:92px;height:92px;border:1px solid #dabd78;border-radius:50%;aspect-ratio:1;background:#132519;cursor:zoom-in;box-shadow:0 2px 8px #0008}#flMarker{position:absolute;bottom:6px;left:6px;padding:4px 7px;background:#14291de5;border:1px solid #c2a970;border-radius:5px;color:#f4e3b8;pointer-events:none;font-size:11px}
 #flQuest{display:flex;gap:6px;align-items:center;background:#24352a;padding:6px 8px;border-top:1px solid #917c53}#flQuest>div{flex:1;min-width:0}#flQuest b{color:#f6ce85}#flQuest button{flex:none}
 #flControls{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 8px;background:#263b2d;border-top:1px solid #536d4f}#flDpad{display:grid;grid-template-columns:repeat(3,36px);grid-template-rows:repeat(2,36px);gap:2px}#flDpad button{min-height:34px;padding:0;font-size:17px;touch-action:none;border-radius:50%;background:radial-gradient(#607e58,#243e2d);border:1px solid #b2cb89}#flDpad button:nth-child(1){grid-area:1/2}#flDpad button:nth-child(2){grid-area:2/1}#flDpad button:nth-child(3){grid-area:2/3}#flDpad button:nth-child(4){grid-area:2/2}#flActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;max-width:430px;flex:1}#flActions button{min-height:34px;padding:5px;border-radius:18px;background:radial-gradient(#5b6c49,#263b2d)}
 #flNav{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px;padding:4px 6px;background:#1c2d23;border-top:1px solid #685f43}#flNav button{min-width:0;min-height:37px;padding:3px;font-size:11px}#flNav button[data-active=true]{background:#72613b;border-color:#e9c983}#flMini:focus-visible{outline:2px solid #ffd76c;outline-offset:2px}
 #flDpad{position:relative;width:96px;height:82px;flex:none;display:block;border-radius:50%;background:radial-gradient(ellipse,#54765377,#152c2355 65%,#99b98b45 68%,#142b2292 72%);touch-action:none}#flDpad button{position:absolute;min-height:24px;min-width:28px;width:29px;height:26px;padding:0;line-height:22px;border:0;background:transparent;box-shadow:none}#flDpad button:nth-child(1){left:34px;top:0}#flDpad button:nth-child(2){left:1px;top:28px}#flDpad button:nth-child(3){right:1px;top:28px}#flDpad button:nth-child(4){left:34px;bottom:0}#flDpad #flStick{left:33px;top:27px;width:30px;height:28px;border:1px solid #aecf9c;background:radial-gradient(#7ca66c,#325b3e);color:#d1e6b3;box-shadow:0 1px 4px #0008;touch-action:none}
 #flPanel{position:absolute;z-index:3;inset:0 0 47px;background:rgba(20,34,26,.98);display:flex;flex-direction:column;border:1px solid #8b8158;padding:9px;touch-action:pan-y}#flPanel header{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:16px}#flPanelBody{overflow:auto;touch-action:pan-y;flex:1;padding:8px 0}#flPanelBody article{padding:8px;margin:5px 0;border:1px solid #7c8056;background:#293c2b;border-radius:8px}#flPanelBody .flRows button small{display:block;color:#c9dab9;font-size:11px;margin-top:2px}#flPanelBody .flRows button span{overflow-wrap:anywhere}#flPanelBody article small{display:block;color:#c9dab9}#flPanelBody .flGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:5px}#flPanelBody select{max-width:100%;width:100%;background:#263d2e;color:#ffe6bb;border:1px solid #9c9a6c;border-radius:5px;min-height:34px}#flPanelBody .flRows button{width:100%;display:flex;justify-content:space-between;align-items:center;gap:5px;margin:4px 0;text-align:left}#flPanelBody .flRows button span{min-width:0}#flPanelBody .flMap{position:static;inset:auto;height:auto;width:100%;max-width:680px;aspect-ratio:58/34;display:block;margin:auto;border:1px solid #a39668}#flToast{position:absolute;left:10px;right:10px;top:95px;pointer-events:none;text-align:center;color:#ffe7a6;text-shadow:0 2px 3px #000}
 @media(min-width:850px){#flWorld{grid-template-rows:auto auto minmax(160px,1fr) auto auto auto}#flStage{margin-inline:auto;width:min(100%,1180px)}#flDpad{grid-template-columns:repeat(3,45px);grid-template-rows:repeat(2,40px)}#flPanel{left:50%;right:0;bottom:60px}#flHud,#flQuest,#flControls,#flNav{padding-inline:18px}#flMini{width:126px;height:126px}}
 @media(max-height:490px) and (min-width:500px){#flWorld{grid-template-columns:minmax(0,1fr) 220px;grid-template-rows:auto auto minmax(130px,1fr) auto;gap:0}#flHead{grid-column:1/-1;padding:2px 6px}#flHead button{min-height:30px}#flHud{grid-column:1/-1;grid-template-columns:1fr auto minmax(240px,1fr);padding:2px 6px;align-items:center}#flWeaponsHud{grid-column:auto}#flStage{grid-row:3;grid-column:1;width:100%;margin:0}#flQuest{grid-column:2;grid-row:3;align-self:start;flex-direction:column;align-items:stretch;border-top:0;padding:7px 6px}#flControls{grid-column:2;grid-row:3;align-self:end;flex-wrap:wrap;justify-content:center;padding:4px}#flDpad{grid-template-columns:repeat(3,31px);grid-template-rows:repeat(2,29px)}#flDpad button{min-height:28px;min-width:28px}#flActions{flex-basis:100%;gap:3px}#flActions button{min-height:27px;font-size:10px}#flNav{grid-column:1/-1;grid-row:4;padding:2px 6px}#flNav button{min-height:29px}#flMini{width:75px;height:75px}#flPanel{bottom:35px}}
 @media(max-width:360px){#flWorld{font-size:12px}#flHead b{font-size:14px}#flDpad{grid-template-columns:repeat(3,31px);grid-template-rows:repeat(2,32px)}#flDpad button{min-width:30px;min-height:30px}#flNav button{font-size:10px;padding-inline:2px}#flQuest button{font-size:11px;padding:4px}#flMini{width:78px;height:78px}#flMoney{font-size:11px}}

 /* Landscape and portrait share the same main-game style: world fills the frame,
    floating left stick, compact right action cluster. Panels still sit above it. */
 #flWorld{grid-template-rows:auto auto minmax(105px,1fr) auto auto}
 #flControls{position:absolute;grid-column:auto;grid-row:auto;align-self:auto;z-index:2;left:0;right:0;bottom:var(--fl-controls-bottom,90px);background:transparent;border:0;pointer-events:none;padding:5px 8px;align-items:end;gap:4px}
 #flDpad,#flActions,#flControls button{pointer-events:auto}
 #flActions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;flex:none;max-width:none;width:min(57vw,256px)}
 #flActions button{width:100%;aspect-ratio:1;border-radius:50%;min-height:0;min-width:0;padding:3px 2px;font-size:10px;font-weight:700;line-height:1.1;white-space:normal;overflow:hidden;background:radial-gradient(circle at 38% 26%,#526e4bdb,#172b20ee);border:2px solid #c9a760;box-shadow:0 2px 6px #0008}
 #flActions button:disabled{opacity:.46}#flAttack:not(:disabled){border-color:#ffc96f;color:#ffe4ab}#flDodge:not(:disabled){border-color:#85d3ef;color:#d6f4ff}#flHold[aria-pressed=true]{background:#8b7438;color:#fff4c2}
 #flMarker{bottom:calc(clamp(78px,26vw,120px) + 10px)}
 #flFloatingJoy{position:absolute;z-index:2;pointer-events:none;width:94px;height:94px;border:2px solid #e2d08890;border-radius:50%;background:#14271c38;transform:translate(-50%,-50%);box-shadow:inset 0 0 16px #0006}
 #flFloatingJoy i{position:absolute;left:50%;top:50%;width:37px;height:37px;border-radius:50%;background:#a8cf84b5;border:2px solid #eff6cc;transform:translate(-50%,-50%);box-shadow:0 2px 4px #0007}
 #flFloatingJoy[hidden]{display:none}
 @media(max-width:360px){#flActions{width:57vw;gap:3px}#flActions button{font-size:9px;padding-inline:1px;overflow-wrap:anywhere}#flMarker{bottom:95px}}
 @media(max-height:490px) and (min-width:500px){#flWorld{grid-template-columns:minmax(0,1fr) 194px;grid-template-rows:auto auto minmax(130px,1fr) auto}
   #flControls{position:absolute;left:0;right:0;bottom:var(--fl-controls-bottom,35px);display:flex;justify-content:space-between;flex-wrap:nowrap;align-items:end;padding:5px 7px}
   #flActions{width:186px;gap:3px}#flActions button{font-size:9px}#flMarker{bottom:5px;left:104px}
   #flQuest{align-self:start}#flDpad{width:96px;height:82px}
   #flPanelBody .flMap{box-sizing:border-box;width:auto;max-width:100%;height:clamp(120px,calc(100vh - 120px),370px);height:clamp(120px,calc(100dvh - 120px),370px)}}
 `;document.head.append(style);
 const art=new Map<ForgottenSprite,HTMLImageElement>();for(const [key,src] of Object.entries(FORGOTTEN_ART)){if(!src)continue;const img=new Image();img.src=src;art.set(key as ForgottenSprite,img);}
 const sprite=(c:CanvasRenderingContext2D,name:ForgottenSprite,x:number,y:number,z:number,scale=1.5)=>{const img=art.get(name);if(!img?.complete||!img.naturalWidth)return false;const w=z*scale,h=w*img.naturalHeight/img.naturalWidth;c.drawImage(img,x-w/2,y-h+z*.25,w,h);return true;};
 const heroMotion=new ForgottenStepMotion(),mobMotion=new ForgottenMobMotion(),reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let lastMotionPaint=-Infinity,motionDeaths=-1,motionDodge=-1,motionReturn=-1;
 const waterClock=new GreenWaterClock();
 const combatFx=new ForgottenCombatFx(),hitMotion:HitMotion={rise:0,drift:0,alpha:0,impact:0};
 let lastFxPaint=-Infinity,fxPainted=false;
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#'+id)!;
 const canvas=el<HTMLCanvasElement>('flCanvas'),mini=el<HTMLCanvasElement>('flMini'),ctx=canvas.getContext('2d')!,fx=el<HTMLCanvasElement>('flFx'),fxCtx=fx.getContext('2d')!,mctx=mini.getContext('2d')!,panelEl=el('flPanel'),body=el('flPanelBody');
 const label=(v:{name:string;en:string})=>F(v.name,v.en);
 const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
 const click=(id:string,fn:()=>void)=>el<HTMLButtonElement>(id).onclick=fn;
 // FL's labels are explicitly bilingual; keep the generic page translator from reinterpreting them.
 const named=(e:HTMLElement,text:string,tooltip=true)=>{
   if(!e.hasAttribute('data-no-translate'))e.setAttribute('data-no-translate','');
   if(e.getAttribute('aria-label')!==text)e.setAttribute('aria-label',text);
   if(tooltip&&e.title!==text)e.title=text;
 };
 function updatePauseLabel(){renderPauseButton(el('flPause'),paused,paused?F('Продолжить игру','Resume game'):F('Пауза','Pause game'));}
 function updatePanelAccessibility(){
   root.querySelectorAll<HTMLButtonElement>('#flNav [data-panel]').forEach(b=>{
     const on=b.dataset.panel===panel;
     b.dataset.active=String(on);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-controls','flPanel');
   });
   mini.setAttribute('aria-expanded',String(panel==='map'));
 }
 function refreshStaticLabels(){
   root.setAttribute('aria-label',F('Забытые земли','Forgotten Lands'));
   named(el('flBack'),F('Вернуться в главное меню','Return to main menu'));
   named(el('flPanelClose'),F('Закрыть панель','Close panel'));
   named(canvas,F('Игровая карта','World map'),false);
   named(mini,F('Открыть карту','Open map'));
   named(el('flStick'),F('Джойстик движения','Movement joystick'));
   named(el('flNav'),F('Панели героя','Hero panels'),false);
   const dirs:Record<string,string>={'0,-1':F('Двигаться вверх','Move up'),'-1,0':F('Двигаться влево','Move left'),'1,0':F('Двигаться вправо','Move right'),'0,1':F('Двигаться вниз','Move down')};
   root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(b=>named(b,dirs[b.dataset.dir!]));
   const titles:Record<string,string>={journal:F('Задания','Quests'),gear:F('Оружие','Gear'),stats:F('Статы','Stats'),base:F('База','Base'),map:F('Карта','Map'),regions:F('Мир','World'),contracts:F('Контракты','Contracts')};
   root.querySelectorAll<HTMLButtonElement>('#flNav [data-panel]').forEach(b=>{
     const text=titles[b.dataset.panel!];if(!text)return;
     if(b.textContent!==text)b.textContent=text;
     named(b,text,b.dataset.panel!=='regions'); // regions keeps its existing chronicle count tooltip
   });
   updatePauseLabel();updatePanelAccessibility();
 }
 let toastTime=0;
 function toast(text:string){el('flToast').textContent=text;toastTime=performance.now()+2300;}
 const worldAdapters=[adapter,cmAdapter,marshAdapter,winterAdapter,fireAdapter,chaosAdapter] as const;
 const currentWorld=()=>worldSession?flRebirthActive(worldSession.world):null;
 const currentCycle=()=>worldSession?flRebirthCycle(worldSession.world):'0';
 function passportHtml(capture:WorldCapture){let model=null;let saved=false;
  if(worldSession){const candidate=flPrepareRebirthCandidate(worldSession.world,worldSession.world.revision,capture,undefined,...worldAdapters);if(candidate.ok)model=flReadExpeditionPassport(JSON.stringify(candidate.world));if(!model){saved=true;model=flReadExpeditionPassport(JSON.stringify(worldSession.world));}}
  else if(capture.region==='green'){const legacy=flMigrateWorld(serializeForgottenLands(capture.state));if(legacy)model=flReadExpeditionPassport(JSON.stringify(legacy));}
  return model?'<article data-passport-source="'+(saved?'saved':'current')+'"><small>'+F(saved?'Последний проверенный сохранённый прогресс':'Текущий прогресс · просмотр без сохранения',saved?'Last validated saved progress':'Current progress · read-only view')+'</small></article>'+renderExpeditionPassport(model,F):'<article>'+F('Не удалось проверить прогресс. Сохранение не изменено.','Progress could not be validated. Save unchanged.')+'</article>';
 }
 function commitWorld(session:FlStorageSession<World>,capture:WorldCapture,destination?:FlChaosRegion){return flCommitRebirthStorage(localStorage,session,session.world.revision,capture,destination,...worldAdapters);}
 const lifestealUnlocked=()=>{const local=currentWorld()?.regions.marsh;return !!local&&marshAdapter.necromancerClaimed(local);};
 const fireAvailable=()=>{const local=currentWorld()?.regions.winter;return !!local&&winterAdapter.dragonClaimed(local);};
 const chaosAvailable=()=>{const local=currentWorld()?.regions.fire;return !!local&&fireAdapter.demonClaimed(local);};
 const rebirthEligible=()=>!!worldSession&&flChaosRebirthEligible(flRebirthActive(worldSession.world),...worldAdapters);
 const marshAvailable=()=>{const local=currentWorld()?.regions.crystal;return !!local&&cmAdapter.titanClaimed(local);};
 function isV2(){return !!worldSession&&(worldSession.source==='v2-primary'||worldSession.source==='v2-backup');}
 function commitDf(s:FlDeadForestCombatSnapshot,h:FlDfHero){if(!worldSession)return false;const result=commitWorld(worldSession,{region:'deadforest',local:s,hero:h});if(!result.ok){if(result.retrySession)worldSession=result.retrySession;return false;}worldSession=result.session;return true;}
 function save(){if(!state||saveBlocked)return false;if(panel==='caravan')return true;try{
  if(isV2()&&worldSession){const result=commitWorld(worldSession,{region:'green',state,pet});if(!result.ok){if(result.retrySession)worldSession=result.retrySession;saveBlocked=saveConflict=result.reason==='conflict';storageError=true;return false;}worldSession=result.session;storageError=false;return true;}
  if(!legacyLease)return false;const result=flCommitLegacyGreen(localStorage,legacyLease,state);if(!result.ok){if(result.retryLease)legacyLease=result.retryLease;saveBlocked=saveConflict=result.reason==='conflict';storageError=true;return false;}legacyLease=result.lease;lastSaved=legacyLease.primaryRaw;storageError=false;return true;}catch{storageError=true;return false;}}
 const df=createDeadForestView(root,style.textContent!,F,{adventureWriter:()=>!navigator.locks?.request||!!releaseLock,...{cycle:currentCycle,passport:(local,hero)=>passportHtml({region:'deadforest',local,hero})},lifestealUnlocked,marshAvailable,winterAvailable:lifestealUnlocked,fireAvailable,chaosAvailable,save:commitDf,leave:(local,hero,destination='green')=>{
  if(!commitDf(local,hero)||!worldSession)return false;const r=commitWorld(worldSession,{region:'deadforest',local,hero},destination);if(!r.ok){if(r.retrySession)worldSession=r.retrySession;return false;}worldSession=r.session;
  if(destination==='crystal'){const w=flRebirthActive(r.session.world);if(!w.regions.crystal)return false;cm.start(structuredClone(w.regions.crystal),structuredClone(w.hero));return true;}
  const restored=flRestoreChaosWorldGreen(flRebirthActive(r.session.world),adapter,cmAdapter,marshAdapter,winterAdapter,fireAdapter,chaosAdapter);if(!restored)return false;pet=flRebirthActive(r.session.world).hero.pet;startGreen(restored);return true;
 },close:(local,hero)=>{if(!commitDf(local,hero))return false;showMenu();return true;}});
 function commitCm(s:FlCrystalMinesCombatSnapshot,h:FlCmHero){if(!worldSession)return false;const result=commitWorld(worldSession,{region:'crystal',local:s,hero:h});if(!result.ok){if(result.retrySession)worldSession=result.retrySession;return false;}worldSession=result.session;return true;}
 const cm=createCrystalMinesView(root,style.textContent!,F,{adventureWriter:()=>!navigator.locks?.request||!!releaseLock,...{cycle:currentCycle,passport:(local,hero)=>passportHtml({region:'crystal',local,hero})},lifestealUnlocked,winterAvailable:lifestealUnlocked,fireAvailable,chaosAvailable,save:commitCm,leave:(local,hero,destination='deadforest')=>{
  if(!worldSession)return false;const r=commitWorld(worldSession,{region:'crystal',local,hero},destination);if(!r.ok){if(r.retrySession)worldSession=r.retrySession;return false;}worldSession=r.session;const w=flRebirthActive(r.session.world);if(destination==='marsh'){if(!w.regions.marsh)return false;marsh.start(structuredClone(w.regions.marsh),structuredClone(w.hero));return true;}if(!w.regions.deadforest)return false;df.start(structuredClone(w.regions.deadforest),structuredClone(w.hero));return true;
 },close:(local,hero)=>{if(!commitCm(local,hero))return false;showMenu();return true;}});
 function commitMarsh(s:FlCursedMarshCombatSnapshot,h:FlMarshHero){if(!worldSession)return false;const result=commitWorld(worldSession,{region:'marsh',local:s,hero:h});if(!result.ok){if(result.retrySession)worldSession=result.retrySession;return false;}worldSession=result.session;return true;}
 const marsh=createCursedMarshView(root,style.textContent!,F,{...{cycle:currentCycle,passport:(local,hero)=>passportHtml({region:'marsh',local,hero})},fireAvailable,chaosAvailable,save:commitMarsh,leave:(local,hero,destination='crystal')=>{if(!worldSession)return false;const r=commitWorld(worldSession,{region:'marsh',local,hero},destination);if(!r.ok){if(r.retrySession)worldSession=r.retrySession;return false;}worldSession=r.session;const w=flRebirthActive(r.session.world);if(destination==='winter'){if(!w.regions.winter)return false;frost.start(structuredClone(w.regions.winter),structuredClone(w.hero));return true;}if(!w.regions.crystal)return false;cm.start(structuredClone(w.regions.crystal),structuredClone(w.hero));return true;},close:(local,hero)=>{if(!commitMarsh(local,hero))return false;showMenu();return true;}});
 function commitFrost(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero){if(!worldSession)return false;const result=commitWorld(worldSession,{region:'winter',local:s,hero:h});if(!result.ok){if(result.retrySession)worldSession=result.retrySession;return false;}worldSession=result.session;return true;}
 const frost=createFrostMountainsView(root,style.textContent!,F,{adventureWriter:()=>!navigator.locks?.request||!!releaseLock,...{cycle:currentCycle,passport:(local,hero)=>passportHtml({region:'winter',local,hero})},lifestealUnlocked,chaosAvailable,save:commitFrost,leave:(local,hero,destination='marsh')=>{if(!worldSession)return false;const r=commitWorld(worldSession,{region:'winter',local,hero},destination);if(!r.ok){if(r.retrySession)worldSession=r.retrySession;return false;}worldSession=r.session;const w=flRebirthActive(r.session.world);if(destination==='fire'){if(!w.regions.fire)return false;fire.start(structuredClone(w.regions.fire),structuredClone(w.hero));return true;}if(!w.regions.marsh)return false;marsh.start(structuredClone(w.regions.marsh),structuredClone(w.hero));return true;},close:(local,hero)=>{if(!commitFrost(local,hero))return false;showMenu();return true;}});
 function commitFire(s:FlFireLandsCombatSnapshot,h:FlFireHero){if(!worldSession)return false;const result=commitWorld(worldSession,{region:'fire',local:s,hero:h});if(!result.ok){if(result.retrySession)worldSession=result.retrySession;return false;}worldSession=result.session;return true;}
 const fire=createFireLandsView(root,style.textContent!,F,{...{cycle:currentCycle,passport:(local,hero)=>passportHtml({region:'fire',local,hero})},lifestealUnlocked,save:commitFire,leave:(local,hero,destination='winter')=>{if(!worldSession)return false;const r=commitWorld(worldSession,{region:'fire',local,hero},destination);if(!r.ok){if(r.retrySession)worldSession=r.retrySession;return false;}worldSession=r.session;const w=flRebirthActive(r.session.world);if(destination==='chaos'){if(!w.regions.chaos)return false;chaos.start(structuredClone(w.regions.chaos),structuredClone(w.hero));return true;}if(!w.regions.winter)return false;frost.start(structuredClone(w.regions.winter),structuredClone(w.hero));return true;},close:(local,hero)=>{if(!commitFire(local,hero))return false;showMenu();return true;}});
 function commitChaos(s:FlChaosLandsCombatSnapshot,h:FlChaosHero){if(!worldSession)return false;const result=commitWorld(worldSession,{region:'chaos',local:s,hero:h});if(!result.ok){if(result.retrySession)worldSession=result.retrySession;return false;}worldSession=result.session;return true;}
 function rebirthPreview(local:FlChaosLandsCombatSnapshot,hero:FlChaosHero,boon:FlRebirthBoon){if(!worldSession)return null;const committed=flRebirthActive(worldSession.world);if(committed.activeRegion!=='chaos'||!committed.regions.chaos||JSON.stringify(chaosAdapter.read(local))!==JSON.stringify(committed.regions.chaos)||JSON.stringify(hero)!==JSON.stringify(committed.hero))return null;return flPreviewRebirth(worldSession.world,boon,...worldAdapters);}
 function rebirthConfirm(capture:FlRebirthConfirm){if(!worldSession||worldSession.world.revision!==capture.revision)return false;const result=flCommitRebirthStorage(localStorage,worldSession,capture.revision,capture,undefined,...worldAdapters);if(!result.ok){if(result.retrySession)worldSession=result.retrySession;return false;}const w=flRebirthActive(result.session.world),restored=flRestoreChaosWorldGreen(w,...worldAdapters);if(!restored)return false;worldSession=result.session;pet=w.hero.pet;startGreen(restored);return true;}
 function rebirthSummary(){return worldSession?.world.v===4?{cycle:worldSession.world.cycle,history:structuredClone(worldSession.world.history)}:{cycle:'0'};}
 function rebirthSummaryCard(){const w=worldSession?.world;if(!w||w.v!==4)return '';const boon=w.boon==='vigor'?F('Живучесть','Vigor'):w.boon==='precision'?F('Точность','Precision'):F('Стойкость','Resolve');const best=(Object.entries(w.history.best) as [FlStat,number][]).filter(([,v])=>v>0).map(([k,v])=>(k==='lifesteal'?F('Вампиризм','Lifesteal'):F(...FL_STATS[k]))+' '+v).join(' · ');return '<article data-rebirth-summary="'+w.cycle+'"><b>'+F('Цикл ','Cycle ')+w.cycle+' · '+F('Перерождение','Rebirth')+'</b><small>'+F('Завершено циклов: ','Completed cycles: ')+w.cycle+' · '+F('Недавних записей в архиве: ','Recent archived records: ')+w.history.recent.length+'</small><small>'+F('Дар текущего цикла: ','Current boon: ')+boon+'</small><small>'+F('Лучшие постоянные характеристики: ','Lifetime best permanent stats: ')+(best||'—')+'</small></article>';}

 const chaos=createChaosLandsView(root,style.textContent!,F,{...{cycle:currentCycle,passport:(local,hero)=>passportHtml({region:'chaos',local,hero}),rebirthPreview,rebirthConfirm,rebirthSummary},lifestealUnlocked,rebirthEligible,save:commitChaos,leave:(local,hero)=>{if(!worldSession)return false;const r=commitWorld(worldSession,{region:'chaos',local,hero},'fire');if(!r.ok){if(r.retrySession)worldSession=r.retrySession;return false;}worldSession=r.session;const w=flRebirthActive(r.session.world);if(!w.regions.fire)return false;fire.start(structuredClone(w.regions.fire),structuredClone(w.hero));return true;},close:(local,hero)=>{if(!commitChaos(local,hero))return false;showMenu();return true;}});
 function travelDf(){if(!state||flCanLeaveGreen(state)!=='ready'){toast(F('Заверши главу и подойди к Бастиону.','Finish the chapter and approach Bastion.'));return;}if(!save())return;
  const lease=flRebirthGreenTravelSession(localStorage,worldSession,lastSaved,...worldAdapters);if(!lease){toast(F('Сохранение изменилось. Переход остановлен.','Save changed. Travel stopped.'));return;}
  const r=commitWorld(lease,{region:'green',state,pet},'deadforest');if(!r.ok){if(r.retrySession)worldSession=r.retrySession;toast(F('Переход не выполнен: сохранение защищено.','Travel failed: save protected.'));return;}
  worldSession=r.session;const w=flRebirthActive(r.session.world);if(!w.regions.deadforest)return;stopGreen();df.start(JSON.parse(JSON.stringify(w.regions.deadforest)),JSON.parse(JSON.stringify(w.hero)));
 }
 const objectAvailable=(s:FlState,o:FlObject)=>(o.p.x<47||s.completed)&&(o.kind==='crate'?!s.breaks.includes(o.id):o.kind==='chest'?!s.claimed.includes(o.id)&&(o.id!=='hiddenChest'||s.breaks.includes('crate2'))&&(o.id!=='ruinCamp'||s.claimed.includes('secretGate')):o.kind==='ore'||o.kind==='wood'?(s.nodes[o.id]??0)<=s.tick:o.kind==='rescue'||o.kind==='relic'||o.id==='secretGate'?!s.claimed.includes(o.id):true);
 const byId=(id:FlObjectId)=>FL_OBJECTS.find(o=>o.id===id)!;
 const goalMob=(s:FlState,kind:FlMob['kind'])=>flAvailableMobs(s).filter(m=>m.kind===kind).sort((a,b)=>flDistance(s.hero,a.p)-flDistance(s.hero,b.p))[0];
 function mainQuestTarget(s:FlState):Intent|null{
  if(s.completed)return null;
  if(flQuestReady(s))return {kind:'object',id:FL_QUESTS[s.quest].npc};
  switch(s.quest){
   case 0:{const m=goalMob(s,'wolf');return m?{kind:'mob',id:m.id}:{kind:'ground',p:{x:8,y:9}};}
   case 1:{const kind=s.ore<3?'ore':'wood',o=FL_OBJECTS.filter(o=>o.kind===kind&&objectAvailable(s,o)).sort((a,b)=>flDistance(s.hero,a.p)-flDistance(s.hero,b.p))[0];return o?{kind:'object',id:o.id}:{kind:'ground',p:kind==='ore'?{x:38,y:10}:{x:9,y:25}};}
   case 2:{if(s.kills.goblin<3){const m=goalMob(s,'goblin');return m?{kind:'mob',id:m.id}:{kind:'ground',p:{x:35,y:24}};}if(!s.claimed.includes('prisoner'))return {kind:'object',id:'prisoner'};if(!s.claimed.includes('hiddenChest'))return {kind:'object',id:s.breaks.includes('crate2')?'hiddenChest':'crate2'};return {kind:'object',id:s.claimed.includes('chest')?'relic':'chest'};}
   case 3:if(!s.claimed.includes('secretGate'))return {kind:'object',id:'secretGate'};return {kind:'mob',id:'guard'};
   case 4:return {kind:'mob',id:'king'};
   case 5:return {kind:'ground',p:{...FL_HOME}};
   default:return null;
  }
 }
 // Compact live story objectives; readiness stays authoritative in flQuestReady.
 function storyProgress(s:FlState):string{
  const n=(ru:string,en:string,done:number,need:number)=>F(ru,en)+' '+Math.min(need,Math.max(0,done))+'/'+need;
  const flag=(ru:string,en:string,done:boolean)=>n(ru,en,Number(done),1);
  switch(s.quest){
   case 0:return n('Волки','Wolves',s.kills.wolf,3);
   case 1:return [n('Руда','Ore',s.ore,3),n('Дерево','Wood',s.wood,2)].join(' · ');
   case 2:return [n('Гоблины','Goblins',s.kills.goblin,3),flag('Пленный','Prisoner',s.claimed.includes('prisoner')),flag('Тайник','Cache',s.claimed.includes('hiddenChest')),flag('Амулет','Amulet',s.claimed.includes('relic'))].join(' · ');
   case 3:return [flag('Проход','Passage',s.claimed.includes('secretGate')),flag('Страж','Guardian',s.kills.guard>0)].join(' · ');
   case 4:return flag('Король','King',s.kills.king>0);
   case 5:return n('Нападения','Raids',s.defense,3);
   default:return '';
  }
 }
 function storyHud(s:FlState):string{
  const q=FL_QUESTS[s.quest];if(!q||s.completed)return '';
  const progress=storyProgress(s);
  return flQuestReady(s)?progress+' · '+F('Сдать: ','Report to: ')+label(byId(q.npc)):progress;
 }
 function intentName(i:Intent|null,s:FlState):string{
  if(i?.kind==='object')return label(byId(i.id));
  if(i?.kind==='mob'){const m=s.mobs.find(m=>m.id===i.id);if(m)return label(FL_MOBS[m.kind]);}
  // A ground fallback is a search area, not a live entity claim.
  if(i?.kind==='ground'&&s.quest===5&&!trackWatch&&!trackContract)return F('Бастион','Bastion');
  return F('Место поиска','Search area');
 }
 function currentContract(s:FlState){return s.contracts.active?FL_CONTRACT_BY_ID.get(s.contracts.active.id):undefined;}
 function contractReady(s:FlState){const P=flContractProgress(s,s.contracts);return P.length>0&&P.every(p=>p.done>=p.need);}
 function contractTarget(s:FlState):Intent|null{
  const q=currentContract(s);if(!q)return null;const pending=flContractProgress(s,s.contracts).find(p=>p.done<p.need);
  if(!pending)return {kind:'object',id:q.npc};
  const g=pending.goal;if(g.kind==='hunt'){const m=goalMob(s,g.mob);if(m)return {kind:'mob',id:m.id};const spawn=s.mobs.find(m=>m.kind===g.mob);return spawn?{kind:'ground',p:spawn.home}:null;}
  if(g.kind==='patrol')return {kind:'object',id:'bastion'};
  const kind=s.ore<g.ore?'ore':'wood',o=FL_OBJECTS.filter(o=>o.kind===kind&&objectAvailable(s,o)).sort((a,b)=>flDistance(s.hero,a.p)-flDistance(s.hero,b.p))[0];
  return o?{kind:'object',id:o.id}:{kind:'ground',p:kind==='ore'?{x:38,y:10}:{x:9,y:25}};
 }
 function questTarget(s:FlState):Intent|null{return (trackContract?contractTarget(s):null)??(trackWatch?flWatchGoal(s):null)??mainQuestTarget(s);}
 function goalId(s:FlState){const t=questTarget(s);return t?.kind==='object'?t.id:undefined;}
 function targetPoint(i:Intent|null,s:FlState){return i?.kind==='ground'?i.p:i?.kind==='object'?byId(i.id).p:i?.kind==='mob'?s.mobs.find(m=>m.id===i.id&&m.hp>0)?.p:undefined;}
 function interaction(o:FlObject){
  if(!state)return;const s=state;
  if(trackContract&&flClaimContract(s,s.contracts,o.id)){trackContract=false;save();toast(F('Контракт: награда получена!','Contract: reward received!'));return;}
  if(trackWatch&&flClaimWatchQuest(s,o.id)){if(!flWatchActive(s))trackWatch=false;save();toast(F('Дозор: награда получена!','Watch: reward received!'));return;}
  if(o.kind==='merchant'){openPanel('gear');return;}
  if(o.kind==='bastion'){flInteract(s,o.id);openPanel('base');save();return;}
  if(o.id==='smith'&&!(s.quest===1&&flQuestReady(s))){openPanel('gear');return;}
  if(o.id==='wall'||o.id==='dungeon'){toast(o.id==='wall'&&s.quest<3||o.id==='dungeon'&&s.quest<4?F('Сначала выполни задание разведчика.','Complete the scout quest first.'):F('Проход открыт.','Passage open.'));return;}
  const from=s.hero;if(flInteract(s,o.id)){if(o.kind==='teleport'){if(flDistance(from,s.hero)>0){intent=null;uiKey='';}heroMotion.reset(s.hero);mobMotion.clear();}save();const next=FL_QUESTS[s.quest];toast(o.kind==='npc'?(s.completed?F('Зелёные земли спасены! Восточная роща открыта.','Green Lands saved! Eastwood unlocked.'):F('Новое задание: ','New quest: ')+F(next?.name??'',next?.en??'')):F('Получено: ','Received: ')+label(o));}
  else if(o.kind==='npc')toast(F(FL_QUESTS[s.quest]?.description??'Глава завершена.',FL_QUESTS[s.quest]?.descEn??'Chapter complete.'));
  else toast(F('Пока недоступно / уже собрано.','Not available / already collected.'));
 }
 function setIntent(i:Intent|null){if(paused)frameClock.reset(performance.now(),!!panel);intent=i;paused=false;holding=false;holdTarget=null;uiKey='';}
 function advance(){
  const s=state;if(!s||paused||panel)return;
  const beforeHp=s.hp,before=new Map(flAvailableMobs(s).map(m=>[m.id,m.hp]));
  let target:string|undefined=holding&&holdTarget?holdTarget:undefined;const axis=manualAxis();if(axis.x||axis.y){stepDir(axis.x,axis.y);}
  if(intent){
   const p=targetPoint(intent,s);if(!p)intent=null;else{
    let range=0;if(intent.kind==='mob'){target=intent.id;range=flEquippedRange(s);}else if(intent.kind==='object')range=1;
    if(intent.kind==='mob'?flCombatReach(s,s.hero,p,range):flDistance(s.hero,p)<=range){if(intent.kind==='object'){const o=byId(intent.id);intent=null;interaction(o);}else if(intent.kind==='ground')intent=null;}
    else if(s.tick%flMoveInterval(s)===0){const step=flPath(s,s.hero,p,range,intent.kind==='mob')[0];if(step){lastDir={x:step.x-s.hero.x,y:step.y-s.hero.y};flMove(s,step);}else{intent=null;toast(F('Проход закрыт. Найди другой путь.','Path blocked. Find another route.'));}}
   }
  }
  const hitHero=s.hero;pet=flPetTick(pet);flStep(s,target,pet?damage=>{const r=flPetWard(pet,'hero',damage,s.hp,flMaxHp(s));pet=r.pet;return r.damage;}:undefined,lifestealUnlocked(),currentCycle());if(flPetPotionRequest(pet,s.hp,flMaxHp(s),s.pots))pet=flPetPotionResult(pet,flPotion(s));const at=performance.now();
  for(const m of s.mobs){const old=before.get(m.id);if(old!==undefined&&old>m.hp)combatFx.add(m.p,old-m.hp,false,at);}
  if(beforeHp>s.hp)combatFx.add(hitHero,beforeHp-s.hp,true,at);if(s.tick%12===0)save();
  if(s.log.at(-1)!==lastNote){lastNote=s.log.at(-1)??'';if(lastNote==='slot:2'||lastNote==='kill:king')toast(F('Король побеждён! Второй слот открыт.','King defeated! Second slot unlocked.'));if(lastNote==='death')toast(F('Возвращение к Бастиону. Потеряно 10% золота.','Returned to Bastion. Lost 10% gold.'));if(lastNote==='raidLost')toast(F('Бастион пал. Отряд отступил; можно повторить.','Bastion fell. Raid can be retried.'));if(lastNote==='periodicStart')toast(F('Началось периодическое нападение!','Periodic raid started!'));if(lastNote==='periodicWon')toast(F('Дозор защитил Бастион. Следующая волна позже.','Bastion defended. Next raid later.'));if(lastNote==='periodicLost')toast(F('Бастион пал. Потеряно 10% золота.','Bastion fell. Lost 10% gold.'));}
 }
 function fit(c:HTMLCanvasElement,dpr=Math.min(2,window.devicePixelRatio||1)){const rect=c.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}return {w,h};}
 let view={x:0,y:0,scale:1,scaleY:1,w:1,h:1};let hits:{x:number;y:number;w:number;h:number;foot:number;intent:Intent}[]=[];
 function drawTile(c:CanvasRenderingContext2D,x:number,y:number,px:number,py:number,z:number){
  const t=flTerrain({x,y}),noise=(x*31+y*17)%13;
  c.fillStyle=palette[t];c.fillRect(px,py,z+1,z+1);if(t==='grass'||t==='forest'){c.fillStyle=noise<4?'#d6bd6821':noise>8?'#0f2b1940':'#55783e18';c.fillRect(px,py,z+1,z+1);}if(t==='water'){const g=c.createLinearGradient(px,py,px+z,py+z);g.addColorStop(0,'#19556d');g.addColorStop(.5,'#318dac');g.addColorStop(1,'#13495e');c.fillStyle=g;c.fillRect(px,py,z+1,z+1);}

  if(t==='grass'||t==='forest'){c.fillStyle=noise<5?'#93b46b3a':'#12322050';c.fillRect(px+z*.2,py+z*.2,z*.22,z*.12);if(z>16){c.strokeStyle=noise<4?'#94bd7055':'#192f2366';c.lineWidth=Math.max(1,z*.02);for(let i=0;i<3;i++){const gx=px+z*(.15+((noise+i*4)%10)*.07),gy=py+z*(.25+(i%2)*.38);c.beginPath();c.moveTo(gx,gy+z*.17);c.lineTo(gx-z*.05,gy);c.moveTo(gx,gy+z*.17);c.lineTo(gx+z*.07,gy+z*.02);c.stroke();}}if(t==='forest'&&noise<4&&z>15){c.fillStyle='#152d22';c.beginPath();c.moveTo(px+z*.5,py+z*.1);c.lineTo(px+z*.8,py+z*.8);c.lineTo(px+z*.2,py+z*.8);c.fill();c.fillStyle='#527144';c.beginPath();c.moveTo(px+z*.5,py+z*.05);c.lineTo(px+z*.75,py+z*.57);c.lineTo(px+z*.25,py+z*.57);c.fill();}}
  if(t==='road'){c.fillStyle=noise%2?'#b4a47b30':'#3a342228';c.fillRect(px+z*.3,py+z*.5,z*.3,z*.08);}
  if(t==='bridge'){c.fillStyle='#4e3b25';c.fillRect(px,py+z*.06,z,z*.88);c.fillStyle='#b28c51';for(let k=0;k<5;k++)c.fillRect(px+z*.03,py+z*(.1+k*.16),z*.94,z*.12);c.fillStyle='#ceb77d';c.fillRect(px,py+z*.08,z,z*.055);c.fillRect(px,py+z*.86,z,z*.055);}
  if(t==='water'&&z>10){c.strokeStyle='#70b2c13a';c.lineWidth=Math.max(1,z*.03);c.beginPath();c.moveTo(px+z*.1,py+z*.45);c.lineTo(px+z*.65,py+z*.45);c.stroke();}
  if(t==='rock'||t==='ruin'||t==='cliff'){c.fillStyle='#1b282355';c.fillRect(px,py+z*.75,z,z*.25);c.strokeStyle='#bfb99f22';c.strokeRect(px+1,py+1,z-2,z-2);if((t==='rock'||t==='cliff')&&z>12){c.fillStyle='#777c77';c.beginPath();c.moveTo(px+z*.1,py+z*.75);c.lineTo(px+z*.3,py+z*.15);c.lineTo(px+z*.68,py+z*.1);c.lineTo(px+z*.9,py+z*.7);c.closePath();c.fill();c.fillStyle='#414a47';c.beginPath();c.moveTo(px+z*.3,py+z*.15);c.lineTo(px+z*.52,py+z*.64);c.lineTo(px+z*.9,py+z*.7);c.lineTo(px+z*.1,py+z*.75);c.closePath();c.fill();}}
 }
 // Build a continuous textured ground once, preserving the actual river and path tile geometry.
 let ground:HTMLCanvasElement|null=null;
 let contactShadowStamp:HTMLCanvasElement|null=null;
 function terrainTexture(){
  if(ground)return ground;
  const n=36,cv=document.createElement('canvas');cv.width=FL_WIDTH*n;cv.height=FL_HEIGHT*n;const g=cv.getContext('2d')!,im=g.createImageData(cv.width,cv.height);
  const colors:Record<string,number[]>={grass:[103,145,65],forest:[62,110,51],road:[163,137,88],water:[36,112,139],rock:[105,116,92],ruin:[126,112,83],bridge:[128,101,61],cliff:[92,109,84]};
  const hash=(x:number,y:number)=>{let v=Math.imul(x+77,374761393)+Math.imul(y+312,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
  const smooth=(v:number)=>v*v*(3-2*v),noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;};
  const tiles=Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>flTerrain({x,y})));const tile=(x:number,y:number)=>tiles[Math.max(0,Math.min(FL_HEIGHT-1,y))][Math.max(0,Math.min(FL_WIDTH-1,x))];
  for(let py=0;py<cv.height;py++)for(let px=0;px<cv.width;px++){
   const x=px/n,y=py/n,tx=Math.floor(x),ty=Math.floor(y),t=tile(tx,ty),a=(px+py*cv.width)*4;
   const warpX=x+(noise(x*1.8,y*1.8)-.5)*.3,warpY=y+(noise(x*1.8+11,y*1.8)-.5)*.3;
   let rr=0,gg=0,bb=0,weight=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const tt=tile(tx+dx,ty+dy),d=Math.hypot(warpX-(tx+dx+.5),warpY-(ty+dy+.5));if(d>1.15)continue;const w=Math.pow(1.15-d,2);const cc=colors[tt];rr+=cc[0]*w;gg+=cc[1]*w;bb+=cc[2]*w;weight+=w;}
   if(t==='water'||t==='bridge'){const cc=colors.water;rr=cc[0];gg=cc[1];bb=cc[2];weight=1;const wet=(tx:number,ty:number)=>['water','bridge'].includes(tile(tx,ty));let edge=1;if(!wet(tx-1,ty))edge=Math.min(edge,x-tx);if(!wet(tx+1,ty))edge=Math.min(edge,tx+1-x);if(!wet(tx,ty-1))edge=Math.min(edge,y-ty);if(!wet(tx,ty+1))edge=Math.min(edge,ty+1-y);const bank=Math.max(0,1-edge/.24+noise(x*8,y*8)*.24-.12);rr+=bank*77;gg+=bank*43;bb-=bank*49;if(edge>.08&&edge<.15){rr+=15;gg+=23;bb+=20;}}
   const variation=(noise(x*1.1,y*1.1)-.5)*24+(noise(x*5.5,y*5.5)-.5)*16+(hash(px,py)-.5)*13+(t==='water'?Math.sin(y*19+Math.sin(x*2.6)*1.3)*4:0);
   im.data[a]=rr/weight+variation;im.data[a+1]=gg/weight+variation;im.data[a+2]=bb/weight+variation;im.data[a+3]=255;
  }
  g.putImageData(im,0,0);
  paintGreenHubPaving(g,n);paintGreenHubVerge(g,n);
  // Seeded foliage details and pebbles are not arranged in a square pattern.
  for(let y=0;y<FL_HEIGHT;y++)for(let x=0;x<FL_WIDTH;x++){const t=tile(x,y);for(let k=0;k<6;k++){const px=(x+hash(x*17+k,y*13))*n,py=(y+hash(x*13,y*19+k))*n;
   if(t==='grass'||t==='forest'){g.strokeStyle=k%3?'#264d315a':'#d3e49c70';g.lineWidth=.8;g.beginPath();g.moveTo(px,py);g.lineTo(px-2,py-4);g.moveTo(px,py);g.lineTo(px+2,py-5);g.stroke();if(k===0&&hash(x,y)>.77){g.fillStyle='#f6de91ba';g.fillRect(px+1,py-5,2,2);}}
   else if(t==='cliff'&&x>=48&&k===0){g.strokeStyle='#40524955';g.lineWidth=1.3;for(let j=0;j<3;j++){const sy=(y+.2+j*.26+hash(x*3+j,y)*.08)*n;g.beginPath();g.moveTo(x*n,sy);g.lineTo((x+.36)*n,sy+(hash(x,y*3+j)-.5)*n*.12);g.lineTo((x+.75)*n,sy+n*.035);g.lineTo((x+1)*n,sy);g.stroke();}}
   else if(t==='road'){g.fillStyle=k%2?'#655c4040':'#e1c39760';g.beginPath();g.ellipse(px,py,1.8,1,0,0,7);g.fill();}
   else if(t==='water'){g.strokeStyle='#d0f3ee36';g.lineWidth=1;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+4,py-1,px+9,py);g.stroke();}
  }}
  paintGreenShoreline(g,n);
  ground=cv;return cv;
 }
 const eastCliffVariant=(x:number,y:number)=>{const h=(Math.imul(x+71,374761393)^Math.imul(y+113,668265263))>>>0,roll=(h^(h>>>16))>>>0;const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!['cliff','rock'].includes(flTerrain({x:x+dx,y:y+dy})));if(!edge&&roll%6!==0)return null;return {name:(edge&&roll%5!==0?'mossCliff':'rock') as ForgottenSprite,scale:edge?1.29+roll%9*.05:1+roll%7*.06,flip:!!((roll>>>13)&1),ox:((roll>>>8)%7-3)*.035,oy:((roll>>>12)%5-2)*.035};};
 // The minimap's opaque terrain-and-gate layer is static between gate changes.
 // Cache its dimensions; moving creatures, objectives and hero remain live overlays.
 const mapGroundCache=new Map<string,HTMLCanvasElement>();let mapGateKey='';
 function fullMapGround(w:number,h:number,s:FlState,z:number,dX:number,dY:number){
  const gateKey=FL_WIDTH+'x'+FL_HEIGHT+'|green|'+s.quest+'|'+s.completed+'|'+s.claimed.join(',');
  if(gateKey!==mapGateKey){mapGroundCache.clear();mapGateKey=gateKey;}
  const key=w+'x'+h+'|'+z+'|'+dX+'|'+dY;const existing=mapGroundCache.get(key);if(existing)return existing;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d')!;
  g.fillStyle='#14271e';g.fillRect(0,0,w,h);g.imageSmoothingEnabled=true;
  g.drawImage(terrainTexture(),dX,dY,FL_WIDTH*z,FL_HEIGHT*z);
  for(let y=0;y<FL_HEIGHT;y++)for(let x=0;x<FL_WIDTH;x++){
   const px=x*z+dX,py=y*z+dY,t=flTerrain({x,y});
   if(t==='bridge'){g.save();g.translate(px,py);drawTile(g,x,y,0,0,z);g.restore();}
   if(t!=='rock'&&t!=='water'&&t!=='cliff'&&!flWalkable({x,y},s)){
    g.fillStyle='#191a1ab0';g.fillRect(px,py,z,z);g.strokeStyle='#a7906455';
    g.beginPath();g.moveTo(px,py);g.lineTo(px+z,py+z);g.stroke();
   }
  }
  mapGroundCache.clear();
  mapGroundCache.set(key,cv);return cv;
 }
 function renderWorld(c:CanvasRenderingContext2D,w:number,h:number,s:FlState,full=false,circle=false){
  const heroWorld=full?s.hero:heroMotion.point;
  const z=full?(circle?(Math.min(w,h)-4)/Math.hypot(FL_WIDTH,FL_HEIGHT):Math.min(w/FL_WIDTH,h/FL_HEIGHT)):Math.max(14,Math.min(w/12,h/7)*cameraZoom),ratio=full?1:.73,zh=z*ratio;const cols=w/z,rows=h/zh,dX=full?(w-FL_WIDTH*z)/2:0,dY=full?(h-FL_HEIGHT*zh)/2:0;
  const scene:{foot:number;draw:()=>void}[]=[],groundShadows:GreenContactShadow[]=[],groundPins:(()=>void)[]=[],labels:(()=>void)[]=[];if(!full)hits=[];
  const sceneSprite=(name:ForgottenSprite,x:number,y:number,_z:number,scale=1.5,target?:Intent,opt:{flip?:boolean;fadeNearHero?:boolean}={})=>{const img=art.get(name);if(!img?.complete||!img.naturalWidth)return false;const ww=z*scale,hh=ww*img.naturalHeight/img.naturalWidth,top=y-hh+z*.25,plant=['pine','oak','firCluster','broadleaf'].includes(name),hr=point(heroWorld),fade=(plant||opt.fadeNearHero)&&Math.abs(hr.x-x)<ww*.48&&hr.y>top&&hr.y<y+z*.25?.44:1;const shadow=greenContactShadowPlan(name,x,y,z,ww,w,h,fade);if(shadow)groundShadows.push(shadow);scene.push({foot:y,draw:()=>{c.save();if(fade<1)c.globalAlpha=fade;if(opt.flip){c.translate(x,y);c.scale(-1,1);c.drawImage(img,-ww/2,top-y,ww,hh);}else c.drawImage(img,x-ww/2,top,ww,hh);c.restore();}});if(target)hits.push({x:x-ww/2,y:top,w:ww,h:hh,foot:y,intent:target});return true;};

  const camX=full?0:Math.max(0,Math.min(FL_WIDTH-cols,heroWorld.x+.5-cols/2)),camY=full?0:Math.max(0,Math.min(FL_HEIGHT-rows,heroWorld.y+.5-rows/2));
  if(!full)view={x:camX,y:camY,scale:z,scaleY:zh,w,h};
  c.clearRect(0,0,w,h);
  const point=(p:FlPoint)=>({x:(p.x-camX+.5)*z+dX,y:(p.y-camY+.5)*zh+dY});
  c.imageSmoothingEnabled=true;
  if(full&&circle&&c===mctx)c.drawImage(fullMapGround(w,h,s,z,dX,dY),0,0);
  else {
   c.fillStyle='#14271e';c.fillRect(0,0,w,h);
  {const tex=terrainTexture();c.imageSmoothingEnabled=true;c.drawImage(tex,-camX*z+dX,-camY*zh+dY,FL_WIDTH*z,FL_HEIGHT*zh);}
  if(full)for(let y=Math.max(0,Math.floor(camY));y<Math.min(FL_HEIGHT,Math.ceil(camY+rows));y++)for(let x=Math.max(0,Math.floor(camX));x<Math.min(FL_WIDTH,Math.ceil(camX+cols));x++){const px=(x-camX)*z+dX,py=(y-camY)*zh+dY;const t=flTerrain({x,y});if(full&&t==='bridge'){c.save();c.translate(px,py);drawTile(c,x,y,0,0,z);c.restore();}if(t!=='rock'&&t!=='water'&&t!=='cliff'&&!flWalkable({x,y},s)){if(full){c.fillStyle='#191a1ab0';c.fillRect(px,py,z,zh);c.strokeStyle='#a7906455';c.beginPath();c.moveTo(px,py);c.lineTo(px+z,py+zh);c.stroke();}}}
  }
  if(!full){const reduced=reduceMotion.matches,phase=waterClock.sample(lastMotionPaint,paused||!!panel||document.hidden||reduced);paintGreenWaterSurface(c,{x:camX,y:camY,scale:z,scaleY:zh,w,h},phase,reduced);}
  // Trees, stones, bridges and settlements are world sprites anchored to walkable geometry.
  if(!full){
   const falls=point({x:16,y:4});sceneSprite('waterfall',falls.x,falls.y+zh*.4,z,3.4);if(falls.x>-z&&falls.x<w+z&&falls.y>-z&&falls.y<h+z){c.save();c.beginPath();c.rect(falls.x-z*1.45,falls.y-zh*.5,z*2.9,zh);c.clip();const g=c.createLinearGradient(0,falls.y-zh*.5,0,falls.y+zh*.5);g.addColorStop(0,'#b8e9e866');g.addColorStop(.6,'#70c8e966');g.addColorStop(1,'#e0fbefaa');c.fillStyle=g;c.fillRect(falls.x-z*1.45,falls.y-zh*.5,z*2.9,zh);c.strokeStyle='#dcfff0a0';c.lineWidth=z*.045;for(let i=0;i<7;i++){const xx=falls.x-z*1.3+i*z*.42;c.beginPath();c.moveTo(xx,falls.y-zh*.5);c.bezierCurveTo(xx-z*.15,falls.y-zh*.1,xx+z*.06,falls.y+zh*.15,xx,falls.y+zh*.45);c.stroke();}c.restore();}
   for(let yy=Math.max(0,Math.floor(camY)-1);yy<Math.min(FL_HEIGHT,Math.ceil(camY+rows)+1);yy++)for(let xx=Math.max(0,Math.floor(camX)-1);xx<Math.min(FL_WIDTH,Math.ceil(camX+cols)+1);xx++){
    const t=flTerrain({x:xx,y:yy}),noise=(xx*31+yy*17)%13,v=point({x:xx,y:yy});
    if(t==='forest'&&noise<8&&!FL_OBJECTS.some(o=>o.p.x===xx&&o.p.y===yy))sceneSprite(noise<2?'firCluster':noise===4?'broadleaf':noise%2?'pine':'oak',v.x,v.y,z,noise<2||noise===4?2.3:1.95);
    if(t==='cliff'&&xx>=48){const q=eastCliffVariant(xx,yy);if(q)sceneSprite(q.name,v.x+q.ox*z,v.y+q.oy*zh,z,q.scale,undefined,{flip:q.flip,fadeNearHero:true});}else if(t==='cliff'||t==='rock'&&noise<5)sceneSprite(t==='cliff'?'mossCliff':'rock',v.x,v.y,z,1.55);
    if(t==='grass'&&noise===5&&!FL_OBJECTS.some(o=>o.p.x===xx&&o.p.y===yy))sceneSprite('flowers',v.x,v.y,z,.62);
    if(t==='forest'&&noise===10&&!FL_OBJECTS.some(o=>o.p.x===xx&&o.p.y===yy))sceneSprite('shrub',v.x,v.y,z,.82);
    if(t==='bridge'&&[9,19].includes(yy)&&xx===52){const mid=point({x:52.5,y:yy});sceneSprite('bridge',mid.x,mid.y+zh*.8,z,2.65);}
    if(t==='bridge'&&[8,16,24].includes(yy)&&xx===((yy<7?16:yy<13?18:yy<20?19:yy<28?17:15)))sceneSprite('bridge',v.x,v.y+zh*.8,z,3.65);
   }
   for(const y of [9,19]){const p=point({x:47,y});sceneSprite('arch',p.x,p.y,z,1.85);if(!s.completed)labels.push(()=>{c.fillStyle='#ffdcaa';c.font='bold '+Math.max(10,z*.3)+'px system-ui';c.textAlign='center';c.fillText(F('Закрыто','Locked'),p.x,p.y-z*1.35);});}
   if(s.completed)for(const [id,x,y,scale] of [['watchtower',50,6,1.75],['mine',55,6,1.8],['tent',55,22,1.5]] as [ForgottenSprite,number,number,number][]){const p=point({x,y});sceneSprite(id,p.x,p.y,z,scale);}
   for(const p of [{x:35,y:25},{x:38,y:27},{x:40,y:24}]){const v=point(p);sceneSprite('hut',v.x,v.y,z,1.9);}
   for(const [id,x,y,scale] of [['mine',39,8,2.35],['stall',21,21,1.75],['tent',12,30,1.6],['tent',14,29,1.3],['arch',42,26,1.9],['arch',44,27,1.7],['arch',13,29,1.5],['watchtower',40,22,1.9],['watchtower',33,24,1.75]] as [ForgottenSprite,number,number,number][]){const p=point({x,y});sceneSprite(id,p.x,p.y,z,scale);}
  }
  const ring=(p:FlPoint,color:string,r:number)=>{const v=point(p);c.strokeStyle=color;c.lineWidth=Math.max(1,z*.08);c.beginPath();c.arc(v.x,v.y,circle?Math.max(2.4,z*r):z*r,0,Math.PI*2);c.stroke();};
  const pin=(p:FlPoint,color:string,shape:string,name:string,hp?:number,hasArt=false)=>{const v=point(p);if(v.x<-z||v.y<-z||v.x>w+z||v.y>h+z)return;
   if(full||!hasArt){c.fillStyle='#0b160f99';c.beginPath();c.ellipse(v.x,v.y+z*.24,z*.35,z*.16,0,0,Math.PI*2);c.fill();}c.fillStyle=color;c.strokeStyle='#111c16';c.lineWidth=Math.max(1,z*.045);
   if(!full&&hasArt){groundPins.push(()=>{c.fillStyle='#c2ad6b24';c.beginPath();c.ellipse(v.x,v.y+z*.08,z*.35,z*.23,0,0,7);c.fill();});}
   else if(shape==='diamond'){c.beginPath();c.moveTo(v.x,v.y-z*.4);c.lineTo(v.x+z*.35,v.y);c.lineTo(v.x,v.y+z*.4);c.lineTo(v.x-z*.35,v.y);c.closePath();c.fill();c.stroke();}
   else if(shape==='square'){c.fillRect(v.x-z*.3,v.y-z*.3,z*.6,z*.6);c.strokeRect(v.x-z*.3,v.y-z*.3,z*.6,z*.6);}
   else{c.beginPath();c.arc(v.x,v.y,z*.31,0,Math.PI*2);c.fill();c.stroke();}
   if(!full){labels.push(()=>{c.fillStyle='#f9efd3';c.font='600 '+Math.max(8,z*.25)+'px system-ui';c.textAlign='center';c.strokeStyle='#102018';c.lineWidth=2;const textY=v.y-z*(shape==='diamond'?.9:hp!==undefined?.84:.48);c.strokeText(name,v.x,textY);c.fillText(name,v.x,textY);if(hp!==undefined){c.fillStyle='#301a20';c.fillRect(v.x-z*.35,v.y+z*.34,z*.7,z*.09);c.fillStyle='#ef7371';c.fillRect(v.x-z*.35,v.y+z*.34,z*.7*Math.max(0,hp),z*.09);}});}
  };
  for(const o of FL_OBJECTS){if(!objectAvailable(s,o)||circle&&o.id!=='bastion'&&o.id!==goalId(s))continue;const color=o.kind==='npc'?'#ffd376':o.kind==='merchant'?'#f0b65b':o.kind==='bastion'?'#bbc9b5':o.kind==='fountain'?'#79d5db':o.kind==='teleport'?'#b7a0e9':o.kind==='chest'?'#f6c572':o.kind==='ore'?'#a9b5c7':o.kind==='wood'?'#946a47':o.kind==='rescue'?'#ffdaac':o.kind==='gate'?'#af916e':'#b88a59';pin(o.p,color,o.kind==='npc'||o.kind==='rescue'?'diamond':'square',label(o),undefined,['npc','merchant','rescue','chest','fountain','crate','ore','teleport','wood','bastion'].includes(o.kind));
   if(!full){const v=point(o.p);if(o.kind==='fountain')sceneSprite('fountain',v.x,v.y,z,1.6,{kind:'object',id:o.id});if(o.kind==='chest')sceneSprite('chest',v.x,v.y,z,1.2,{kind:'object',id:o.id});if(o.kind==='crate')sceneSprite('crate',v.x,v.y,z,1.02,{kind:'object',id:o.id});if(o.kind==='ore')sceneSprite('ore',v.x,v.y,z,1.1,{kind:'object',id:o.id});if(o.kind==='teleport')sceneSprite('portal',v.x,v.y,z,1.8,{kind:'object',id:o.id});if(o.kind==='wood')sceneSprite('oak',v.x,v.y,z,1.4,{kind:'object',id:o.id});
    if(o.kind==='npc'||o.kind==='rescue'||o.kind==='merchant'){
     const type:ForgottenSprite=o.kind==='rescue'?'miner':o.id==='elder'?'elder':o.id==='smith'?'smith':o.id==='scout'?'scout':'merchant';sceneSprite(type,v.x,v.y,z,o.id==='smith'?1.32:1.23,{kind:'object',id:o.id});
     if(o.id===(trackContract?currentContract(s)?.npc:trackWatch?flWatchActive(s)?.npc:FL_QUESTS[s.quest]?.npc))labels.push(()=>{c.fillStyle='#f9d368';c.font='900 '+Math.max(13,z*.45)+'px system-ui';c.textAlign='center';c.strokeStyle='#28281c';c.lineWidth=3;const mark=(trackContract?contractReady(s):trackWatch?flWatchSatisfied(s,s.watchQuest):flQuestReady(s))?'?':'!';c.strokeText(mark,v.x,v.y-z*1.48);c.fillText(mark,v.x,v.y-z*1.48);});
    }
   }
  }
  // Draw the actual shared fortress, guard/tower counts and creatures on matching world positions.
  const b=point(FL_OBJECTS[0].p);if(full){c.fillStyle='#b5b3a2';c.fillRect(b.x-z*.56,b.y-z*.54,z*1.12,z*.8);c.fillStyle='#5c6654';c.fillRect(b.x-z*.38,b.y-z*.25,z*.76,z*.46);}if(!full&&!sceneSprite('bastion',b.x,b.y,z,3.1,{kind:'object',id:'bastion'})){c.fillStyle='#4c584c';c.fillRect(b.x-z*.11,b.y-z*.1,z*.22,z*.37);c.fillStyle='#c6b88e';for(let i=0;i<4;i++){c.fillRect(b.x-z*.55+i*z*.29,b.y-z*.65,z*.18,z*.16);}c.fillStyle='#d4c38c';c.fillRect(b.x-z*.035,b.y-z*.96,z*.06,z*.42);c.fillStyle='#d5a24d';c.fillRect(b.x+z*.025,b.y-z*.95,z*.3,z*.2);}for(let i=0;i<s.fort.towers;i++)pin({x:23+i,y:16},'#d5e2c9','square',F('Башня','Tower'));for(let i=0;i<s.fort.guards;i++)pin({x:23+i,y:18},'#c1b69d','circle',F('Голем','Golem'));
  const currentGoal=questTarget(s);for(const m of flAvailableMobs(s)){if(circle&&!m.raid&&m.kind!=='king'&&m.kind!=='rare'&&m.id!==(currentGoal?.kind==='mob'?currentGoal.id:undefined))continue;const mobWorld=full?m.p:mobMotion.pointFor(m);pin(mobWorld,m.raid?'#f47c58':m.kind==='king'?'#e0b44a':m.kind==='hidden'||m.kind==='guard'?'#b783d6':'#c86c64','circle',label(FL_MOBS[m.kind]),m.hp/FL_MOBS[m.kind].hp,true);
   if(!full){const v=point(mobWorld);const type:ForgottenSprite|undefined=m.kind==='wolf'||m.kind==='rare'?'wolf':m.kind==='king'?'king':m.kind==='goblin'||m.kind==='raider'?'goblin':m.kind==='brute'?'brute':m.kind==='boar'?'boar':m.kind==='sprite'?'spirit':m.kind==='guard'?'guardian':m.kind==='hidden'?'rootMonster':undefined;
   if(type&&sceneSprite(type,v.x,v.y,z,m.kind==='king'||m.kind==='hidden'?2.1:m.kind==='guard'||m.kind==='brute'?1.65:1.35,{kind:'mob',id:m.id})){}else if(v.x>=-z&&v.x<=w+z&&v.y>=-z&&v.y<=h+z){c.save();c.translate(v.x,v.y);c.scale(z,z);c.lineWidth=.04;c.strokeStyle='#191c18';
    if(m.kind==='wolf'||m.kind==='rare'||m.kind==='boar'){c.fillStyle=m.kind==='rare'?'#d6dbc8':m.kind==='wolf'?'#827f79':'#8e654e';c.beginPath();c.ellipse(0,0,.34,.22,0,0,Math.PI*2);c.fill();c.stroke();c.fillRect(-.3,.11,.08,.17);c.fillRect(.13,.1,.08,.18);c.beginPath();c.moveTo(.14,-.14);c.lineTo(.24,-.32);c.lineTo(.29,-.12);c.lineTo(.38,.02);c.lineTo(.18,.09);c.closePath();c.fill();c.stroke();c.fillStyle='#fbd779';c.fillRect(.23,-.07,.04,.04);}
    else if(m.kind==='sprite'||m.kind==='hidden'){c.fillStyle=m.kind==='hidden'?'#756a99':'#97c480';c.beginPath();c.moveTo(0,-.4);c.lineTo(.28,.05);c.lineTo(.17,.32);c.lineTo(-.2,.25);c.lineTo(-.3,.01);c.closePath();c.fill();c.stroke();c.fillStyle='#e6ec94';c.fillRect(-.09,-.02,.04,.04);c.fillRect(.05,-.02,.04,.04);}
    else{c.fillStyle=m.kind==='king'?'#9f8150':m.kind==='guard'?'#8c818e':'#68814e';c.fillRect(-.23,-.08,.46,.35);c.strokeRect(-.23,-.08,.46,.35);c.fillStyle=m.kind==='king'?'#84a53e':'#92ac68';c.beginPath();c.arc(0,-.18,.18,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#dfb75b';c.fillRect(m.kind==='king'?-.21:.22,-.3,m.kind==='king'?.42:.06,m.kind==='king'?.09:.5);c.fillStyle='#dd635c';c.fillRect(-.1,-.18,.04,.04);c.fillRect(.06,-.18,.04,.04);}c.restore();}}
  }
  const goal=targetPoint(questTarget(s),s);if(goal)ring(goal,'#ffde73',.55);const path=targetPoint(intent,s);if(path)ring(path,'#95eced',.47);
  if(full&&z>5){for(const [x,y,ru,en] of [[12,6,'Волчья роща','Wolf grove'],[10,22,'Кабаньи угодья','Boar grove'],[39,6,'Рудник','Mine'],[36,30,'Гоблины','Goblins'],[25,15,'Бастион','Bastion'],[43,24,'Руины','Ruins'],[52,5,'Восточная роща','Eastwood']] as [number,number,string,string][]){const v=point({x,y});c.font='600 '+Math.max(7,z*.66)+'px system-ui';c.fillStyle='#f5e5ae';c.textAlign='center';c.strokeStyle='#19231a';c.lineWidth=2;const text=F(ru,en),maxW=Math.max(1,FL_WIDTH*z-6),tw=Math.min(c.measureText(text).width,maxW),cx=Math.max(dX+tw/2+3,Math.min(dX+FL_WIDTH*z-tw/2-3,v.x));c.strokeText(text,cx,v.y,maxW);c.fillText(text,cx,v.y,maxW);}}
  const hero=point(heroWorld);if(full||!sceneSprite('hero',hero.x,hero.y,z,1.55)){c.fillStyle='#e3d8b9';c.beginPath();c.arc(hero.x,hero.y,z*.3,0,Math.PI*2);c.fill();c.fillStyle='#2f789f';c.fillRect(hero.x-z*.2,hero.y-z*.1,z*.4,z*.37);c.fillStyle='#d7c292';c.beginPath();c.arc(hero.x,hero.y-z*.22,z*.15,0,Math.PI*2);c.fill();c.fillStyle='#e6e9cd';c.fillRect(hero.x+z*.25,hero.y-z*.27,z*.07,z*.55);c.fillStyle='#ab884e';c.fillRect(hero.x+z*.18,hero.y+z*.09,z*.2,z*.06);}if(pet&&!full)sceneSprite('spirit',hero.x-z*.65,hero.y+z*.25,z,.78);if(!full&&groundShadows.length){contactShadowStamp??=makeGreenContactShadowStamp();paintGreenContactShadows(c,contactShadowStamp,groundShadows);}for(const draw of groundPins)draw();scene.sort((a,b)=>a.foot-b.foot);for(const v of scene)v.draw();
  if(!full){c.save();for(const m of flAvailableMobs(s)){const hit=m.windup,rule=FL_BOSS_STRIKES[m.kind];if(!hit||!rule)continue;c.fillStyle='#ec502c48';c.strokeStyle='#ffca79';c.lineWidth=Math.max(1.5,z*.045);for(let dx=-rule.radius;dx<=rule.radius;dx++)for(let dy=-rule.radius;dy<=rule.radius;dy++){if(Math.abs(dx)+Math.abs(dy)>rule.radius)continue;const cell={x:hit.p.x+dx,y:hit.p.y+dy};if(!flWalkable(cell,s))continue;const p=point(cell);if(p.x<-z||p.x>w+z||p.y<-zh||p.y>h+zh)continue;c.fillRect(p.x-z/2,p.y-zh/2,z,zh);c.strokeRect(p.x-z/2,p.y-zh/2,z,zh);}}c.restore();}
  for(const draw of labels)draw();
  if(!full){if(goal)ring(goal,'#ffde73',.55);if(path)ring(path,'#95eced',.47);}
  ring(heroWorld,'#87e4ff',.36);


 }
 function paintCombatFx(now:number){
  combatFx.prune(now);lastFxPaint=now;
  if(!fxPainted&&!combatFx.hits.length)return;
  if(fx.width!==canvas.width||fx.height!==canvas.height){fx.width=canvas.width;fx.height=canvas.height;}
  fxCtx.clearRect(0,0,fx.width,fx.height);fxPainted=!!combatFx.hits.length;
  if(!fxPainted)return;
  const z=view.scale,zh=view.scaleY,reduced=reduceMotion.matches;
  fxCtx.save();fxCtx.font='800 '+Math.max(11,z*.37)+'px system-ui';fxCtx.textAlign='center';fxCtx.textBaseline='alphabetic';fxCtx.lineJoin='round';
  for(const f of combatFx.hits){
   sampleCombatHit(f,now,reduced,hitMotion);
   const x=(f.x-view.x+.5)*z,y=(f.y-view.y+.5)*zh;
   if(x<-2*z||y<-2*z||x>fx.width+2*z||y>fx.height+2*z)continue;
   const color=f.hero?'#ff8079':'#ffe18b';
   if(hitMotion.impact>0){
    const r=z*(.24+(1-hitMotion.impact)*.48);fxCtx.globalAlpha=hitMotion.impact*.88;
    fxCtx.strokeStyle=color;fxCtx.lineWidth=Math.max(1,z*.055);fxCtx.beginPath();fxCtx.ellipse(x,y+z*.08,r,r*.58,0,0,Math.PI*2);fxCtx.stroke();
   }
   fxCtx.globalAlpha=hitMotion.alpha;fxCtx.fillStyle=color;fxCtx.strokeStyle='#17221a';fxCtx.lineWidth=Math.max(2,z*.055);
   const tx=x+hitMotion.drift*z,ty=y-z*(.63+hitMotion.rise),label='−'+f.amount;
   fxCtx.strokeText(label,tx,ty);fxCtx.fillText(label,tx,ty);
  }
  fxCtx.restore();
 }
 function syncHeroMotion(s:FlState,now:number,snap=false,sampleMobs=false){
  const snapAll=snap||reduceMotion.matches||paused||!!panel||s.deaths!==motionDeaths||s.returnCd>motionReturn;
  heroMotion.sync(s.hero,now,snapAll||s.dodgeCd>motionDodge);
  if(sampleMobs&&!snapAll)mobMotion.sample(now);else mobMotion.sync(flAvailableMobs(s),now,snapAll);
  motionDeaths=s.deaths;motionDodge=s.dodgeCd;motionReturn=s.returnCd;
 }
 function periodicSeconds(remaining:number){return Math.max(0,Math.ceil(remaining*TICK/1000))+F(' с',' s');}
 const raidAlertText=document.createTextNode(''),raidHomeButton=document.createElement('button');
 raidHomeButton.type='button';raidHomeButton.id='flRaidHome';raidHomeButton.style.cssText='margin-inline-start:6px;min-height:28px;padding:3px 6px';
 raidHomeButton.onclick=()=>{if(!state||saveConflict||storageError)return;const status=flPeriodicRaidStatus(state);if(status.phase!=='warning'&&status.phase!=='active')return;const p=flPath(state,state.hero,byId('bastion').p,1).at(-1);if(!p){toast(F('Путь к Бастиону закрыт.','Route to Bastion blocked.'));return;}openPanel('');setIntent({kind:'ground',p});render();};
 function renderRaidAlert(text:string,returnHome:boolean){const alert=el('flAlert');if(raidAlertText.parentNode!==alert)alert.replaceChildren(raidAlertText);if(raidAlertText.data!==text)raidAlertText.data=text;
  if(returnHome){const name=F('К базе','To base');if(raidHomeButton.textContent!==name)raidHomeButton.textContent=name;named(raidHomeButton,F('Проложить путь к Бастиону','Plot route to Bastion'));if(raidHomeButton.parentNode!==alert)alert.append(raidHomeButton);}
  else raidHomeButton.remove();
 }
 function render(snapMotion=false){if(!state||!active)return;const stage=el('flStage').getBoundingClientRect(),rr=root.getBoundingClientRect();root.style.setProperty('--fl-controls-bottom',Math.max(0,rr.bottom-stage.bottom)+'px');const s=state,{w,h}=fit(canvas);lastMotionPaint=performance.now();syncHeroMotion(s,lastMotionPaint,snapMotion);renderWorld(ctx,w,h,s);paintCombatFx(lastMotionPaint);const mi=fit(mini,1);renderWorld(mctx,mi.w,mi.h,s,true,true);
  if(trackContract&&!currentContract(s))trackContract=false;if(trackWatch&&!flWatchActive(s))trackWatch=false;const contract=trackContract?currentContract(s):undefined,watch=trackWatch?flWatchActive(s):undefined;const quest=FL_QUESTS[s.quest],ready=contract?contractReady(s):watch?flWatchSatisfied(s,s.watchQuest):flQuestReady(s),target=questTarget(s),point=targetPoint(target,s),completedExplore=s.completed&&!contract&&!watch;
  updatePauseLabel();el('flTitle').textContent=F('Забытые земли','Forgotten Lands');el('flSubtitle').textContent=F('Зелёные земли · Ур. ','Green Lands · Lv. ')+flLevel(s)+(paused?F(' · пауза',' · paused'):'');
  renderHealthHud(el('flHp'),s.hp,flMaxHp(s),F('Здоровье героя','Hero health'),'▣ '+Math.ceil(s.bastionHp)+'/'+s.bastionMax);
  el('flMoney').textContent='◉ '+s.gold+' ◆ '+s.crystals+' ✦ '+s.souls+' ◇ '+s.shards;
  const weaponHud=el('flWeaponsHud');if(!weaponHud.children.length){for(let i=0;i<5;i++){const b=document.createElement('button');b.type='button';b.onclick=()=>openPanel('gear');weaponHud.append(b);}}
  const marks:Record<FlWeaponId,string>={sword:'⚔',axe:'🪓',hammer:'⚒',staff:'✦',hook:'⚓'};
  for(let i=0;i<5;i++){const b=weaponHud.children[i] as HTMLButtonElement,id=s.slots[i],locked=i>=s.unlockedSlots,text=locked?'🔒 '+(i+1):id?marks[id]+' '+s.weaponLevels[id]+(s.weaponCd[i]?' · '+s.weaponCd[i]:''):F('Пусто','Empty');if(b.textContent!==text)b.textContent=text;b.dataset.locked=String(locked);b.dataset.cd=String(!!s.weaponCd[i]);const progress=id&&!locked?flWeaponProgress(s,id,F):null;b.dataset.critCharged=String(!!progress?.charged);b.title=locked?F('Слот закрыт','Slot locked'):id?label(FL_WEAPONS[id]):F('Пустой слот','Empty slot');named(b,F('Слот ','Slot ')+(i+1)+' · '+b.title+(id&&!locked?F(' · ур. ',' · Lv. ')+s.weaponLevels[id]:'')+(progress?' · '+progress.text:''));}

  const danger=flAvailableMobs(s).find(m=>m.windup&&flDistance(m.windup.p,s.hero)<=(FL_BOSS_STRIKES[m.kind]?.radius??-1)),strike=danger&&FL_BOSS_STRIKES[danger.kind];
  const periodic=flPeriodicRaidStatus(s),periodicWarning=periodic.phase==='warning',periodicActive=periodic.phase==='active';
  const alertText=saveConflict?F('В другой вкладке сохранена новая версия. Открой режим заново.','A newer save exists in another tab. Reopen this mode.'):storageError?F('Сохранение недоступно, не закрывайте вкладку.','Save unavailable; keep this tab open.'):periodicActive?F('ДОЗОР АТАКОВАН! Врагов: ','PATROL UNDER ATTACK! Enemies: ')+s.mobs.filter(m=>m.raid&&m.hp>0).length:s.raidActive?F('НАПАДЕНИЕ! Вернись к Бастиону.','RAID! Return to Bastion.'):danger&&strike?label(FL_MOBS[danger.kind])+' · '+F(strike.ru,strike.en)+' · '+F('Выйди из отмеченных клеток!','Leave the marked tiles!'):periodicWarning?F('Нападение через ','Raid in ')+periodicSeconds(periodic.remaining):s.quest===5&&s.nextRaidAt?F('Следующее нападение через ','Next raid in ')+Math.max(0,Math.ceil((s.nextRaidAt-s.tick)*TICK/1000))+'s':'';
  renderRaidAlert(alertText,!saveConflict&&!storageError&&(periodicActive||periodicWarning&&!s.raidActive&&!(danger&&strike))&&flDistance(s.hero,byId('bastion').p)>1);
  el('flQuestTitle').textContent=contract?F(contract.titleRu,contract.titleEn):watch?F(watch.name,watch.en):s.completed?F('Зелёные земли освобождены','Green Lands liberated'):quest?F(quest.name,quest.en):'';
  el('flQuestText').textContent=completedExplore?F('Мёртвый лес открыт. Переход через меню мира.','Dead Forest is open. Travel from the World menu.'):contract?(ready?F('Сдать: ','Report to: ')+label(byId(contract.npc)):flContractProgress(s,s.contracts).map(p=>F(flContractObjectiveText(p.goal,'ru'),flContractObjectiveText(p.goal,'en'))+' · '+p.done+'/'+p.need).join(' / ')):watch?(ready?F('Сдать: ','Report to: ')+label(byId(watch.npc)):F(watch.description,watch.descEn)):quest?storyHud(s):F('Продолжай исследовать мир.','Keep exploring the world.');
  const guideBtn=el<HTMLButtonElement>('flGuide');guideBtn.disabled=!target&&!completedExplore;guideBtn.textContent=completedExplore?F('Мир','World'):ready?F('Сдать','Report'):F('К цели','To goal');named(guideBtn,completedExplore?F('Открыть регионы мира','Open world regions'):(ready?F('Сдать задание: ','Report quest: '):F('К текущей цели: ','Track current objective: '))+intentName(target,s));
  const selectedMob=intent?.kind==='mob'?s.mobs.find(m=>m.id===(intent as {kind:'mob';id:string}).id&&m.hp>0):undefined;
  el('flMarker').textContent=selectedMob?label(FL_MOBS[selectedMob.kind])+' · '+Math.ceil(selectedMob.hp)+'/'+FL_MOBS[selectedMob.kind].hp+' ♥ · +'+F(...FL_STATS[FL_MOBS[selectedMob.kind].stat]):point?intentName(target,s)+' · '+flDistance(s.hero,point)+F(' кл.',' tiles'):F('Свободный мир','Free roam');
  const near=FL_OBJECTS.filter(o=>objectAvailable(s,o)&&flDistance(s.hero,o.p)<=1).sort((a,b)=>Number(a.id!==(target?.kind==='object'?target.id:undefined))-Number(b.id!==(target?.kind==='object'?target.id:undefined))||flDistance(s.hero,a.p)-flDistance(s.hero,b.p))[0];const interactBtn=el<HTMLButtonElement>('flInteract');interactBtn.disabled=!near;const actionLabel=near?.kind==='npc'?F('Диалог','Talk'):near?.kind==='merchant'?F('Лавка','Shop'):near?.kind==='bastion'?F('База','Base'):near?.kind==='fountain'?F('Лечить','Heal'):near?.kind==='rescue'?F('Спасти','Rescue'):near?.kind==='gate'?F('Вход','Gate'):near?.kind==='teleport'?F('Камень','Stone'):near?F('Взять','Take'):F('Действ.','Interact');interactBtn.textContent=actionLabel;interactBtn.title=near?label(near):F('Действие','Interact');interactBtn.setAttribute('aria-label',near?actionLabel+' · '+label(near):F('Действие','Interact'));interactBtn.dataset.object=near?.id??'';if(near&&!selectedMob)el('flMarker').textContent=label(near)+' · '+F('Действие','Interact');
  el('flAttack').textContent=F('⚔ Удар','⚔ Attack');el<HTMLButtonElement>('flAttack').disabled=!nearestAttackable(s);
  el('flHold').textContent=holding?F('Стою ✓','Hold ✓'):F('Стоять','Hold');el('flHold').setAttribute('aria-pressed',String(holding));el('flHold').title=F('Остановить путь; оружие продолжает атаковать в радиусе.','Stop travel; weapons keep attacking in range.');
  el('flDodge').textContent=F('➜ Рывок','➜ Dash')+(s.dodgeCd?' '+Math.ceil(s.dodgeCd*TICK/1000):'');el<HTMLButtonElement>('flDodge').disabled=!!s.dodgeCd;
  el('flPotion').textContent=F('Зелье ','Potion ')+s.pots;el<HTMLButtonElement>('flPotion').disabled=!s.pots||s.hp>=flMaxHp(s);
  el('flAbility').textContent=(s.abilityUnlocked?F('Круг света','Light circle'):F('Свет · 1◇','Light · 1◇'))+(s.abilityCd?' '+s.abilityCd:'');el<HTMLButtonElement>('flAbility').disabled=!s.abilityUnlocked&&!s.shards||!!s.abilityCd;
  el('flReturn').textContent=F('ТП домой','TP home')+(s.returnCd?' '+s.returnCd:'');el<HTMLButtonElement>('flReturn').disabled=!s.claimed.includes('portal')||!!s.returnCd;
  if(panel==='map'){const map=body.querySelector<HTMLCanvasElement>('.flMap');if(map){const d=fit(map,1);renderWorld(map.getContext('2d')!,d.w,d.h,s,true);}}
  if(s.landmarks.length>shownLandmarks){const id=s.landmarks.at(-1),l=FL_LANDMARKS.find(l=>l.id===id);if(l&&(!toastTime||performance.now()>toastTime))toast(F('Открыто: ','Discovered: ')+label(l));shownLandmarks=s.landmarks.length;}
  const worldButton=root.querySelector<HTMLButtonElement>('[data-panel="regions"]')!;worldButton.title=F('Летопись исследователя ','Explorer’s chronicle ')+s.landmarks.length+'/'+FL_LANDMARKS.length;
  if(toastTime&&performance.now()>toastTime){el('flToast').textContent='';toastTime=0;}
 }
 function frame(now:number){if(!active)return;const n=frameClock.steps(now,paused||!!panel||document.hidden);if(n){for(let i=0;i<n&&!paused&&!panel&&!document.hidden&&active;i++)advance();render(n>1);}
  else if(state&&(heroMotion.needsFrame||mobMotion.needsFrame(view.x,view.y,view.w/view.scale,view.h/view.scaleY))&&now-lastMotionPaint>=1000/30){
   lastMotionPaint=now;syncHeroMotion(state,now,false,true);renderWorld(ctx,canvas.width,canvas.height,state);paintCombatFx(now);
  }else if(!reduceMotion.matches&&(combatFx.hits.length||fxPainted)&&now-lastFxPaint>=1000/30)paintCombatFx(now);
  loop=requestAnimationFrame(frame);}
 function openPanel(kind:Panel){if(panel==='caravan'&&kind!=='caravan'){caravanView?.dispose();caravanView=null;}const changed=panel!==kind;if(!!panel!==!!kind)frameClock.reset(performance.now(),paused||!!kind);if(kind)waterClock.sample(performance.now(),true);if(kind)clearMovement();panel=kind;panelEl.hidden=!kind;updatePanelAccessibility();if(!kind)return;uiKey='';renderPanel();if(changed)body.scrollTop=0;}
 function renderPanel(){
  if(!state||!panel)return;const s=state,section=panel;
  const titles={caravan:F('Караван Восточной рощи','Eastwood caravan'),contracts:F('Доска контрактов','Contract board'),journal:F('Журнал заданий','Quest journal'),gear:F('Оружие и лавки','Weapons and shops'),stats:F('Характеристики героя','Hero stats'),base:F('Оборона Бастиона','Bastion defense'),map:F('Карта Зелёных земель','Map of Green Lands'),regions:F('Регионы мира','World regions'),passport:F('Паспорт экспедиции','Expedition passport')};el('flPanelTitle').textContent=titles[section];
  const b=(act:string,text:string,sub='',disabled=false)=>`<button data-act="${act}" ${disabled?'disabled':''}><span>${text}${sub?'<small>'+sub+'</small>':''}</span><b>›</b></button>`;
  if(section==='caravan'){caravanView?.refresh();return;}
  if(section==='contracts'){
   const q=currentContract(s),stats=flContractStats(s,s.contracts),reward=(q:FlContract)=>'◉ '+q.reward.gold+' · ◆ '+q.reward.crystals+' · ✦ '+q.reward.souls+' · XP '+q.reward.xp;
   const progress=flContractProgress(s,s.contracts),isReady=contractReady(s);
   const progressText=progress.map(p=>{const g=p.goal;return '<small data-contract-progress>'+F(flContractObjectiveText(g,'ru'),flContractObjectiveText(g,'en'))+' · '+p.done+'/'+p.need+(g.kind==='supply'?' · '+F('В наличии: руда ','Stock: ore ')+s.ore+' / '+g.ore+F(', дерево ',', wood ')+s.wood+' / '+g.wood:'')+'</small>';}).join('');
   body.innerHTML='<article><b>'+F('Контракты Зелёных земель','Green Lands contracts')+' · '+stats.claimed+'/'+stats.total+'</b><small>'+F('Доступно: ','Available: ')+stats.available+' · '+F('Один контракт одновременно; добыча после принятия.','One contract at a time; hunts count after accepting.')+'</small></article><div class="flRows">'+b('contractjournal',F('К журналу заданий','Back to quest journal'))+(s.quest<1?'<article>'+F('Откроется после первого задания старейшины.','Unlocks after the Elder’s first quest.')+'</article>':q?'<article data-contract-active="'+q.id+'"><b>'+F(q.titleRu,q.titleEn)+'</b>'+progressText+'<small>'+F('Сдать: ','Report to: ')+label(byId(q.npc))+' · '+reward(q)+'</small>'+b('contractguide',F('Отметить цель','Track objective'))+b('contractclaim',F('Получить награду','Claim reward'),'',!isReady||flDistance(s.hero,byId(q.npc).p)>1)+b('contractcancel',F('Отменить контракт','Cancel contract'),F('Прогресс охоты сбросится','Hunt progress will reset'))+'</article>':flContractBoard(s,s.contracts).map(q=>'<article data-contract-offer="'+q.id+'"><b>'+F(q.titleRu,q.titleEn)+'</b><small>'+F(q.descRu,q.descEn)+'</small><small>'+F('Сдать: ','Report to: ')+label(byId(q.npc))+' · '+reward(q)+'</small>'+b('contractaccept:'+q.id,F('Принять','Accept'))+'</article>').join(''))+'</div>';
   return;
  }
  if(section==='journal'){body.innerHTML='<div class="flRows">'+(s.completed?b(eastwoodAvailable(s)?'caravanstart':'caravanscout',F('Караван Восточной рощи','Eastwood caravan'),s.raidActive?F('Дождитесь конца нападения','Wait until raid ends'):eastwoodAvailable(s)?F('Начать отдельное приключение · памятные медали','Start separate adventure · commemorative medals'):F('К разведчику · самостоятельное приключение','Visit Scout · standalone adventure'),s.raidActive):'')+b('guide',F('Отметить основное задание','Track main quest'),'',s.completed)+b('contracts',F('Доска контрактов','Contract board'),s.contracts.claimed.length+'/1000'+(s.contracts.active?' · '+F('Активен контракт','Contract active'):''))+'</div>'+FL_QUESTS.map((q,i)=>`<article><b>${i<s.quest?'✓ ':i===s.quest?'➤ ':'🔒 '}${i+1}. ${F(q.name,q.en)}</b><small>${F(q.description,q.descEn)}</small>${i===s.quest?'<small data-story-progress>'+esc(storyHud(s))+'</small>':''}</article>`).join('')+'<article><b>'+F('Дозор рубежей','Frontier watch')+' · '+s.watchQuest+'/'+FL_WATCH.length+'</b><small>'+F('Побочная цепочка. Основной сюжет не изменяется.','Optional chain, independent of the main story.')+'</small></article><div class="flRows">'+FL_WATCH.map((q,i)=>{
    const current=i===s.watchQuest&&flWatchEligible(s,i),done=i<s.watchQuest,ready=current&&flWatchSatisfied(s,i),npc=byId(q.npc);
    return '<article data-watch-stage="'+i+'" data-claimed="'+done+'"><b>'+(done?'✓ ':current?'➤ ':'🔒 ')+F(q.name,q.en)+'</b><small>'+F(q.description,q.descEn)+'</small>'+q.objectives.map(o=>'<small>'+F(o.ru,o.en)+' · '+Math.min(o.need,o.count(s))+'/'+o.need+'</small>').join('')+'<small>◉ '+q.reward.gold+' · ◆ '+q.reward.crystals+' · ✦ '+q.reward.souls+' · XP '+q.reward.xp+'</small>'+(current?b('watchguide',F('Отметить побочную цель','Mark side objective')):'')+(ready&&flDistance(s.hero,npc.p)<=1?b('watchclaim',F('Получить награду','Claim reward')):'')+'</article>';
   }).join('')+'</div>'+'<article><b>'+F('Бестиарий и награды','Bestiary and rewards')+'</b>'+Object.entries(FL_MOBS).map(([k,m])=>'<small>'+label(m)+' · +1 '+F(...FL_STATS[m.stat])+' · '+m.gold+' ◉ · '+m.xp+' XP'+(m.respawn?' · '+Math.ceil(m.respawn*TICK/1000)+'s':'')+'</small>').join('')+'</article>'+(s.completed?'<article>'+F('Зелёные земли пройдены. Путь в Мёртвый лес открыт у Бастиона.','Green Lands complete. Travel to Dead Forest near Bastion.')+'</article>':'');body.innerHTML+=adventureAlbumHtml(readCaravanAlbum(),F);return;}
  if(section==='map'){body.innerHTML='<canvas class="flMap"></canvas><article>'+F('Жёлтое кольцо — цель, голубой герой — ваше положение. Метка бастиона ведёт к входу, препятствия непроходимы.','Gold ring: quest target; blue hero: your position. The Bastion pin leads to its entrance; obstacles remain impassable.')+'</article><div class="flRows">'+b('eastwood',F('К восточному роднику','To Eastwood spring'),s.completed?F('Пройти пешком через восточный переход','Walk through an eastern passage'):F('Откроется после защиты Бастиона','Unlocks after Bastion defense'),!s.completed)+'</div>';const m=body.querySelector<HTMLCanvasElement>('.flMap')!;const dd=fit(m,1);renderWorld(m.getContext('2d')!,dd.w,dd.h,s,true);m.onclick=e=>{const r=m.getBoundingClientRect(),cs=getComputedStyle(m),bl=parseFloat(cs.borderLeftWidth)||0,br=parseFloat(cs.borderRightWidth)||0,bt=parseFloat(cs.borderTopWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0,px=(e.clientX-r.left-bl)*m.width/Math.max(1,r.width-bl-br),py=(e.clientY-r.top-bt)*m.height/Math.max(1,r.height-bt-bb),z=Math.min(m.width/FL_WIDTH,m.height/FL_HEIGHT),x=Math.floor((px-(m.width-FL_WIDTH*z)/2)/z),y=Math.floor((py-(m.height-FL_HEIGHT*z)/2)/z);const destination=regionMapDestination({x,y},s.hero,p=>flWalkable(p,s),(p,r)=>flPath(s,s.hero,p,r),byId('bastion').p);if(destination){openPanel('');setIntent({kind:'ground',p:destination});}};return;}
  if(section==='passport'){body.innerHTML='<div class="flRows">'+b('passportback',F('Назад к миру','Back to world'))+'</div>'+passportHtml({region:'green',state:s,pet});return;}
  if(section==='regions'){const openRegion=(id:string)=>id==='green'||id==='deadforest'&&s.completed||id==='crystal'&&!!(currentWorld()?.regions.deadforest!==undefined&&adapter.entClaimed(currentWorld()!.regions.deadforest!))||id==='marsh'&&marshAvailable()||id==='winter'&&lifestealUnlocked()||id==='fire'&&fireAvailable()||id==='chaos'&&chaosAvailable();body.innerHTML='<div class="flRows">'+b('passport',F('Паспорт экспедиции','Expedition passport'),F('Семь земель · памятный знак','Seven lands · keepsake'))+'</div>'+rebirthSummaryCard()+FL_REGIONS.map(r=>'<article><b>'+(r.id==='green'?(s.completed?'✓ ':'➤ '):openRegion(r.id)?'➤ ':'🔒 ')+label(r)+'</b><small>'+F(r.boss,r.bossEn)+' · '+F(r.unlock,r.unlockEn)+'</small><small>'+(openRegion(r.id)?F('Доступно','Available'):r.id==='deadforest'||r.id==='crystal'||r.id==='marsh'||r.id==='winter'||r.id==='fire'||r.id==='chaos'?F('Закрыто · сюжет','Locked · story'):F('Закрыто · в разработке','Locked · not implemented'))+'</small></article>').join('')+'<article><b>'+F('Летопись исследователя','Explorer’s chronicle')+' · '+s.landmarks.length+'/'+FL_LANDMARKS.length+'</b><small>'+F('Посети места, чтобы узнать их историю.','Visit places to learn their stories.')+'</small></article><div class="flRows">'+FL_LANDMARKS.filter(l=>s.landmarks.includes(l.id)).map(l=>'<article data-landmark="'+l.id+'"><b>'+label(l)+'</b><small>'+F(l.description,l.descEn)+'</small>'+b('landmark:'+l.id,F('Проложить путь','Plot route'),F('Открыто','Discovered'))+'</article>').join('')+'</div>';body.innerHTML+='<article><b>'+F('Переход в Мёртвый лес','Travel to Dead Forest')+'</b><small>'+F('После освобождения Зелёных земель, у Бастиона.','After liberation, near Bastion.')+'</small><div class="flRows">'+b('foresthome',F('К Бастиону','To Bastion'),'',!s.completed)+b('foresttravel',F('Перейти в Мёртвый лес','Travel to Dead Forest'),'',flCanLeaveGreen(s)!=='ready')+'</div></article>';return;}
  if(section==='stats'){body.innerHTML=rebirthSummaryCard()+'<article>'+F('Уровень ','Level ')+flLevel(s)+' · XP '+s.xp+' · '+F('Души ','Souls ')+s.souls+'</article><div class="flGrid">'+(Object.entries(FL_STATS) as [FlStat,[string,string]][]).map(([k,[ru,en]])=>'<article><b>'+(k==='lifesteal'&&lifestealUnlocked()?F('Вампиризм','Lifesteal'):F(ru,en))+'</b><small>'+F('Постоянно: ','Permanent: ')+s.stats[k]+(flEffective(s,k)!==s.stats[k]?' +'+(flEffective(s,k)-s.stats[k]):'')+'</small>'+b('soul:'+k,'+1 · 5 '+F('душ','souls'),k==='lifesteal'&&lifestealUnlocked()&&s.stats.lifesteal>=FL_LIFESTEAL_MAX_STAT?F('Максимум','Max rank'):flSpeedStatPurchaseText(s,k,F),!flCanSpendSpeedSoul(s.stats,k)||k==='lifesteal'&&!flCanSpendLifesteal(s.stats.lifesteal,lifestealUnlocked())||s.souls<5)+'</article>').join('')+'</div>';return;}
  if(section==='base'){const near=flDistance(s.hero,byId('bastion').p)<=1,periodic=flPeriodicRaidStatus(s),enabled=periodic.phase!=='disabled';const reason=!s.completed?F('После завершения главы','Finish the chapter first'):s.raidActive?F('Дождитесь завершения нападения','Wait until the raid ends'):!near?F('Подойдите к Бастиону','Approach Bastion'):s.tick>1e9-FL_PERIODIC_RAID_INTERVAL?F('Достигнут лимит времени','Time limit reached'):'';const periodicStatus=periodic.phase==='active'?F('Нападение идёт','Raid underway'):enabled?F('Следующее нападение через ','Next raid in ')+periodicSeconds(periodic.remaining):F('Выключено по умолчанию','Off by default');body.innerHTML='<article data-base-actions><b>'+F('Защита и возвращение','Defense and return')+'</b><div class="flRows">'+ b('basehome',F('Вернуться к Бастиону','Travel to Bastion'))+b('raid',s.completed?F('Боевой дозор','Patrol raid'):F('Вызвать нападение','Start raid'),periodic.phase==='warning'?F('Скоро периодическое нападение','Periodic raid approaching'):s.completed?F('До 15 врагов · награда','Up to 15 enemies · reward'):'',(!s.completed&&(s.quest!==5||s.defense>=3))||s.raidActive||periodic.phase==='warning'||flDistance(s.hero,FL_HOME)>4)+b('fort:autoRepair',F('Авторемонт: ','Auto repair: ')+(s.fort.autoRepair?F('ВКЛ','ON'):F('ВЫКЛ','OFF')),F('40 золотых при ОЗ ниже 50%','40 gold below 50% HP'),!near)+'</div></article>'+'<article>▣ '+s.bastionHp+'/'+s.bastionMax+' · '+F('Отражено нападений ','Raids repelled ')+s.defense+'/3'+(s.completed?' · '+F('Дозоров ','Patrol raids ')+s.patrolRaids:'')+'<small>'+F('Следующие волны идут после задания Короля. Вне Бастиона улучшения недоступны.','Raids follow the Goblin King quest. Upgrades require standing at Bastion.')+'</small><small>'+F('Гарнизон сам защищает Бастион и приносит золото, опыт и кристаллы. Постоянные статы и души за врага — если герой участвовал в его поражении.','The garrison defends Bastion and earns gold, XP and crystals. Permanent stats and souls require hero participation in that enemy’s defeat.')+'</small></article>'+'<div class="flRows">'+ (['hp','armor','towers','guards'] as const).map(k=>{const names={hp:F('Прочность','Health'),armor:F('Броня','Armor'),towers:F('Башни','Towers'),guards:F('Големы','Golems')};return b('fort:'+k,names[k]+' '+s.fort[k]+'/3',String(55+s.fort[k]*30)+' ◉ + 1 '+F('дерево','wood'),!near||s.fort[k]>=3||s.wood<1||s.gold<55+s.fort[k]*30);}).join('')+'</div>'+'<article data-periodic-raid-status="'+periodic.phase+'"><b>'+F('Периодические нападения','Periodic raids')+'</b><small>'+periodicStatus+'</small><small>'+F('6 врагов примерно каждые 2 минуты игры в Зелёных землях. Не дают золота, опыта, ресурсов или постоянных характеристик. В паузе, меню и других регионах время не идёт.','6 enemies about every 2 minutes of Green Lands play. No gold, XP, resources or permanent stats. Clock pauses in menus and other regions.')+'</small><small>'+F('Если Бастион падёт, потеряешь 10% золота.','If Bastion falls, lose 10% gold.')+'</small><div class="flRows">'+b('periodicraid:'+(enabled?'off':'on'),enabled?F('Выключить нападения','Turn raids off'):F('Включить нападения','Turn raids on'),reason||periodicStatus,!!reason)+'</div></article>';const toggle=body.querySelector<HTMLButtonElement>('[data-act^=periodicraid]')!;toggle.setAttribute('aria-pressed',String(enabled));toggle.title=reason||periodicStatus;return;}
  const merchantDistance=flDistance(s.hero,byId('merchant').p),smithDistance=flDistance(s.hero,byId('smith').p),shop=merchantDistance<=2,smith=smithDistance<=1;
  const serviceDistance=(near:boolean,distance:number)=>near?F('Рядом','Nearby'):distance+F(' кл.',' tiles');
  const weaponBuyReason=(w:typeof FL_WEAPONS[FlWeaponId])=>!shop?F('Покупки у торговца','Buy at the merchant'):s.gold<w.price?F('Не хватает золота','Not enough gold'):s.ore<w.ore?F('Не хватает руды','Not enough ore'):'';
  const weaponUpgradeReason=(id:FlWeaponId)=>s.weaponLevels[id]>=5?'':!smith?F('Улучшение у кузнеца','Upgrade at the smith'):s.crystals<s.weaponLevels[id]*4?F('Не хватает кристаллов','Not enough crystals'):'';
  const serviceCard='<article data-gear-services><b>'+F('Торговля и улучшения','Shops and upgrades')+'</b><div class="flGrid flRows">'+b('merchant',F('К торговцу','To merchant')+' · '+serviceDistance(shop,merchantDistance),F('Оружие, вещи, зелья','Weapons, gear, potions'))+b('smith',F('К кузнецу','To smith')+' · '+serviceDistance(smith,smithDistance),F('Улучшения оружия','Weapon upgrades'))+'</div></article>';
  body.innerHTML=serviceCard+flStaffSpecializationCard(s,F,currentCycle(),smith,s.raidActive)+'<article><b>'+F('Слоты оружия','Weapon slots')+' '+s.unlockedSlots+'/5</b><small>'+F('Активное оружие атакует одновременно, каждое со своим радиусом, скоростью и уровнем.','All equipped weapons attack independently, each with its own range, speed and level.')+'</small><div class="flGrid">'+s.slots.map((id,i)=>'<article><b>'+F('Слот ','Slot ')+(i+1)+'</b>'+(i>=s.unlockedSlots?'<small>🔒</small>':'<select data-slot="'+i+'">'+(i>0?'<option value="">—</option>':'')+s.owned.map(w=>'<option value="'+w+'" '+(w===id?'selected':'')+' '+(s.slots.some((k,j)=>k===w&&j!==i)?'disabled':'')+'>'+label(FL_WEAPONS[w])+'</option>').join('')+'</select>')+'</article>').join('')+'</div></article><div class="flRows">'+(Object.entries(FL_WEAPONS) as [FlWeaponId,typeof FL_WEAPONS[FlWeaponId]][]).map(([id,w])=>{const d=flWeaponDisplay(s,id,F,currentCycle());return '<article data-weapon-guide="'+id+'"><b>'+label(w)+' · '+F('ур. ','lv. ')+s.weaponLevels[id]+' · '+d.status+'</b><small>'+d.detail+'</small><small>'+d.role+'</small>'+d.progressHtml+ (s.owned.includes(id)?b('weapon:'+id,s.weaponLevels[id]>=5?F('Макс. уровень','Max level'):F('Улучшить за ','Upgrade for ')+s.weaponLevels[id]*4+' ◆',d.upgrade+(weaponUpgradeReason(id)?' · '+weaponUpgradeReason(id):''),!smith||s.weaponLevels[id]>=5||s.crystals<s.weaponLevels[id]*4):b('buy:'+id,F('Купить ','Buy ')+w.price+' ◉'+(w.ore?' + '+w.ore+F(' руды',' ore'):''),weaponBuyReason(w),!shop||s.gold<w.price||s.ore<w.ore))+'</article>';}).join('')+(Object.entries(FL_GEAR) as [keyof typeof FL_GEAR,typeof FL_GEAR[keyof typeof FL_GEAR]][]).map(([id,g])=>'<article data-gear-guide="'+id+'">'+b('buy:'+id,label(g)+' +'+g.amount+' '+F(...FL_STATS[g.stat]),s.gear.includes(id)?F('Надето','Equipped'):g.price+' ◉',!shop||s.gear.includes(id)||!flGearHasBenefit(s,id)||s.gold<g.price)+'<small>'+flGearDisplay(s,id,F)+'</small></article>').join('')+b('buy:potion',F('Зелье лечения','Healing potion'),'18 ◉',!shop||s.gold<18||s.pots>=9)+b('buy:repair',F('Ремонт Бастиона','Repair Bastion'),'40 ◉',!shop||s.gold<40||s.bastionHp===s.bastionMax)+'</div>';
  body.innerHTML+=flEarnedLegendaryCard(s,F);
  if(pet)body.innerHTML+='<article><b>'+F('Питомец: лесной дух','Pet: forest wisp')+'</b><small>'+F('Снаряжение у кузнеца.','Pet equipment at smith.')+'</small><div class="flRows">'+Object.entries(FL_PET_GEAR).map(([k,g])=>b('pet:'+k,F(g.ru,g.en),pet!.gear===k?'✓':'',!smith||pet!.gear===k)+b('petup:'+k,F('Улучшить · 8 кристаллов','Upgrade · 8 crystals'),'',!smith||pet!.gear!==k||pet!.upgrades.includes(k as FlPetGear)||s.crystals<8)).join('')+'</div></article>';

 }
 function startCaravan(){if(!state||!eastwoodAvailable(state))return;caravanAlbumStatus=null;const run=createEastwoodCaravan(state,win=>{caravanAlbumStatus=recordCaravanWin(caravanAlbumStore,win,active&&panel==='caravan'&&(!navigator.locks?.request||!!releaseLock));}),fingerprint=JSON.stringify({state,pet,cycle:currentCycle()});if(!run||saveBlocked||storageError)return;if(caravanEntrySnapshot!==fingerprint){if(!save())return;caravanEntrySnapshot=fingerprint;}intent=null;holding=false;holdTarget=null;openPanel('caravan');caravanView?.dispose();caravanView=mountEastwoodCaravan(body,run,F,()=>openPanel('journal'),startCaravan,readCaravanAlbum,()=>caravanAlbumStatus);}
 function handleAction(action:string){if(!state)return;const s=state,[a,...args]=action.split(':'),v=args.join(':');let ok=false;
  if(a==='passport'){openPanel('passport');body.scrollTop=0;return;}if(a==='passportback'){openPanel('regions');body.scrollTop=0;return;}
  if(a==='guide'){trackContract=false;trackWatch=false;openPanel('');setIntent(mainQuestTarget(s));return;}if(a==='basehome'){openPanel('');setIntent({kind:'object',id:'bastion'});return;}if(a==='merchant'||a==='smith'){openPanel('');setIntent({kind:'object',id:a});return;}
  if(a==='watchguide'){trackContract=false;trackWatch=!!flWatchActive(s);openPanel('');setIntent(questTarget(s));return;}if(a==='watchclaim'){const q=flWatchActive(s);if(q&&flClaimWatchQuest(s,q.npc)){if(!flWatchActive(s))trackWatch=false;save();renderPanel();toast(F('Награда получена!','Reward received!'));}return;}
  if(a==='contracts'){openPanel('contracts');return;}if(a==='contractjournal'){openPanel('journal');return;}
  if(a==='contractaccept'){if(flAcceptContract(s,s.contracts,v)){save();renderPanel();toast(F('Контракт принят.','Contract accepted.'));}return;}
  if(a==='contractguide'){trackWatch=false;trackContract=!!currentContract(s);openPanel('');setIntent(contractTarget(s));return;}
  if(a==='contractclaim'){const q=currentContract(s);if(q&&flClaimContract(s,s.contracts,q.npc)){trackContract=false;save();renderPanel();toast(F('Награда получена!','Reward received!'));}return;}
  if(a==='contractcancel'){if(currentContract(s)&&confirm(F('Отменить контракт? Прогресс охоты будет потерян.','Cancel contract? Hunt progress will be lost.'))&&flCancelContract(s.contracts)){trackContract=false;save();renderPanel();}return;}
  if(a==='pet'&&pet){const old=pet;pet=flPetEquip(pet,v as FlPetGear,flDistance(s.hero,byId('smith').p)<=1);if(old!==pet){save();renderPanel();}return;}
  if(a==='petup'){const p=flPetUpgrade(pet,v as FlPetGear,s.crystals,flDistance(s.hero,byId('smith').p)<=1);if(p.ok){pet=p.pet;s.crystals=p.crystals;save();renderPanel();}return;}
  if(a==='foresthome'){openPanel('');setIntent({kind:'ground',p:FL_HOME});return;}if(a==='foresttravel'){travelDf();return;}
  if(a==='caravanscout'){if(s.completed&&!s.raidActive){openPanel('');setIntent({kind:'object',id:'scout'});}return;}
  if(a==='caravanstart'){startCaravan();return;}
  if(a==='eastwood'){if(s.completed&&flWalkable({x:50,y:7},s)){openPanel('');setIntent({kind:'ground',p:{x:50,y:7}});}return;}
  if(a==='landmark'){const l=FL_LANDMARKS.find(l=>l.id===v);if(l&&s.landmarks.includes(l.id)&&flWalkable(l.p,s)){openPanel('');setIntent({kind:'ground',p:l.p});}return;}
  if(a==='periodicraid'){if((v==='on'||v==='off')&&flSetPeriodicRaids(s,v==='on')){save();renderPanel();render();}else toast(F('Изменить режим можно у Бастиона вне нападения.','Change raid mode at Bastion when no raid is active.'));return;}
  if(a==='staffspecialize')ok=flSpecializeStaff(s,v as FlStaffChoice);else if(a==='buy')ok=flBuy(s,v as FlWeaponId|FlGear|'potion'|'repair');else if(a==='weapon')ok=flUpgradeWeapon(s,v as FlWeaponId);else if(a==='soul')ok=flSpendSoul(s,v as FlStat,lifestealUnlocked());else if(a==='fort')ok=flFortify(s,v as 'hp'|'armor'|'towers'|'guards'|'autoRepair');else if(a==='raid'){ok=flStartRaid(s);if(ok)openPanel('');}
  if(ok){save();renderPanel();}else toast(F('Условие не выполнено.','Requirements not met.'));
 }
 root.querySelectorAll<HTMLButtonElement>('#flNav [data-panel]').forEach(b=>{b.onclick=()=>openPanel(panel===b.dataset.panel?'':b.dataset.panel as Panel);});
 refreshStaticLabels();
 window.addEventListener('lb-language-change',()=>{refreshStaticLabels();if(active){render();if(panel){uiKey='';renderPanel();}}});
 body.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');if(b&&!b.disabled)handleAction(b.dataset.act!);});
 body.addEventListener('change',e=>{const se=e.target as HTMLSelectElement;if(se.dataset.slot!==undefined&&state){flEquip(state,Number(se.dataset.slot),se.value?se.value as FlWeaponId:null);save();renderPanel();}});
 click('flPanelClose',()=>openPanel(''));click('flPause',()=>{paused=!paused;frameClock.reset(performance.now(),paused||!!panel);waterClock.sample(performance.now(),true);if(paused)clearMovement();updatePauseLabel();});click('flGuide',()=>{if(!state)return;const goal=questTarget(state);if(goal)setIntent(goal);else if(state.completed&&!trackContract&&!trackWatch)openPanel('regions');});click('flInteract',()=>{const id=el('flInteract').dataset.object as FlObjectId;if(id)interaction(byId(id));});
 click('flPotion',()=>{if(state&&flPotion(state))save();});click('flAbility',()=>{if(state&&flAbility(state,currentCycle()))save();});click('flReturn',()=>{if(state&&flTeleport(state)){intent=null;save();}});
 mini.onclick=()=>openPanel('map');
 function captureAt(cx:number,cy:number):Intent|null{
  if(!state)return null;const s=state,r=canvas.getBoundingClientRect(),px=(cx-r.left)*view.w/r.width,py=(cy-r.top)*view.h/r.height;
  const hit=hits.filter(h=>px>=h.x&&px<=h.x+h.w&&py>=h.y&&py<=h.y+h.h).sort((a,b)=>b.foot-a.foot)[0];
  if(hit)return hit.intent;
  const p={x:Math.floor(view.x+px/view.scale),y:Math.floor(view.y+py/view.scaleY)},m=flAvailableMobs(s).find(m=>flDistance(m.p,p)===0),o=FL_OBJECTS.filter(o=>objectAvailable(s,o)&&flDistance(o.p,p)===0).sort((a,b)=>Number(a.id!==goalId(s))-Number(b.id!==goalId(s)))[0];
  return m?{kind:'mob',id:m.id}:o?{kind:'object',id:o.id}:flWalkable(p,s)?{kind:'ground',p}:null;
 }
 function applyCaptured(cap:Intent|null){if(!state)return;if(!cap){toast(F('Здесь нельзя пройти.','Cannot walk there.'));return;}if(cap.kind==='mob'&&!flAvailableMobs(state).some(m=>m.id===cap.id)||cap.kind==='object'&&!objectAvailable(state,byId(cap.id))){toast(F('Цель недоступна.','Target no longer available.'));return;}setIntent(cap);}
 const axisFor=(dx:number,dy:number)=>Math.hypot(dx,dy)<9?{x:0,y:0}:Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
 const floating=el('flFloatingJoy'),floatKnob=floating.querySelector<HTMLElement>('i')!;
 const hideFloating=()=>{floating.hidden=true;fieldJoy=null;};
 function drawFloating(j:NonNullable<typeof fieldJoy>){const r=canvas.getBoundingClientRect(),dx=j.cx-j.x,dy=j.cy-j.y,d=Math.hypot(dx,dy)||1,k=Math.min(1,27/d);floating.hidden=false;floating.style.left=(j.x-r.left)+'px';floating.style.top=(j.y-r.top)+'px';floatKnob.style.transform='translate(calc(-50% + '+dx*k+'px),calc(-50% + '+dy*k+'px))';}
 const pinchDistance=()=>{const [a,b]=[...fieldTouches.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y)||1:1;};
 canvas.addEventListener('pointerdown',e=>{if(!active||panel||!state)return;e.preventDefault();if(e.pointerType==='mouse'){applyCaptured(captureAt(e.clientX,e.clientY));return;}
  fieldTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
  if(fieldTouches.size===2){fieldPinch={d0:pinchDistance(),zoom:cameraZoom};hideFloating();intent=null;return;}
  if(fieldTouches.size>1||fieldPinch)return;
  const r=canvas.getBoundingClientRect();fieldJoy={id:e.pointerId,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,far:false,eligible:e.clientX-r.left<r.width*.45||e.clientY-r.top>=r.height/2,capture:captureAt(e.clientX,e.clientY),t0:performance.now()};
 });
 canvas.addEventListener('pointermove',e=>{const p=fieldTouches.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(fieldPinch&&fieldTouches.size>=2){cameraZoom=Math.max(.72,Math.min(1.65,fieldPinch.zoom*pinchDistance()/fieldPinch.d0));render();return;}
  const j=fieldJoy;if(!j||j.id!==e.pointerId)return;j.cx=e.clientX;j.cy=e.clientY;
  if(Math.hypot(j.cx-j.x,j.cy-j.y)>10){j.far=true;if(j.eligible){intent=null;holding=false;paused=false;drawFloating(j);}}
 });
 const endField=(e:PointerEvent)=>{const j=fieldJoy;if(!fieldTouches.delete(e.pointerId))return;if(j?.id===e.pointerId){hideFloating();if(!fieldPinch&&!j.far&&e.type==='pointerup'&&performance.now()-j.t0<500)applyCaptured(j.capture);}if(!fieldTouches.size)fieldPinch=null;};
 canvas.addEventListener('pointerup',endField);canvas.addEventListener('pointercancel',endField);canvas.addEventListener('lostpointercapture',endField);
 canvas.addEventListener('wheel',e=>{if(!active||panel)return;e.preventDefault();cameraZoom=Math.max(.72,Math.min(1.65,cameraZoom*Math.exp(-e.deltaY*.0015)));render();},{passive:false});
 const dirKeys:Record<string,[number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
 let dpadDir={x:0,y:0},stickDir={x:0,y:0},stickOn=false;
 let padTouch:{id:number;x:number;y:number;initial:{x:number;y:number}}|null=null;
 function manualAxis(){if(fieldJoy?.eligible&&fieldJoy.far)return axisFor(fieldJoy.cx-fieldJoy.x,fieldJoy.cy-fieldJoy.y);if(stickOn)return stickDir;if(dpadDir.x||dpadDir.y)return dpadDir;let x=0,y=0;for(const k of keys){const d=dirKeys[k];if(d){x+=d[0];y+=d[1];}}return x||y?Math.abs(x)>Math.abs(y)?{x:Math.sign(x),y:0}:{x:0,y:Math.sign(y)}:{x:0,y:0};}
 function stepDir(dx:number,dy:number){if(!active||panel||!state||state.tick<manualNext||!dx&&!dy)return;intent=null;holding=false;paused=false;lastDir={x:dx,y:dy};if(flMove(state,{x:state.hero.x+dx,y:state.hero.y+dy}))manualNext=state.tick+flMoveInterval(state);}
 function stopDpad(){dpadDir={x:0,y:0};}
 root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(b=>{const [dx,dy]=b.dataset.dir!.split(',').map(Number);b.onpointerdown=e=>{if(e.pointerType==='touch')return;e.preventDefault();b.setPointerCapture(e.pointerId);dpadDir={x:dx,y:dy};stepDir(dx,dy);render();};b.onpointerup=stopDpad;b.onpointercancel=stopDpad;b.onlostpointercapture=stopDpad;b.onclick=e=>{if(e.detail===0){stepDir(dx,dy);render();}};});
 const stick=el<HTMLButtonElement>('flStick');const steer=(e:PointerEvent)=>{const r=el('flDpad').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;stickDir=axisFor(dx,dy);stick.style.transform='translate('+Math.max(-16,Math.min(16,dx))+'px,'+Math.max(-14,Math.min(14,dy))+'px)';};
 const stopStick=()=>{stickOn=false;padTouch=null;stickDir={x:0,y:0};stick.style.transform='';};
 stick.onpointerdown=e=>{if(e.pointerType==='touch')return;e.preventDefault();stickOn=true;stick.setPointerCapture(e.pointerId);steer(e);};
 stick.onpointermove=e=>{if(stickOn&&!padTouch)steer(e);};
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(!padTouch&&e.pointerType!=='touch')stopStick();};
 // A finger can begin anywhere in the pad, including an arrow. Keep that
 // finger's capture as it slides and update its direction, not the hit arrow.
 const pad=el('flDpad');
 const touchSteer=(dir:{x:number;y:number},dx:number,dy:number)=>{
  stickDir=dir;stick.style.transform='translate('+Math.max(-16,Math.min(16,dx))+'px,'+Math.max(-14,Math.min(14,dy))+'px)';
 };
 pad.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!active||panel||!state||padTouch)return;
  e.preventDefault();const r=pad.getBoundingClientRect(),arrow=(e.target as HTMLElement).closest<HTMLElement>('[data-dir]'),xy=arrow?.dataset.dir?.split(',').map(Number);
  const initial=xy?{x:xy[0],y:xy[1]}:e.target===stick?{x:0,y:0}:axisFor(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  padTouch={id:e.pointerId,x:e.clientX,y:e.clientY,initial};stickOn=true;stopDpad();pad.setPointerCapture(e.pointerId);
  touchSteer(initial,initial.x*16,initial.y*14);stepDir(initial.x,initial.y);render();
 });
 pad.addEventListener('pointermove',e=>{
  const j=padTouch;if(!j||e.pointerId!==j.id)return;
  const dx=e.clientX-j.x,dy=e.clientY-j.y,far=Math.hypot(dx,dy)>=9,dir=far?axisFor(dx,dy):j.initial;
  touchSteer(dir,far?dx:dir.x*16,far?dy:dir.y*14);stepDir(dir.x,dir.y);render();
 });
 const endPadTouch=(e:PointerEvent)=>{if(padTouch?.id===e.pointerId)stopStick();};
 pad.addEventListener('pointerup',endPadTouch);pad.addEventListener('pointercancel',endPadTouch);pad.addEventListener('lostpointercapture',endPadTouch);
 // Mobile browsers do not synthesize click from a non-primary finger.
 // While moving, turn a completed second-finger tap into the existing action.
 const secondActions=new Map<number,HTMLButtonElement>();
 const secondClick=new WeakMap<HTMLButtonElement,{id:number;until:number}>();
 el('flActions').querySelectorAll<HTMLButtonElement>('button').forEach(b=>{
  b.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||e.isPrimary||!active||panel||b.disabled||!(padTouch||fieldJoy?.eligible&&fieldJoy.far))return;
   e.preventDefault();secondActions.set(e.pointerId,b);b.setPointerCapture(e.pointerId);
  });
  b.addEventListener('pointerup',e=>{
   if(secondActions.get(e.pointerId)!==b)return;
   secondActions.delete(e.pointerId);e.preventDefault();const r=b.getBoundingClientRect();
   if(!active||panel||b.disabled||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
   secondClick.set(b,{id:e.pointerId,until:performance.now()+500});b.click();
  });
  const cancel=(e:PointerEvent)=>secondActions.delete(e.pointerId);
  b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);
  b.addEventListener('click',e=>{
   const recent=secondClick.get(b);
   if(e.isTrusted&&recent&&performance.now()<=recent.until&&e instanceof PointerEvent&&e.pointerId===recent.id){e.stopImmediatePropagation();e.preventDefault();secondClick.delete(b);}
  },true);
 });
 function clearMovement(){keys.clear();stopDpad();stopStick();hideFloating();fieldTouches.clear();fieldPinch=null;secondActions.clear();}
 function nearestAttackable(s:FlState){const range=holding?flEquippedRange(s):8;return flAvailableMobs(s).filter(m=>holding?flCombatReach(s,s.hero,m.p,range):flDistance(s.hero,m.p)<=range).sort((a,b)=>flDistance(s.hero,a.p)-flDistance(s.hero,b.p))[0];}
 function attack(){if(!state||panel)return;const m=nearestAttackable(state);if(!m){toast(F('Рядом нет врага.','No enemy nearby.'));return;}if(holding){holdTarget=m.id;render();}else setIntent({kind:'mob',id:m.id});}
 function hold(){holding=!holding;holdTarget=null;intent=null;clearMovement();render();}
 function dodge(){if(!state||panel)return;const axis=manualAxis(),d=axis.x||axis.y?axis:lastDir;if(flDash(state,d.x,d.y)){intent=null;holding=false;paused=false;lastDir=d;manualNext=state.tick+flMoveInterval(state);save();render();}else toast(F('Рывок недоступен.','Dash unavailable.'));}
 click('flAttack',attack);click('flHold',hold);click('flDodge',dodge);
 document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(panel)openPanel('');else close();return;}if(e.target===mini&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)openPanel('map');return;}
 if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement&&root.contains(e.target))return;
 if(panel||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;const key=e.key.length===1?e.key.toLowerCase():e.key;if(dirKeys[key]){e.preventDefault();e.stopImmediatePropagation();keys.add(key);const d=manualAxis();stepDir(d.x,d.y);render();}else if([' ','q','e','f','r'].includes(key)){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(key===' ')dodge();if(key==='q')attack();if(key==='e')el<HTMLButtonElement>('flInteract').click();if(key==='f')hold();if(key==='r')el<HTMLButtonElement>('flAbility').click();}},true);
 document.addEventListener('keyup',e=>{keys.delete(e.key.length===1?e.key.toLowerCase():e.key);},true);window.addEventListener('blur',clearMovement);
 function stopGreen(){if(!active)return;caravanView?.dispose();caravanView=null;caravanEntrySnapshot=null;active=false;clearMovement();mobMotion.clear();if(loop!==undefined)cancelAnimationFrame(loop);root.hidden=true;}
 function showMenu(){setAudioRegionQuiet(false);home.inert=false;home.hidden=false;releaseLock?.();releaseLock=null;button.focus();}
 function close(){if(!active)return;if(!save()){paused=true;clearMovement();toast(F('Сохранение не записано. Прогресс остаётся открыт.','Save not written. Progress remains open.'));render();return;}stopGreen();showMenu();}
 click('flBack',close);
 function startGreen(loaded:FlState){waterClock.reset();state=loaded;shownLandmarks=state.landmarks.length;trackWatch=false;trackContract=false;heroMotion.reset(state.hero);mobMotion.clear();motionDeaths=state.deaths;motionDodge=state.dodgeCd;motionReturn=state.returnCd;clearMovement();holding=false;holdTarget=null;cameraZoom=1;lastDir={x:1,y:0};combatFx.clear();paintCombatFx(performance.now());manualNext=0;intent=null;panel='';paused=false;active=true;frameClock.reset(performance.now());home.inert=true;root.hidden=false;refreshStaticLabels();openPanel('');canvas.focus();render();loop=requestAnimationFrame(frame);}

 function launch(){setAudioRegionQuiet(true);worldSession=null;pet=null;legacyLease=null;lastSaved=null;saveBlocked=saveConflict=storageError=false;const opened=flOpenRebirthStorage(localStorage,...worldAdapters);
  if(opened.ok&&(opened.session.source==='v2-primary'||opened.session.source==='v2-backup')){worldSession=opened.session;const w=flRebirthActive(worldSession.world);pet=w.hero.pet;home.inert=true;if(w.activeRegion==='chaos'&&w.regions.chaos){chaos.start(structuredClone(w.regions.chaos),structuredClone(w.hero));return;}if(w.activeRegion==='fire'&&w.regions.fire){fire.start(structuredClone(w.regions.fire),structuredClone(w.hero));return;}if(w.activeRegion==='winter'&&w.regions.winter){frost.start(structuredClone(w.regions.winter),structuredClone(w.hero));return;}if(w.activeRegion==='marsh'&&w.regions.marsh){marsh.start(structuredClone(w.regions.marsh),structuredClone(w.hero));return;}if(w.activeRegion==='crystal'&&w.regions.crystal){cm.start(structuredClone(w.regions.crystal),structuredClone(w.hero));return;}if(w.activeRegion==='deadforest'&&w.regions.deadforest){df.start(JSON.parse(JSON.stringify(w.regions.deadforest)),JSON.parse(JSON.stringify(w.hero)));return;}const restored=flRestoreChaosWorldGreen(w,adapter,cmAdapter,marshAdapter,winterAdapter,fireAdapter,chaosAdapter);if(restored){startGreen(restored);return;}}
  const legacy=flLegacyStart(opened);if(legacy){legacyLease=legacy.lease;lastSaved=legacyLease.primaryRaw;startGreen(legacy.state);if(legacy.recovered)toast(F('Восстановлена резервная копия сохранения.','Recovered backup save.'));return;}
  showMenu();button.title=!opened.ok&&opened.reason==='unavailable'?F('Хранилище недоступно.','Storage unavailable.'):F('Сохранение повреждено.','Save is invalid.');const info=button.querySelector('small');if(info)info.textContent=button.title;
 }
 function writerStatus(ru:string,en:string){button.title=F(ru,en);const info=button.querySelector('small');if(info)info.textContent=button.title;}
 function clearPendingWriter(){launching=false;cancelPendingLock=null;button.removeAttribute('aria-busy');}
 button.onclick=()=>{if(active||df.active()||cm.active()||marsh.active()||frost.active()||fire.active()||chaos.active()||launching)return;launching=true;
  if(navigator.locks?.request){
   button.setAttribute('aria-busy','true');
   cancelPendingLock=acquireForgottenWriterLock((name,options,cb)=>navigator.locks.request(name,options,cb),{
    acquired:release=>{clearPendingWriter();if(home.hidden||home.inert){release();return;}releaseLock=release;button.title='';try{launch();}catch{showMenu();}},
    waiting:()=>{if(home.hidden||home.inert){cancelPendingLock?.();clearPendingWriter();return;}writerStatus('Ожидаем освобождения сохранения…','Waiting for save access…');},
    busy:()=>{clearPendingWriter();writerStatus('Сохранение уже занято. Закрой другую вкладку или нажми повторно.','Save is busy. Close the other tab or tap to retry.');},
    failed:()=>{clearPendingWriter();writerStatus('Не удалось открыть сохранение. Нажми повторно.','Could not open save. Tap to retry.');}
   });
  }else{clearPendingWriter();try{launch();}catch{showMenu();}}
 };
 window.addEventListener('pagehide',()=>{if(launching){cancelPendingLock?.();clearPendingWriter();}if(active)save();});document.addEventListener('visibilitychange',()=>{if(active&&document.hidden){clearMovement();save();paused=true;frameClock.reset(performance.now(),true);waterClock.sample(performance.now(),true);}});
 (globalThis as unknown as {__fl:()=>FlState|null}).__fl=()=>active&&state?JSON.parse(serializeForgottenLands(state)):null;
 (globalThis as unknown as {__df:()=>unknown}).__df=()=>df.snapshot();
 (globalThis as unknown as {__cm:()=>unknown}).__cm=()=>cm.snapshot();
 (globalThis as unknown as {__marsh:()=>unknown}).__marsh=()=>marsh.snapshot();
 (globalThis as unknown as {__frost:()=>unknown}).__frost=()=>frost.snapshot();
 (globalThis as unknown as {__fire:()=>unknown}).__fire=()=>fire.snapshot();
 (globalThis as unknown as {__chaos:()=>unknown}).__chaos=()=>chaos.snapshot();
}
