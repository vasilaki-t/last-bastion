import {content} from '@lb/content';
import {Game,KIND,FLAG} from '@lb/core';
import {newBot,botCommands} from './bot';
const hero=process.argv[2]??'mage',tier=process.argv[3]??'easy',seed=Number(process.argv[4]??1217),strategy=process.argv[5]??'fortress',target=Number(process.argv[6]??2),waves=50;
const play=(chapter:number,carry:ReturnType<Game['carryOut']>|undefined,policy:'baseline'|'plaza'|'autoRepair'|'defense')=>{
 const g=new Game(seed+1000*(chapter-1),hero,undefined,{chapter,carry,autoLearn:true,difficulty:tier,waves,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true});
 const route=g.equipmentRoute().map(i=>i.id),b=g.bastionId,w=g.w,initial={gold:g.gold,level:g.hero.level,stats:{...g.stats},items:[...g.hero.items],bastionHp:w.hp[b],bastionMax:w.maxHp[b],bastionArmor:w.armor[b],levels:{...g.bastionLevels}};
 const bot=newBot(content.strategies.find(s=>s.id===strategy)!,seed+chapter,policy!=='baseline',false,true);
 if(policy==='autoRepair'||policy==='defense')g.push({t:'autoRepair',on:true});
 let wave=0,heroDamage=0,siegeDamage=0,bossDamage=0,wallBossDamage=0,wallSiegeDamage=0,enemyAbilityCount=0,shopMoveTicks=0,offDefenseTicks=0,paid=0,autoPaid=0,failed=0,maxThreat=0,damageSources:Record<string,number>={},abilities:Record<string,number>={},snapshots:unknown[]=[];
 let towerBuilt=0,towerUp=0,guardsBought=0;
 while(g.state==='playing'&&g.tick<180000){
  if(g.wave!==wave){wave=g.wave;if(wave<=3||wave%5===0)snapshots.push({wave,tick:g.tick,level:g.hero.level,stats:{damage:g.stats.damage,armor:g.stats.armor,hp:g.stats.hp,spellPower:g.stats.spellPower,attackSpeed:g.stats.attackSpeed},wallHp:w.hp[b],wallMax:w.maxHp[b],wallArmor:w.armor[b],gold:g.gold,enemyHp:g.diff.enemyHp,enemyDmg:g.diff.enemyDmg,route:route.filter(i=>g.hero.items.includes(i)).length,review:g.battleReview(),towers:g.towersAlive(),guards:g.guards.size});}
  if(g.tick%10===0&&policy==='defense'&&g.inPlaza()&&w.alive[g.heroId]){
   const reserve=2*(g.bastionPrice('repair')??0)+500*(g.chapter.goldMult??1);
   if(g.towersAlive()<Game.TOWER_MAX&&g.gold>=(g.towerPrice()??Infinity)+reserve)g.push({t:'tower',kind:(['arrow','fire','ice','poison'] as const)[g.towersAlive()],plaza:true});
   else if(g.towerLevel<Game.TOWER_LEVEL_MAX&&g.towersAlive()===Game.TOWER_MAX&&g.gold>=(g.towerUpPrice()??Infinity)+reserve)g.push({t:'towerUp',plaza:true});
   else if(g.guards.size<g.guardLimit&&g.gold>=g.guardPrice()+reserve)g.push({t:'guard'});
  }
  const commands=botCommands(g,bot);if(bot.plan&&commands.some(c=>c.t==='moveTo'))shopMoveTicks+=10;
  for(const c of commands)g.push(c);g.step();
  if(g.tick%10===0){if(w.dist(g.heroId,b)>15)offDefenseTicks+=10;let n=0;for(let id=0;id<w.n;id++)if(w.alive[id]&&w.kind[id]===KIND.enemy&&!(w.flags[id]&FLAG.neutral)&&w.gap(id,b)<15)n++;maxThreat=Math.max(maxThreat,n);}
  for(const e of g.events){
   if(e.t==='bought')paid+=e.cost;if(e.t==='autoRepaired')autoPaid+=e.cost;if(e.t==='buyFailed')failed++;
   if(e.t==='towerBuilt')towerBuilt++;if(e.t==='bought'&&e.what==='towerUp')towerUp++;if(e.t==='bought'&&e.what==='guard')guardsBought++;
   if(e.t==='enemyAbility'){enemyAbilityCount++;const key=g.enemyTypes[w.type[e.id]]+':'+e.ability;abilities[key]=(abilities[key]??0)+1;}
   if(e.t==='damage'){
    if(e.source===g.heroId&&w.kind[e.target]===KIND.enemy){heroDamage+=e.amount;if(w.flags[e.target]&FLAG.boss)bossDamage+=e.amount;if(g.enemyTypes[w.type[e.target]]==='catapult')siegeDamage+=e.amount;}
    if(e.target===b&&e.source>=0){const type=g.enemyTypes[w.type[e.source]]??'unknown';damageSources[type]=(damageSources[type]??0)+e.amount;if(w.flags[e.source]&FLAG.boss)wallBossDamage+=e.amount;if(type==='catapult')wallSiegeDamage+=e.amount;}
   }
  }g.events.length=0;
 }
 const review=g.battleReview();
 const row={hero,tier,seed,strategy,chapter,policy,outcome:g.state,wave:g.wave,tick:g.tick,initial,final:{gold:g.gold,level:g.hero.level,stats:{...g.stats},items:g.hero.items,bastionHp:w.hp[b],bastionMax:w.maxHp[b],bastionArmor:w.armor[b],levels:g.bastionLevels},equipped:route.filter(i=>g.hero.items.includes(i)).length,review,heroDamage,bossDamage,siegeDamage,wallBossDamage,wallSiegeDamage,enemyAbilityCount,abilities,damageSources,shopMoveTicks,offDefenseTicks,maxThreat,paid,autoPaid,failed,towerBuilt,towerUp,guardsBought,snapshots};
 console.log(JSON.stringify(row));return g;
};
let carry:ReturnType<Game['carryOut']>|undefined;
for(let ch=1;ch<target;ch++){const g=play(ch,carry,'baseline');if(g.state!=='won')process.exit(1);carry=g.carryOut();}
for(const policy of ['baseline','plaza','autoRepair','defense'] as const)play(target,carry,policy);
