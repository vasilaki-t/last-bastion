import {Game} from '@lb/core';
const g=new Game(1481,'mage',undefined,{coop:['mage','mage','mage','mage'],waves:50,campaignHeroTuning:true,campaignDifficultyRevision:true}),w=g.w,id=g.bastionId,ids=g.heroIds(),forge=g.c.map.shops.find(s=>s.id==='forge')!;
for(const [p,item,aura] of [[1,'guardian_armor',3],[2,'fortress_wall',5],[3,'guardian_armor',3]] as const){
 g.view(p);g.gold=100000;w.x[g.heroId]=forge.x;w.y[g.heroId]=forge.y;
 if(!g.buy(item)||g.stats.bastionArmorAura!==aura)throw Error('actual buy '+item+' '+g.stats.bastionArmorAura);
}
for(const [p,h] of ids.entries()){w.x[h]=p===0?40:w.x[id]+w.r[id]+2;w.y[h]=p;}
g.view(0);g.step();if(w.armor[id]!==10)throw Error('stack or lost aura '+w.armor[id]);
w.x[ids[2]]=40;g.step();if(w.armor[id]!==8)throw Error('out-of-range max');
w.x[ids[1]]=40;g.damage(ids[3],1e9,-1);g.step();if(w.armor[id]!==5)throw Error('dead aura');
console.log('max 5, then 3, then zero; no stacking/dead/out-of-range');
