import {content} from '@lb/content';
import {contractTier,readExpeditionRoute,type ExpeditionRouteId,type ContractTier,type ContractId,type Game} from '@lb/core';
export const GRAND_KEY='lb_grand_journey_v1';
export const GRAND_LEGS=6;
export type JourneyLeg={route:ExpeditionRouteId;medal:boolean};
export type JourneyPending={id:string;route:ExpeditionRouteId;replayIndex?:number};
export type GrandTrail={tier:ContractTier;legs:JourneyLeg[];pending?:JourneyPending};
export type GrandHero={trail?:GrandTrail;records:Partial<Record<ContractTier,number>>};
export type GrandProfile={version:1;heroes:Record<string,GrandHero>;lastHero?:string};
export const emptyGrand=():GrandProfile=>({version:1,heroes:{}});
export const grandHero=(p:GrandProfile,hero:string):GrandHero=>Object.hasOwn(p.heroes,hero)?p.heroes[hero]:{records:{}};
const heroOk=(x:string)=>Object.hasOwn(content.heroes,x);
const isTier=(x:unknown):x is ContractTier=>x===1||x===2||x===3||x===4;
const runOk=(x:unknown):x is string=>typeof x==='string'&&/^[a-z0-9]{8,36}$/.test(x);
export function grandChoices(legs:JourneyLeg[]):ExpeditionRouteId[]{
 switch(legs.length){case 0:return ['meadow'];case 1:return ['winter','ash'];case 2:return [legs[1].route==='winter'?'ash':'winter'];case 3:return ['swamp'];case 4:return ['desert'];case 5:return ['sunken'];default:return [];}
}
export const grandContract=(leg:number):ContractId|undefined=>(['warden','scout','undying','fortifier','arsenal','warden'] as const)[leg];
export function grandDifficulty(tier:ContractTier){return (['easy','normal','hard','hell'] as const)[tier-1];}
export function readGrand(raw:string|null):GrandProfile|null{
 if(raw===null)return emptyGrand();if(raw.length>100000)return null;
 try{
  const x=JSON.parse(raw);if(x?.version!==1||!x.heroes||typeof x.heroes!=='object'||Array.isArray(x.heroes))return null;
  const out=emptyGrand();
  for(const hero of Object.keys(content.heroes)){
   if(!Object.hasOwn(x.heroes,hero))continue;
   const h=x.heroes[hero];if(!h||typeof h!=='object'||!h.records||typeof h.records!=='object'||Array.isArray(h.records))return null;
   const records:GrandHero['records']={};
   for(const t of [1,2,3,4] as const){const n=h.records[t];if(n!==undefined){if(!Number.isInteger(n)||n<0||n>GRAND_LEGS)return null;records[t]=n;}}
   const source=h.trail;let trail:GrandTrail|undefined;
   if(source!==undefined){
    if(!source||typeof source!=='object'||!isTier(source.tier)||!Array.isArray(source.legs)||source.legs.length>GRAND_LEGS)return null;
    const legs:JourneyLeg[]=[];for(const leg of source.legs){const route=readExpeditionRoute(leg?.route);if(!route||!grandChoices(legs).includes(route)||typeof leg.medal!=='boolean')return null;legs.push({route,medal:leg.medal});}
    trail={tier:source.tier,legs};if(source.pending!==undefined){
     const route=readExpeditionRoute(source.pending?.route),replayIndex=source.pending?.replayIndex;
     if(!runOk(source.pending?.id)||!route)return null;
     if(replayIndex!==undefined){if(!Number.isInteger(replayIndex)||replayIndex<0||replayIndex>=legs.length||legs[replayIndex].medal||legs[replayIndex].route!==route)return null;}
     else if(!grandChoices(legs).includes(route))return null;
     trail.pending={id:source.pending.id,route,...(replayIndex!==undefined?{replayIndex}:{})};
    }
   }
   out.heroes[hero]={records,...(trail?{trail}:{})};
  }
  if(x.lastHero!==undefined){if(typeof x.lastHero!=='string'||!heroOk(x.lastHero)||!Object.hasOwn(out.heroes,x.lastHero))return null;out.lastHero=x.lastHero;}
  return out;
 }catch{return null;}
}
const update=(p:GrandProfile,hero:string,h:GrandHero,remember=true):GrandProfile=>({version:1,heroes:{...p.heroes,[hero]:h},...(remember?{lastHero:hero}:p.lastHero?{lastHero:p.lastHero}:{})});
export function startGrand(p:GrandProfile,hero:string,tier:ContractTier):GrandProfile{
 if(!heroOk(hero)||!isTier(tier))return p;const h=grandHero(p,hero);return update(p,hero,{...h,trail:{tier,legs:[]}});
}
export function bindGrand(p:GrandProfile,hero:string,route:ExpeditionRouteId,id:string):GrandProfile{
 const h=grandHero(p,hero),t=h.trail;if(!t||!runOk(id)||!grandChoices(t.legs).includes(route))return p;
 return update(p,hero,{...h,trail:{...t,pending:{id,route}}});
}
/** A missed optional star may be earned later without replaying other lands. */
export function bindGrandReplay(p:GrandProfile,hero:string,index:number,id:string):GrandProfile{
 const h=grandHero(p,hero),t=h.trail,leg=t?.legs[index];
 if(!t||!Number.isInteger(index)||index<0||!leg||leg.medal||!runOk(id))return p;
 return update(p,hero,{...h,trail:{...t,pending:{id,route:leg.route,replayIndex:index}}});
}
export type GrandResult={id:string;hero:string;difficulty:string;route:ExpeditionRouteId;contract?:ContractId;won:boolean;cleared:number;medal:boolean;solo:boolean};
export function grandResultFromGame(g:Game,solo:boolean):GrandResult|undefined{
 if(!g.expedition||g.playerCount!==1||!solo)return;
 return {id:g.expedition.id,hero:g.heroClassOf(0),difficulty:g.difficultyId,route:g.expedition.route??'meadow',contract:g.expedition.contract,won:g.state==='won',cleared:g.state==='won'?g.lastWave-g.chapter.waveOffset:g.clearedWave,medal:g.expeditionContract()?.completed??false,solo:true};
}
export function advanceGrand(p:GrandProfile,r:GrandResult):{profile:GrandProfile;matched:boolean;advanced:boolean;complete:boolean;replayed:boolean}{
 const h=grandHero(p,r.hero),t=h.trail,none={profile:p,matched:false,advanced:false,complete:false,replayed:false};
 if(!t?.pending||!r.solo||t.pending.id!==r.id||t.pending.route!==r.route||t.tier!==contractTier(r.difficulty))return none;
 const index=t.pending.replayIndex,stage=index??t.legs.length,replayed=index!==undefined;
 if(r.contract!==grandContract(stage)||replayed&&(!t.legs[stage]||t.legs[stage].medal||t.legs[stage].route!==r.route))return none;
 if(!r.won||r.cleared<10||typeof r.medal!=='boolean'||replayed&&!r.medal)return {...none,matched:true,replayed};
 const legs=replayed?t.legs.map((leg,i)=>i===stage?{...leg,medal:true}:leg):[...t.legs,{route:r.route,medal:r.medal}],complete=legs.length===GRAND_LEGS;
 const records={...h.records};if(complete)records[t.tier]=Math.max(records[t.tier]??0,legs.filter(x=>x.medal).length);
 return {profile:update(p,r.hero,{records,trail:{tier:t.tier,legs}}),matched:true,advanced:true,complete,replayed};
}
export function preferredGrand(p:GrandProfile):{hero:string;trail:GrandTrail}|undefined{
 const unfinished=Object.entries(p.heroes).filter(([,h])=>h.trail&&h.trail.legs.length<GRAND_LEGS);
 const preferred=p.lastHero&&unfinished.find(([id])=>id===p.lastHero);
 const choice=preferred||unfinished.sort((a,b)=>b[1].trail!.legs.length-a[1].trail!.legs.length)[0];
 if(choice)return {hero:choice[0],trail:choice[1].trail!};
 const completed=p.lastHero&&p.heroes[p.lastHero]?.trail?{hero:p.lastHero,trail:p.heroes[p.lastHero].trail!}:undefined;
 return completed;
}
export function grandRecord(p:GrandProfile,hero:string){const h=grandHero(p,hero);return Object.entries(h.records).sort((a,b)=>Number(b[0])-Number(a[0]))[0];}
/** The transfer file carries cleared frontiers, never a binding to an active game. */
export function portableGrand(p:GrandProfile):GrandProfile{
 const out=emptyGrand();if(p.lastHero)out.lastHero=p.lastHero;for(const [hero,h] of Object.entries(p.heroes)){const t=h.trail;out.heroes[hero]={records:{...h.records},...(t?{trail:{tier:t.tier,legs:t.legs.map(l=>({...l}))}}:{})};}return out;
}
export function mergeGrand(a:GrandProfile,b:GrandProfile):GrandProfile{
 const incoming=portableGrand(b);let out=a;
 for(const [hero,src] of Object.entries(incoming.heroes)){
  const own=grandHero(a,hero),records={...own.records};
  for(const t of [1,2,3,4] as const)if(src.records[t]!==undefined)records[t]=Math.max(records[t]??0,src.records[t]!);
  let trail=own.trail??src.trail;
  if(own.trail&&!own.trail.pending&&src.trail&&own.trail.tier===src.trail.tier&&own.trail.legs.length===src.trail.legs.length&&own.trail.legs.every((l,i)=>l.route===src.trail!.legs[i].route)){
   const legs=own.trail.legs.map((l,i)=>({...l,medal:l.medal||src.trail!.legs[i].medal}));trail={...own.trail,legs};
   if(legs.length===GRAND_LEGS)records[trail.tier]=Math.max(records[trail.tier]??0,legs.filter(l=>l.medal).length);
  }
  out=update(out,hero,{records,...(trail?{trail}:{})},false);
 }
 if(!out.lastHero&&incoming.lastHero)out={...out,lastHero:incoming.lastHero};return out;
}
