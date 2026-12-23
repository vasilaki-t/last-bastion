import {content} from '@lb/content';
import {contractTier,routeUnlocked,type ContractTier,type ContractId,type ExpeditionRouteId} from '@lb/core';
import type {GrandResult} from './grandJourney';
export const GUILD_PATROL_KEY='lb_guild_patrol_v1';
export const GUILD_PATROL_LEGS=[
 {route:'meadow',contract:'warden'},
 {route:'winter',contract:'scout'},
 {route:'ash',contract:'undying'}
] as const satisfies readonly {route:ExpeditionRouteId;contract:ContractId}[];
export const GUILD_FRONTIER_LEGS=[
 {route:'swamp',contract:'scout'},
 {route:'desert',contract:'interceptor'},
 {route:'crystal',contract:'champion'}
] as const satisfies readonly {route:ExpeditionRouteId;contract:ContractId}[];
export type GuildPatrolSeries='frontier';
export const guildPatrolLegs=(series?:GuildPatrolSeries)=>series==='frontier'?GUILD_FRONTIER_LEGS:GUILD_PATROL_LEGS;
const seriesOK=(v:unknown):v is GuildPatrolSeries|undefined=>v===undefined||v==='frontier';

export type GuildPatrolRecord={id:string;tier:ContractTier;heroes:[string,string,string];stars:[boolean,boolean,boolean];at:number;series?:GuildPatrolSeries};
export const GUILD_HISTORY_LIMIT=24;
export type GuildPatrol={version:1;history?:GuildPatrolRecord[];records:Partial<Record<ContractTier,number>>;frontierRecords?:Partial<Record<ContractTier,number>>;trail?:{tier:ContractTier;heroes:[string,string,string];stars:boolean[];pending?:string;series?:GuildPatrolSeries}};
export const emptyGuildPatrol=():GuildPatrol=>({version:1,records:{}});
const tierOK=(v:unknown):v is ContractTier=>v===1||v===2||v===3||v===4;
const idOK=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9]{8,36}$/.test(v);
export function guildTeamOK(v:unknown):v is [string,string,string]{
 return Array.isArray(v)&&v.length===3&&v.every(id=>typeof id==='string'&&Object.hasOwn(content.heroes,id))&&new Set(v.map(id=>content.heroes[id].primary)).size===3;
}
export function mergeGuildHistory(a:readonly GuildPatrolRecord[],b:readonly GuildPatrolRecord[]):GuildPatrolRecord[]{
 const byId=new Map<string,GuildPatrolRecord>();for(const entry of [...a,...b])if(!byId.has(entry.id))byId.set(entry.id,{...entry,heroes:[...entry.heroes],stars:[...entry.stars]});
 return [...byId.values()].sort((x,y)=>y.at-x.at||y.id.localeCompare(x.id)).slice(0,GUILD_HISTORY_LIMIT);
}
function readGuildHistory(raw:unknown):GuildPatrolRecord[]|null{
 if(raw===undefined)return [];if(!Array.isArray(raw)||raw.length>GUILD_HISTORY_LIMIT)return null;
 const out:GuildPatrolRecord[]=[];for(const r of raw){
  if(!r||!seriesOK(r.series)||!idOK(r.id)||!tierOK(r.tier)||!guildTeamOK(r.heroes)||!Array.isArray(r.stars)||r.stars.length!==3||r.stars.some((x:unknown)=>typeof x!=='boolean')||!Number.isSafeInteger(r.at)||r.at<0||r.at>253402300799999)return null;
  out.push({id:r.id,tier:r.tier,heroes:[...r.heroes] as [string,string,string],stars:[...r.stars] as [boolean,boolean,boolean],at:r.at,...(r.series?{series:r.series}:{})});
 }return mergeGuildHistory(out,[]);
}
export function readGuildPatrol(raw:string|null):GuildPatrol|null{
 if(raw===null)return emptyGuildPatrol();if(raw.length>10000)return null;
 try{const x=JSON.parse(raw);if(x?.version!==1||!x.records||typeof x.records!=='object'||Array.isArray(x.records))return null;
 const records:GuildPatrol['records']={};for(const t of [1,2,3,4] as const){const n=x.records[t];if(n!==undefined){if(!Number.isInteger(n)||n<0||n>3)return null;records[t]=n;}}
 const frontierRecords:GuildPatrol['records']={};
 if(x.frontierRecords!==undefined){if(!x.frontierRecords||typeof x.frontierRecords!=='object'||Array.isArray(x.frontierRecords))return null;for(const t of [1,2,3,4] as const){const n=x.frontierRecords[t];if(n!==undefined){if(!Number.isInteger(n)||n<0||n>3)return null;frontierRecords[t]=n;}}}
 const history=readGuildHistory(x.history);if(!history)return null;for(const r of history){const dest=r.series==='frontier'?frontierRecords:records;dest[r.tier]=Math.max(dest[r.tier]??0,r.stars.filter(Boolean).length);}
 const base={version:1 as const,records,...(Object.keys(frontierRecords).length?{frontierRecords}:{}),...(history.length?{history}:{})};
 const tr=x.trail;if(tr===undefined)return base;
 if(!tr||!seriesOK(tr.series)||!tierOK(tr.tier)||!guildTeamOK(tr.heroes)||!Array.isArray(tr.stars)||tr.stars.length>3||tr.stars.some((v:unknown)=>typeof v!=='boolean')||(tr.pending!==undefined&&(!idOK(tr.pending)||tr.stars.length===3)))return null;
 return {...base,trail:{tier:tr.tier,heroes:tr.heroes.slice() as [string,string,string],stars:tr.stars.slice(),...(tr.pending?{pending:tr.pending}:{}),...(tr.series?{series:tr.series}:{})}};
 }catch{return null;}
}
export function guildPatrolAvailable(world:{seals:number;xp:number;frontier?:boolean},series?:GuildPatrolSeries){
 return guildPatrolLegs(series).every(l=>routeUnlocked(l.route,world));
}
export function startGuildPatrol(p:GuildPatrol,heroes:unknown,tier:ContractTier,series?:GuildPatrolSeries):GuildPatrol{
 if(!guildTeamOK(heroes)||!tierOK(tier)||!seriesOK(series)||p.trail?.pending)return p;
 return {...p,trail:{tier,heroes:[...heroes],stars:[],...(series?{series}:{})}};
}
export function guildPatrolLeg(p:GuildPatrol){
 const t=p.trail,i=t?.stars.length??3,l=guildPatrolLegs(t?.series)[i];return t&&l?{...l,hero:t.heroes[i],tier:t.tier,index:i}:undefined;
}
export function bindGuildPatrol(p:GuildPatrol,id:string):GuildPatrol{
 if(!guildPatrolLeg(p)||!idOK(id))return p;
 return {...p,trail:{...p.trail!,pending:id}};
}
export function advanceGuildPatrol(p:GuildPatrol,r:GrandResult,at=0){
 const t=p.trail,l=guildPatrolLeg(p),none={profile:p,matched:false,advanced:false,complete:false};
 if(!t?.pending||!l||!r.solo||r.id!==t.pending||r.hero!==l.hero||r.route!==l.route||r.contract!==l.contract||contractTier(r.difficulty)!==t.tier)return none;
 // Loss leaves cleared legs intact and frees the attempt binding.
 if(!r.won||r.cleared<10||typeof r.medal!=='boolean')return {...none,matched:true,profile:{...p,trail:{tier:t.tier,heroes:t.heroes,stars:t.stars,...(t.series?{series:t.series}:{})}}};
 const stars=[...t.stars,r.medal],complete=stars.length===3,records={...p.records},frontierRecords={...(p.frontierRecords??{})};
 if(complete){const dest=t.series==='frontier'?frontierRecords:records;dest[t.tier]=Math.max(dest[t.tier]??0,stars.filter(Boolean).length);}
 const history=complete?mergeGuildHistory(p.history??[],[{id:r.id,tier:t.tier,heroes:t.heroes,stars:stars as [boolean,boolean,boolean],at:Number.isSafeInteger(at)&&at>=0&&at<=253402300799999?at:0,...(t.series?{series:t.series}:{})}]):p.history;
 return {profile:{version:1 as const,records,...(Object.keys(frontierRecords).length?{frontierRecords}:{}),...(history?.length?{history}:{}),trail:{tier:t.tier,heroes:t.heroes,stars,...(t.series?{series:t.series}:{})}},matched:true,advanced:true,complete};
}
export function portableGuildPatrol(p:GuildPatrol):GuildPatrol{
 const t=p.trail;return {version:1,records:{...p.records},...(p.frontierRecords?{frontierRecords:{...p.frontierRecords}}:{}),...(p.history?.length?{history:mergeGuildHistory(p.history,[])}:{}),...(t?{trail:{tier:t.tier,heroes:[...t.heroes],stars:[...t.stars],...(t.series?{series:t.series}:{})}}:{})};
}
export function mergeGuildPatrol(a:GuildPatrol,b:GuildPatrol):GuildPatrol{
 const remote=portableGuildPatrol(b),records={...a.records};
 for(const t of [1,2,3,4] as const)if(remote.records[t]!==undefined)records[t]=Math.max(records[t]??0,remote.records[t]!);
 const frontierRecords={...(a.frontierRecords??{})};for(const t of [1,2,3,4] as const)if(remote.frontierRecords?.[t]!==undefined)frontierRecords[t]=Math.max(frontierRecords[t]??0,remote.frontierRecords[t]!);
 const history=mergeGuildHistory(a.history??[],remote.history??[]);
 return {version:1,records,...(Object.keys(frontierRecords).length?{frontierRecords}:{}),...(history.length?{history}:{}),...(a.trail?{trail:a.trail}:remote.trail?{trail:remote.trail}:{})};
}

/** Caller must confirm abandonment and ensure there is no active battle save. */
export function resetGuildPatrol(p:GuildPatrol):GuildPatrol{return {version:1,records:{...p.records},...(p.frontierRecords?{frontierRecords:{...p.frontierRecords}}:{}),...(p.history?.length?{history:mergeGuildHistory(p.history,[])}:{})};}

/** Replace only the next unbound member, within the same school. */
export function replaceGuildPatrolHero(p:GuildPatrol,hero:string):GuildPatrol{
 const l=guildPatrolLeg(p),t=p.trail;if(!l||!t||t.pending||!Object.hasOwn(content.heroes,hero)||content.heroes[hero].primary!==content.heroes[l.hero].primary||hero===l.hero)return p;
 const heroes=[...t.heroes] as [string,string,string];heroes[l.index]=hero;
 return {...p,trail:{...t,heroes}};
}
