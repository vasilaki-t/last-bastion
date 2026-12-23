import {afterEach,expect,it} from 'vitest';
import {content,expeditionDifficulty,expeditionCurvePressure} from '@lb/content';
import {bossGold,enemyCount,isElite,killGold,waveBonus} from '@lb/economy';
import {Game,BOOTS,ITEM_SLOTS,EQUIPMENT_STYLES,expeditionGearPaths,AUTO_GEAR_INTERVAL,readExpedition,type EquipmentStyle} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const empty={str:0,agi:0,int:0};
const old={id:'gearrevision1',bonus:[empty],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const};
const next={...old,gear:1 as const};
function game(hero:string,style:EquipmentStyle='balanced',revised=true){
 const g=new Game(14,hero,undefined,{expedition:revised?next:old}),w=g.w,h=g.heroId;
 g.nextWaveIn=1e8;w.x[h]=g.c.map.bastion.x;w.y[h]=g.c.map.bastion.y;g.refreshGrid();g.equipmentStyle=style;return g;
}
const interval=(g:Game)=>Math.ceil(AUTO_GEAR_INTERVAL/g.dt)+1;
afterEach(()=>clearSave(true));
it('all 22 heroes and 3 styles have nine distinct legal affordable paths',()=>{
 for(const hero of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES){
  const paths=expeditionGearPaths(content.items,hero,style),label=hero+' '+style;
  expect(paths.length,label).toBe(9);
  const ids=paths.flat().map(i=>i.id);expect(new Set(ids).size,label).toBe(ids.length);
  expect(paths.map(p=>p[0]).filter(i=>BOOTS.has(i.id))).toHaveLength(1);
  expect(paths.reduce((n,p)=>n+p[0].price!,0),label).toBeLessThanOrEqual(2700);
  for(const path of paths){expect(path[0].recipe,label).toBeUndefined();expect(path[0].mods).toBeDefined();
   for(let k=1;k<path.length;k++)expect(path[k].recipe?.components,label).toContain(path[k-1].id);}
 }
});
it('fills all nine with real purchases, then upgrades in-place for all 66 builds',()=>{
 for(const hero of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES){
  const g=game(hero,style),paths=expeditionGearPaths(content.items,hero,style);
  const price=paths.reduce((n,p)=>n+p[0].price!,0),reserve=g.bastionPrice('repair')!;g.gold=price+reserve;
  g.push({t:'autoGear',config:{style,reserve:1}});g.run(interval(g)*10);
  expect(g.hero.items.sort(),hero+' '+style).toEqual(paths.map(p=>p[0].id).sort());expect(g.gold).toBe(reserve);
  g.gold=1e7;g.run(interval(g)*34);
  expect(g.hero.items.sort(),hero+' '+style).toEqual(paths.map(p=>p[p.length-1].id).sort());
  expect(g.hero.items).toHaveLength(ITEM_SLOTS);expect(g.hero.backpack).toHaveLength(0);
  expect(g.hero.items.filter(id=>BOOTS.has(id))).toHaveLength(1);
  expect(Object.values(g.hero.reforges??{}).some(n=>(n??0)>0)).toBe(true);
 }
},20000);
it('nine starters affordable from cleared-wave income with 40% of income held for other spending and repair reserve',()=>{
 for(const hero of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES){
  const g=game(hero,style);g.push({t:'autoGear',config:{style,reserve:1}});g.step();
  const ec=g.c.economy;let wave=0;
  for(wave=1;wave<=10&&g.hero.items.length<9;wave++){
   g.wave=wave;
   g.gold+=Math.floor(.6*(enemyCount(wave,ec)*killGold(wave,1,isElite(wave,ec),ec)+waveBonus(wave,ec)+bossGold(wave,ec)));
   for(let k=0;k<10&&g.autoGearQuote().choice;k++)g.run(interval(g));
  }
  expect(g.hero.items.length,hero+' '+style+' wave '+wave).toBe(9);
  expect(g.gold).toBeGreaterThanOrEqual(g.autoGearQuote().reserve);
 }
});
it('protected slots and manual items cannot be consumed by automatic recipe upgrades',()=>{
 const g=game('warrior'),paths=expeditionGearPaths(content.items,'warrior');
 g.gold=1e6;
 for(const p of paths)expect(g.buy(p[0].id,true)).toBe(true);
 const q=g.expeditionGearQuote('balanced',1).choice!;expect(q.kind).toBe('goal');
 const pre=g.hero.items.slice(),plan=g.recipePlan(q.item,q.keep);
 expect(plan.use).toHaveLength(1);expect(q.keep).toHaveLength(8);expect(g.buy(q.item.id,true,q.keep)).toBe(true);
 expect(g.hero.items).toHaveLength(9);
 expect(g.hero.items.filter(i=>pre.includes(i))).toHaveLength(8);
 const other=game('mage');other.gold=1e6;other.hero.items=['iron_helm','dagger','tunic','leather_armor','hood','knight_shield','troll_heart','wind_boots','ravna_buckle'];
 other.hero.itemLevels.ravna_buckle=3;
 other.push({t:'autoGear',config:{style:'balanced',reserve:0}});other.run(interval(other)*16);
 expect(other.hero.items).toContain('ravna_buckle');expect(other.hero.itemLevels.ravna_buckle).toBe(3);expect(other.hero.items).toHaveLength(9);expect(other.hero.backpack).toHaveLength(0);
});
it('the second boot family purchase is rejected without charge, but an actual recipe upgrade is legal',()=>{
 const g=game('warrior');g.gold=10000;expect(g.buy('boots',true)).toBe(true);
 expect(g.buy('wind_boots',true)).toBe(true);const money=g.gold;
 expect(g.buy('pilgrim_boots',true)).toBe(false);expect(g.gold).toBe(money);
 expect(g.events.some(e=>e.t==='buyFailed'&&e.reason==='boots')).toBe(true);
 expect(g.buy('tempest_boots',true)).toBe(true);expect(g.hero.items.filter(id=>BOOTS.has(id))).toEqual(['tempest_boots']);
 const prior=game('warrior','balanced',false);prior.gold=10000;expect(prior.buy('wind_boots',true)).toBe(true);expect(prior.buy('pilgrim_boots',true)).toBe(true);
});
it('old and new command logs retain rules and rank, with per-player auto gear isolated',async()=>{
 expect(readExpedition({...old,roles:undefined,gear:1},1)?.gear).toBeUndefined();
 for(const expedition of [old,next]){
  const meta={seed:24,hero:'vera',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'autoGear',config:{style:'guardian',reserve:0}});g.push({t:'callWave'});g.run(300);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.gear).toBe(expedition===next?1:undefined);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.hero.items).toEqual(g.hero.items);clearSave(true);
 }
 const a=new Game(9,'vera',undefined,{expedition:{...next,bonus:[empty,empty]},coop:['vera','mage']});
 for(let p=0;p<2;p++){a.view(p);a.w.x[a.heroId]=0;a.w.y[a.heroId]=0;a.gold=3000;}a.nextWaveIn=1e8;
 a.push({t:'autoGear',config:{style:'guardian',reserve:1},p:0});a.push({t:'autoGear',config:{style:'assault',reserve:1},p:1});a.run(interval(a)*12);
 a.view(0);expect(a.hero.items).toHaveLength(9);const items=a.hero.items.slice(),hash=a.stateHash();a.view(1);expect(a.hero.items).toHaveLength(9);expect(a.hero.items).not.toEqual(items);expect(a.stateHash()).toBe(hash);
 const prev:RunEntry={id:'old',hero:'vera',difficulty:'exp5-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const key=expeditionBalanceRankId('normal',true,true,true,true),rows=readHistory(JSON.stringify({version:1,runs:appendRun([prev],{...prev,id:'new',difficulty:key,at:2})}));
 expect(rows.length).toBe(2);expect(localRanking(rows,{difficulty:key,mode:'expedition',chapter:1})[0].id).toBe('new');
});

