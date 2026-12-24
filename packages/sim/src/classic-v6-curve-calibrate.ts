import {content,CAMPAIGN_V5_PEAK} from '@lb/content';
import {Game,KIND,TEAM,ITEM_SLOTS} from '@lb/core';
import {newBot,botCommands} from './bot';
const variant=process.argv[2]??'historical',tier=process.argv[3]??'normal',seed=Number(process.argv[4]??811),heroes=(process.env.HEROES==='all'?Object.keys(content.heroes):(process.env.HEROES??'vera,ravna,shaman').split(','));
if(!['historical','current'].includes(variant))throw Error('bad variant');
const peak={easy:[2.5,1.85],normal:[3.95,3.05],hard:[4.45,3.55],hell:[5.7,4.25]}[tier] as [number,number];if(!peak)throw Error('bad tier');
CAMPAIGN_V5_PEAK[tier]=peak;
for(const hero of heroes)for(const strategy of ['balanced','fortress']){
 const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty:tier,waves:50,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true});
 if(!g.campaignSoloV5)throw Error('wrong V5 rules');
 const bot=newBot(content.strategies.find(s=>s.id===strategy)!,seed,false,false,variant==='current');
 const actualPurchases:Record<string,{count:number;gold:number}>={},failedPurchases:Record<string,number>={},upgraded:Record<string,number>={};
 const goals=g.hero.def.botGoals??[],route=g.equipmentRoute().map(item=>item.id),snapshots:unknown[]=[];
 let wave=0,damage=0,siegeDamage=0,bossDamage=0,idleGap=0,samples=0,attackCommands=0,moveCommands=0,shopCommands=0;
 while(g.state==='playing'&&g.tick<130000){
  if(g.wave!==wave){if(g.wave%10===0||g.wave>=45)snapshots.push({wave:g.wave,tick:g.tick,hp:g.w.hp[g.bastionId],gold:g.gold,items:[...g.hero.items],upgrades:{...g.hero.itemLevels},level:g.hero.level,damage,siegeDamage,bossDamage,idleGap,samples});wave=g.wave;}
  const cmds=botCommands(g,bot);for(const cmd of cmds){if(cmd.t==='attack')attackCommands++;if(cmd.t==='moveTo')moveCommands++;if(cmd.t==='buy')shopCommands++;g.push(cmd);}
  if(g.tick%10===0&&g.w.alive[g.heroId]){let nearest=Infinity;for(let i=0;i<g.w.n;i++)if(g.w.alive[i]&&g.w.team[i]===TEAM.enemies&&!(g.w.flags[i]&8))nearest=Math.min(nearest,g.w.gap(g.heroId,i));if(nearest<Infinity){samples++;if(nearest>g.w.range[g.heroId]&&nearest<=g.w.range[g.heroId]+4&&cmds.some(c=>c.t==='move'&&!c.dx&&!c.dy))idleGap++;}}
  g.step();
  for(const e of g.events){if(e.t==='bought'&&g.item(e.what.replace(/\+$/,''))){const old=actualPurchases[e.what]??{count:0,gold:0};actualPurchases[e.what]={count:old.count+1,gold:old.gold+e.cost};}if(e.t==='buyFailed'&&g.item(e.what.replace(/\+$/,'')))failedPurchases[e.reason]=(failedPurchases[e.reason]??0)+1;if(e.t==='upgraded')upgraded[e.item]=e.level;}
  for(const e of g.events)if(e.t==='damage'&&e.source===g.heroId&&g.w.kind[e.target]===KIND.enemy){damage+=e.amount;const kind=g.enemyTypes[g.w.type[e.target]];if(kind==='catapult')siegeDamage+=e.amount;if(g.c.enemies[kind]?.abilities||g.finalBossMarkers().some(m=>m.id===e.target))bossDamage+=e.amount;}
  g.events.length=0;
 }
 const equip=g.hero.items.filter(id=>!g.item(id)?.consumable);
 console.log(JSON.stringify({hero,strategy,seed,tier,peak,variant,outcome:g.state,wave:g.wave,tick:g.tick,level:g.hero.level,kills:g.kills,gold:g.gold,wallHp:g.w.hp[g.bastionId],goals,route,equip,tiers:equip.map(id=>g.item(id)?.tier??1),levels:g.hero.itemLevels,backpack:g.hero.backpack,botSpent:bot.spent,actualPurchases,failedPurchases,upgraded,damage,siegeDamage,bossDamage,idleGap,samples,attackCommands,moveCommands,shopCommands,review:g.battleReview(),skills:g.skillUsage(),snapshots,maxSlots:ITEM_SLOTS}));
}
