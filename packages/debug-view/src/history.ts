// A small device-only journal. This is intentionally not a public leaderboard:
// the browser simulation does not provide authoritative server-side scores.
import {codexRoster} from './enemyCodex';
import { chapters, content, legacyDifficulty } from '@lb/content';
import {readContractId,readEquipmentStyle,ITEM_SLOTS,type EquipmentStyle,type Game,type ContractId,type ContractTier} from '@lb/core';
import {ARENA_ENEMIES} from './arena';
import {REVIEW_SKILLS,type SkillUsageReview} from '../../core/src/skillReview';
import type {BattleReviewSnapshot,HeroFallReview} from '../../core/src/battleReview';
export const HISTORY_KEY = 'lb_history_v1';
export const HISTORY_LIMIT = 250;
export type Mode = 'solo' | 'endless' | 'coop' | 'coop-endless' | 'arena' | 'expedition' | 'expedition-coop';
export type RunReview={wallDamage:number;worstWave:number|null;worstWaveDamage:number;topEnemy?:{id:string;damage:number};repairCount:number;autoRepairs:number;repairGold:number;repairHp:number;falls:number;lastFall?:HeroFallReview;};
export type RunGear={style:EquipmentStyle;items:{id:string;level:number;rank:number}[]};
export type RunEntry = { id: string; hero: string; difficulty: string; mode: Mode; chapter: number; wave: number; level: number; kills: number; won: boolean; at: number; seconds: number; protected?:number; partySize?:2|3|4; contract?:{id:ContractId;tier:ContractTier;completed:boolean};review?:RunReview;skillUsage?:SkillUsageReview;gear?:RunGear };
type Query = Pick<RunEntry, 'difficulty' | 'mode' | 'chapter' | 'partySize'>;
export const balanceRankId = (id:string, legacy:boolean,tuned=false,curve=false,soloV5=false,soloV6=false) => legacy ? id : (curve&&soloV5&&soloV6&&id!=='easy'?'v6-':curve&&soloV5?'v5-':curve?'v4-':tuned?'v3-':'v2-')+id;
export const expeditionBalanceRankId=(id:string,curve=false,support=false,roles=false,gear=false,aim=false,party=false,bond=false,groupCurve=false,soloBalance=false,scrollBelt=false,soloV2=false,hellCurve=false,frontier=false,field=false,regional=false,hellV19=false,hunt=false,heroBalance=false,manaBelt=false,manaBeltLimited=false,heroV7=false,regionV25=false,heroV8=false,hardV27=false)=>(hardV27&&id==='hard'&&heroV8&&regionV25&&heroV7&&manaBeltLimited&&manaBelt&&heroBalance&&(regional||hellV19)&&!hunt&&!frontier&&!party?'exp27-':heroV8&&regionV25&&heroV7&&manaBeltLimited&&manaBelt&&heroBalance&&(regional||hellV19)&&!hunt&&!frontier&&!party?'exp26-':regionV25&&heroV7&&manaBeltLimited&&manaBelt&&heroBalance&&(regional||hellV19)&&!hunt&&!frontier&&!party?'exp25-':heroV7&&manaBeltLimited&&manaBelt&&heroBalance&&(regional||hellV19)&&!hunt&&!frontier&&!party?'exp24-':manaBeltLimited&&manaBelt&&heroBalance&&(regional||hellV19)&&!hunt&&!frontier&&!party?'exp23-':manaBelt&&heroBalance&&(regional||hellV19)&&!hunt&&!frontier&&!party?'exp22-':heroBalance&&(regional||hellV19)&&!hunt&&!frontier&&!party?'exp21-':hunt&&(regional||hellV19)&&soloV2&&scrollBelt&&soloBalance&&!frontier&&!party?'exp20-':hellV19&&id==='hell'&&soloV2&&scrollBelt&&soloBalance&&!frontier&&!party?'exp19-':regional&&id!=='hell'&&soloV2&&scrollBelt&&soloBalance&&!frontier&&!party?'exp18-':field&&frontier&&soloV2&&scrollBelt&&soloBalance?'exp17-':frontier&&soloV2&&scrollBelt&&soloBalance?'exp16-':id==='hell'&&soloV2&&scrollBelt&&soloBalance&&hellCurve?'exp15-':soloV2&&scrollBelt&&soloBalance?'exp14-':scrollBelt&&soloBalance?'exp12-':scrollBelt&&groupCurve?'exp13-':soloBalance?'exp11-':groupCurve?'exp10-':bond?'exp9-':party?'exp8-':aim?'exp7-':gear?'exp6-':roles?'exp5-':support?'exp4-':curve?'exp3-':'exp2-')+id;
export function rankDifficultyName(key:string):string {
  if(/^coop37-(easy|normal|hard|hell)$/.test(key))return content.difficulty[key.slice(7)].name+' (кооп 37 — общая аура)';
  if(/^exp33-(hard|hell)$/.test(key))return content.difficulty[key.slice(6)].name+' (Лучница v33)';
  if(/^exp32-(easy|normal|hard|hell)$/.test(key))return content.difficulty[key.slice(6)].name+' (Ассасин v32)';
  if(/^exp31-(easy|normal|hard|hell)$/.test(key))return content.difficulty[key.slice(6)].name+' (Ледяная ведьма v31)';
  if(/^exp30-(easy|normal|hard|hell)$/.test(key))return content.difficulty[key.slice(6)].name+' (Лера v30)';
  if(/^exp29-(easy|normal|hard|hell)$/.test(key))return content.difficulty[key.slice(6)].name+' (Хрустальные хранители)';
  if(/^exp28-(easy|normal|hard)$/.test(key))return content.difficulty[key.slice(6)].name+' (алхимик v28)';
  if(key==='exp27-hard')return content.difficulty.hard.name+' (регионы v27)';
  if(key.startsWith('exp26-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (герои v26)':'';
  if(key.startsWith('exp25-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (регионы v25)':'';
  if(key.startsWith('exp24-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (герои v24)':'';
  if(key.startsWith('exp23-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (запас v23)':'';
  if(key.startsWith('exp22-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (зелья v22)':'';
  if(key.startsWith('exp21-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (герои v21)':'';
  if(key.startsWith('exp20-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (титаны v20)':'';
  if(key==='exp19-hell')return content.difficulty.hell.name+' (регионы v19)';
  if(key.startsWith('exp18-'))return ['easy','normal','hard'].includes(key.slice(6))?content.difficulty[key.slice(6)].name+' (регионы v18)':'';
  if(key.startsWith('exp17-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (заслоны v17)':'';
  if(key.startsWith('exp16-'))return Object.hasOwn(content.difficulty,key.slice(6))?content.difficulty[key.slice(6)].name+' (тактика v16)':'';
  if(key==='exp15-hell')return content.difficulty.hell.name+' (регион v15)';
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
  if(/^v6-(normal|hard|hell)$/.test(key))return content.difficulty[key.slice(3)].name+' (v6)';
  if (key.startsWith('v5-')) return Object.hasOwn(content.difficulty,key.slice(3)) ? content.difficulty[key.slice(3)].name+' (v5)' : '';
  if (key.startsWith('v4-')) return Object.hasOwn(content.difficulty,key.slice(3)) ? content.difficulty[key.slice(3)].name+' (v4)' : '';
  if (key.startsWith('v3-')) return Object.hasOwn(content.difficulty,key.slice(3)) ? content.difficulty[key.slice(3)].name+' (v3)' : '';
  if (key.startsWith('v2-')) return Object.hasOwn(content.difficulty,key.slice(3)) ? content.difficulty[key.slice(3)].name+' (v2)' : '';
  return Object.hasOwn(legacyDifficulty,key) ? legacyDifficulty[key].name+' (старый баланс)' : '';
}
const validInt = (n:unknown, max:number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;
/** Compact read-only diagnostics; old rows and malformed optional diagnostics do not
 * disappear from history. Never use this report to decide ranking or award XP. */
function readRunReview(raw:unknown,wave:number):RunReview|undefined{
 if(!raw||typeof raw!=='object')return;
 const r=raw as Partial<RunReview>,amount=(n:unknown):n is number=>validInt(n,1e12),count=(n:unknown):n is number=>validInt(n,1e6);
 if(!amount(r.wallDamage)||!amount(r.worstWaveDamage)||r.worstWaveDamage>r.wallDamage||!count(r.repairCount)||!count(r.autoRepairs)||r.autoRepairs>r.repairCount||!amount(r.repairGold)||!amount(r.repairHp)||!count(r.falls))return;
 if(r.worstWave!==null&&!validInt(r.worstWave,wave))return;
 if((r.wallDamage>0)!==(r.worstWave!==null)||r.wallDamage>0&&r.worstWaveDamage<=0)return;
 if(r.topEnemy&&(!Object.hasOwn(codexRoster,r.topEnemy.id)||!amount(r.topEnemy.damage)||r.topEnemy.damage>r.wallDamage))return;
 const f=r.lastFall,lastFall=r.falls>0&&f&&validInt(f.wave,wave)&&validInt(f.player,3)&&(f.enemy===null||typeof f.enemy==='string'&&Object.hasOwn(codexRoster,f.enemy))?{wave:f.wave,player:f.player,enemy:f.enemy}:undefined;
 return {wallDamage:r.wallDamage,worstWave:r.worstWave as number|null,worstWaveDamage:r.worstWaveDamage,repairCount:r.repairCount,autoRepairs:r.autoRepairs,repairGold:r.repairGold,repairHp:r.repairHp,falls:r.falls,...(lastFall?{lastFall}:{}),...(r.topEnemy?{topEnemy:{id:r.topEnemy.id,damage:r.topEnemy.damage}}:{})};
}
export function runReviewForHistory(r:BattleReviewSnapshot,wave:number):RunReview|undefined{
 if(!r.wallDamage&&!r.repairCount&&!r.falls)return;
 const n=(x:number)=>Math.max(0,Math.round(x));
 return readRunReview({...r,wallDamage:n(r.wallDamage),worstWave:n(r.wallDamage)>0?r.worstWave:null,worstWaveDamage:n(r.worstWaveDamage),repairGold:n(r.repairGold),repairHp:n(r.repairHp),topEnemy:r.topEnemy?{id:r.topEnemy.id,damage:n(r.topEnemy.damage)}:undefined},wave);
}
export function skillUsageForHistory(raw:unknown):SkillUsageReview|undefined{
 if(!raw||typeof raw!=='object')return;
 const rows=raw as SkillUsageReview,result={} as SkillUsageReview;
 for(const k of REVIEW_SKILLS){
  const r=rows[k];if(!r||!validInt(r.casts,1e6)||!validInt(r.blockedMana,1e6)||!validInt(r.blockedCooldown,1e6)||typeof r.mana!=='number'||!Number.isFinite(r.mana)||r.mana<0||r.mana>1e12||!r.casts&&r.mana!==0)return;
  result[k]={casts:r.casts,mana:Math.round(r.mana),blockedMana:r.blockedMana,blockedCooldown:r.blockedCooldown};
 }
 return REVIEW_SKILLS.some(k=>result[k].casts||result[k].blockedMana||result[k].blockedCooldown)?result:undefined;
}
const journalItems=new Map(content.items.map(it=>[it.id,it]));
function readRunGear(raw:unknown):RunGear|undefined{
 if(!raw||typeof raw!=='object')return;
 const r=raw as Partial<RunGear>,style=readEquipmentStyle(r.style);
 if(!style||!Array.isArray(r.items)||r.items.length>ITEM_SLOTS)return;
 const items:RunGear['items']=[];for(const row of r.items){
  if(!row||typeof row.id!=='string')return;const def=journalItems.get(row.id);
  if(!def||!validInt(row.level,def.levels?.max??1)||row.level<1||!validInt(row.rank,5))return;
  items.push({id:row.id,level:row.level,rank:row.rank});
 }return {style,items};
}
export function runGearForHistory(g:Game):RunGear|undefined{
 return readRunGear({style:g.equipmentStyle,items:g.hero.items.map(id=>({id,level:g.hero.itemLevels[id]??1,rank:g.reforgeInfo(id)?.rank??0}))});
}
function cleanRow(r:RunEntry):RunEntry{
 const {review,skillUsage,gear,...rest}=r;const value=r.mode!=='arena'?readRunReview(review,r.wave):undefined,skills=r.mode!=='arena'?skillUsageForHistory(skillUsage):undefined,build=r.mode!=='arena'?readRunGear(gear):undefined;
 return {...rest,...(value?{review:value}:{}),...(skills?{skillUsage:skills}:{}),...(build?{gear:build}:{})};
}
const modes: Mode[] = ['solo','endless','coop','coop-endless','arena','expedition','expedition-coop'];
export const classicCoopMode=(mode:Mode)=>mode==='coop'||mode==='coop-endless';
export const compareRun = (a:RunEntry,b:RunEntry) => b.wave-a.wave || Number(b.won)-Number(a.won) || b.kills-a.kills || a.at-b.at;
function valid(r:RunEntry): boolean {
  return !!r && typeof r.id==='string' && /^[a-zA-Z0-9-]{1,96}$/.test(r.id) && Object.prototype.hasOwnProperty.call(content.heroes,r.hero)
    && modes.includes(r.mode) && (r.mode==='arena' ? r.chapter===0&&r.difficulty==='arena'&&r.wave<=ARENA_ENEMIES.length
      : (chapters.some(c=>c.id===r.chapter)||((r.chapter===6||r.chapter===7)&&(r.mode==='expedition'||r.mode==='expedition-coop')))&&typeof r.difficulty==='string'&&!!rankDifficultyName(r.difficulty))
    && (!/^v[56]-/.test(r.difficulty)||r.mode==='solo')
    && (!/^coop37-/.test(r.difficulty)||r.mode==='coop'&&[2,3,4].includes(r.partySize??0))
    && (!/^exp(?:[2-9]|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33)-/.test(r.difficulty)||r.mode==='expedition'||r.mode==='expedition-coop')
    && (!/^exp(?:8|9|10|13)-/.test(r.difficulty)||r.mode==='expedition-coop')
    && (!/^exp(?:11|12|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33)-/.test(r.difficulty)||r.mode==='expedition')
    && (!r.difficulty.startsWith('exp33-')||r.mode==='expedition'&&r.hero==='archer')
    && (!r.difficulty.startsWith('exp32-')||r.mode==='expedition'&&r.hero==='assassin')
    && (!r.difficulty.startsWith('exp31-')||r.mode==='expedition'&&r.hero==='frostwitch')
    && (!r.difficulty.startsWith('exp30-')||r.mode==='expedition'&&r.hero==='lera')
    && (!r.difficulty.startsWith('exp29-')||r.mode==='expedition'&&r.chapter===7)
    && (r.difficulty!=='exp15-hell'||r.chapter===1||r.chapter===4)
    && (r.protected===undefined||(r.mode==='expedition-coop'&&/^exp(?:9|10|13)-/.test(r.difficulty)&&validInt(r.protected,1e8)))
    && (/^exp(?:10|13)-/.test(r.difficulty)?[2,3,4].includes(r.partySize??0):r.partySize===undefined||classicCoopMode(r.mode)&&[2,3,4].includes(r.partySize))
    && validInt(r.wave,1e6) && validInt(r.kills,1e8) && validInt(r.level,1e6) && validInt(r.seconds,9e6)
    && typeof r.won==='boolean' && validInt(r.at, 253402300799999)
    && (r.contract===undefined||((r.mode==='expedition'||r.mode==='expedition-coop')&&!!r.contract&&!!readContractId(r.contract.id)&&[1,2,3,4].includes(r.contract.tier)&&typeof r.contract.completed==='boolean'&&(!r.contract.completed||r.won)));
}
export function readHistory(raw:string|null):RunEntry[] {
  try {
    const v=JSON.parse(raw??'null');
    if(v?.version!==1 || !Array.isArray(v.runs))return [];
    const validRows=new Map<string,RunEntry>();
    for(const r of v.runs.slice(0,HISTORY_LIMIT)) if(valid(r)&&!validRows.has(r.id))validRows.set(r.id,cleanRow(r));
    return [...validRows.values()].sort((a,b)=>b.at-a.at);
  } catch { return []; }
}
export function appendRun(rows:RunEntry[],entry:RunEntry):RunEntry[] {
  if(!valid(entry)||rows.some(r=>r.id===entry.id))return rows;
  return [cleanRow(entry),...rows].sort((a,b)=>b.at-a.at).slice(0,HISTORY_LIMIT);
}
export function localRanking(rows:RunEntry[],query:Query):RunEntry[] {
  const best=new Map<string,RunEntry>();
  for(const row of rows) {
    if(row.difficulty!==query.difficulty||row.chapter!==query.chapter||row.mode!==query.mode)continue;
    if(/^exp(?:10|13)-/.test(query.difficulty)&&row.partySize!==(query.partySize??2))continue;
    // Unknown-size historical defense groups are preserved in their own category.
    if(classicCoopMode(query.mode)&&row.partySize!==query.partySize)continue;
    const prev=best.get(row.hero); if(!prev||compareRun(row,prev)<0)best.set(row.hero,row);
  }
  return [...best.values()].sort(compareRun);
}