it('accepts remote gear delivery only during an all-sleeping finale with no adds',()=>{
 const g=game('warrior'),w=g.w,h=g.heroId;w.x[h]=35;w.y[h]=30;g.gold=1e5;g.wave=10;g.refreshGrid();
 expect(g.gearSupplyOpen()).toBe(false);expect(g.expeditionGearQuote('balanced',0).choice).toBeNull();
 (g as any).startFinal();g.refreshGrid();expect(g.raidSupplyWindow()).toBe(true);expect(g.atShop('forge',true)).toBe(true);expect(g.atShop('bastion',true)).toBe(false);
 const q=g.expeditionGearQuote('balanced',0).choice!;expect(g.buy(q.item.id,true,q.keep)).toBe(true);
 const add=g.spawnEnemyAt('raider',33,30);g.refreshGrid();expect(g.raidSupplyWindow()).toBe(false);expect(g.expeditionGearQuote('balanced',0).choice).toBeNull();
 g.damage(add,1e9,h);expect(g.raidSupplyWindow()).toBe(true);
 const b=g.finalBossMarkers()[0].id;g.waitingBosses.delete(b);expect(g.raidSupplyWindow()).toBe(false);
 const prior=game('warrior','balanced',false);prior.wave=10;prior.w.x[prior.heroId]=35;prior.w.y[prior.heroId]=30;(prior as any).startFinal();expect(prior.gearSupplyOpen()).toBe(false);
});

