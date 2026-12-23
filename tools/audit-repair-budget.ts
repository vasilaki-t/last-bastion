import {content} from '../packages/content/src/index';
import {Game,emptyBonus,type ExpeditionRun} from '../packages/core/src/index';
import {botCommands,newBot} from '../packages/sim/src/bot';
const group=Number(process.argv[2]??0),groups=Number(process.argv[3]??4);
for(const [i,hero] of Object.keys(content.heroes).entries())if(i%groups===group)for(const difficulty of ['easy','normal','hard','hell']){
 const e:ExpeditionRun={id:'repairaudit',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,...(difficulty==='hell'?{hellBalance:1 as const}:{regionalBalance:1 as const}),heroBalance:difficulty==='hard'?5 as const:4 as const,manaBelt:2,...(hero==='alchemist'&&difficulty!=='hell'?{alchemistCurve:1 as const}:{})};
 const seed=928155;
 for(const contract of [undefined,'repairBudget'] as const){
 const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty,expedition:{...e,contract}}),bot=newBot(content.strategies.find(s=>s.id==='balanced')!,seed,true,true);
 g.push({t:'autoRepair',on:true});g.push({t:'autoGear',config:{style:'balanced',reserve:1}});
 while(g.state==='playing'&&g.tick<42000){for(const c of botCommands(g,bot))g.push(c);g.step();g.events.length=0;}
 console.log(JSON.stringify({hero,difficulty,contract:contract??'regular',state:g.state,tick:g.tick,hash:g.stateHash(),repairs:g.battleReview().repairCount,completed:g.expeditionContract()?.completed??false}));
 }
}
