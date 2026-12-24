import {content} from '@lb/content';
import {Game,ITEM_SLOTS,KIND,type Command} from '@lb/core';
import {newBot,botCommands} from './bot';
const tier=process.argv[2]??'normal',variant=process.argv[3]??'current',size=Number(process.argv[4]??2);
const cases=[{seed:1337,roster:['warrior','mage','niva','roma']},{seed:1373,roster:['vera','ravna','engineer','saira']}];
for(const {seed,roster} of cases){
 const heroes=roster.slice(0,size),g=new Game(seed,heroes[0],undefined,{coop:heroes,autoLearn:true,difficulty:tier,waves:50,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true});
 if(g.playerCount!==size||!g.campaignDifficultyRevision||g.campaignSoloV5||g.campaignSoloV6)throw Error('not actual fixed V4 co-op');
 const bots=heroes.map((_,p)=>newBot(content.strategies.find(s=>s.id===(p===0?'fortress':'balanced'))!,seed+p,false,false,variant==='current'));
 const rows=heroes.map((hero,p)=>({hero,p,route:[] as string[],purchaseGold:0,purchases:0,failed:0,upgrades:0,damage:0,casts:0}));
 for(let p=0;p<size;p++){g.view(p);rows[p].route=g.equipmentRoute().map(x=>x.id);}g.view(0);
 const ids=g.heroIds(),snapshots:unknown[]=[];let wave=-1;
 while(g.state==='playing'&&g.tick<130000){
   if(g.wave!==wave){wave=g.wave;if(wave%10===0||wave>=45)snapshots.push({wave,hp:g.w.hp[g.bastionId],tick:g.tick,gold:rows.map((_,p)=>{g.view(p);return g.gold;})});g.view(0);}
   if(g.tick%10===0)for(let p=0;p<size;p++){g.view(p);for(const cmd of botCommands(g,bots[p]))g.push({...cmd,p} as Command);}g.view(0);
   g.step();
   for(const e of g.events){
     const p='p' in e&&Number.isInteger(e.p)?e.p as number:0, row=rows[p];
     if(e.t==='bought'&&g.item(e.what.replace(/\+$/,''))){row.purchaseGold+=e.cost;row.purchases++;}
     if(e.t==='buyFailed'&&g.item(e.what.replace(/\+$/,'')))row.failed++;
     if(e.t==='upgraded')row.upgrades++;
     if(e.t==='cast')row.casts++;
     if(e.t==='damage'&&g.w.kind[e.target]===KIND.enemy){const owner=ids.indexOf(e.source);if(owner>=0)rows[owner].damage+=e.amount;}
   }
   g.events.length=0;
 }
 const players=rows.map((r,p)=>{g.view(p);const equip=g.hero.items.filter(x=>!g.item(x)?.consumable);return {...r,level:g.hero.level,gold:g.gold,equip,routeCount:r.route.filter(x=>equip.includes(x)).length,paid:bots[p].spent,levels:g.hero.itemLevels};});g.view(0);
 console.log(JSON.stringify({seed,size,tier,variant,heroes,outcome:g.state,wave:g.wave,tick:g.tick,bastionHp:g.w.hp[g.bastionId],bastionMax:g.w.maxHp[g.bastionId],review:g.battleReview(),players,snapshots}));
}
