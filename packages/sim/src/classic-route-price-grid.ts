import {Game,EQUIPMENT_STYLES} from '@lb/core';
import {content} from '@lb/content';
for(const hero of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES){
 let carry:ReturnType<Game['carryOut']>|undefined;
 for(let chapter=1;chapter<=5;chapter++){
  const g=new Game(1601,hero,undefined,{chapter,carry,waves:50,difficulty:'normal',campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true});g.equipmentStyle=style;g.gold=1e9;
  const start=g.gold,route=g.equipmentRoute(),ids=route.map(i=>i.id),paid=[] as {id:string;cost:number}[];
  for(const i of route.filter(i=>!g.hero.items.includes(i.id))){const before=g.gold;if(!g.buy(i.id,true,ids))throw Error('quote route failed');paid.push({id:i.id,cost:before-g.gold});}
  if(g.hero.items.length!==9||!ids.every(id=>g.hero.items.includes(id)))throw Error('route not complete');
  console.log(JSON.stringify({hero,style,chapter,price:start-g.gold,paid,route:ids}));carry=g.carryOut();
 }
}
