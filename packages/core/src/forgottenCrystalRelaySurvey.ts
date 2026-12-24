import {CRYSTAL_MINES_MAP,type CrystalMinesObjectId,type CrystalMinesGate} from './forgottenCrystalMinesMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
/** Optional post-story signal repair; independent of mission claims, contracts and chronicle. */
export type CmRelaySurveyStage=0|1|2|3|4;
type SurveyState={completed:boolean;relaySurvey:CmRelaySurveyStage;hero:FlPoint};
type SurveyHero={gold:number;xp:number;crystals:number};
export const CM_RELAY_REWARD={gold:50,xp:35,crystals:3} as const;
export const CM_RELAY_STEPS=[
 {id:'crystal:keeper',ru:'Выслушать мастера у дозора',en:'Hear the mine master at the watch',doneRu:'Мастер просит восстановить связь с северным тоннелем.',doneEn:'The mine master asks you to restore the northern tunnel signal.'},
 {id:'crystal:relay',ru:'Настроить ретранслятор',en:'Calibrate the relay',doneRu:'Ретранслятор настроен. Проверь приём сигнала в северном тоннеле.',doneEn:'The relay is calibrated. Test reception in the north tunnel.'},
 {id:'crystal:tunnelN',ru:'Проверить сигнал в северном тоннеле',en:'Test signal in the north tunnel',doneRu:'Связь восстановлена. Доложи мастеру.',doneEn:'Signal restored. Report to the mine master.'},
 {id:'crystal:keeper',ru:'Доложить мастеру',en:'Report to the mine master',doneRu:'Связь шахт восстановлена. Награда получена.',doneEn:'Mine communications restored. Reward received.'},
] as const satisfies readonly {id:CrystalMinesObjectId;ru:string;en:string;doneRu:string;doneEn:string}[];
export function flCmRelaySurveyValid(value:unknown,completed:boolean):value is CmRelaySurveyStage{return Number.isInteger(value)&&Number(value)>=0&&Number(value)<=4&&(completed||value===0);}
export function flCmRelayGoal(s:SurveyState){return s.completed&&flCmRelaySurveyValid(s.relaySurvey,true)&&s.relaySurvey<4?CM_RELAY_STEPS[s.relaySurvey as 0|1|2|3]:null;}
export function flCmRelaySurveyInteract(s:SurveyState,h:SurveyHero,key:CrystalMinesObjectId,gates:ReadonlySet<CrystalMinesGate>){
 const goal=flCmRelayGoal(s),ref=[...CRYSTAL_MINES_MAP.objects,...CRYSTAL_MINES_MAP.sites].find(r=>r.id===key);
 if(!goal||goal.id!==key||!ref||!CRYSTAL_MINES_MAP.walkable(s.hero,gates)||!CRYSTAL_MINES_MAP.walkable(ref.p,gates)||flGridDistance(s.hero,ref.p)>1)return false;
 s.relaySurvey=(s.relaySurvey+1) as CmRelaySurveyStage;
 if(s.relaySurvey===4){h.gold+=CM_RELAY_REWARD.gold;h.xp+=CM_RELAY_REWARD.xp;h.crystals+=CM_RELAY_REWARD.crystals;}
 return true;
}
