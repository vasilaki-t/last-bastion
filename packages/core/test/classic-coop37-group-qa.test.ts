import {Game} from '../src';
import {expect,it} from 'vitest';
const compositions=[['warrior','mage','archer'],['archer','warrior','mage'],['shaman','saira','stoneguard','druid'],['druid','stoneguard','saira','shaman']];
it.each(compositions)('fixed classic37 aura max independent of local view with distinct heroes %s',(...heroes)=>{
 // vitest spreads each array into separate arguments; callbacks use ordered hero IDs.
 const n=heroes.length;
 const games=Array.from({length:n},()=>new Game(427,heroes[0],undefined,{coop:heroes,waves:50,difficulty:'normal',campaignDifficultyRevision:true,campaignHeroTuning:true,classicCoopAura37:true}));
 for(const [i,g] of games.entries()){
  const w=g.w,b=g.bastionId,ids=g.heroIds();for(const p of ids.keys()){g.view(p);g.gold=100000;w.x[ids[p]]=w.x[b]+w.r[b]+2;w.y[ids[p]]=p*1.4;}
  for(const [p,item] of [[1,'guardian_armor'],[2,'fortress_wall'],...(n===4?[[3,'guardian_armor']]:[])] as [number,string][]){g.view(p);expect(g.buy(item,true)).toBe(true);}
  g.view(i);g.step();expect(w.armor[b]).toBe(10);
  w.x[ids[2]]=45;g.step();expect(w.armor[b]).toBe(8);
  w.x[ids[1]]=45;if(n===4)w.x[ids[3]]=45;g.step();expect(w.armor[b]).toBe(5);
  g.run(100);expect(g.classicCoopAura37).toBe(true);
 }
 expect(new Set(games.map(g=>g.stateHash())).size).toBe(1);
});
