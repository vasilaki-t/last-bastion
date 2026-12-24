import {content} from '@lb/content';
import type {RunEntry} from './history';
import {EXPEDITION_ROUTES, type ExpeditionRouteId} from '@lb/core';
const levels=['easy','normal','hard','hell'] as const;
export type JournalScope='current'|'all';
export type JournalInsightFilter={hero?:string;chapter?:number};
export function expeditionInsights(rows:readonly RunEntry[],scope:JournalScope='current',filter:JournalInsightFilter={}){
 const unique=new Map<string,RunEntry>();
 for(const r of rows)if(r.mode==='expedition'&&Object.hasOwn(content.heroes,r.hero)&&/^exp\d+-(easy|normal|hard|hell)$/.test(r.difficulty)&&(scope==='all'||(r.hero==='archer'?(/^exp33-(hard|hell)$/.test(r.difficulty)||/^exp26-(easy|normal)$/.test(r.difficulty)||r.chapter===7&&/^exp29-(easy|normal)$/.test(r.difficulty)):r.hero==='assassin'?/^exp32-(easy|normal|hard|hell)$/.test(r.difficulty):r.hero==='frostwitch'?/^exp31-(easy|normal|hard|hell)$/.test(r.difficulty):r.hero==='lera'?/^exp30-(easy|normal|hard|hell)$/.test(r.difficulty):r.chapter===7&&/^exp29-(easy|normal|hard|hell)$/.test(r.difficulty)||(r.hero==='alchemist'?(/^exp28-(easy|normal|hard)$/.test(r.difficulty)||r.difficulty==='exp26-hell'):(r.difficulty==='exp27-hard'||/^exp26-(easy|normal|hell)$/.test(r.difficulty)))))&&!unique.has(r.id))unique.set(r.id,r);
 const battles=[...unique.values()].filter(r=>(!filter.hero||r.hero===filter.hero)&&(filter.chapter===undefined||r.chapter===filter.chapter)).sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id)),wins=battles.filter(r=>r.won).length;
 const tiers=levels.map(level=>{const list=battles.filter(r=>r.difficulty.endsWith('-'+level));return {level,played:list.length,wins:list.filter(r=>r.won).length};});
 const heroes=Object.keys(content.heroes).map(id=>{const list=battles.filter(r=>r.hero===id);return {id,played:list.length,wins:list.filter(r=>r.won).length,bestWave:list.reduce((n,r)=>Math.max(n,r.wave),0)};}).filter(h=>h.played).sort((a,b)=>b.played-a.played||a.id.localeCompare(b.id));
 const losses=battles.filter(r=>!r.won),reviewed=losses.filter(r=>!!r.review),threats=new Map<string,{id:string;count:number;damage:number}>(),waves=new Map<number,number>();
 for(const r of reviewed){const v=r.review!,e=v.topEnemy;if(e?.damage){const old=threats.get(e.id)??{id:e.id,count:0,damage:0};old.count++;old.damage+=e.damage;threats.set(e.id,old);}if(v.worstWave!==null&&v.worstWaveDamage>0)waves.set(v.worstWave,(waves.get(v.worstWave)??0)+1);}
 const threat=[...threats.values()].sort((a,b)=>b.count-a.count||b.damage-a.damage||a.id.localeCompare(b.id))[0],worstWave=[...waves].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];
 return {played:battles.length,wins,tiers,heroes,reviewed:reviewed.length,threat,worstWave,recent:battles.slice(0,5)};
}

/** Revisit the same hero, region and tier under today's rules, never the old save. */
export function journalRetryPlan(row:RunEntry):{hero:string;route:ExpeditionRouteId;difficulty:typeof levels[number]}|null{
 const route=EXPEDITION_ROUTES.find(r=>r.chapter===row.chapter),difficulty=levels.find(l=>row.difficulty.endsWith('-'+l));
 if(row.mode!=='expedition'||!route||!difficulty||!Object.hasOwn(content.heroes,row.hero))return null;
 return {hero:row.hero,route:route.id,difficulty};
}
