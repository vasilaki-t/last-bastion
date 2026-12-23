import {ARENA_HEROES,arenaCup,type ArenaHero,type ArenaCupId,type DuelRecord} from './arena';
/** A friend-provided record is a comparison target, never a verified score or reward. */
export type CupShare={hero:ArenaHero;cup:ArenaCupId;record:DuelRecord};
export const ARENA_CUP_PARAM='arenaCup';
export function parseCupShare(raw:unknown):CupShare|null{
 if(typeof raw!=='string'||raw.length>100)return null;
 const m=/^ac1\.([a-z]+)\.([a-z]+)\.([1-9][0-9]?)\.([1-9][0-9]{0,2})$/.exec(raw.trim());
 if(!m||!Object.hasOwn(ARENA_HEROES,m[1]))return null;
 const cup=arenaCup(m[2]),rounds=Number(m[3]),hp=Number(m[4]);
 if(!cup||rounds>cup.limit||hp>100)return null;
 return {hero:m[1] as ArenaHero,cup:cup.id,record:{rounds,hp}};
}
export function cupShareCode(hero:ArenaHero,cup:ArenaCupId,record:DuelRecord):string{
 const code=['ac1',hero,cup,record.rounds,record.hp].join('.');return parseCupShare(code)?code:'';
}
export function cupShareLink(base:string,code:string):string{
 if(!parseCupShare(code))return '';
 try{const u=new URL(base);if(!['https:','http:','file:'].includes(u.protocol))return '';u.hash='';u.search='';u.searchParams.set(ARENA_CUP_PARAM,code);return u.href;}catch{return '';}
}
export function parseCupShareInput(raw:unknown):CupShare|null{
 const direct=parseCupShare(raw);if(direct)return direct;
 if(typeof raw!=='string'||raw.length>500)return null;
 try{const u=new URL(raw.trim());return ['https:','http:','file:'].includes(u.protocol)?parseCupShare(u.searchParams.get(ARENA_CUP_PARAM)):null;}catch{return null;}
}
export function compareCupShare(own:DuelRecord|undefined,friend:CupShare):'unplayed'|'ahead'|'behind'|'tied'{
 if(!own)return 'unplayed';
 const delta=own.rounds-friend.record.rounds||friend.record.hp-own.hp;
 return delta<0?'ahead':delta>0?'behind':'tied';
}
