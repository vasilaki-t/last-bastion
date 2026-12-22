import {afterEach,describe,expect,it} from 'vitest';
import {Game,AUTO_GEAR_INTERVAL,ITEM_SLOTS,BOOTS,type AutoGearConfig} from '../src';
import {content} from '@lb/content';
import {bossGold,enemyCount,isElite,killGold,waveBonus} from '@lb/economy';
import {clearSave,persist,resume,track} from '../../debug-view/src/save';
const atPlaza=(g:Game)=>{const {w,heroId:h}=g;w.x[h]=g.c.map.bastion.x;w.y[h]=g.c.map.bastion.y;g.nextWaveIn=1e9;g.refreshGrid();};
const interval=(g:Game)=>Math.ceil(AUTO_GEAR_INTERVAL/g.dt)+1;
const enable=(g:Game,style:AutoGearConfig['style']='balanced',reserve:AutoGearConfig['reserve']=1)=>{g.push({t:'autoGear',config:{style,reserve}});g.step();};
afterEach(()=>clearSave());
describe('deterministic opt-in quartermaster',()=>{
  it('is off by default; ignores invalid settings and does nothing outside the plaza',()=>{
    const g=new Game(10,'warrior');atPlaza(g);g.gold=1000;g.run(20);expect(g.hero.items).toEqual([]);
    g.push({t:'autoGear',config:{style:'balanced',reserve:3} as never});g.step();expect(g.autoGear).toBeNull();
    g.w.x[g.heroId]=g.c.map.size/2-1;g.w.y[g.heroId]=g.c.map.size/2-1;g.refreshGrid();enable(g);g.run(interval(g)*3);
    expect(g.hero.items).toEqual([]);expect(g.gold).toBe(1000);
    atPlaza(g);g.run(interval(g));expect(g.hero.items.length).toBeGreaterThan(0);
    g.push({t:'autoGear',config:null});g.step();const before=g.gold;g.run(interval(g)*3);expect(g.gold).toBe(before);expect(g.autoGear).toBeNull();
  });
  it('uses actual purchase prices and never spends the repair reserve',()=>{
    const g=new Game(10,'mage');atPlaza(g);
    const cfg={style:'balanced',reserve:2} as const;
    g.gold=g.bastionPrice('repair')!*2;enable(g,cfg.style,cfg.reserve);expect(g.hero.items).toEqual([]);
    const reserve=g.autoGearQuote().reserve;expect(reserve).toBe(g.gold);
    g.gold=8000;
    for(let i=0;i<14;i++){
      const q=g.autoGearQuote(),before=g.gold;g.run(interval(g));
      if(q.choice)expect(g.gold).toBeGreaterThanOrEqual(q.reserve);
      expect(g.gold).toBeLessThanOrEqual(before);
    }
    expect(g.hero.items.length).toBeGreaterThan(1);
    expect(g.hero.backpack).toEqual([]);
    expect(g.hero.items.filter(id=>BOOTS.has(id)).length).toBeLessThanOrEqual(1);
  });
  it('builds nine distinct items for all 22 heroes on every five maps using actual buys',()=>{
    for(const hero of Object.keys(content.heroes))for(let chapter=1;chapter<=5;chapter++){
      const g=new Game(1,hero,undefined,{chapter});atPlaza(g);g.gold=1e8;enable(g);
      g.run(interval(g)*10);
      expect(g.hero.items.sort(),hero+':'+chapter).toEqual(g.equipmentRoute().map(i=>i.id).sort());
      expect(g.hero.items.length).toBe(ITEM_SLOTS);expect(g.hero.backpack).toHaveLength(0);
    }
  });
  it('keeps the automatic nine-slot route affordable with normal cleared-wave income and carries upgrades forward',()=>{
    for(const hero of Object.keys(content.heroes))for(const style of ['balanced','assault','guardian'] as const){
      let carry:ReturnType<Game['carryOut']>|undefined;
      for(let ch=1;ch<=5;ch++){
        const g:Game=new Game(71,hero,undefined,{chapter:ch,carry});atPlaza(g);enable(g,style);g.equipmentStyle=style;
        const ids=g.equipmentRoute().map(i=>i.id),ec=g.c.economy;
        for(let w=1;w<=30&&ids.some(id=>!g.hero.items.includes(id));w++){
          g.wave=w;
          g.gold+=(g.chapter.goldMult??1)*(enemyCount(w,ec)*killGold(w,1,isElite(w,ec),ec)+waveBonus(w,ec)+bossGold(w,ec));
          for(let i=0;i<12&&g.autoGearQuote().choice;i++)g.run(interval(g));
        }
        expect([...g.hero.items].sort(),hero+' '+style+' chapter '+ch).toEqual([...ids].sort());
        expect(g.hero.backpack).toHaveLength(0);carry=g.carryOut();
      }
    }
  },20000);
  it('honors the two alternative styles, protects manually equipped slots and upgrades worn goals',()=>{
    for(const style of ['assault','guardian'] as const){
      const g=new Game(1,'mage');atPlaza(g);g.gold=1e7;enable(g,style,0);
      g.run(interval(g)*10);g.equipmentStyle=style;
      expect(g.hero.items.sort()).toEqual(g.equipmentRoute().map(i=>i.id).sort());
      g.run(interval(g)*12);expect(Object.values(g.hero.itemLevels).some(n=>n>1)||Object.values(g.hero.reforges??{}).some(n=>(n??0)>0)).toBe(true);
    }
    const g=new Game(1,'warrior');atPlaza(g);g.hero.items=['boots','dagger','tunic','leather_armor','hood','knight_shield','troll_heart','wind_boots','ravna_buckle'];g.hero.itemLevels.ravna_buckle=3;g.gold=1e7;
    const before=g.hero.items.slice();enable(g);
    g.run(interval(g)*5);expect(g.hero.items).toContain('ravna_buckle');expect(g.hero.itemLevels.ravna_buckle).toBeGreaterThanOrEqual(3);
    expect(g.hero.items.length).toBe(ITEM_SLOTS);expect(g.hero.backpack).toHaveLength(0);expect(g.hero.items.filter(id=>BOOTS.has(id)).length).toBeLessThanOrEqual(before.filter(id=>BOOTS.has(id)).length);
  });
  it('keeps auto gear independent per player and carries settings between chapters',()=>{
    const a=new Game(71,'warrior',undefined,{coop:['warrior','mage']});
    const b=new Game(71,'warrior',undefined,{coop:['warrior','mage']});
    for(const g of [a,b]){
      for(let p=0;p<2;p++){g.view(p);atPlaza(g);g.gold=20000;}
      g.push({t:'autoGear',p:0,config:{style:'assault',reserve:2}});g.push({t:'autoGear',p:1,config:{style:'guardian',reserve:1}});
      g.run(interval(g)*4);
    }
    expect(a.stateHash()).toBe(b.stateHash());
    a.view(0);expect(a.autoGear).toEqual({style:'assault',reserve:2});const first=a.hero.items.slice();
    a.view(1);expect(a.autoGear).toEqual({style:'guardian',reserve:1});expect(a.hero.items).not.toEqual(first);
    a.push({t:'autoGear',config:null,p:1});a.run(interval(a));
    const carried=a.carryOut(),next=new Game(72,'warrior',undefined,{coop:['warrior','mage'],chapter:2,carry:carried});
    next.view(0);expect(next.autoGear).toEqual({style:'assault',reserve:2});next.view(1);expect(next.autoGear).toBeNull();
  });
  it('replays the new command deterministically without changing old saves',async()=>{
    const meta={seed:27,hero:'warrior',difficulty:'normal',endless:false,waves:20};
    const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);
    g.push({t:'autoGear',config:{style:'balanced',reserve:1}});g.push({t:'callWave'});
    g.run(250);persist(true);
    const restored=await resume(()=>{});expect(restored?.stateHash()).toBe(g.stateHash());expect(restored?.autoGear).toEqual(g.autoGear);expect(restored?.hero.items).toEqual(g.hero.items);
  });
});
