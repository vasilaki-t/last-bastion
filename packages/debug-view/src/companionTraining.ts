import {content} from '@lb/content';
import {Game,FLAG,KIND,emptyBonus,type Command,type ExpeditionRouteId,type SkillKey} from '@lb/core';
export type CompanionOrder='follow'|'defend'|'assist';
export type CompanionPlan={hero:string;ally:string;route:ExpeditionRouteId;difficulty:'easy'|'normal'|'hard'|'hell';seed:number};
export function newCompanionTraining(plan:CompanionPlan):Game{
 const g=new Game(plan.seed,plan.hero,undefined,{difficulty:plan.difficulty,coop:[plan.hero,plan.ally],waves:10,endless:false,adaptive:false,expedition:{id:'training'+plan.seed.toString(36),route:plan.route,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,party:1,bond:1,groupCurve:1,scrollBelt:1,bonus:[emptyBonus(),emptyBonus()]}});
 g.view(1);g.hero.autoLearn=true;g.view(0);g.push({t:'learn',key:'Q',p:1});g.push({t:'autoGear',p:1,config:{style:'balanced',reserve:1}});g.push({t:'autoRepair',p:1,on:true});
 return g;
}
export function recommendedCompanion(hero:string):string{
 // Two matched normal-region tests per candidate: historically weak pairings now get a viable alternative.
 const tested:Record<string,string>={berserk:'engineer',druid:'engineer',mirra:'stoneguard',vera:'engineer',sokol:'engineer',niva:'stoneguard'};
 if(tested[hero])return tested[hero];
 const primary=content.heroes[hero]?.primary;
 return primary==='str'?'niva':primary==='int'?'warrior':'paladin';
}
/** A deterministic companion uses ordinary commands, its own mana and gold, never a hidden damage bonus. */
export function companionCommands(g:Game,order:CompanionOrder):Command[]{
 if(g.playerCount!==2||g.state!=='playing'||g.tick%10!==0)return [];
 const back=g.cur,w=g.w,[player,ally]=g.heroIds(),b=g.bastionId;
 const playerTarget=g.cur===0?g.focusedEnemy():-1;
 try{
  g.view(1);if(!w.alive[ally])return [];
  const down=g.fallenParty().find(p=>p.player===0);if(down?.helper===1)return [];
  const out:Command[]=[],nearThreat=(r:number)=>{for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy&&!(w.flags[i]&FLAG.neutral)&&!g.waitingBosses.has(i)&&w.gap(ally,i)<r)return true;return false;};
  if(down&&down.seconds>4&&!nearThreat(5)){
   if(g.canRescue(0))return [{t:'rescue',target:0,p:1}];
   if(w.dist(ally,player)<24)return [{t:'moveTo',x:down.x,y:down.y,p:1}];
  }
  const focus=order!=='defend'&&playerTarget>=0&&w.alive[playerTarget]&&!g.waitingBosses.has(playerTarget)?playerTarget:-1;
  let target=-1,best=Infinity;
  for(let i=0;i<w.n;i++){
   if(!w.alive[i]||w.kind[i]!==KIND.enemy||(w.flags[i]&FLAG.neutral)||g.waitingBosses.has(i))continue;
   const wall=w.dist(i,b),from=w.dist(i,ally),toPlayer=w.alive[player]?w.dist(i,player):wall;
   if(order==='defend'&&wall>32&&!g.finalBossTotal)continue;
   if(order!=='defend'&&w.alive[player]&&toPlayer>24&&wall>12&&i!==focus)continue;
   if(order==='assist'&&focus>=0&&i!==focus)continue;
   const type=g.enemyTypes[w.type[i]],priority=type==='catapult'&&wall<26?18:type==='healer'?8:0;
   const score=from*.7+(order==='defend'?wall:toPlayer)*.8-priority-(i===focus?28:0);
   if(score<best){best=score;target=i;}
  }
  if(w.hp[ally]<w.maxHp[ally]*.4){const slot=g.hero.items.indexOf('potion_health');if(slot>=0)out.push({t:'use',slot,p:1});}
  if(target>=0){
   const gap=w.gap(ally,target);
   for(const key of ['R','Q','W','E'] as SkillKey[]){
    const a=g.ability(key);if(!a?.effects||!g.canCast(key))continue;
    const radius=a.botRadius??5;
    const defensive=a.botUse==='defend'&&(w.hp[b]<w.maxHp[b]*.65||w.alive[player]&&w.hp[player]<w.maxHp[player]*.55||w.hp[ally]<w.maxHp[ally]*.4);
    if(defensive||a.botUse==='escape'&&w.hp[ally]<w.maxHp[ally]*.35&&gap<=radius||['aoe','target'].includes(a.botUse??'')&&gap<=radius){
     out.push({t:'cast',key,x:w.x[target],y:w.y[target],p:1});break;
    }
   }
   if(g.focusedEnemy()!==target)out.push({t:'attack',target,p:1});
  }else if(order!=='defend'&&w.alive[player]&&w.dist(ally,player)>5){
   out.push({t:'moveTo',x:w.x[player],y:w.y[player],p:1});
  }else if(order!=='defend'&&g.focusedEnemy()>=0){
   out.push({t:'move',dx:0,dy:0,p:1});
  }else if(order==='defend'&&w.dist(ally,b)>10){
   out.push({t:'moveTo',x:w.x[b]+4,y:w.y[b],p:1});
  }
  return out;
 }finally{g.view(back);}
}
