import { afterEach, expect, it } from 'vitest';
import { Game, type Command } from '../src/index';
import { legacyContent, persist, resume, savedRun, stopTracking, store, track } from '../../debug-view/src/save';
import { appendRun, balanceRankId, localRanking, type RunEntry } from '../../debug-view/src/history';

afterEach(() => { stopTracking(); store().removeItem('lb_run_v1'); });
it('opens a v7 campaign deterministically and can save/continue it again on its old balance', async () => {
  const opts={difficulty:'nightmare',waves:20,legacyBalance:true};
  const direct=new Game(811,'warrior',legacyContent,opts);direct.campaignTerrainThroughTick=460;
  const cmds:[number,Command][]=[[0,{t:'callWave'}],[14,{t:'moveTo',x:1,y:6}],[90,{t:'learn',key:'Q'}]];
  for(let i=0;i<460;i++){for(const [tick,c] of cmds)if(tick===direct.tick)direct.push(c);direct.step();}
  store().setItem('lb_run_v1',JSON.stringify({v:1,build:269835977,seed:811,hero:'warrior',...opts,legacyBalance:undefined,endless:false,tick:460,wave:direct.wave,level:direct.hero.level,savedAt:10,cmds}));
  expect(savedRun()?.compatible).toBe(true);
  const replay=await resume(()=>{});
  expect(replay?.difficultyId).toBe('nightmare');
  expect(replay?.stateHash()).toBe(direct.stateHash());
  persist(true);
  expect((await resume(()=>{}))?.stateHash()).toBe(direct.stateHash());
});
it('keeps old and new personal scores under distinct balance rules',()=>{
  const old:RunEntry={id:'old',hero:'warrior',difficulty:'normal',mode:'solo',chapter:1,wave:50,won:true,level:3,kills:20,at:460,seconds:40};
  const key=balanceRankId('normal',false);
  const rows=appendRun([old],{...old,id:'new',difficulty:key,wave:21,won:false});
  expect(localRanking(rows,{difficulty:key,mode:'solo',chapter:1}).map(x=>x.id)).toEqual(['new']);
  expect(localRanking(rows,{difficulty:'normal',mode:'solo',chapter:1}).map(x=>x.id)).toEqual(['old']);
});

it('keeps the exact v8 expedition rules when resuming and saving an expedition with Lera',async()=>{
 const id='priorhero123',expedition={id,bonus:[{str:0,agi:0,int:0}]};
 const direct=new Game(503,'lera',undefined,{difficulty:'normal',expedition,expeditionHeroTuning:false});
 const fresh=new Game(503,'lera',undefined,{difficulty:'normal',expedition});
 expect(fresh.expeditionHeroTuning).toBe(true);
 expect(fresh.hero.def).not.toEqual(direct.hero.def);
 expect(fresh.heroClassOf(0)).toBe(direct.heroClassOf(0));
 expect(new Game(503,'lera').hero.def).toEqual(direct.hero.def);
 const cmds:[number,Command][]=[[0,{t:'callWave'}],[20,{t:'learn',key:'W'}],[55,{t:'cast',key:'W',x:1,y:15}],[85,{t:'moveTo',x:2,y:9}]];
 for(let i=0;i<460;i++){for(const [tick,c] of cmds)if(tick===direct.tick)direct.push(c);direct.step();}
 const key='lb_expedition_run_v1';
 store().setItem(key,JSON.stringify({v:1,build:2178102133,seed:503,hero:'lera',difficulty:'normal',expedition,endless:false,tick:460,wave:direct.wave,level:direct.hero.level,savedAt:10,cmds}));
 try {
  const restored=await resume(()=>{},true);
  expect(restored?.expeditionHeroTuning).toBe(false);
  expect(restored?.stateHash()).toBe(direct.stateHash());
  persist(true);
  expect((await resume(()=>{},true))?.stateHash()).toBe(direct.stateHash());
 } finally {store().removeItem(key);}
});

it('continues a v9 tuned expedition and can save a dodge in the same run',async()=>{
 const id='rollsaveme',expedition={id,bonus:[{str:0,agi:0,int:0}]};
 const opts={difficulty:'normal',expedition};
 const old=new Game(503,'lera',undefined,opts);
 const cmds:[number,Command][]=[[0,{t:'callWave'}],[20,{t:'learn',key:'W'}],[30,{t:'cast',key:'W',x:1,y:15}]];
 for(let i=0;i<120;i++){for(const [tick,c] of cmds)if(tick===old.tick)old.push(c);old.step();}
 const key='lb_expedition_run_v1';
 store().setItem(key,JSON.stringify({v:1,build:3682988999,seed:503,hero:'lera',...opts,expeditionHeroTuning:true,endless:false,tick:120,wave:old.wave,level:old.hero.level,savedAt:10,cmds}));
 try {
  const restored=await resume(()=>{},true);
  expect(restored?.expeditionHeroTuning).toBe(true);
  expect(restored?.stateHash()).toBe(old.stateHash());
  restored!.push({t:'dodge'});restored!.run(8);persist(true);
  const resumed=await resume(()=>{},true);
  expect(resumed?.dodgeCooldown).toBeGreaterThan(7);
  expect(resumed?.stateHash()).toBe(restored?.stateHash());
 } finally {store().removeItem(key);}
});

it('migrates an existing current-build command log without changing past movement, then routes future orders',async()=>{
 const h='warrior',seed=1071,opts={seed,hero:h,difficulty:'normal',endless:false,chapter:1,waves:50};
 const old=new Game(seed,h,undefined,opts);old.campaignTerrainThroughTick=100000;track(old,opts);
 old.push({t:'moveTo',x:-18,y:2});old.run(130);persist(true);
 const data=JSON.parse(store().getItem('lb_run_v1')!);delete data.campaignTerrainThroughTick;
 store().setItem('lb_run_v1',JSON.stringify(data));stopTracking();
 const restored=await resume(()=>{});expect(restored?.stateHash()).toBe(old.stateHash());expect(restored?.campaignTerrainThroughTick).toBe(130);
 restored!.push({t:'moveTo',x:30,y:14});restored!.run(160);expect(restored!.terrainRouted).toBe(true);persist(true);
 const again=await resume(()=>{});expect(again?.stateHash()).toBe(restored?.stateHash());expect(again?.campaignTerrainThroughTick).toBe(130);
});
