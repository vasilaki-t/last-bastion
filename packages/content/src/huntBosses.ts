import type {EnemyDef} from './index';
/** Separate opt-in boss roster. Never mutate content.enemies: old saves and
 * fixed friend challenges keep the original roster, ordering and fingerprint. */
export const HUNT_BOSS_IDS=['iron_colossus','venom_broodmother','ember_judge','rime_hunter','void_oracle'] as const;
export type HuntBossId=typeof HUNT_BOSS_IDS[number];
export const HUNT_REPLACEMENTS:Readonly<Record<string,HuntBossId>>={
 guardian:'iron_colossus',siege_breaker:'iron_colossus',swarm_queen:'venom_broodmother',bog_matron:'venom_broodmother',rift_lord:'ember_judge',storm_regent:'ember_judge',frost_titan:'rime_hunter',void_herald:'void_oracle',
};
export const HUNT_BOSS_NAMES:Record<HuntBossId,{ru:string;en:string;model:string;color:number}>={
 iron_colossus:{ru:'Железный колосс',en:'Iron Colossus',model:'guardian',color:0x627b91},
 venom_broodmother:{ru:'Ядовитая праматерь',en:'Venom Broodmother',model:'swarm_queen',color:0x58ad43},
 ember_judge:{ru:'Пепельный судья',en:'Ember Judge',model:'rift_lord',color:0xf17b35},
 rime_hunter:{ru:'Инейный охотник',en:'Rime Hunter',model:'frost_titan',color:0x7bc8e6},
 void_oracle:{ru:'Оракул пустоты',en:'Void Oracle',model:'void_herald',color:0x8866ce},
};
export function huntBossRoster(base:Record<string,EnemyDef>):Record<HuntBossId,EnemyDef>{
 const boss=(id:HuntBossId,src:string,patch:Partial<EnemyDef>):EnemyDef=>({...base[src],...patch,name:HUNT_BOSS_NAMES[id].ru,fromWave:99,weight:0});
 return {
  iron_colossus:boss('iron_colossus','siege_breaker',{element:'fire',abilities:[{type:'stomp',every:10,radius:4,stun:1,damageMult:.52},{type:'harden',every:12,armor:9,duration:3}]}),
  venom_broodmother:boss('venom_broodmother','bog_matron',{element:'poison',abilities:[{type:'summon',every:17,unit:'healer',count:2},{type:'spit',every:8,range:9,slow:.32,dps:28,duration:3},{type:'summon_at_hp',hp:.45,unit:'bomber',count:2}]}),
  ember_judge:boss('ember_judge','storm_regent',{element:'fire',abilities:[{type:'fire_ring',every:10,radius:4.8,damageMult:.46},{type:'marked_strike',every:14,range:9,radius:3.4,windup:1.6,damageMult:.48},{type:'enrage',hp:.35,attackSpeed:.2}]}),
  rime_hunter:boss('rime_hunter','frost_titan',{element:'ice',abilities:[{type:'leap',every:10,range:8,minRange:3,damageMult:.35},{type:'marked_strike',every:11,range:8,radius:3.1,windup:1.6,damageMult:.48,slow:.35},{type:'summon_at_hp',hp:.5,unit:'crossbow',count:3}]}),
  void_oracle:boss('void_oracle','void_herald',{element:'ice',abilities:[{type:'marked_strike',every:9,range:10,radius:3.6,windup:1.5,damageMult:.50,slow:.3},{type:'summon_at_hp',hp:.55,unit:'warlock',count:3},{type:'fireball',every:13,range:10,radius:3,damage:65}]}),
 };
}
export function huntReplacement(canonical:string,roster:Record<string,EnemyDef>):string|undefined{
 const id=HUNT_REPLACEMENTS[canonical];return id&&roster[id]?.boss?id:undefined;
}
