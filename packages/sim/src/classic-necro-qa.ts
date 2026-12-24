import {content} from '@lb/content';
import {Game,KIND,TEAM} from '@lb/core';
import {newBot,botCommands} from './bot';
const policy=process.argv[2]??'baseline',seed=Number(process.argv[3]??1427),tier=process.argv[4]??'normal';
for(const hero of ['necromancer','druid','shaman'])for(const strategy of ['balanced','fortress']){
 const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty:tier,waves:50,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true});
 const bot=newBot(content.strategies.find(s=>s.id===strategy)!,seed,false,false,true);
 let idleGap=0,samples=0,replacements=0,summonDamage=0,heroDamage=0,summonHitCount=0,summonLosses=0,heroDamageTaken=0,activeSummonTicks=0,summonSamples=0;
 const w=g.w;while(g.state==='playing'&&g.tick<130000){
  const h=g.heroId;let cmds=botCommands(g,bot);if(g.tick%10===0&&w.alive[h]){
   let nearest=-1,gap=Infinity,units=0;
   for(let i=0;i<w.n;i++){if(!w.alive[i])continue;if(w.team[i]===TEAM.defenders&&w.kind[i]===KIND.summon)units++;
    if(w.team[i]===TEAM.enemies&&w.kind[i]===KIND.enemy&&!(w.flags[i]&8)&&!g.waitingBosses.has(i)&&w.gap(h,i)<gap){nearest=i;gap=w.gap(h,i);}}
   summonSamples++;activeSummonTicks+=units;
   const idle=nearest>=0&&gap>w.range[h]&&gap<=w.range[h]+4&&cmds.some(c=>c.t==='move'&&!c.dx&&!c.dy);if(nearest>=0)samples++;
   if(idle){idleGap++;if(policy==='closer'){cmds=cmds.map(c=>c.t==='move'&&!c.dx&&!c.dy?{t:'attack',target:nearest}:c);replacements++;}}
  }
  for(const c of cmds)g.push(c);g.step();
  for(const e of g.events){if(e.t==='damage'){
   if(e.target===h&&e.source>=0&&w.team[e.source]===TEAM.enemies)heroDamageTaken+=e.amount;
   if(w.kind[e.target]===KIND.enemy&&e.source>=0&&w.team[e.source]===TEAM.defenders){
    if(e.source===h)heroDamage+=e.amount;
    else if(w.kind[e.source]===KIND.summon){summonDamage+=e.amount;summonHitCount++;}
   }
   if(w.kind[e.target]===KIND.summon&&e.source>=0&&w.team[e.source]===TEAM.enemies)summonLosses+=e.amount;
  }}
  g.events.length=0;
 }
 console.log(JSON.stringify({hero,strategy,seed,tier,policy,outcome:g.state,wave:g.wave,tick:g.tick,gold:g.gold,equip:g.hero.items,route:g.equipmentRoute().map(x=>x.id),falls:g.battleReview().falls,wallDamage:g.battleReview().wallDamage,heroDamage,summonDamage,summonHitCount,summonLosses,heroDamageTaken,summonSamples,activeSummonTicks,idleGap,samples,replacements,skills:g.skillUsage(),hash:g.stateHash()}));
}
