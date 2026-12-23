import type { StatKey } from '@lb/content';
import {readContractId,partyContract,type ContractId} from './expeditionContracts';
import {readExpeditionRoute,type ExpeditionRouteId} from './expeditionRoutes';

export const EXPEDITION_WAVES = 10;
export const EXPEDITION_CAP = 12, EXPEDITION_STAT_CAP = 6;
export const STAT_KEYS = ['str','agi','int'] as const;
export type ExpeditionBonus = Record<StatKey,number>;
export type ExpeditionRun = { id:string; bonus:ExpeditionBonus[]; contract?:ContractId; route?:ExpeditionRouteId; tactics?:1; balance?:2; curve?:1; support?:1; roles?:1; gear?:1; aim?:1; party?:1; bond?:1; groupCurve?:1; soloBalance?:1|2; scrollBelt?:1; hellCurve?:1; friendChallenge?:1|2; frontierOrders?:1; fieldWorks?:1; regionalBalance?:1; hellBalance?:1; bossHunt?:1; heroBalance?:1|2|3|4|5; manaBelt?:1|2; alchemistCurve?:1; crystalWardens?:1 };
export const emptyBonus = ():ExpeditionBonus => ({str:0,agi:0,int:0});

export function readBonus(raw:unknown,budget=EXPEDITION_CAP):ExpeditionBonus {
  const out=emptyBonus();
  if(!raw||typeof raw!=='object')return out;
  const values=raw as Record<string,unknown>;
  let total=0;
  for(const k of STAT_KEYS) {
    const x=values[k];
    if(typeof x!=='number'||!Number.isInteger(x)||x<0||x>EXPEDITION_STAT_CAP)return emptyBonus();
    total+=x;out[k]=x;
  }
  return total<=budget?out:emptyBonus();
}
export function readExpedition(raw:unknown,players:number):ExpeditionRun | undefined {
  if(!raw||typeof raw!=='object')return;
  const {id,bonus,contract,route,tactics,balance,curve,support,roles,gear,aim,party,bond,groupCurve,soloBalance,scrollBelt,hellCurve,friendChallenge,frontierOrders,fieldWorks,regionalBalance,hellBalance,bossHunt,heroBalance,manaBelt,alchemistCurve,crystalWardens}=raw as Partial<ExpeditionRun>;
  if(typeof id!=='string'||!/^[a-z0-9]{8,36}$/.test(id)||!Array.isArray(bonus)||bonus.length!==players)return;
  if(!Number.isInteger(players)||players<1||players>4)return;
  const selected=readContractId(contract);
  const selectedRoute=readExpeditionRoute(route);
  const challenge=(friendChallenge===1||friendChallenge===2&&heroBalance===1&&(regionalBalance===1)!==(hellBalance===1)&&bossHunt!==1&&frontierOrders!==1&&hellCurve!==1)&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1&&!!selectedRoute&&(friendChallenge===1?/^ch1[a-z0-9]{5,33}$/:/^ch2[a-z0-9]{5,33}$/).test(id);
  const modernChallenge=challenge&&friendChallenge===2;
  const orders=frontierOrders===1&&!challenge&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1;
  return {id,bonus:challenge?[emptyBonus()]:Array.from(bonus,p=>readBonus(p)),...(selected&&!challenge&&(!partyContract(selected)||players>1)?{contract:selected}:{}),...(selectedRoute?{route:selectedRoute}:{}),...(tactics===1?{tactics:1 as const}:{}),...(balance===2?{balance:2 as const}:{}),...(balance===2&&tactics===1&&curve===1?{curve:1 as const}:{}),...(balance===2&&tactics===1&&curve===1&&support===1?{support:1 as const}:{}),...(balance===2&&tactics===1&&curve===1&&support===1&&roles===1?{roles:1 as const}:{}),...(balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1?{gear:1 as const}:{}),...(balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{aim:1 as const}:{}),...(balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1&&party===1&&players>1?{party:1 as const}:{}),...(balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1&&party===1&&bond===1&&players>1?{bond:1 as const}:{}),...(balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1&&party===1&&bond===1&&groupCurve===1&&players>1?{groupCurve:1 as const}:{}),...(players===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1&&(soloBalance===1||soloBalance===2&&scrollBelt===1)?{soloBalance}:{}),...(scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1&&(players===1&&(soloBalance===1||soloBalance===2)||players>1&&party===1&&bond===1&&groupCurve===1)?{scrollBelt:1 as const}:{}),...(hellCurve===1&&!challenge&&!orders&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1&&(selectedRoute===undefined||selectedRoute==='meadow'||selectedRoute==='swamp')?{hellCurve:1 as const}:{}),...(challenge?{friendChallenge}:{}),...(orders?{frontierOrders:1 as const}:{}) ,...(orders&&fieldWorks===1?{fieldWorks:1 as const}:{}),...(regionalBalance===1&&hellBalance!==1&&(!challenge||modernChallenge)&&!orders&&hellCurve!==1&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{regionalBalance:1 as const}:{}),...(hellBalance===1&&regionalBalance!==1&&(!challenge||modernChallenge)&&!orders&&hellCurve!==1&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{hellBalance:1 as const}:{}),...(alchemistCurve===1&&(heroBalance===4||heroBalance===5)&&manaBelt===2&&regionalBalance===1&&hellBalance!==1&&bossHunt!==1&&friendChallenge===undefined&&!orders&&hellCurve!==1&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{alchemistCurve:1 as const}:{}),...(crystalWardens===1&&selectedRoute==='crystal'&&bossHunt!==1&&!orders&&!challenge&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{crystalWardens:1 as const}:{}),...(bossHunt===1&&(regionalBalance===1)!==(hellBalance===1)&&!challenge&&!orders&&hellCurve!==1&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{bossHunt:1 as const}:{}),...((manaBelt===1||manaBelt===2)&&(heroBalance===1||(heroBalance===2||heroBalance===3||heroBalance===4||heroBalance===5)&&manaBelt===2&&friendChallenge===undefined)&&bossHunt!==1&&(regionalBalance===1)!==(hellBalance===1)&&!challenge&&!orders&&hellCurve!==1&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{manaBelt}:{}),...((heroBalance===1||(heroBalance===2||heroBalance===3||heroBalance===4||heroBalance===5)&&manaBelt===2&&friendChallenge===undefined&&!challenge)&&bossHunt!==1&&(regionalBalance===1)!==(hellBalance===1)&&(!challenge||modernChallenge)&&!orders&&hellCurve!==1&&players===1&&soloBalance===2&&scrollBelt===1&&balance===2&&tactics===1&&curve===1&&support===1&&roles===1&&gear===1&&aim===1?{heroBalance}:{})};
}
