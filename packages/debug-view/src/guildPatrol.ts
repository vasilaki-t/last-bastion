import {content} from '@lb/content';
import {contractTier,routeUnlocked,type ContractTier,type ContractId,type ExpeditionRouteId} from '@lb/core';
import type {GrandResult} from './grandJourney';
export const GUILD_PATROL_KEY='lb_guild_patrol_v1';
export const GUILD_PATROL_LEGS=[
 {route:'meadow',contract:'warden'},
 {route:'winter',contract:'scout'},
 {route:'ash',contract:'undying'}
] as const satisfies readonly {route:ExpeditionRouteId;contract:ContractId}[];
export type GuildPatrol={version:1;records:Partial<Record<ContractTier,number>>;trail?:{tier:ContractTier;heroes:[string,string,string];stars:boolean[];pending?:string}};
export const emptyGuildPatrol=():GuildPatrol=>({version:1,records:{}});
const tierOK=(v:unknown):v is ContractTier=>v===1||v===2||v===3||v===4;
const idOK=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9]{8,36}$/.test(v);
export function guildTeamOK(v:unknown):v is [string,string,string]{
 return Array.isArray(v)&&v.length===3&&v.every(id=>typeof id==='string'&&Object.hasOwn(content.heroes,id))&&new Set(v.map(id=>content.heroes[id].primary)).size===3;
}
export function readGuildPatrol(raw:string|null):GuildPatrol|null{
 if(raw===null)return emptyGuildPatrol();if(raw.length>10000)return null;
 try{const x=JSON.parse(raw);if(x?.version!==1||!x.records||typeof x.records!=='object'||Array.isArray(x.records))return null;
 const records:GuildPatrol['records']={};for(const t of [1,2,3,4] as const){const n=x.records[t];if(n!==undefined){if(!Number.isInteger(n)||n<0||n>3)return null;records[t]=n;}}
 const tr=x.trail;if(tr===undefined)return {version:1,records};
 if(!tr||!tierOK(tr.tier)||!guildTeamOK(tr.heroes)||!Array.isArray(tr.stars)||tr.stars.length>3||tr.stars.some((v:unknown)=>typeof v!=='boolean')||(tr.pending!==undefined&&(!idOK(tr.pending)||tr.stars.length===3)))return null;
 return {version:1,records,trail:{tier:tr.tier,heroes:tr.heroes.slice() as [string,string,string],stars:tr.stars.slice(),...(tr.pending?{pending:tr.pending}:{})}};
 }catch{return null;}
}
export function guildPatrolAvailable(world:{seals:number;xp:number;frontier?:boolean}){
 return GUILD_PATROL_LEGS.every(l=>routeUnlocked(l.route,world));
}
export function startGuildPatrol(p:GuildPatrol,heroes:unknown,tier:ContractTier):GuildPatrol{
 if(!guildTeamOK(heroes)||!tierOK(tier)||p.trail?.pending)return p;
 return {...p,trail:{tier,heroes:[...heroes],stars:[]}};
}
export function guildPatrolLeg(p:GuildPatrol){
 const t=p.trail,i=t?.stars.length??3,l=GUILD_PATROL_LEGS[i];return t&&l?{...l,hero:t.heroes[i],tier:t.tier,index:i}:undefined;
}
export function bindGuildPatrol(p:GuildPatrol,id:string):GuildPatrol{
 if(!guildPatrolLeg(p)||!idOK(id))return p;
 return {...p,trail:{...p.trail!,pending:id}};
}
export function advanceGuildPatrol(p:GuildPatrol,r:GrandResult){
 const t=p.trail,l=guildPatrolLeg(p),none={profile:p,matched:false,advanced:false,complete:false};
 if(!t?.pending||!l||!r.solo||r.id!==t.pending||r.hero!==l.hero||r.route!==l.route||r.contract!==l.contract||contractTier(r.difficulty)!==t.tier)return none;
 // Loss leaves cleared legs intact and frees the attempt binding.
 if(!r.won||r.cleared<10||typeof r.medal!=='boolean')return {...none,matched:true,profile:{...p,trail:{tier:t.tier,heroes:t.heroes,stars:t.stars}}};
 const stars=[...t.stars,r.medal],complete=stars.length===3,records={...p.records};
 if(complete)records[t.tier]=Math.max(records[t.tier]??0,stars.filter(Boolean).length);
 return {profile:{version:1 as const,records,trail:{tier:t.tier,heroes:t.heroes,stars}},matched:true,advanced:true,complete};
}
export function portableGuildPatrol(p:GuildPatrol):GuildPatrol{
 const t=p.trail;return {version:1,records:{...p.records},...(t?{trail:{tier:t.tier,heroes:[...t.heroes],stars:[...t.stars]}}:{})};
}
export function mergeGuildPatrol(a:GuildPatrol,b:GuildPatrol):GuildPatrol{
 const remote=portableGuildPatrol(b),records={...a.records};
 for(const t of [1,2,3,4] as const)if(remote.records[t]!==undefined)records[t]=Math.max(records[t]??0,remote.records[t]!);
 return {version:1,records,...(a.trail?{trail:a.trail}:remote.trail?{trail:remote.trail}:{})};
}

/** Caller must confirm abandonment and ensure there is no active battle save. */
export function resetGuildPatrol(p:GuildPatrol):GuildPatrol{return {version:1,records:{...p.records}};}

/** Replace only the next unbound member, within the same school. */
export function replaceGuildPatrolHero(p:GuildPatrol,hero:string):GuildPatrol{
 const l=guildPatrolLeg(p),t=p.trail;if(!l||!t||t.pending||!Object.hasOwn(content.heroes,hero)||content.heroes[hero].primary!==content.heroes[l.hero].primary||hero===l.hero)return p;
 const heroes=[...t.heroes] as [string,string,string];heroes[l.index]=hero;
 return {...p,trail:{...t,heroes}};
}
