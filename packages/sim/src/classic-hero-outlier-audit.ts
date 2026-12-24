// Isolated controlled comparison. Never mutate a deployed roster.
import {content,campaignHeroesV4} from '@lb/content';
import {Game} from '@lb/core';
import {newBot,botCommands} from './bot';
const variant=process.argv[2]??'baseline',tier=process.argv[3]??'normal',seed=Number(process.argv[4]??811),heroes=(process.env.HEROES??'vera,ravna').split(',');
if(!['baseline','wardenW','wardenW2','cleave'].includes(variant)||!['easy','normal','hard','hell'].includes(tier)||!Number.isSafeInteger(seed))throw Error('bad args');
for(const hero of heroes)if(variant==='cleave'&&['vera','ravna'].includes(hero)){
 const h=campaignHeroesV4[hero];if(!h.cleave)throw Error('missing cleave');h.cleave={radius:Math.round((h.cleave.radius+.6)*100)/100,share:Math.round((h.cleave.share+.12)*100)/100};
}else if(variant!=='baseline'&&['vera','ravna'].includes(hero)){
 const w=campaignHeroesV4[hero].abilities.find(a=>a.key==='W')!;
 // Preserve all direct damage, heal and shield values; make protective ability 15% less demanding.
 w.cooldown=w.cooldown?.map(n=>Math.round(n*.85*100)/100);w.mana=w.mana?.map(n=>Math.max(1,Math.round(n*.85)));
 if(variant==='wardenW2')for(const e of w.effects??[]){if(e.type==='damage_area'&&Array.isArray(e.amount))e.amount=e.amount.map(n=>Math.round(n*1.25));if(hero==='ravna'&&e.type==='heal_bastion'&&Array.isArray(e.amount))e.amount=e.amount.map(n=>Math.round(n*1.2));}
}
for(const hero of heroes)for(const strategy of ['balanced','fortress']){
 const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty:tier,waves:50,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true});
 if(!g.campaignSoloV5)throw Error('wrong V5 rules');
 const bot=newBot(content.strategies.find(x=>x.id===strategy)!,seed);
 while(g.state==='playing'&&g.tick<130000){for(const cmd of botCommands(g,bot))g.push(cmd);g.step();g.events.length=0;}
 const review=g.battleReview();
 console.log(JSON.stringify({variant,hero,strategy,seed,tier,result:g.state,wave:g.wave,tick:g.tick,level:g.hero.level,kills:g.kills,wallHp:g.w.hp[g.bastionId],review,skills:g.skillUsage()}));
}
