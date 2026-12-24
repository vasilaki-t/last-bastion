export type ClassicLobbyPlan={difficulty:'easy'|'normal'|'hard'|'hell';waves:20|30|50|75|100;endless:boolean;adaptive:boolean};
/** The lobby preview is untrusted. A classic match uses the host's validated
 * published settings; old clients still use the original start packet. */
export function readClassicLobbyPlan(raw:unknown):ClassicLobbyPlan|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const v=raw as Record<string,unknown>,difficulty=['easy','normal','hard','hell'].find(d=>d===v.difficulty),waves=[20,30,50,75,100].find(n=>n===v.waves);
 if(!difficulty||!waves||typeof v.endless!=='boolean'||typeof v.adaptive!=='boolean')return;
 return {difficulty:difficulty as ClassicLobbyPlan['difficulty'],waves:waves as ClassicLobbyPlan['waves'],endless:v.endless,adaptive:v.adaptive};
}

export const CLASSIC_COOP_LEGACY_RULE=36,CLASSIC_COOP_AURA_RULE=37;
export function classicAuraEligible(plan:ClassicLobbyPlan|undefined):boolean{return !!plan&&plan.waves===50&&!plan.endless&&!plan.adaptive;}
export function classicCoopRule(aura:boolean,expedition:boolean){return aura&&!expedition?CLASSIC_COOP_AURA_RULE:CLASSIC_COOP_LEGACY_RULE;}
export function classicStartRuleValid(st:{rules?:number;waves?:number;endless?:boolean;adaptive?:boolean;campaignDifficultyRevision?:boolean;expedition?:unknown;players?:unknown[]}):boolean{
 return st.rules===CLASSIC_COOP_LEGACY_RULE||st.rules===CLASSIC_COOP_AURA_RULE&&st.waves===50&&st.endless===false&&st.adaptive===false&&!st.expedition&&st.campaignDifficultyRevision===true&&Array.isArray(st.players)&&[2,3,4].includes(st.players.length);
}
