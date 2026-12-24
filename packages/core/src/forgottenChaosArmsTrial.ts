import {CHAOS_LANDS_MAP,type ChaosLandsGate} from './forgottenChaosLandsMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint,FlWeaponId} from './forgottenLands';
export type ChaosArmsStage=0|1|2;
type State={completed:boolean;armsTrial:ChaosArmsStage;armsProof:FlWeaponId[];hero:FlPoint};
type Hero={gold:number;xp:number;crystals:number;weaponCrit?:Record<FlWeaponId,number>};
export const CHAOS_ARMS_IDS=['sword','axe','hammer','staff','hook'] as const satisfies readonly FlWeaponId[];
export const CHAOS_ARMS_REWARD={gold:70,xp:45,crystals:4} as const;
const keeper=CHAOS_LANDS_MAP.objects.find(o=>o.id==='chaos:keeper')!.p;
export function flChaosArmsValid(s:State){const n=s.armsTrial,p=s.armsProof;return Number.isInteger(n)&&n>=0&&n<=2&&(n===0||s.completed)&&Array.isArray(p)&&p.length<=5&&new Set(p).size===p.length&&p.every(k=>CHAOS_ARMS_IDS.includes(k))&&(n!==0||p.length===0)&&(n!==2||p.length===5);}
export function flChaosArmsMissing(s:State){return CHAOS_ARMS_IDS.filter(id=>!s.armsProof.includes(id));}
export function flChaosArmsInteract(s:State,h:Hero,gates:ReadonlySet<ChaosLandsGate>){if(!s.completed||!flChaosArmsValid(s)||s.armsTrial===2||flGridDistance(s.hero,keeper)>1||!CHAOS_LANDS_MAP.walkable(s.hero,gates))return false;if(s.armsTrial===0){s.armsTrial=1;return true;}if(s.armsProof.length!==5)return false;s.armsTrial=2;h.gold+=CHAOS_ARMS_REWARD.gold;h.xp+=CHAOS_ARMS_REWARD.xp;h.crystals+=CHAOS_ARMS_REWARD.crystals;return true;}
/** Crit phases advance exactly once per real weapon strike, even a fifth strike wrapping to zero. */
export function flChaosArmsRecord(s:State,before:Partial<Record<FlWeaponId,number>>,h:Hero){if(s.armsTrial!==1||!h.weaponCrit)return;for(const id of CHAOS_ARMS_IDS)if(!s.armsProof.includes(id)&&h.weaponCrit[id]!== (before[id]??0))s.armsProof.push(id);}
