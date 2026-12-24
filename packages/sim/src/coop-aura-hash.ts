import {Game} from '@lb/core';
for(const n of [1,2,3,4]) {
 const g=new Game(1461,'mage',undefined,{...(n>1?{coop:Array(n).fill('mage')}:{ }),autoLearn:true,waves:50,campaignHeroTuning:true,campaignDifficultyRevision:true});
 const w=g.w, id=g.bastionId,ids=g.heroIds(),forge=g.c.map.shops.find(s=>s.id==='forge')!;
 const owner=n-1;
 g.view(owner);g.gold=10000;w.x[g.heroId]=forge.x;w.y[g.heroId]=forge.y; if(!g.buy('guardian_armor'))throw Error('buy');
 for(const [p,h] of ids.entries()){w.x[h]=p===owner?w.x[id]+w.r[id]+2:40+p;w.y[h]=0;}
 g.view(0);g.step();const armor=w.armor[id],enemy=g.spawnEnemyAt('catapult',0,26),before=w.hp[id];g.damage(id,100,enemy);const dealt=before-w.hp[id];g.push({t:'callWave',p:0});g.run(300);console.log(JSON.stringify({n,armor,dealt,hash:g.stateHash()}));
}
