import {afterEach,expect,it} from 'vitest';
import {Game,readExpedition,MANA_DRAUGHT,MANA_BELT_MAX,MANA_BELT_COOLDOWN,expeditionGearPaths} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {purchasePreview} from '../../debug-view/src/purchasePreview';
import {appendRun,readHistory,type RunEntry} from '../../debug-view/src/history';
const old={id:'manabelt1',bonus:[{str:0,agi:0,int:0}],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const,heroBalance:1 as const};
const revision={...old,manaBelt:1 as const};
function game(hero='mage',newer=true){const g=new Game(41,hero,undefined,{expedition:newer?revision:old});g.nextWaveIn=1e8;g.gold=1e5;g.w.x[g.heroId]=g.c.map.bastion.x;g.w.y[g.heroId]=g.c.map.bastion.y;g.refreshGrid();return g;}
afterEach(()=>clearSave(true));
it('all heroes can buy two paid potions alongside nine real gear slots, never a free extra charge',()=>{
 for(const id of Object.keys(game().c.heroes)){
  const g=game(id),paths=expeditionGearPaths(g.c.items,id);
  for(const path of paths)expect(g.buy(path[0].id,true)).toBe(true);
  const before=g.hero.items.slice(),gold=g.gold,it=g.item(MANA_DRAUGHT)!;
  expect(purchasePreview(g,it).destination).toBe('belt');
  expect(g.buy(MANA_DRAUGHT,true)).toBe(true);expect(g.buy(MANA_DRAUGHT,true)).toBe(true);expect(g.buy(MANA_DRAUGHT,true)).toBe(false);
  expect(g.hero.items).toEqual(before);expect(g.manaDraughts()).toBe(MANA_BELT_MAX);expect(g.gold).toBe(gold-2*it.price!);expect(purchasePreview(g,it).block).toBe('stack');
 }
});
it('restores actual mana over five seconds, prevents overlap, and forbids remote restock',()=>{
 const g=game(),w=g.w,h=g.heroId;g.buy(MANA_DRAUGHT,true);g.buy(MANA_DRAUGHT,true);g.mana=0;
 w.x[h]=35;w.y[h]=30;g.refreshGrid();g.wave=10;(g as any).startFinal();expect(g.raidSupplyWindow()).toBe(true);
 expect(g.buy(MANA_DRAUGHT,true)).toBe(false);
 g.push({t:'manaDraught'});g.step();expect(g.manaDraughts()).toBe(1);expect(g.mana).toBeLessThan(50);
 g.push({t:'manaDraught'});g.step();expect(g.manaDraughts()).toBe(1);
 g.run(Math.ceil(5/g.dt));expect(g.mana).toBeGreaterThan(200);expect(g.itemCds[MANA_DRAUGHT]).toBeGreaterThan(0);
 g.run(Math.ceil(MANA_BELT_COOLDOWN/g.dt));g.mana=0;g.push({t:'manaDraught'});g.step();expect(g.manaDraughts()).toBe(0);
 const legacy=game('mage',false);expect(legacy.buy(MANA_DRAUGHT,true)).toBe(true);expect(legacy.hero.items).toContain(MANA_DRAUGHT);legacy.mana=0;legacy.push({t:'manaDraught'});legacy.step();expect(legacy.hero.stacks[MANA_DRAUGHT]).toBe(1);
});
it('validates version for solo normal expeditions only and replays paid stock with exact state',async()=>{
 expect(readExpedition({...revision,heroBalance:undefined},1)?.manaBelt).toBeUndefined();
 expect(readExpedition({...revision,bonus:[old.bonus[0],old.bonus[0]]},2)?.manaBelt).toBeUndefined();
 const meta={seed:41,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition:revision};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);
 g.push({t:'buy',item:MANA_DRAUGHT,plaza:true});g.step();g.push({t:'callWave'});g.run(40);persist(true);
 const restored=await resume(()=>{},true);expect(restored?.manaBelt).toBe(true);expect(restored?.manaDraughts()).toBe(g.manaDraughts());expect(restored?.stateHash()).toBe(g.stateHash());
 const entry:RunEntry={id:'testmana22',hero:'mage',difficulty:'exp22-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:50,won:true,at:1,seconds:100};
 expect(readHistory(JSON.stringify({version:1,runs:appendRun([] ,entry)}))).toHaveLength(1);
 expect(readHistory(JSON.stringify({version:1,runs:[{...entry,mode:'solo'}]}))).toHaveLength(0);
});

const limited={...revision,manaBelt:2 as const};
it('new expedition allowance is two successful paid purchases total, not two free refills; older v22 saves retain restocking',()=>{
 const g=new Game(41,'mage',undefined,{expedition:limited}),w=g.w,h=g.heroId;
 g.gold=1e4;g.nextWaveIn=1e8;w.x[h]=g.c.map.bastion.x;w.y[h]=g.c.map.bastion.y;g.refreshGrid();
 expect(g.manaDraughtAllowance()).toBe(2);const gold=g.gold;
 expect(g.buy(MANA_DRAUGHT,true)).toBe(true);expect(g.manaDraughtAllowance()).toBe(1);
 expect(g.buy(MANA_DRAUGHT,true)).toBe(true);expect(g.manaDraughtAllowance()).toBe(0);
 expect(g.gold).toBe(gold-100);
 g.mana=0;g.push({t:'manaDraught'});g.step();
 expect(g.manaDraughts()).toBe(1);expect(g.manaDraughtAllowance()).toBe(0);
 expect(g.buy(MANA_DRAUGHT,true)).toBe(false);expect(g.gold).toBe(gold-100);
 expect(purchasePreview(g,g.item(MANA_DRAUGHT)!).block).toBe('supply');
 const legacy=game();legacy.buy(MANA_DRAUGHT,true);legacy.buy(MANA_DRAUGHT,true);legacy.mana=0;legacy.push({t:'manaDraught'});legacy.step();
 expect(legacy.manaDraughtAllowance()).toBeNull();expect(legacy.buy(MANA_DRAUGHT,true)).toBe(true);
});
it('new allowance survives the real command-log replay and separate journal rank; failed purchase pays nothing',async()=>{
 expect(readExpedition(limited,1)?.manaBelt).toBe(2);
 expect(readExpedition({...limited,manaBelt:3},1)?.manaBelt).toBeUndefined();
 const meta={seed:41,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition:limited};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);
 g.push({t:'buy',item:MANA_DRAUGHT,plaza:true});g.step();g.push({t:'buy',item:MANA_DRAUGHT,plaza:true});g.step();
 expect(g.manaDraughtAllowance()).toBe(0);const gold=g.gold;g.push({t:'buy',item:MANA_DRAUGHT,plaza:true});g.step();expect(g.gold).toBe(gold);
 persist(true);const restored=await resume(()=>{},true);expect(restored?.manaDraughtAllowance()).toBe(0);expect(restored?.manaDraughts()).toBe(2);expect(restored?.stateHash()).toBe(g.stateHash());
 const old:RunEntry={id:'testmana22',hero:'mage',difficulty:'exp22-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:50,won:true,at:1,seconds:100};
 expect(readHistory(JSON.stringify({version:1,runs:[old,{...old,id:'testmana23',difficulty:'exp23-normal'}]}))).toHaveLength(2);
 expect(readHistory(JSON.stringify({version:1,runs:[{...old,difficulty:'exp23-normal',mode:'expedition-coop'}]}))).toHaveLength(0);
});
