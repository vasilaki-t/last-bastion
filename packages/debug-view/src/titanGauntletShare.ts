import {content} from '@lb/content';
import {GAUNTLET_FULL,GAUNTLET_ORDER,betterGauntlet,type GauntletScore} from './titanGauntlet';
import {ACADEMY_LIMIT} from './academy';
export const GAUNTLET_SHARE_PARAM='titan';
export type GauntletShare={version:1;hero:string;score:GauntletScore};
export function gauntletShareCode(hero:string,score:GauntletScore):string{
 const code=['tg1',hero,score.cleared,score.ms,score.hp].join('.');
 return parseGauntletShare(code)?code:'';
}
export function parseGauntletShare(code:unknown):GauntletShare|null{
 if(typeof code!=='string'||code.length>100)return null;
 const m=/^tg1\.([a-z_][a-z0-9_]{0,31})\.([1-5])\.([1-9][0-9]{0,5})\.([1-9][0-9]{0,4})$/.exec(code.trim());
 if(!m||!Object.hasOwn(content.heroes,m[1]))return null;
 const hero=m[1],cleared=Number(m[2]),ms=Number(m[3]),hp=Number(m[4]);
 if(cleared>GAUNTLET_ORDER.length||ms<cleared||ms>cleared*ACADEMY_LIMIT*1000||hp>GAUNTLET_FULL)return null;
 return {version:1,hero,score:{cleared,ms,hp}};
}
export function gauntletShareLink(base:string,hero:string,score:GauntletScore):string{
 const code=gauntletShareCode(hero,score);if(!code)return '';
 try{const u=new URL(base);if(!['http:','https:','file:'].includes(u.protocol))return '';u.hash='';u.search='';u.searchParams.set(GAUNTLET_SHARE_PARAM,code);return u.href;}catch{return '';}
}
export function compareGauntletShare(local:GauntletScore|undefined,friend:GauntletShare):'unplayed'|'ahead'|'behind'|'tied'{
 if(!local)return 'unplayed';if(betterGauntlet(local,friend.score))return 'ahead';if(betterGauntlet(friend.score,local))return 'behind';return 'tied';
}

/** A pasted link is treated as data; it is never opened or fetched. */
export function parseGauntletShareInput(value:unknown):GauntletShare|null{
 const direct=parseGauntletShare(value);if(direct)return direct;
 if(typeof value!=='string'||value.length>500)return null;
 try {const u=new URL(value.trim());return ['http:','https:','file:'].includes(u.protocol)?parseGauntletShare(u.searchParams.get(GAUNTLET_SHARE_PARAM)):null;}catch{return null;}
}
