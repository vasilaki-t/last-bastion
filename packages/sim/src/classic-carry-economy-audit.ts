import {content} from '@lb/content';
import {Game} from '@lb/core';
import {newBot,botCommands} from './bot';
const hero=process.argv[2]??'mage',tier=process.argv[3]??'easy',waves=Number(process.argv[4]??50),seed=Number(process.argv[5]??1217),policy=process.argv[6]??'fortress';
let carry:ReturnType<Game['carryOut']>|undefined;
for(let chapter=1;chapter<=5;chapter++){
 const g=new Game(chapter===1?seed:seed+1000*(chapter-1),hero,undefined,{chapter,carry,autoLearn:true,difficulty:tier,waves,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true});
 const route=g.equipmentRoute(),goal=route.map(i=>i.id),startGold=g.gold,startItems=g.hero.items.slice(),startLevel=g.hero.level,missing=route.filter(i=>!g.hero.items.includes(i.id));
 const quotes=missing.map(i=>({id:i.id,cost:g.recipePlan(i,goal).cost,use:g.recipePlan(i,goal).use})),initialQuote=quotes.reduce((n,i)=>n+i.cost,0);
 const bot=newBot(content.strategies.find(s=>s.id===policy)!,seed+chapter,false,false,true);
 let boughtGold=0,itemGold=0,otherGold=0,failed=0,observedIncome=0,observedCamp=0,wave=0;
 const earnedByReason:Record<string,number>={},itemPurchases:Record<string,{count:number;gold:number;wave:number}>={},snapshots:unknown[]=[];
 while(g.state==='playing'&&g.tick<180000){
  if(g.wave!==wave){wave=g.wave;if(wave<=5||wave%5===0)snapshots.push({wave,tick:g.tick,level:g.hero.level,gold:g.gold,route:goal.filter(id=>g.hero.items.includes(id)).length,paid:boughtGold,itemGold});}
  for(const c of botCommands(g,bot))g.push(c);g.step();
  for(const e of g.events){
   if(e.t==='gold'){observedIncome+=e.amount;earnedByReason[e.reason]=(earnedByReason[e.reason]??0)+e.amount;}
   if(e.t==='campCleared'){observedCamp+=e.gold;}
   if(e.t==='bought'){
     boughtGold+=e.cost;
     if(g.item(e.what.replace(/\+$/,''))){itemGold+=e.cost;const old=itemPurchases[e.what]??{count:0,gold:0,wave:g.wave};itemPurchases[e.what]={count:old.count+1,gold:old.gold+e.cost,wave:old.wave};}
     else otherGold+=e.cost;
   }
   if(e.t==='buyFailed')failed++;
  }g.events.length=0;
 }
 const equipped=goal.filter(id=>g.hero.items.includes(id)),gross=g.gold-startGold+boughtGold;
 console.log(JSON.stringify({hero,tier,waves,seed,policy,chapter,outcome:g.state,wave:g.wave,tick:g.tick,startGold,startItems,startLevel,initialQuote,quotes,gross,observedIncome,observedCamp,earnedByReason,ledgerResidual:gross-observedIncome-observedCamp,boughtGold,itemGold,otherGold,failed,endGold:g.gold,level:g.hero.level,bastion:g.w.hp[g.bastionId]/g.w.maxHp[g.bastionId],equipped,actualItems:g.hero.items,itemPurchases,route:goal,snapshots}));
 if(g.state!=='won')break;carry=g.carryOut();
}
