import {RECON_REQUIRED} from './recon';
/** Optional solo or shared expedition challenges. They add objectives, not combat power. */
export const CONTRACT_IDS=['warden','undying','scout','champion','watch','raid','fortifier','arsenal','recon','interceptor','siegeEconomy','repairBudget','garrison','stronghold'] as const;
export type ContractId=typeof CONTRACT_IDS[number];
export type ContractTier=1|2|3|4;
export type ContractMedals=Partial<Record<ContractId,ContractTier>>;
export const BASE_CONTRACTS=CONTRACT_IDS.slice(0,3);
export function readContractId(raw:unknown):ContractId|undefined {
 return typeof raw==='string'&&(CONTRACT_IDS as readonly string[]).includes(raw)?raw as ContractId:undefined;
}
export function contractTier(difficulty:string):ContractTier|undefined {
 return difficulty==='easy'?1:difficulty==='normal'?2:difficulty==='hard'?3:difficulty==='hell'?4:undefined;
}
export const WARDEN_HEALTH=.65, SIEGE_ECONOMY_HEALTH=.50, REPAIR_BUDGET=2, GARRISON_GUARDS=2, GARRISON_WAVES=2, STRONGHOLD_TYPES=3, STRONGHOLD_LEVELS=4;
export const INTERCEPTOR_REQUIRED=2,INTERCEPTOR_SHARE=.25;
export const PARTY_WAVES=5,PARTY_WAVE_CREDIT=250,PARTY_BOSSES=2,PARTY_BOSS_SHARE=.03;
export const partyContract=(id:ContractId|undefined)=>id==='watch'||id==='raid';
export type PartyFacts={players:number;waves:number[];waveCredit?:number[];jointBosses:number;boss?:{id:number;gen:number;shares:number[]}};
export function validPartyFacts(p:PartyFacts|undefined):p is PartyFacts{
 return !!p&&Number.isInteger(p.players)&&p.players>=2&&p.players<=4&&Array.isArray(p.waves)&&p.waves.length===p.players&&p.waves.every(v=>Number.isInteger(v)&&v>=0&&v<=10)&&Number.isInteger(p.jointBosses)&&p.jointBosses>=0;
}
export const FORTIFIER_KINDS=2,FORTIFIER_LEVEL=1,ARSENAL_ITEMS=9,ARSENAL_REFORGED=2;
export type BuildFacts={towerKinds:number;towerLevel:number;player:number;equipment:{items:number;reforged:number}[]};
function validBuildFacts(b:BuildFacts|undefined):b is BuildFacts{
 return !!b&&Number.isInteger(b.towerKinds)&&b.towerKinds>=0&&b.towerKinds<=4&&Number.isInteger(b.towerLevel)&&b.towerLevel>=0&&b.towerLevel<=5&&Array.isArray(b.equipment)&&b.equipment.length>=1&&b.equipment.length<=4&&Number.isInteger(b.player)&&b.player>=0&&b.player<b.equipment.length&&b.equipment.every(e=>Number.isInteger(e.items)&&e.items>=0&&e.items<=9&&Number.isInteger(e.reforged)&&e.reforged>=0&&e.reforged<=e.items);
}
export type ContractFacts={cleared:number;won:boolean;lost:boolean;deaths:number;camps:number;bastionHealth:number;party?:PartyFacts;build?:BuildFacts;recon?:{captured:number;total:number;closed:boolean};interceptor?:{waves:number[]};siegeEconomy?:{farmClosed:boolean;eligible:boolean};repairs?:number;garrison?:{guards:number;waves:number[];remaining?:number};stronghold?:{hp:number;armor:number;dps:number}};
export type ContractProgress=ContractFacts&{id:ContractId;tier:ContractTier;completed:boolean;failed:boolean;met:boolean};
export function evaluateContract(id:ContractId,tier:ContractTier,f:ContractFacts):ContractProgress {
 const keep=id==='warden'||id==='champion',alive=id==='undying'||id==='champion',camp=id==='scout'||id==='champion';
 const partyMet=!partyContract(id)||(validPartyFacts(f.party)&&(id==='watch'?f.bastionHealth>=WARDEN_HEALTH&&f.party.waves.every(n=>n>=PARTY_WAVES):f.party.jointBosses>=PARTY_BOSSES));
 const buildMet=id!=='fortifier'&&id!=='arsenal'||validBuildFacts(f.build)&&(id==='fortifier'?f.build.towerKinds>=FORTIFIER_KINDS&&f.build.towerLevel>=FORTIFIER_LEVEL:f.build.equipment[f.build.player].items>=ARSENAL_ITEMS&&f.build.equipment[f.build.player].reforged>=ARSENAL_REFORGED);
 const reconMet=id!=='recon'||!!f.recon&&Number.isInteger(f.recon.captured)&&Number.isInteger(f.recon.total)&&f.recon.total>=RECON_REQUIRED&&f.recon.captured>=RECON_REQUIRED&&f.recon.captured<=f.recon.total;
 const interceptMet=id!=='interceptor'||Array.isArray(f.interceptor?.waves)&&f.interceptor.waves.every(w=>Number.isInteger(w)&&w>=1&&w<=10)&&new Set(f.interceptor.waves).size>=INTERCEPTOR_REQUIRED;
 const economyMet=id!=='siegeEconomy'||f.siegeEconomy?.farmClosed===true&&f.siegeEconomy?.eligible===true&&f.bastionHealth>=SIEGE_ECONOMY_HEALTH;
 const repairMet=id!=='repairBudget'||Number.isInteger(f.repairs)&&f.repairs!>=0&&f.repairs!<=REPAIR_BUDGET;
 const garrisonMet=id!=='garrison'||Array.isArray(f.garrison?.waves)&&f.garrison.waves.every(w=>Number.isInteger(w)&&w>=1&&w<=10)&&new Set(f.garrison.waves).size>=GARRISON_WAVES;
 const garrisonImpossible=id==='garrison'&&!garrisonMet&&Number.isInteger(f.garrison?.remaining)&&f.garrison!.remaining!>=0&&new Set(f.garrison?.waves??[]).size+f.garrison!.remaining!<GARRISON_WAVES;
 const levels=f.stronghold?[f.stronghold.hp,f.stronghold.armor,f.stronghold.dps]:[];
 const strongholdMet=id!=='stronghold'||levels.length===STRONGHOLD_TYPES&&levels.every(v=>Number.isInteger(v)&&v>=1&&v<=5)&&levels.reduce((sum,v)=>sum+v,0)>=STRONGHOLD_LEVELS;
 const met=strongholdMet&&garrisonMet&&repairMet&&economyMet&&partyMet&&buildMet&&reconMet&&interceptMet&&(!keep||f.bastionHealth>=WARDEN_HEALTH)&&(!alive||f.deaths===0)&&(!camp||f.camps>=1);
 return {...f,id,tier,met,completed:f.won&&!f.lost&&f.cleared>=10&&met,failed:f.lost||garrisonImpossible||(id==='repairBudget'&&!repairMet)||(id==='recon'&&f.recon?.closed===true&&!reconMet)||(alive&&f.deaths>0)||(f.won&&(!met||f.cleared<10))};
}
export function contractUnlocked(id:ContractId,medals:ContractMedals):boolean {
 return id!=='champion'||BASE_CONTRACTS.every(c=>(medals[c]??0)>=1);
}
export function contractSeals(medals:ContractMedals):number {
 return CONTRACT_IDS.reduce((n,id)=>n+(medals[id]??0),0);
}
export function readContractMedals(raw:unknown):ContractMedals {
 const medals:ContractMedals={};
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return medals;
 for(const id of CONTRACT_IDS){
  const v=(raw as Record<string,unknown>)[id];
  if(v===1||v===2||v===3||v===4)medals[id]=v;
 }
 if(!contractUnlocked('champion',medals))delete medals.champion;
 return medals;
}
