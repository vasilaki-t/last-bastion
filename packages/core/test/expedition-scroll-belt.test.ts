import {afterEach,it,expect} from 'vitest';
import {content} from '@lb/content';
import {Game,emptyBonus,RETURN_SCROLL,RETURN_CHANNEL,RETURN_COOLDOWN,ITEM_SLOTS,EQUIPMENT_STYLES,expeditionGearPaths,readExpedition} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const base={id:'scrollbelt01',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:1 as const};
const fresh={...base,scrollBelt:1 as const};
afterEach(()=>clearSave(true));
it('all 66 real hero loadouts can buy five return scrolls with nine equipped items without removing any',()=>{
 for(const hero of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES){
  const g=new Game(44,hero,undefined,{expedition:fresh});g.gold=10000;g.nextWaveIn=1e6;
  const starter=expeditionGearPaths(content.items,hero,style).map(p=>p[0].id);
  for(const id of starter)expect(g.buy(id,true),hero+' '+style+' '+id).toBe(true);
  expect(g.hero.items).toHaveLength(ITEM_SLOTS);const before=g.hero.items.slice(),stats={...g.stats},gold=g.gold;
  for(let i=0;i<5;i++)expect(g.buy(RETURN_SCROLL,true)).toBe(true);
  expect(g.gold).toBe(gold-5*80);expect(g.buy(RETURN_SCROLL,true)).toBe(false);expect(g.returnScrolls()).toBe(5);expect(g.hero.items).toEqual(before);expect(g.stats).toEqual(stats);
  g.w.x[g.heroId]=40;g.w.y[g.heroId]=-20;expect(g.buy(RETURN_SCROLL,true)).toBe(false);
  g.push({t:'returnScroll'});g.step();g.push({t:'moveTo',x:41,y:-20});g.step();expect(g.returnScrolls()).toBe(5);expect(g.returnAt).toBe(0);
  g.hero.stacks[RETURN_SCROLL]=1;g.push({t:'returnScroll'});g.step();g.run(Math.ceil(RETURN_CHANNEL/g.dt)+1);
  expect(g.inPlaza()).toBe(true);expect(g.returnScrolls()).toBe(0);expect(g.hero.items).toEqual(before);expect(g.itemCds[RETURN_SCROLL]).toBeGreaterThan(RETURN_COOLDOWN-1);
 }
});
it('old saves keep their slot rules; new recorded commands restore pouch and exact hash; invalid rule rejected',async()=>{
 expect(readExpedition({...fresh,soloBalance:undefined},1)?.scrollBelt).toBeUndefined();
 expect(readExpedition({...fresh,scrollBelt:2},1)?.scrollBelt).toBeUndefined();
 for(const expedition of [base,fresh]){
  const meta={seed:78,hero:'warrior',difficulty:'normal',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);
  const gold=g.gold;g.push({t:'buy',item:RETURN_SCROLL,plaza:true});g.step();g.run(20);persist(true);
  const r=await resume(()=>{},true);expect(r?.scrollBelt).toBe(expedition===fresh);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.returnScrolls()).toBe(1);expect(r?.hero.items.includes(RETURN_SCROLL)).toBe(expedition===base);expect(g.gold).toBe(gold-80);clearSave(true);
 }
});
it('pouch charges are per-player and mixed into the new lockstep hash; journal separates revisions and party sizes',()=>{
 const expedition={...fresh,bonus:[emptyBonus(),emptyBonus()],party:1 as const,bond:1 as const,groupCurve:1 as const,soloBalance:undefined};
 const a=new Game(1,'mage',undefined,{expedition,coop:['mage','warrior']}),b=new Game(1,'mage',undefined,{expedition,coop:['mage','warrior']});
 a.push({t:'buy',item:RETURN_SCROLL,p:1,plaza:true});b.push({t:'buy',item:RETURN_SCROLL,p:1,plaza:true});a.step();b.step();expect(a.stateHash()).toBe(b.stateHash());expect(a.returnScrolls()).toBe(0);
 a.view(1);expect(a.returnScrolls()).toBe(1);a.hero.stacks[RETURN_SCROLL]=2;expect(a.stateHash()).not.toBe(b.stateHash());
 const row:RunEntry={id:'old',hero:'mage',difficulty:'exp11-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const solo=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true),party=expeditionBalanceRankId('normal',true,true,true,true,true,true,true,true,false,true);
 expect(solo).toBe('exp12-normal');expect(party).toBe('exp13-normal');
 let rows=appendRun([row],{...row,id:'new',difficulty:solo});rows=appendRun(rows,{...row,id:'two',difficulty:party,mode:'expedition-coop',partySize:2,protected:20});rows=appendRun(rows,{...row,id:'three',difficulty:party,mode:'expedition-coop',partySize:3});
 const read=readHistory(JSON.stringify({version:1,runs:rows}));expect(read).toHaveLength(4);expect(localRanking(read,{mode:'expedition',chapter:1,difficulty:solo}).map(r=>r.id)).toEqual(['new']);expect(localRanking(read,{mode:'expedition-coop',chapter:1,difficulty:party,partySize:2}).map(r=>r.id)).toEqual(['two']);
});
