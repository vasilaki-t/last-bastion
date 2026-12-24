import {expect,it} from 'vitest';
import {Game} from '../src';
import {classicAuraEligible,classicCoopRule,classicStartRuleValid} from '../../debug-view/src/classicLobby';
import {rankDifficultyName,readHistory,localRanking,type RunEntry} from '../../debug-view/src/history';
import {readPersonalRecords} from '../../debug-view/src/recordData';
const opts={autoLearn:true,waves:50,campaignHeroTuning:true,campaignDifficultyRevision:true};
function run(n:number,enabled:boolean,owner=n-1){
 const g=new Game(1461,'mage',undefined,{...opts,...(n>1?{coop:Array(n).fill('mage')}:{ }),classicCoopAura37:enabled});
 const w=g.w,id=g.bastionId,ids=g.heroIds(),forge=g.c.map.shops.find(s=>s.id==='forge')!;
 g.view(owner);g.gold=10000;w.x[g.heroId]=forge.x;w.y[g.heroId]=forge.y;expect(g.buy('guardian_armor')).toBe(true);
 for(const [p,h] of ids.entries()){w.x[h]=p===owner?w.x[id]+w.r[id]+2:40+p;w.y[h]=0;}
 g.view(0);g.step();const armor=w.armor[id],enemy=g.spawnEnemyAt('catapult',0,26),before=w.hp[id];g.damage(id,100,enemy);const dealt=before-w.hp[id];g.push({t:'callWave',p:0});g.run(300);return {armor,dealt,hash:g.stateHash(),enabled:g.classicCoopAura37};
}
it('actual paid aura is fair by player slot only on rules37; old actual replay hashes exact',()=>{
 const hashes=['7c481664','4cc60696','2454330f','8f249ac8'];
 for(const n of [1,2,3,4]){
  const legacy=run(n,false),fresh=run(n,true);expect(legacy.hash).toBe(hashes[n-1]);
  if(n===1){expect(fresh).toEqual(legacy);continue;}
  expect(legacy.armor).toBe(5);expect(fresh.armor).toBe(8);expect(fresh.dealt).toBeLessThan(legacy.dealt);expect(fresh.hash).not.toBe(legacy.hash);
  expect(run(n,true,0).armor).toBe(fresh.armor);expect(run(n,true).hash).toBe(fresh.hash);
 }
});
it('strongest nearby living ally aura only, no stacking, out-of-range and death excluded',()=>{
 const g=new Game(1481,'mage',undefined,{...opts,coop:['mage','mage','mage','mage'],classicCoopAura37:true}),w=g.w,id=g.bastionId,ids=g.heroIds(),forge=g.c.map.shops.find(s=>s.id==='forge')!;
 for(const [p,item,aura] of [[1,'guardian_armor',3],[2,'fortress_wall',5],[3,'guardian_armor',3]] as const){g.view(p);g.gold=100000;w.x[g.heroId]=forge.x;w.y[g.heroId]=forge.y;expect(g.buy(item)).toBe(true);expect(g.stats.bastionArmorAura).toBe(aura);}
 for(const [p,h] of ids.entries()){w.x[h]=p===0?40:w.x[id]+w.r[id]+2;w.y[h]=p;}
 g.view(0);g.step();expect(w.armor[id]).toBe(10);w.x[ids[2]]=40;g.step();expect(w.armor[id]).toBe(8);w.x[ids[1]]=40;g.damage(ids[3],1e9,-1);g.step();expect(w.armor[id]).toBe(5);
});
it('new rule opt-in only fixed classic50; all other modes and old construction remain unchanged',()=>{
 for(const extra of [{waves:30},{adaptive:true},{endless:true},{legacyBalance:true},{storyMap:new Game(1,'mage').c.map},{expedition:{id:'auraTest',bonus:[{str:0,agi:0,int:0},{str:0,agi:0,int:0}]}}]){
  const a=new Game(1,'mage',undefined,{...opts,coop:['mage','warrior'],...extra}),b=new Game(1,'mage',undefined,{...opts,coop:['mage','warrior'],...extra,classicCoopAura37:true});expect(b.classicCoopAura37).toBe(false);a.run(100);b.run(100);expect(b.stateHash()).toBe(a.stateHash());
 }
 const plan={difficulty:'normal',waves:50,endless:false,adaptive:false} as const;expect(classicAuraEligible(plan)).toBe(true);expect(classicAuraEligible({...plan,adaptive:true})).toBe(false);expect(classicCoopRule(false,false)).toBe(36);expect(classicCoopRule(true,true)).toBe(36);expect(classicCoopRule(true,false)).toBe(37);
 const start={rules:37,waves:50,endless:false,adaptive:false,campaignDifficultyRevision:true,players:['a','b']};expect(classicStartRuleValid(start)).toBe(true);for(const extra of [{rules:38},{waves:30},{adaptive:true},{expedition:{}},{players:['a']}])expect(classicStartRuleValid({...start,...extra})).toBe(false);expect(classicStartRuleValid({rules:36})).toBe(true);
});
it('separate rule37 group record only, historic coop records retained',()=>{
 const r:RunEntry={id:'new',hero:'mage',difficulty:'coop37-normal',mode:'coop',chapter:1,wave:50,level:9,kills:99,won:true,at:1,seconds:1,partySize:2};
 const old={...r,id:'old',difficulty:'v4-normal'},invalid={...r,id:'solo',mode:'solo',partySize:undefined};const rows=readHistory(JSON.stringify({version:1,runs:[r,old,invalid]}));expect(rows.map(x=>x.id).sort()).toEqual(['new','old']);expect(rankDifficultyName(r.difficulty)).toContain('37');expect(localRanking(rows,{difficulty:r.difficulty,mode:'coop',chapter:1,partySize:2}).map(x=>x.id)).toEqual(['new']);
 const rec={wave:50,level:9,kills:99,won:true,at:1};expect(Object.keys(readPersonalRecords(JSON.stringify({'mage|coop37-normal|p2c':rec,'mage|v4-normal|p2c':rec,'mage|coop37-normal|p1c':rec,'mage|coop37-normal|p2e':rec}))).sort()).toEqual(['mage|coop37-normal|p2c','mage|v4-normal|p2c']);
});
