import {expect,it} from 'vitest';
import {Game} from '../src';

function scenario(story:boolean,leave:boolean){
 const g=new Game(18,'warrior'),w=g.w,h=g.heroId;
 const matron=g.spawnEnemyAt('bog_matron',21,1),dog=g.spawnEnemyAt('hound',26,3),raider=g.spawnEnemyAt('raider',26,-1);
 if(story)g.storyBog={id:matron,gen:w.gen[matron],snareUntil:0};
 w.x[h]=26;w.y[h]=1;
 for(const id of [matron,dog,raider]){w.speed[id]=0;w.atkCd[id]=999;w.hp[id]=w.maxHp[id]=5000;}
 let seen=false;
 for(let n=0;n<280;n++){
  g.events=[];g.step();
  const t=g.telegraphs().find(x=>x.r===3.35);
  if(t){w.x[dog]=t.x+1.85;w.y[dog]=t.y;w.x[raider]=t.x;w.y[raider]=t.y+2.1;}
  if(t&&!seen){seen=true;if(leave)g.push({t:'move',dx:0,dy:-1});}
  if(g.events.some(e=>e.t==='enemyAbility'&&e.id===matron&&e.ability==='marked_strike')){
   return {dog:w.slowT[dog],raider:w.slowT[raider],player:w.slowT[h],cue:g.storyBog?.snareUntil??0};
  }
 }
 throw Error('No Matron attack');
}
it('bogs down only hounds in the story mark when the hero baits it and exits',()=>{
 const lured=scenario(true,true),stood=scenario(true,false),ordinary=scenario(false,true);
 expect(lured.dog).toBeGreaterThan(2.8);
 expect(lured.raider).toBe(0);
 expect(lured.player).toBe(0);
 expect(lured.cue).toBeGreaterThan(0);
 expect(stood.dog).toBe(0);
 expect(stood.player).toBeGreaterThan(0);
 expect(ordinary.dog).toBe(0);
});
