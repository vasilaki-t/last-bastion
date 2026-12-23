import {content} from '@lb/content';
import {Game,FLAG,KIND,emptyBonus,partyBarrierAbility,PARTY_BARRIER_RADIUS,landCrossing,type Command,type ExpeditionRouteId,type SkillKey} from '@lb/core';
export type CompanionOrder='follow'|'defend'|'assist'|'protect';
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
  const out:Command[]=[],nearThreat=(id:number,r:number)=>{for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy&&!(w.flags[i]&FLAG.neutral)&&!g.waitingBosses.has(i)&&w.gap(id,i)<r)return true;return false;};
  if(down&&down.seconds>4&&!nearThreat(ally,5)){
   if(g.canRescue(0))return [{t:'rescue',target:0,p:1}];
   if(w.dist(ally,player)<24)return [{t:'moveTo',x:down.x,y:down.y,p:1}];
  }
  const hp=(id:number)=>w.hp[id]/Math.max(1,w.maxHp[id]),playerAlive=!!w.alive[player],distance=w.dist(ally,player);
  const sameLand=!g.c.map.islands||landCrossing(g.c.map,w.x[ally],w.y[ally],w.x[player],w.y[player]);
  const threatened=nearThreat(ally,7),playerThreat=playerAlive&&nearThreat(player,7);
  const keys=['Q','W','E','R'] as SkillKey[];
  // Spend the actual cooldown and mana on useful support, including between waves.
  // Self-heals, party barriers and allied zones have different real ranges.
  let support:SkillKey|undefined;
  for(const key of keys){
   const a=g.ability(key);if(!a?.effects||a.target!=='self'||!g.canCast(key))continue;
   const effects=a.effects,wallHeal=effects.some(e=>e.type==='heal_bastion');
   const healingZone=effects.find(e=>e.type==='zone'&&e.healAllies&&e.heal);
   const healAlly=playerAlive&&hp(player)<.72&&sameLand&&!!healingZone&&distance<=(healingZone.radius??0);
   const shieldAlly=playerAlive&&playerThreat&&hp(player)<.82&&sameLand&&distance<=PARTY_BARRIER_RADIUS&&partyBarrierAbility(a)&&!g.partyBarrier(0);
   const selfHeal=hp(ally)<.57&&effects.some(e=>e.type==='heal_self'||e.type==='zone'&&e.heal);
   const selfShield=hp(ally)<.45&&threatened&&effects.some(e=>e.type==='shield');
   if(wallHeal?hp(b)<.74&&(!effects.some(e=>e.type==='invulnerable')||nearThreat(b,12)||hp(b)<.45)||selfHeal:healAlly||shieldAlly||selfHeal||selfShield){support=key;break;}
  }
  if(support)out.push({t:'cast',key:support,p:1});
  if(w.hp[ally]<w.maxHp[ally]*.4){const slot=g.hero.items.indexOf('potion_health');if(slot>=0)out.push({t:'use',slot,p:1});}
  if(order==='protect'&&playerAlive&&(distance>7||!sameLand)){
   out.push({t:'moveTo',x:w.x[player],y:w.y[player],p:1});return out;
  }
  const focus=order!=='defend'&&order!=='protect'&&playerTarget>=0&&w.alive[playerTarget]&&!g.waitingBosses.has(playerTarget)?playerTarget:-1;
  let target=-1,best=Infinity;
  for(let i=0;i<w.n;i++){
   if(!w.alive[i]||w.kind[i]!==KIND.enemy||(w.flags[i]&FLAG.neutral)||g.waitingBosses.has(i))continue;
   const wall=w.dist(i,b),from=w.dist(i,ally),toPlayer=w.alive[player]?w.dist(i,player):wall;
   if(order==='defend'&&wall>32&&!g.finalBossTotal)continue;
   if(order!=='defend'&&w.alive[player]&&toPlayer>24&&wall>12&&i!==focus)continue;
   if(order==='assist'&&focus>=0&&i!==focus)continue;
   const type=g.enemyTypes[w.type[i]],priority=type==='catapult'&&wall<26?18:type==='healer'?8:0;
   if(order==='protect'&&toPlayer>10)continue;
   const score=from*.7+(order==='defend'?wall:toPlayer)*(order==='protect'?2:.8)-priority-(i===focus?28:0);
   if(score<best){best=score;target=i;}
  }
  if(target>=0){
   const gap=w.gap(ally,target);
   for(const key of support?[]:['R','Q','W','E'] as SkillKey[]){
    const a=g.ability(key);if(!a?.effects||!g.canCast(key))continue;
    const radius=a.botRadius??5;
    const pureSupport=a.effects.every(e=>e.type==='heal_self'||e.type==='heal_bastion'||e.type==='shield'||e.type==='invulnerable'||e.type==='zone'&&e.healAllies&&!e.amount);
    if(pureSupport||a.botUse==='defend')continue;
    if(a.botUse==='escape'&&hp(ally)<.35&&gap<=radius){
     out.push({t:'cast',key,p:1});return out;
    }
    if(['aoe','target'].includes(a.botUse??'')&&gap<=radius){
     out.push({t:'cast',key,x:w.x[target],y:w.y[target],p:1});break;
    }
   }
   if(g.focusedEnemy()!==target)out.push({t:'attack',target,p:1});
  }else if(order!=='defend'&&w.alive[player]&&w.dist(ally,player)>(order==='protect'?3:5)){
   out.push({t:'moveTo',x:w.x[player],y:w.y[player],p:1});
  }else if(order!=='defend'&&g.focusedEnemy()>=0){
   out.push({t:'move',dx:0,dy:0,p:1});
  }else if(order==='defend'&&w.dist(ally,b)>10){
   out.push({t:'moveTo',x:w.x[b]+4,y:w.y[b],p:1});
  }
  return out;
 }finally{g.view(back);}
}