it('gear revision has explicit fixed difficulty peaks, previous roles retain their old curve',()=>{
 const prior=game('warrior','balanced',false),newer=game('warrior');
 prior.wave=newer.wave=10;
 expect(prior.diff.enemyHp).toBeCloseTo(3.25);expect(newer.diff.enemyHp).toBeCloseTo(3.40);
 for(const route of ['meadow','winter','ash','swamp','desert'])for(let wave=1;wave<=10;wave++){
  const p=Object.entries(expeditionDifficulty).map(([id,base])=>expeditionCurvePressure(base,id,wave,route,true,true,true));
  for(let i=1;i<p.length;i++){expect(p[i].enemyHp).toBeGreaterThan(p[i-1].enemyHp);expect(p[i].enemyDmg).toBeGreaterThan(p[i-1].enemyDmg);}
 }
});

it('previews exactly the next legal base purchase on all 66 builds without changing state or allowing a remote buy',()=>{
 for(const hero of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES){
  const g=game(hero,style),w=g.w,h=g.heroId;g.gold=3000;
  for(let k=0;k<4;k++){const q=g.expeditionGearQuote(style,1).choice!;expect(g.buy(q.item.id,true,q.keep)).toBe(true);}
  const base=g.expeditionGearQuote(style,1),x=w.x[h],y=w.y[h];expect(base.choice).not.toBeNull();
  w.x[h]=35;w.y[h]=30;g.refreshGrid();const hash=g.stateHash(),gold=g.gold,items=g.hero.items.slice();
  expect(g.expeditionGearQuote(style,1).choice).toBeNull();expect(g.expeditionGearPreview(style,1)).toEqual(base);
  expect(g.stateHash()).toBe(hash);expect(g.gold).toBe(gold);expect(g.hero.items).toEqual(items);
  const q=base.choice!;expect(g.buy(q.item.id,true,q.keep)).toBe(false);expect(g.gold).toBe(gold);
  w.x[h]=x;w.y[h]=y;g.refreshGrid();expect(g.expeditionGearQuote(style,1)).toEqual(base);expect(g.buy(q.item.id,true,q.keep)).toBe(true);
  expect(g.gold).toBe(gold-q.cost);expect(g.gold).toBeGreaterThanOrEqual(base.reserve);
 }
});

it('one-tap final supply uses real protected-slot purchases and respects budget/reserve across all 66 builds',()=>{
 for(const hero of Object.keys(content.heroes))for(const style of EQUIPMENT_STYLES){
  const g=game(hero,style);g.wave=10;g.gold=15000;(g as any).startFinal();g.refreshGrid();
  const before=g.gold,quote=g.expeditionGearQuote(style,2),prepared=g.prepareFinalGear(style,2,quote.budget);
  expect(prepared.count,hero+' '+style).toBeGreaterThan(0);expect(prepared.cost).toBe(before-g.gold);expect(g.gold).toBeGreaterThanOrEqual(quote.reserve);
  expect(g.hero.items).toHaveLength(9);expect(g.hero.backpack).toHaveLength(0);expect(g.hero.items.filter(i=>BOOTS.has(i))).toHaveLength(1);
  expect(g.expeditionGearQuote(style,2).choice).toBeNull();
  const active=g.finalBossMarkers()[0].id;g.waitingBosses.delete(active);g.gold=1e5;
  expect(g.prepareFinalGear(style,0,10000)).toEqual({count:0,cost:0});
 }
},20000);
it('caps batch at explicit authorized cost and never consumes unrelated manual items',()=>{
 const g=game('warrior');g.wave=10;g.gold=1e5;(g as any).startFinal();g.refreshGrid();
 const choice=g.expeditionGearQuote('balanced',1).choice!,before=g.gold;
 expect(g.prepareFinalGear('balanced',1,choice.cost-1)).toEqual({count:0,cost:0});expect(g.gold).toBe(before);
 const one=g.prepareFinalGear('balanced',1,choice.cost);expect(one).toEqual({count:1,cost:choice.cost});expect(g.hero.items).toContain(choice.item.id);
 g.hero.items=['iron_helm','dagger','tunic','leather_armor','hood','knight_shield','troll_heart','wind_boots','ravna_buckle'];g.hero.itemLevels.ravna_buckle=3;
 g.prepareFinalGear('balanced',1,10000);expect(g.hero.items).toContain('ravna_buckle');expect(g.hero.itemLevels.ravna_buckle).toBe(3);
});
