// Fixed-rules solo benchmark. These are bot outcomes, not player win rates.
// Run one tier at a time: node --import tsx packages/sim/src/balance-check.ts <campaign|expedition> <easy|normal|hard|hell> [seeds, e.g. 701,719] [chapter-wave-count]
import { content, DIFFICULTY_IDS, WIN_TARGET } from '@lb/content';
import { Game } from '@lb/core';
import { newBot, botCommands } from './bot';

const mode = process.argv[2] ?? 'expedition';
const tier = DIFFICULTY_IDS.find(id=>id===(process.argv[3]??'normal'));
const seeds = (process.argv[4] ?? '701,719').split(',').map(Number);
const waves = Number(process.argv[5] ?? 50);
if (!tier || !['campaign','expedition'].includes(mode) || seeds.some(s=>!Number.isSafeInteger(s)||s<1) || ![20,30,50,75,100].includes(waves)) throw new Error('Invalid benchmark arguments');
const strategies = ['balanced','fortress'];
const rows: {hero:string;strategy:string;seed:number;outcome:string;wave:number;tick:number}[] = [];
for(const hero of Object.keys(content.heroes)) for(const seed of seeds) for(const strategy of strategies) {
  const g=new Game(seed,hero,undefined,{autoLearn:true,difficulty:tier,waves,adaptive:false,expeditionHeroTuning:process.env.BALANCE_ORIGINAL!== '1',campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,
    ...(mode==='expedition'?{expedition:{id:'benchmarkv2',bonus:[{str:0,agi:0,int:0}]}}:{})});
  const bot=newBot(content.strategies.find(x=>x.id===strategy)!,seed);
  while(g.state==='playing'&&g.tick<130000) {
    for(const cmd of botCommands(g,bot))g.push(cmd);
    g.step();g.events.length=0;
  }
  const row={hero,strategy,seed,outcome:g.state,wave:g.wave,tick:g.tick};
  rows.push(row);if(process.env.BALANCE_DETAIL==='1')console.log(JSON.stringify(row));
}
const wins=rows.filter(r=>r.outcome==='won').length, unfinished=rows.filter(r=>r.outcome==='playing').length;
console.log(JSON.stringify({mode,tier,waves:mode==='expedition'?10:waves,target:WIN_TARGET[tier],wins,total:rows.length,unfinished}));
