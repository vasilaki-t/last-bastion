import {FIRE_LANDS_MAP,type FireLandsObjectId,type FireLandsGate} from './forgottenFireLandsMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type FireBridgeSurveyStage=0|1|2|3|4;
type State={completed:boolean;bridgeSurvey:FireBridgeSurveyStage;bridgeProgress:number;hero:FlPoint;landmarks:readonly string[]};
type Hero={gold:number;xp:number;crystals:number};
export const FIRE_BRIDGE_REWARD={gold:60,xp:40,crystals:3} as const;
// Actual central fissure: north/south banks and three continuous bridge cells.
export const FIRE_BRIDGE_PATH=[{x:32,y:19},{x:32,y:18},{x:32,y:17},{x:32,y:16},{x:32,y:15}] as const;
const keeper=FIRE_LANDS_MAP.objects.find(o=>o.id==='fire:keeper')!.p;
const eq=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
export const FIRE_BRIDGE_STEPS=[
 {id:'fire:keeper',ru:'Узнать о состоянии лавового моста',en:'Ask about the lava bridge',doneRu:'Хранитель просит проверить центральную переправу после боя.',doneEn:'The Forge keeper asks you to inspect the central crossing after the battle.'},
 {id:'fire:coreBridge',ru:'Осмотреть южный берег раскола',en:'Inspect the southern bank',doneRu:'Берег закреплён. Пройди прямо на север по всем плитам.',doneEn:'South bank secured. Walk straight north across every slab.'},
 {id:'fire:coreBridge',ru:'Перейти все плиты над лавой',en:'Cross every slab over the lava',doneRu:'Все плиты выдержали. Доложи Хранителю.',doneEn:'Every slab held. Report to the Forge keeper.'},
 {id:'fire:keeper',ru:'Передать результаты осмотра',en:'Report the crossing inspection',doneRu:'Переправа снова безопасна. Награда получена.',doneEn:'The crossing is safe again. Reward received.'},
] as const satisfies readonly {id:FireLandsObjectId;ru:string;en:string;doneRu:string;doneEn:string}[];
export function flFireBridgeValid(s:State){const n=s.bridgeSurvey,p=s.bridgeProgress;return Number.isInteger(n)&&n>=0&&n<=4&&(s.completed||n===0)&&Number.isInteger(p)&&p>=0&&p<=3&&(p===0||n===2&&eq(s.hero,FIRE_BRIDGE_PATH[p]))&&(n<3||s.landmarks.includes('fire:landmark:coreBridge'));}
export function flFireBridgeGoal(s:State){return s.completed&&flFireBridgeValid(s)&&s.bridgeSurvey<4?FIRE_BRIDGE_STEPS[s.bridgeSurvey as 0|1|2|3]:null;}
export function flFireBridgeTarget(s:State):FlPoint|null{if(!flFireBridgeGoal(s))return null;if(s.bridgeSurvey===0||s.bridgeSurvey===3)return keeper;if(s.bridgeSurvey===1)return FIRE_BRIDGE_PATH[0];return eq(s.hero,FIRE_BRIDGE_PATH[s.bridgeProgress])?FIRE_BRIDGE_PATH[s.bridgeProgress+1]:FIRE_BRIDGE_PATH[0];}
export function flFireBridgeInteract(s:State,h:Hero,gates:ReadonlySet<FireLandsGate>){const target=flFireBridgeTarget(s);if(!target||s.bridgeSurvey===2||flGridDistance(s.hero,target)>(s.bridgeSurvey===1?0:1)||!FIRE_LANDS_MAP.walkable(s.hero,gates)||!FIRE_LANDS_MAP.walkable(target,gates))return false;
 s.bridgeSurvey=(s.bridgeSurvey+1) as FireBridgeSurveyStage;
 if(s.bridgeSurvey===4){h.gold+=FIRE_BRIDGE_REWARD.gold;h.xp+=FIRE_BRIDGE_REWARD.xp;h.crystals+=FIRE_BRIDGE_REWARD.crystals;}return true;
}
/** Called only after an accepted one-tile move; a missed edge resets partial inspection, never completed stages. */
export function flFireBridgeMoved(s:State,from:FlPoint){if(s.bridgeSurvey!==2)return;const p=s.bridgeProgress;
 if(eq(from,FIRE_BRIDGE_PATH[p])&&eq(s.hero,FIRE_BRIDGE_PATH[p+1])){if(p===3){s.bridgeSurvey=3;s.bridgeProgress=0;}else s.bridgeProgress++;}else s.bridgeProgress=0;
}
export function flFireBridgeDisplaced(s:State){if(s.bridgeSurvey===2)s.bridgeProgress=0;}
