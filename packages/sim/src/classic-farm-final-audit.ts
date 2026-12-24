import {content} from '@lb/content';
import {Game,RETURN_SCROLL,type SkillKey} from '@lb/core';
import {canLearn,skillsMaxed,canPickTalent} from '../../core/src/progression';
import {track,persist,store,resume} from '../../debug-view/src/save';
import {FarmWatchIntent,farmWatchEligible} from '../../debug-view/src/farmWatch';
import {LaneReturnIntent,canReturnToLane} from '../../debug-view/src/laneDispatch';
import {newBot,botCommands} from './bot';
import {writeFileSync} from 'node:fs';
const hero=process.argv[2]??'mage',difficulty=process.argv[3]??'normal',seed=Number(process.argv[4]??1217),strat=process.argv[5]??'fortress';
const m={hero,difficulty,seed,waves:50,endless:false,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true},g=new Game(seed,hero,undefined,m);track(g,m);
const bot=newBot(content.strategies.find(s=>s.id===strat)!,seed,false,false,true);
const train=()=>{if(g.hero.points>0){const key=g.hero.def.skillOrder.find(k=>canLearn(g.hero,k,g.c));if(key)g.push({t:'learn',key:key as SkillKey});else if(skillsMaxed(g.hero))g.push({t:'pointToStat',stat:g.hero.def.primary});}for(const [i,pair] of (g.hero.def.talents??[]).entries())if(canPickTalent(g.hero,i,g.c)){const choice=pair.findIndex(t=>t.ability&&(g.hero.skills[t.ability.key]??0)>0);g.push({t:'talent',tier:i,choice:choice===1?1:0});}if(g.boonOffer)g.push({t:'boon',i:0});};
let spawnCount=0,farmAtStart=0;g.push({t:'moveTo',x:g.farm.x,y:g.farm.y});
while(g.state==='playing'&&!g.farmHome.size&&g.tick<500){train();g.step();g.events.length=0;}
spawnCount=g.farmHome.size;farmAtStart=g.tick;g.push({t:'moveTo',...g.c.map.heroSpawn});g.run(240);g.events.length=0;
let beforeFinal=0,clearsAtFinal=0,removedIds:number[]=[],goldAtFinal=0,clearsBefore=0,finalEvent:unknown=null;
while(g.state==='playing'&&!g.finalStage&&g.tick<130000){
 train();for(const c of botCommands(g,bot))g.push(c);
 const before=[...g.farmHome.keys()];clearsBefore=g.farmClears;g.step();
 if(g.finalStage){beforeFinal=before.length;clearsAtFinal=g.farmClears;removedIds=before.filter(id=>!g.w.alive[id]);goldAtFinal=g.gold;finalEvent=g.events.find(e=>e.t==='finalBattle');break;}g.events.length=0;
}
console.log(JSON.stringify({hero,difficulty,seed,strat,state:g.state,wave:g.wave,tick:g.tick,spawnCount,farmAtStart,beforeFinal,removedIds,clearsAtFinal,clearsBefore,goldAtFinal,finalEvent,bosses:g.finalBossMarkers(),farmLocked:g.farmLocked}));
if(!g.finalStage||g.finalBossTotal!==4||!g.farmLocked||g.farmHome.size||clearsAtFinal!==clearsBefore||removedIds.length!==beforeFinal||!beforeFinal)process.exit(1);
persist(true);const raw=store().getItem('lb_run_v1')!,hash=g.stateHash();writeFileSync('research/'+hero+'-'+difficulty+'-final-save.json',raw);writeFileSync('research/'+hero+'-'+difficulty+'-final-hash.txt',hash);
const rebuilt=await resume(()=>{});if(!rebuilt||rebuilt.stateHash()!==hash||rebuilt.finalBossTotal!==4||rebuilt.farmHome.size!==0)throw Error('replay mismatch');
const before=g.gold,clears=g.farmClears,far=new FarmWatchIntent(),lane=new LaneReturnIntent();if(farmWatchEligible(g)||far.arm(g,true)||lane.begin(g,0)||canReturnToLane(g,0))throw Error('farm/lane route opened in finale');
g.push({t:'moveTo',x:g.farm.x,y:g.farm.y});for(let i=0;i<800&&g.state==='playing';i++){g.step();if(g.farmHome.size||g.farmClears!==clears)throw Error('closed farm respawned');g.events.length=0;}
console.log(JSON.stringify({postFinal:g.state,postTick:g.tick,onFarm:g.onFarm(),farmClears:g.farmClears,farmUnits:g.farmHome.size,ordinaryGoldDelta:g.gold-before,saveHash:hash,replayed:rebuilt.stateHash(),bossesRemaining:g.finalBossMarkers().filter(x=>x.alive).length}));
