import {Game} from '@lb/core';import {botCommands} from './bot';
for(const hero of ['necromancer','druid','shaman','sokol','archer'])for(const policy of ['baseline','explicit']){
 const g=new Game(223,hero,undefined,{difficulty:'normal',waves:50,campaignSoloV6:true,campaignDifficultyRevision:true});
 g.nextWaveIn=1e6;g.hero.autoLearn=false;const w=g.w,h=g.heroId;w.x[h]=20;w.y[h]=20;
 const e=g.spawnEnemyAt('raider',20+w.range[h]+3,20);w.speed[e]=0;w.dmg[e]=0;w.hp[e]=w.maxHp[e]=1e7;g.refreshGrid();
 const start={gap:w.gap(h,e),range:w.range[h],heroX:w.x[h],heroY:w.y[h],hp:w.hp[e],commands:botCommands(g)};
 let idle=0,replaced=0;
 for(let i=0;i<100;i++){let cmds=botCommands(g);if(cmds.some(c=>c.t==='move'&&!c.dx&&!c.dy)){
  idle++;if(policy==='explicit'){cmds=cmds.map(c=>c.t==='move'&&!c.dx&&!c.dy?{t:'attack',target:e}:c);replaced++;}
 }for(const cmd of cmds)g.push(cmd);g.step();g.events.length=0;}
 console.log(JSON.stringify({hero,policy,start,end:{gap:w.gap(h,e),heroX:w.x[h],heroY:w.y[h],enemyHp:w.hp[e]},idle,replaced,damage:start.hp-w.hp[e]}));
}
