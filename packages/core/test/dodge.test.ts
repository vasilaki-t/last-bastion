import {expect,it} from 'vitest';
import {DODGE_COOLDOWN,DODGE_DISTANCE,Game,KIND} from '../src';
const placed=(g:Game,x:number,y:number)=>{
 const w=g.w,h=g.heroId;w.x[h]=x;w.y[h]=y;return h;
};
it('dodges in the input direction without hitting, consuming an item or granting invulnerability',()=>{
 const g=new Game(4,'warrior'),w=g.w,h=placed(g,11,0),b=g.spawnEnemyAt('raider',20,1);
 w.speed[b]=0;w.range[b]=0;w.hp[b]=w.maxHp[b]=1e5;
 const gold=g.gold,mana=g.mana,hp=w.hp[h];
 g.push({t:'move',dx:1,dy:0});g.push({t:'dodge'});g.push({t:'move',dx:0,dy:0});
 const e=g.run(4);
 expect(w.x[h]-11).toBeCloseTo(DODGE_DISTANCE,2);
 expect(e.filter(x=>x.t==='dodged')).toHaveLength(1);
 expect(w.hp[b]).toBe(1e5);
 expect(g.gold).toBe(gold);expect(g.mana).toBeGreaterThanOrEqual(mana);
 expect(g.damage(h,100,b)).toBeGreaterThan(0);expect(w.hp[h]).toBeLessThan(hp);
 expect(g.dodgeCooldown).toBeCloseTo(DODGE_COOLDOWN-3*g.dt);
 g.push({t:'dodge'});expect(g.run(2).filter(x=>x.t==='dodged')).toHaveLength(0);
 expect(g.canDodge()).toBe(false);
 g.run(160);expect(g.canDodge()).toBe(true);
});
it('a roll cannot cross the Bastion wall and can be interrupted by a stun',()=>{
 const g=new Game(1,'warrior'),w=g.w,h=placed(g,8,0);
 g.push({t:'move',dx:-1,dy:0});g.push({t:'dodge'});g.push({t:'move',dx:0,dy:0});
 g.run(4);expect(w.x[h]).toBeGreaterThanOrEqual(g.c.map.bastion.radius+1.2+w.r[h]-.01);
 const k=new Game(3,'warrior'),a=placed(k,11,0);k.w.stun[a]=1;
 k.push({t:'dodge'});expect(k.run(1).some(x=>x.t==='dodged')).toBe(false);
 expect(k.dodgeCooldown).toBe(0);k.w.stun[a]=0;
 k.push({t:'dodge'});expect(k.run(1).some(x=>x.t==='dodged')).toBe(true);
 const y=k.w.y[a]; k.w.stun[a]=1;k.run(4);expect(k.w.y[a]).toBe(y);
});
it('can leave a boss ground mark before impact with a real dodge command',()=>{
 const g=new Game(4,'warrior'),w=g.w,h=placed(g,11,0);
 w.hp[h]=w.maxHp[h]=10000;
 const boss=g.spawnEnemyAt('storm_regent',17,0);w.speed[boss]=0;w.range[boss]=.01;
 let mark:ReturnType<Game['telegraphs']>[number]|undefined;
 for(let i=0;i<350 && !mark;i++){g.step();mark=g.telegraphs()[0];}
 expect(mark?.r).toBe(3.6);
 g.events.length=0;
 g.push({t:'move',dx:0,dy:1});g.push({t:'dodge'});g.push({t:'move',dx:0,dy:0});const e=g.run(30);
 expect(e.some(x=>x.t==='enemyAbility'&&x.ability==='marked_strike')).toBe(true);
 expect(e.some(x=>x.t==='damage'&&x.target===h&&x.source===boss)).toBe(false);
});
it('dodge cooldown is independent of teammates and plays identically at matching ticks',()=>{
 const settings={coop:['warrior','sokol'],expedition:{id:'dodgecoop',bonus:[{str:0,agi:0,int:0},{str:0,agi:0,int:0}]}};
 const a=new Game(191,'warrior',undefined,settings),b=new Game(191,'warrior',undefined,settings);
 for(const g of [a,b]){
   g.view(1);placed(g,11,0);g.push({t:'move',p:1,dx:1,dy:0});g.push({t:'dodge',p:1});
   g.run(18);expect(g.dodgeCooldown).toBeGreaterThan(7);
   g.view(0);expect(g.dodgeCooldown).toBe(0);
 }
 expect(a.stateHash()).toBe(b.stateHash());
});
it('numbered finale tracks only the original bosses, not recycled entity IDs',()=>{
 const g=new Game(81,'warrior',undefined,{waves:5}),w=g.w;
 for(let i=0;i<2500 && !g.finalStage;i++){
   if(g.wave<5 && i%20===0)g.push({t:'callWave'});
   for(let j=0;j<w.n;j++)if(w.alive[j]&&w.kind[j]===KIND.enemy)g.damage(j,1e9,g.heroId);
   g.step();g.events.length=0;
 }
 const markers=g.finalBossMarkers();expect(markers.map(x=>x.number)).toEqual([1,2,3,4]);
 expect(markers.every(x=>x.alive)).toBe(true);
 const first=markers[0].id;g.waitingBosses.delete(first);g.damage(first,1e10,g.heroId);
 expect(g.spawnEnemyAt('raider',56,1)).toBe(first);
 expect(g.finalBossMarkers()[0].alive).toBe(false);
});

it('Niva heals an ally who stays in her grove, not an ally outside the circle or the Bastion',()=>{
 const g=new Game(81,'niva',undefined,{coop:['niva','sokol','vera']});
 const w=g.w,[niva,near,far]=g.heroIds();
 w.x[niva]=10;w.y[niva]=0;w.x[near]=12;w.y[near]=0;w.x[far]=22;w.y[far]=0;
 for(const id of [niva,near,far])w.hp[id]-=300;
 g.hero.skills.W=1;g.mana=g.maxMana();w.hp[g.bastionId]-=100;
 const hNear=w.hp[near],hFar=w.hp[far],hWall=w.hp[g.bastionId];
 g.push({t:'cast',key:'W',p:0});g.run(70);
 expect(w.hp[near]-hNear).toBeGreaterThan(45);
 expect(w.hp[far]-hFar).toBeLessThan(20);
 expect(w.hp[g.bastionId]).toBe(hWall);
});
