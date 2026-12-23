// A small device-only journal. This is intentionally not a public leaderboard:
// the browser simulation does not provide authoritative server-side scores.
import { chapters, content, legacyDifficulty } from '@lb/content';
import {readContractId,type ContractId,type ContractTier} from '@lb/core';
import {ARENA_ENEMIES} from './arena';
export const HISTORY_KEY = 'lb_history_v1';
export const HISTORY_LIMIT = 250;
export type Mode = 'solo' | 'endless' | 'coop' | 'coop-endless' | 'arena' | 'expedition' | 'expedition-coop';
export type RunEntry = { id: string; hero: string; difficulty: string; mode: Mode; chapter: number; wave: number; level: number; kills: number; won: boolean; at: number; seconds: number; protected?:number; partySize?:2|3|4; contract?:{id:ContractId;tier:ContractTier;completed:boolean} };
type Query = Pick<RunEntry, 'difficulty' | 'mode' | 'chapter' | 'partySize'>;
export const balanceRankId = (id:string, legacy:boolean,tuned=false,curve=false) => legacy ? id : (curve?'v4-':tuned?'v3-':'v2-')+id;
export const expeditionBalanceRankId=(id:string,curve=false,support=false,roles=false,gear=false,aim=false,party=false,bond=false,groupCurve=false,soloBalance=false,scrollBelt=false,soloV2=false)=>(soloV2&&scrollBelt&&soloBalance?'exp14-':scrollBelt&&soloBalance?'exp12-':scrollBelt&&groupCurve?'exp13-':soloBalance?'exp11-':groupCurve?'exp10-':bond?'exp9-':party?'exp8-':aim?'exp7-':gear?'exp6-':roles?'exp5-':support?'exp4-':curve?'exp3-':'exp2-')+id;
export function rankDifficultyName(key:string):string {
  if(key.startsWith('exp14-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (соло v14)':'';
  if(key.startsWith('exp12-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (соло v12)':'';
  if(key.startsWith('exp13-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (отряд v13)':'';
  if(key.startsWith('exp11-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (соло v11)':'';
  if(key.startsWith('exp10-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (отряд v10)':'';
  if(key.startsWith('exp9-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (отряд v9)':'';
  if(key.startsWith('exp8-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (отряд v8)':'';
  if(key.startsWith('exp7-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (походы v7)':'';
  if(key.startsWith('exp6-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (походы v6)':'';
  if(key.startsWith('exp5-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (походы v5)':'';
  if(key.startsWith('exp4-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (походы v4)':'';
  if(key.startsWith('exp3-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (походы v3)':'';
  if(key.startsWith('exp2-'))return Object.hasOwn(content.difficulty,key.slice(5))?content.difficulty[key.slice(5)].name+' (походы v2)':'';
  if (key.startsWith('v4-')) return Object.hasOwn(content.difficulty,key.slice(3)) ? content.difficulty[key.slice(3)].name+' (v4)' : '';
  if (key.startsWith('v3-')) return Object.hasOwn(content.difficulty,key.slice(3)) ? content.difficulty[key.slice(3)].name+' (v3)' : '';
  if (key.startsWith('v2-')) return Object.hasOwn(content.difficulty,key.slice(3)) ? content.difficulty[key.slice(3)].name+' (v2)' : '';
  return Object.hasOwn(legacyDifficulty,key) ? legacyDifficulty[key].name+' (старый баланс)' : '';
}
const validInt = (n:unknown, max:number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;
const modes: Mode[] = ['solo','endless','coop','coop-endless','arena','expedition','expedition-coop'];
export const compareRun = (a:RunEntry,b:RunEntry) => b.wave-a.wave || Number(b.won)-Number(a.won) || b.kills-a.kills || a.at-b.at;
function valid(r:RunEntry): boolean {
  return !!r && typeof r.id==='string' && /^[a-zA-Z0-9-]{1,96}$/.test(r.id) && Object.prototype.hasOwnProperty.call(content.heroes,r.hero)
    && modes.includes(r.mode) && (r.mode==='arena' ? r.chapter===0&&r.difficulty==='arena'&&r.wave<=ARENA_ENEMIES.length
      : (chapters.some(c=>c.id===r.chapter)||(r.chapter===6&&(r.mode==='expedition'||r.mode==='expedition-coop')))&&typeof r.difficulty==='string'&&!!rankDifficultyName(r.difficulty))
    && (!/^exp(?:[2-9]|10|11|12|13|14)-/.test(r.difficulty)||r.mode==='expedition'||r.mode==='expedition-coop')
    && (!/^exp(?:8|9|10|13)-/.test(r.difficulty)||r.mode==='expedition-coop')
    && (!/^exp(?:11|12|14)-/.test(r.difficulty)||r.mode==='expedition')
    && (r.protected===undefined||(r.mode==='expedition-coop'&&/^exp(?:9|10|13)-/.test(r.difficulty)&&validInt(r.protected,1e8)))
    && (/^exp(?:10|13)-/.test(r.difficulty)?[2,3,4].includes(r.partySize??0):r.partySize===undefined)
    && validInt(r.wave,1e6) && validInt(r.kills,1e8) && validInt(r.level,1e6) && validInt(r.seconds,9e6)
    && typeof r.won==='boolean' && validInt(r.at, 253402300799999)
    && (r.contract===undefined||((r.mode==='expedition'||r.mode==='expedition-coop')&&!!r.contract&&!!readContractId(r.contract.id)&&[1,2,3,4].includes(r.contract.tier)&&typeof r.contract.completed==='boolean'&&(!r.contract.completed||r.won)));
}
export function readHistory(raw:string|null):RunEntry[] {
  try {
    const v=JSON.parse(raw??'null');
    if(v?.version!==1 || !Array.isArray(v.runs))return [];
    const validRows=new Map<string,RunEntry>();
    for(const r of v.runs.slice(0,HISTORY_LIMIT)) if(valid(r)&&!validRows.has(r.id))validRows.set(r.id,r);
    return [...validRows.values()].sort((a,b)=>b.at-a.at);
  } catch { return []; }
}
export function appendRun(rows:RunEntry[],entry:RunEntry):RunEntry[] {
  if(!valid(entry)||rows.some(r=>r.id===entry.id))return rows;
  return [entry,...rows].sort((a,b)=>b.at-a.at).slice(0,HISTORY_LIMIT);
}
export function localRanking(rows:RunEntry[],query:Query):RunEntry[] {
  const best=new Map<string,RunEntry>();
  for(const row of rows) {
    if(row.difficulty!==query.difficulty||row.chapter!==query.chapter||row.mode!==query.mode)continue;
    if(/^exp(?:10|13)-/.test(query.difficulty)&&row.partySize!==(query.partySize??2))continue;
    const prev=best.get(row.hero); if(!prev||compareRun(row,prev)<0)best.set(row.hero,row);
  }
  return [...best.values()].sort(compareRun);
}
