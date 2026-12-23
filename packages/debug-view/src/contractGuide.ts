import {type ContractProgress,type Game,WARDEN_HEALTH,SIEGE_ECONOMY_HEALTH,REPAIR_BUDGET,GARRISON_GUARDS,FORTIFIER_KINDS,ARSENAL_ITEMS} from '@lb/core';
export type ContractNext='failed'|'completed'|'win'|'maintain'|'repair'|'survey'|'camp'|'build'|'upgrade'|'gear'|'reforge'|'party'|'intercept'|'stopRepair'|'guard'|'waitGuard'|'protectGuard'|'stronghold';
/** An explanation of the next unmet real condition; never awards progress or buys anything. */
/** HP is read from the live paid guard entities, not estimated by wave or price. */
export function guardReadiness(g:Game){
 const guards=[...g.guards.entries()].filter(([id])=>g.w.alive[id]&&g.w.maxHp[id]>0)
  .map(([id,slot])=>({slot,percent:Math.max(0,Math.min(100,Math.floor(g.w.hp[id]/g.w.maxHp[id]*100)))})).sort((a,b)=>a.slot-b.slot);
 const second=guards.map(v=>v.percent).sort((a,b)=>b-a)[GARRISON_GUARDS-1];
 return {guards,second,atRisk:second!==undefined&&second<=35};
}
export function contractNext(p:ContractProgress,autoRepair=false,guardRisk=false):ContractNext{
 if(p.completed)return 'completed';
 if(p.failed)return 'failed';
 if(p.id==='repairBudget'&&autoRepair&&(p.repairs??0)>=REPAIR_BUDGET-1)return 'stopRepair';
 if(p.id==='siegeEconomy'&&p.bastionHealth<SIEGE_ECONOMY_HEALTH)return 'repair';
 if(p.met)return ['warden','undying','champion','watch','siegeEconomy','repairBudget'].includes(p.id)?'maintain':'win';
 if((p.id==='warden'||p.id==='champion'||p.id==='watch')&&p.bastionHealth<WARDEN_HEALTH)return 'repair';
 if(p.id==='stronghold')return 'stronghold';
 if(p.id==='garrison')return (p.garrison?.guards??0)<GARRISON_GUARDS?'guard':guardRisk?'protectGuard':'waitGuard';
 if(p.id==='recon')return 'survey';
 if(p.id==='interceptor')return 'intercept';
 if(p.id==='scout'||p.id==='champion'&&p.camps<1)return 'camp';
 if(p.id==='fortifier')return (p.build?.towerKinds??0)<FORTIFIER_KINDS?'build':'upgrade';
 if(p.id==='arsenal')return (p.build?.equipment[p.build.player]?.items??0)<ARSENAL_ITEMS?'gear':'reforge';
 if(p.id==='watch'||p.id==='raid')return 'party';
 return 'maintain';
}
/** A higher rank is offered only after an actual persisted completion. Defeat retries the same tier. */
export function contractFollowup(p:ContractProgress,highest:number,saved:boolean):{tier:1|2|3|4;retry:boolean}|'all'|null{
 if(!saved)return null;
 if(!p.completed)return {tier:p.tier,retry:true};
 if(highest<p.tier)return null;
 if(highest>=4)return 'all';
 return {tier:(highest+1) as 1|2|3|4,retry:false};
}
