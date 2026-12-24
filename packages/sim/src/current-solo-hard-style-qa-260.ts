/** Current ordinary V6 and independently current unbonused seven-route
 * expedition cohorts. Engine outcomes from deterministic reference bots,
 * not player telemetry or arbitrary fresh chapter starts. */
import {content,DIFFICULTY_IDS,CAMPAIGN_V6_PEAK} from '@lb/content';
import {Game,emptyBonus,EXPEDITION_ROUTES,type ExpeditionRun,type ExpeditionRouteId} from '@lb/core';
import {newBot,botCommands} from './bot';
const mode=process.argv[2],tier=process.argv[3],seed=Number(process.argv[4]),only=process.argv[5]??'all',strategyArg=process.argv[6]??'both';
if(!['classic','expedition'].includes(mode)||!DIFFICULTY_IDS.some(d=>d===tier)||!Number.isSafeInteger(seed))throw Error('bad args');
const heroes=Object.keys(content.heroes).filter(h=>!process.env.HEROES||process.env.HEROES==='all'||process.env.HEROES.split(',').includes(h));
const routes=mode==='classic'?['meadow']:EXPEDITION_ROUTES.map(r=>r.id).filter(r=>only==='all'||r===only);
const strategies=strategyArg==='both'?['balanced','fortress']:[strategyArg];
// QA-only override: no saved/run rules or game source changes. Execute a separate process per candidate.
const style=process.env.STYLE??'balanced';if(!['balanced','assault','guardian'].includes(style))throw Error('bad style');
const rawPeak=process.env.HARD_PEAK;
if(rawPeak!==undefined){if(mode!=='classic'||tier!=='hard')throw Error('Hard peak is classic Hard-only');const p=rawPeak.split(',').map(Number);if(p.length!==2||p.some(v=>!Number.isFinite(v)||v<=0||v>10))throw Error('bad candidate peak');CAMPAIGN_V6_PEAK.hard=[p[0],p[1]];}
for(const route of routes)for(const hero of heroes)for(const strategy of strategies){
 const isExp=mode==='expedition';
 const expedition:ExpeditionRun|undefined=isExp?{id:'regionalaudit260',bonus:[emptyBonus()],route:route as ExpeditionRouteId,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,manaBelt:2,heroBalance:tier==='hard'?5:4,...(tier==='hell'?{hellBalance:1 as const}:{regionalBalance:1 as const}),...(hero==='lera'?{leraKit:1 as const}:{}),...(hero==='frostwitch'?{frostKit:1 as const}:{}),...(hero==='assassin'?{assassinKit:1 as const}:{}),...(hero==='archer'&&['hard','hell'].includes(tier)?{archerKit:1 as const}:{}),...(hero==='alchemist'&&tier!=='hell'?{alchemistCurve:1 as const}:{}),...(route==='crystal'?{crystalWardens:1 as const}:{})}:undefined;
 const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty:tier,waves:50,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true,...(expedition?{expedition}:{})});
 if(!isExp&&(!g.campaignSoloV5||g.campaignSoloV6!==(tier!=='easy')||g.chapter.id!==1))throw Error('incorrect classic rules');
 if(isExp&&(!g.expedition||g.expedition.route!==route||g.expedition.heroBalance!==(tier==='hard'?5:4)))throw Error('incorrect regional rules');
 if(!isExp)g.equipmentStyle=style as 'balanced'|'assault'|'guardian';
 const strat=content.strategies.find(s=>s.id===strategy)!;const bot=newBot(strat,seed,isExp,isExp,true);
 if(isExp){g.push({t:'autoRepair',on:true});g.push({t:'autoGear',config:{style:strategy==='fortress'?'guardian':'balanced',reserve:1}});}
 let bought=0,paid=0,damage=0,buyFailures=0;
 while(g.state==='playing'&&g.tick<(isExp?42000:130000)){
  if(!isExp||g.tick%10===0)for(const cmd of botCommands(g,bot))g.push(cmd);
  g.step();
  for(const e of g.events){if(e.t==='bought'&&g.item(e.what.replace(/\+$/,''))){bought++;paid+=e.cost;}if(e.t==='buyFailed')buyFailures++;if(e.t==='damage'&&e.source===g.heroId)damage+=e.amount;}g.events.length=0;
 }
 const gear=g.hero.items.filter(id=>!g.item(id)?.consumable);
 console.log(JSON.stringify({mode,route,hero,strategy,style,hardPeak:mode==='classic'&&tier==='hard'?CAMPAIGN_V6_PEAK.hard:undefined,seed,tier,outcome:g.state,wave:g.wave,clearedWave:g.clearedWave,tick:g.tick,wall:Math.floor(100*Math.max(0,g.w.hp[g.bastionId])/g.w.maxHp[g.bastionId]),falls:g.battleReview().falls,level:g.hero.level,gear,gearCount:gear.length,gold:g.gold,bought,paid,buyFailures,damage,hash:g.stateHash(),expedition:g.expedition?{heroBalance:g.expedition.heroBalance,crystalWardens:g.expedition.crystalWardens,leraKit:g.expedition.leraKit,frostKit:g.expedition.frostKit,assassinKit:g.expedition.assassinKit,archerKit:g.expedition.archerKit}:undefined}));
}
