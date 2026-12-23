import {content,maps,HUNT_BOSS_IDS,huntBossRoster,huntReplacement,BOSS_VARIANT_IDS,type HuntBossId} from '@lb/content';
import {EXPEDITION_WAVES,EXPEDITION_ROUTES,expeditionRouteChapter,routeUnlocked,type ExpeditionRouteId,type ContractTier} from '@lb/core';
import {isBossWave} from '../../economy/src/index';
import type {TitanTrophies} from './titanTrophies';
const roster=huntBossRoster(content.enemies),bosses=Object.entries(content.enemies).filter(([id,d])=>d.boss&&!BOSS_VARIANT_IDS.includes(id)).sort((a,b)=>a[1].boss!-b[1].boss!).map(([id])=>id);
const actual=(canonical:string)=>huntReplacement(canonical,roster) as HuntBossId|undefined;
export function titanHuntPlan(route:ExpeditionRouteId){
 const chapter=expeditionRouteChapter(route),size=maps[chapter.map]?.gates.length??content.map.gates.length,waves:number[]=[],last=EXPEDITION_WAVES;
 for(let w=1;w<=last;w++)if(isBossWave(w,content.economy))waves.push(w);
 const keys=Object.keys(content.waves.bosses).map(Number).sort((a,b)=>a-b);
 const encounters=waves.flatMap((wave,i)=>{
  const bw=keys.includes(wave)?wave:keys.find(k=>k>wave),canonical=i===waves.length-1&&chapter.mainBoss?chapter.mainBoss:bosses.find(id=>content.enemies[id].boss===bw),id=canonical&&actual(canonical);
  return id?[{wave,id}]:[];
 });
 const final=Array.from({length:size},(_,i)=>actual(bosses[(bosses.length-size+i+bosses.length)%bosses.length])).filter((id):id is HuntBossId=>!!id);
 const unique=HUNT_BOSS_IDS.filter(id=>final.includes(id)||encounters.some(e=>e.id===id));
 return {encounters,final,unique};
}
export function huntPotential(route:ExpeditionRouteId,trophies:TitanTrophies,tier:ContractTier){
 const missing=titanHuntPlan(route).unique.filter(id=>(trophies[id]??0)<tier);
 const value=(id:HuntBossId)=>Math.max(0,10*(tier-(trophies[id]??0)));
 const earlyGain=[...new Set(titanHuntPlan(route).encounters.map(e=>e.id))].reduce((n,id)=>n+value(id),0);
 return {missing,gain:missing.reduce((n,id)=>n+value(id),0),earlyGain};
}
export function bestHuntRoute(current:ExpeditionRouteId,trophies:TitanTrophies,tier:ContractTier,world:{seals:number;xp:number;frontier?:boolean}){
 return EXPEDITION_ROUTES.map(r=>r.id).filter(id=>routeUnlocked(id,world)).map(id=>({id,...huntPotential(id,trophies,tier)})).sort((a,b)=>b.gain-a.gain||b.earlyGain-a.earlyGain||Number(b.id===current)-Number(a.id===current))[0];
}

const forecastPlans=new Map<ExpeditionRouteId,ReturnType<typeof titanHuntPlan>>();
/** The next wave, not the next distant boss; never predicts a regular wave. */
export function nextTitanEncounter(route:ExpeditionRouteId,currentWave:number):HuntBossId|undefined{
 let plan=forecastPlans.get(route);if(!plan){plan=titanHuntPlan(route);forecastPlans.set(route,plan);}
 return plan.encounters.find(e=>e.wave===currentWave+1)?.id;
}
