import {content} from '@lb/content';
import {mastery,type Profile,type JourneySources} from './mastery';
import type {ArenaSave} from './arena';
const schools=['str','agi','int'] as const;
export const GUILD_GOALS=[
 {id:'schools',threshold:100,target:3,ru:'Три школы',en:'Three schools'},
 {id:'watch',threshold:100,target:7,ru:'Семь дозорных',en:'Seven wardens'},
 {id:'defenders',threshold:260,target:12,ru:'Двенадцать защитников',en:'Twelve defenders'},
 {id:'guild',threshold:100,target:Object.keys(content.heroes).length,ru:'Великая гильдия',en:'Grand guild'},
 {id:'legends',threshold:780,target:5,ru:'Пять хранителей',en:'Five guardians'},
] as const;
export function guildJourney(profile:Profile,arena:ArenaSave,sources:JourneySources={}){
 const roster=Object.entries(content.heroes).map(([id,h])=>({id,primary:h.primary,...mastery(profile,arena,id,sources)}));
 const goals=GUILD_GOALS.map(g=>{
  const qualified=roster.filter(h=>h.xp>=g.threshold),count=g.id==='schools'?schools.filter(s=>qualified.some(h=>h.primary===s)).length:qualified.length;
  const eligible=roster.filter(h=>h.xp<g.threshold&&(g.id!=='schools'||!qualified.some(q=>q.primary===h.primary)));
  const candidates=eligible.sort((a,b)=>b.xp-a.xp||a.id.localeCompare(b.id)).slice(0,3).map(h=>({id:h.id,remaining:g.threshold-h.xp}));
  return {...g,count:Math.min(g.target,count),complete:count>=g.target,candidates:count>=g.target?[]:candidates};
 });
 return {roster,goals,completed:goals.filter(g=>g.complete).length,active:roster.filter(h=>h.xp>0).length,total:roster.reduce((n,h)=>n+h.xp,0)};
}
