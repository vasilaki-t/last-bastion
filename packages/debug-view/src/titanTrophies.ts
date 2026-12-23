import {HUNT_BOSS_IDS,type HuntBossId} from '@lb/content';
import type {ContractTier} from '@lb/core';
export type TitanTrophies=Partial<Record<HuntBossId,ContractTier>>;
export const TITAN_TROPHY_TIER_MP=10;
export function readTitanTrophies(raw:unknown):TitanTrophies{
 const out:TitanTrophies={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const id of HUNT_BOSS_IDS){const n=(raw as Record<string,unknown>)[id];if(n===1||n===2||n===3||n===4)out[id]=n;}
 return out;
}
export function mergeTitanTrophies(a:TitanTrophies,b:TitanTrophies):TitanTrophies{
 const out=readTitanTrophies(a);for(const id of HUNT_BOSS_IDS){const t=b[id];if((t===1||t===2||t===3||t===4)&&t>(out[id]??0))out[id]=t;}return out;
}
export function trophyMastery(raw:unknown){return Object.values(readTitanTrophies(raw)).reduce((n,t)=>n+t*TITAN_TROPHY_TIER_MP,0);}
export function improveTitanTrophies(a:TitanTrophies,defeated:readonly string[],tier:ContractTier):TitanTrophies{
 if(![1,2,3,4].includes(tier))return a;
 const b:TitanTrophies={};for(const id of HUNT_BOSS_IDS)if(defeated.includes(id))b[id]=tier;
 return mergeTitanTrophies(a,b);
}
