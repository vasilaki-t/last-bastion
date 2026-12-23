// Reproducible whole-roster audit of actual engine battles, not player win-rate telemetry.
// npm run sim:expedition -- 927031 normal all hero balanced
import {content,DIFFICULTY_IDS,regionalHellCurve} from '@lb/content';
import {Game,emptyBonus,EXPEDITION_ROUTES,type ExpeditionRun,type ExpeditionRouteId} from '@lb/core';
import {botCommands,newBot} from './bot';
const seed=Number(process.argv[2]??926001),difficulty=process.argv[3]??'normal',routeArg=process.argv[4]??'all',mode=process.argv[5]??'current',strategy=process.argv[6]??'balanced',heroArg=process.argv[7]??'all';
const routes=EXPEDITION_ROUTES.map(r=>r.id).filter(r=>routeArg==='all'||routeArg===r);
const heroes=Object.keys(content.heroes).filter(h=>heroArg==='all'||heroArg.split(',').includes(h));
const strat=content.strategies.find(s=>s.id===strategy);
if(!Number.isSafeInteger(seed)||seed<0||seed>999999999||!DIFFICULTY_IDS.some(d=>d===difficulty)||!routes.length||!heroes.length||!strat||!['current','previous','original','tactical','field','hunt','hero'].includes(mode))throw new Error('Expected seed 0..999999999, difficulty, route/all, current/previous/original/tactical/field/hunt/hero, strategy, optional heroes.');
let wins=0,losses=0,unfinished=0;
for(const route of routes as ExpeditionRouteId[])for(const hero of heroes){
 const expedition:ExpeditionRun={id:'regionalaudit',bonus:[emptyBonus()],route,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,
  ...(mode==='tactical'||mode==='field'?{frontierOrders:1 as const,...(mode==='field'?{fieldWorks:1 as const}:{})}:(mode==='current'||mode==='hunt'||mode==='hero')?{...(difficulty==='hell'?{hellBalance:1 as const}:{regionalBalance:1 as const}),...(mode==='hunt'?{bossHunt:1 as const}:mode==='hero'?{heroBalance:1 as const}:{})}:mode!=='original'&&regionalHellCurve(route,difficulty)?{hellCurve:1 as const}:{})};
 const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty,expedition}),bot=newBot(strat,seed,true,true);
 g.push({t:'autoRepair',on:true});g.push({t:'autoGear',config:{style:strategy==='fortress'?'guardian':'balanced',reserve:1}});
 let fieldWorks=0,slowed=0;
 while(g.state==='playing'&&g.tick<42000){
  if(g.tick%10===0){const f=g.fieldWorkForecast(),priority=g.frontierWaveOrder();if(mode==='field'&&f&&priority&&f.paid===null&&g.gold>=f.cost+450)g.push({t:'fieldWork',gate:priority.gate,wave:f.wave});for(const command of botCommands(g,bot))g.push(command);}
  g.step();for(const e of g.events){if(e.t==='fieldWorkBuilt')fieldWorks++;if(e.t==='fieldWorkTriggered')slowed+=e.count;}g.events.length=0;
 }
 if(g.state==='won')wins++;else if(g.state==='lost')losses++;else unfinished++;
 console.log(JSON.stringify({hero,route,seed,mode,difficulty,strategy,state:g.state,tick:g.tick,wave:g.clearedWave,level:g.hero.level,gear:g.hero.items.length,wall:Math.floor(Math.max(0,100*g.w.hp[g.bastionId]/g.w.maxHp[g.bastionId])),falls:g.battleReview().falls,fieldWorks,slowed,hash:g.stateHash()}));
}
console.error(JSON.stringify({seed,difficulty,mode,strategy,runs:wins+losses+unfinished,wins,losses,unfinished,winRate:wins/(wins+losses+unfinished)}));
