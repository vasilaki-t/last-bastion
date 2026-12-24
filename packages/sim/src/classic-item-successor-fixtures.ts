import {Game} from '@lb/core';
import {pickLoadoutBuy} from '../../debug-view/src/quickBuy';
import {track,persist,store,clearSave} from '../../debug-view/src/save';
import {writeFileSync} from 'node:fs';
const base={seed:1541,difficulty:'normal',waves:50,endless:false,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true};
for(const hero of ['warrior','mage']){
 let carry:ReturnType<Game['carryOut']>|undefined;
 for(let chapter=1;chapter<=5;chapter++){
  const meta={...base,hero,chapter,carry},g=new Game(meta.seed,hero,undefined,meta);g.gold=1e7;
  if(chapter===2||chapter===5){
   const before=pickLoadoutBuy(g,'forge')!;
   const rawCarry=g.carryOut(); // prior earned item state from controlled real shop trades, not game progression.
   const m={...meta,carry:rawCarry},restore=new Game(meta.seed,hero,undefined,m);track(restore,m);persist(true);writeFileSync('research/'+hero+'-ch'+chapter+'.json',store().getItem('lb_run_v1')!);clearSave();
   writeFileSync('research/'+hero+'-ch'+chapter+'-expected.json',JSON.stringify(before));console.log(hero,chapter,before.item.id,before.replacement,before.cost);
  }
  const route=g.equipmentRoute();
  for(const item of route.filter(x=>!g.hero.items.includes(x.id)))if(!g.buy(item.id,true,route.map(x=>x.id)))throw Error('actual buy failed');
  for(const item of route.filter(x=>x.levels))while((g.hero.itemLevels[item.id]??1)<item.levels!.max)if(!g.buy(item.id,true))throw Error('upgrade failed');
  carry=g.carryOut();
 }
}
