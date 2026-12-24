import {Game} from '@lb/core';
for(const n of [2,3,4])for(const owner of [0,n-1]){
 const g=new Game(1431,'mage',undefined,{coop:Array(n).fill('mage'),autoLearn:false,waves:50,campaignHeroTuning:true,campaignDifficultyRevision:true}),w=g.w,id=g.bastionId,ids=g.heroIds(),forge=g.c.map.shops.find(s=>s.id==='forge')!;
 g.view(owner);g.gold=10000;w.x[g.heroId]=forge.x;w.y[g.heroId]=forge.y;
 const before=g.gold;const bought=g.buy('guardian_armor');if(!bought||g.gold>=before||g.stats.bastionArmorAura!==3)throw Error('actual buy failed');
 for(const [p,h] of ids.entries()){w.x[h]=p===owner?w.x[id]+w.r[id]+2:40+p;w.y[h]=0;}
 g.view(0);g.step();
 console.log(JSON.stringify({n,owner,bought,paid:before-(g.view(owner),g.gold),armor:w.armor[id],base:g.c.bastion.armor,expected:g.c.bastion.armor+3}));
}
