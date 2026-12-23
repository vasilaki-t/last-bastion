import {content} from '../packages/content/src/index';
import {Game,emptyBonus,type ExpeditionRun} from '../packages/core/src/index';
import {botCommands,newBot} from '../packages/sim/src/bot';
const group=Number(process.argv[2]??0),groups=Number(process.argv[3]??4);
for(const [i,hero] of Object.keys(content.heroes).entries())if(i%groups===group)for(const difficulty of ['easy','normal','hard','hell']){
 const e:ExpeditionRun={id:'strongholdaudit',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,...(difficulty==='hell'?{hellBalance:1 as const}:{regionalBalance:1 as const}),heroBalance:difficulty==='hard'?5 as const:4 as const,manaBelt:2,...(hero==='alchemist'&&difficulty!=='hell'?{alchemistCurve:1 as const}:{})};
 const seed=928155;
 for(const contract of [undefined,'stronghold'] as const){
 const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty,expedition:{...e,contract}}),bot=newBot(content.strategies.find(s=>s.id==='balanced')!,seed,true,true);
 g.push({t:'autoRepair',on:true});let purchases=0;
 while(g.state==='playing'&&g.tick<90000){
 const next=(['hp','armor','dps','hp'] as const)[purchases],price=next?g.bastionPrice(next):null;
 const saving=g.wave>=3&&g.wave<=9&&next!==undefined&&price!==null;
 const before=Object.values(g.bastionLevels).reduce((a,b)=>a+b,0);
 if(saving&&g.gold>=price!+g.bastionPrice('repair')!){if(g.atShop('bastion',true))g.push({t:'bastion',upgrade:next,plaza:true});else if(g.tick%6===0)g.push({t:'moveTo',x:g.w.x[g.bastionId]+3,y:g.w.y[g.bastionId]});}
 else for(const c of botCommands(g,bot))if(!saving||!['buy','buyTome','buyStat','buyBook','autoGear','reforge','bastion'].includes(c.t))g.push(c);
 g.step();purchases+=Math.max(0,Object.values(g.bastionLevels).reduce((a,b)=>a+b,0)-before);g.events.length=0;
 }
 console.log(JSON.stringify({hero,difficulty,contract:contract??'regular',state:g.state,tick:g.tick,hash:g.stateHash(),repairs:g.battleReview().repairCount,levels:g.bastionLevels,purchases,completed:g.expeditionContract()?.completed??false}));
 }
}
