/** Optional solo or shared expedition challenges. They add objectives, not combat power. */
export const CONTRACT_IDS=['warden','undying','scout','champion'] as const;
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
export const WARDEN_HEALTH=.65;
export type ContractFacts={cleared:number;won:boolean;lost:boolean;deaths:number;camps:number;bastionHealth:number};
export type ContractProgress=ContractFacts&{id:ContractId;tier:ContractTier;completed:boolean;failed:boolean;met:boolean};
export function evaluateContract(id:ContractId,tier:ContractTier,f:ContractFacts):ContractProgress {
 const keep=id==='warden'||id==='champion',alive=id==='undying'||id==='champion',camp=id==='scout'||id==='champion';
 const met=(!keep||f.bastionHealth>=WARDEN_HEALTH)&&(!alive||f.deaths===0)&&(!camp||f.camps>=1);
 return {...f,id,tier,met,completed:f.won&&!f.lost&&f.cleared>=10&&met,failed:f.lost||(alive&&f.deaths>0)||(f.won&&(!met||f.cleared<10))};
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
