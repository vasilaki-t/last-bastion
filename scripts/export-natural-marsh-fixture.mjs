// Reconstructed independent route and storage driver after 203 reset; actual core sources.
import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const dir='packages/core/src/',urls=new Map();
function module(name){if(urls.has(name))return urls.get(name);let code=ts.transpileModule(fs.readFileSync(dir+name+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;for(const dep of new Set([...code.matchAll(/(?:from\s+|import\s*)['"]\.\/([^'"]+)['"]/g)].map(x=>x[1])))code=code.replaceAll("'./"+dep+"'",JSON.stringify(module(dep))).replaceAll('"./'+dep+'"',JSON.stringify(module(dep)));const u='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(name,u);return u;}
const gm=await import(module('forgottenLands')),df=await import(module('forgottenDeadForestCombat')),cm=await import(module('forgottenCrystalMinesCombat')),marsh=await import(module('forgottenCursedMarshCombat')),frost=await import(module('forgottenFrostMountainsCombat')),world=await import(module('forgottenWinterWorld')),save=await import(module('forgottenWinterStorage')),oldSave=await import(module('forgottenWorldSave')),geo=await import(module('forgottenRegionalCombat')),dm=await import(module('forgottenDeadForestMissions')),cmm=await import(module('forgottenCrystalMinesMissions')),mm=await import(module('forgottenCursedMarshMissions')),fm=await import(module('forgottenFrostMountainsMissions'));
const maps=[(await import(module('forgottenDeadForestMap'))).DEAD_FOREST_MAP,(await import(module('forgottenCrystalMinesMap'))).CRYSTAL_MINES_MAP,(await import(module('forgottenCursedMarshMap'))).CURSED_MARSH_MAP,(await import(module('forgottenFrostMountainsMap'))).FROST_MOUNTAINS_MAP],da=df.FL_DF_COMBAT_ADAPTER,ca=cm.FL_CM_COMBAT_ADAPTER,ma=marsh.FL_MARSH_COMBAT_ADAPTER,fa={...frost.FL_FROST_COMBAT_ADAPTER,ready:true};
assert.equal(frost.FL_FROST_COMBAT_ADAPTER.ready,false);assert.equal(maps[3].ready,false);
const all={...gm,...df,...oldSave,...dm,...geo,map:maps[0],expect:(actual)=>({toBe:x=>assert.equal(actual,x),toBeDefined:()=>assert.notEqual(actual,undefined),toBeLessThanOrEqual:x=>assert(actual<=x),toBeGreaterThanOrEqual:x=>assert(actual>=x),toBeGreaterThan:x=>assert(actual>x),toMatchObject:x=>{for(const k in x)assert.deepEqual(actual[k],x[k])},toEqual:x=>assert.deepEqual(actual,x)})};
let src=fs.readFileSync('packages/core/test/forgotten-deadforest-engine.test.ts','utf8');src=src.slice(0,src.indexOf("it('actual Green campaign")).replace(/^import .*$/gm,'');const compiled=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;const g=new Function(...Object.keys(all),compiled+';const green=naturalGreen();walk(green,FL_HOME,1);return green;')(...Object.values(all));
const raw=gm.serializeForgottenLands(g),data=new Map([[gm.FORGOTTEN_SAVE_KEY,raw]]),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
let o=save.flOpenWinterStorage(store,da,ca,ma,fa);assert(o.ok);let sess=o.session;
function commit(cap,dest,adapter=fa){const result=save.flCommitWinterStorage(store,sess,sess.world.revision,cap,da,ca,ma,adapter,dest);assert(result.ok,JSON.stringify(result));sess=result.session;o=save.flOpenWinterStorage(store,da,ca,ma,fa);assert(o.ok);assert.deepEqual(o.session.world,sess.world);assert(world.flReadWinterWorld(data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY),da,ca,ma,fa));return sess.world;}
function proof(){const w=world.flReadWinterWorld(data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY),da,ca,ma,fa);return !!w?.regions.marsh&&ma.necromancerClaimed(w.regions.marsh);}
commit({region:'green',state:g},'deadforest');
const routeConfigs=[{id:'deadforest',api:df,p:'flDf',mission:dm.flDfMissionGoal,boss:'ancientEnt',read:df.flReadDeadForest,spend:df.flDfSpendSoul},{id:'crystal',api:cm,p:'flCm',mission:cmm.flCmMissionGoal,boss:'stoneTitan',read:cm.flReadCrystalMines,spend:cm.flCmSpendSoul},{id:'marsh',api:marsh,p:'flMarsh',mission:mm.flMarshMissionGoal,boss:'necromancer',read:marsh.flReadCursedMarsh,spend:marsh.flMarshSpendSoul},{id:'winter',api:frost,p:'flFrost',mission:fm.flFrostMissionGoal,boss:'frostDragon',read:frost.flReadFrostMountains,spend:frost.flFrostSpendSoul}];
function tick(cfg,s,h,target,unlock=false){cfg.api[cfg.p+'Step'](s,h,target,unlock);assert(cfg.read(s),'invalid local '+cfg.id+' '+s.tick);}
function walk(cfg,s,h,point,range=1,unlock=false){for(let n=0;geo.flGridDistance(s.hero,point)>range&&n<500;n++){const p=cfg.api[cfg.p+'Path'](s,point,range)[0];assert(p,'no path '+cfg.id);assert(cfg.api[cfg.p+'Move'](s,p));tick(cfg,s,h,undefined,unlock);}assert(geo.flGridDistance(s.hero,point)<=range);}
const counts=[];
for(let i=0;i<routeConfigs.length;i++){
 const cfg=routeConfigs[i],map=maps[i],s=structuredClone(sess.world.regions[cfg.id]),h=structuredClone(sess.world.hero),deaths=h.deaths;let ticks=0,winds=0,last=0,ambush=0,checked=0,preKill=false;const unlock=cfg.id==='winter'&&proof();
 const merchant=map.objects.find(o=>o.id===map.id+':merchant');walk(cfg,s,h,merchant.p,2,unlock);while(h.pots<9&&cfg.api[cfg.p+'Buy'](s,h,'potion')){}
 function step(goal){
  const target=goal.kind==='mob'?s.mobs.find(m=>m.id===goal.id):[...map.objects,...map.sites].find(o=>o.id===goal.id);assert(target);
  const range=goal.kind==='mob'?Math.max(...h.slots.filter(Boolean).map(k=>gm.FL_WEAPONS[k].range)):1;
  if(h.hp<gm.flMaxHp(h)*.45)cfg.api[cfg.p+'Potion'](h);
  const boss=s.mobs.find(m=>m.kind===cfg.boss);
  if(boss.pending?.cells.some(p=>geo.flGridDistance(p,s.hero)===0)){
   const d=[[1,0],[-1,0],[0,1],[0,-1]].find(([x,y])=>cfg.api[cfg.p+'Grid'](s).walkable({x:s.hero.x+x,y:s.hero.y+y})&&!boss.pending.cells.some(p=>p.x===s.hero.x+x&&p.y===s.hero.y+y));if(d&&s.tick%gm.flMoveInterval(h)===0)assert(cfg.api[cfg.p+'Move'](s,{x:s.hero.x+d[0],y:s.hero.y+d[1]}));
  }else if(goal.kind!=='mob'&&geo.flGridDistance(s.hero,target.p)<=1)assert(cfg.api[cfg.p+'InteractResource'](s,h,goal.id,unlock),goal.id);
  else if(s.tick%gm.flMoveInterval(h)===0){const p=cfg.api[cfg.p+'Path'](s,target.p,range,goal.kind==='mob')[0];if(p)assert(cfg.api[cfg.p+'Move'](s,p));}
  tick(cfg,s,h,goal.kind==='mob'?goal.id:undefined,unlock);
  if(boss.cycle>last){last=boss.cycle;winds++;if(boss.pending?.id==='spiritAmbush')ambush++;}
  for(const m of cfg.api[cfg.p+'Available'](s)){assert(map.walkable(m.p,cfg.api[cfg.p+'Gates'](s)));checked++;}
  if(!s.completed&&cfg.id!=='winter'){assert.equal(h.stats.lifesteal,0);if(cfg.id==='marsh'){const prev=h.souls;assert(!marsh.flMarshSpendSoul(s,h,'lifesteal'));assert.equal(h.souls,prev);}}
  if(!s.completed&&(cfg.id==='marsh'||cfg.id==='winter')&&s.kills[cfg.boss]===1&&!preKill){preKill=true;const forged=structuredClone(h);if(cfg.id==='marsh')forged.stats.lifesteal=1;else forged.unlockedSlots=4;const r=save.flCommitWinterStorage(store,sess,sess.world.revision,{region:cfg.id,local:s,hero:forged},da,ca,ma,fa);assert(!r.ok&&r.reason==='candidate');commit({region:cfg.id,local:s,hero:h});}
 }
 while(!s.completed&&ticks++<20000){const optional=cfg.id==='marsh'&&(mm.flMarshOptionalGoal(s,'village')||mm.flMarshOptionalGoal(s,'crypt'))||cfg.id==='winter'&&(fm.flFrostOptionalGoal(s,'cache')||fm.flFrostOptionalGoal(s,'cavern'));step(optional||cfg.mission(s));}
 assert(s.completed);if(cfg.id==='crystal'){walk(cfg,s,h,merchant.p,2);assert(cm.flCmBuy(s,h,'hammer'));assert(cm.flCmEquip(h,2,'hammer'));}
 if(cfg.id==='marsh'){assert(preKill&&h.stats.lifesteal===1&&h.unlockedSlots===3);assert.equal(s.kills.cryptWarden,1);}
 if(cfg.id==='winter'){assert(preKill&&h.unlockedSlots===4&&h.stats.lifesteal===1);assert.equal(s.kills.frostDragon,1);assert.equal(s.kills.cavernWarden,1);walk(cfg,s,h,merchant.p,2,true);assert(frost.flFrostBuy(s,h,'axe'));assert(frost.flFrostEquip(h,3,'axe'));}
 walk(cfg,s,h,map.home,1,unlock);const cap={region:cfg.id,local:s,hero:h};
 if(cfg.id==='marsh'){const locked=save.flCommitWinterStorage(store,sess,sess.world.revision,cap,da,ca,ma,frost.FL_FROST_COMBAT_ADAPTER,'winter');assert(!locked.ok&&locked.candidateReason==='locked');}
 counts.push({id:cfg.id,tick:s.tick,deaths:h.deaths-deaths,winds,ambush,checked,rank:h.stats.lifesteal});
 if(cfg.id==='marsh'){
  const earned=commit(cap);assert(earned.activeRegion==='marsh');assert(ma.necromancerClaimed(earned.regions.marsh));assert.equal(earned.hero.unlockedSlots,3);assert.equal(earned.hero.stats.lifesteal,1);assert.equal(earned.hero.slots[2],'hammer');
  const exact=data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY);assert.deepEqual(JSON.parse(exact),earned);assert(world.flReadWinterWorld(exact,da,ca,ma,fa));fs.writeFileSync('natural-marsh-complete-v2.json',exact+'\n');
  const legacy=JSON.parse(exact);delete legacy.regions.marsh.contracts;const legacyRaw=JSON.stringify(legacy);assert.deepEqual(world.flReadWinterWorld(legacyRaw,da,ca,ma,fa),earned);fs.writeFileSync('natural-marsh-complete-v2-bookless.json',legacyRaw+'\n');
  const older=JSON.parse(legacyRaw);delete older.regions.marsh.landmarks;const olderRaw=JSON.stringify(older),normalized=world.flReadWinterWorld(olderRaw,da,ca,ma,fa);assert(normalized);assert.deepEqual(normalized.hero,earned.hero);const oldLocal=structuredClone(earned.regions.marsh);oldLocal.landmarks=[];assert.deepEqual(normalized.regions.marsh,oldLocal);fs.writeFileSync('natural-marsh-complete-v2-bookless-landmarkless.json',olderRaw+'\n');
  console.log('NATURAL MARSH FIXTURE',JSON.stringify({revision:earned.revision,activeRegion:earned.activeRegion,hero:{hp:earned.hero.hp,gold:earned.hero.gold,xp:earned.hero.xp,souls:earned.hero.souls,crystals:earned.hero.crystals,ore:earned.hero.ore,wood:earned.hero.wood,pots:earned.hero.pots,slots:earned.hero.slots,lifesteal:earned.hero.stats.lifesteal},claims:earned.regions.marsh.claimed,landmarks:earned.regions.marsh.landmarks,stage:earned.regions.marsh.stage}));
  process.exit(0);
 }else commit(cap,i<3?routeConfigs[i+1].id:'marsh');
}
console.log('NATURAL FIVE STORAGE',counts);
const frostSaved=JSON.stringify(sess.world.regions.winter);assert.equal(sess.world.hero.unlockedSlots,4);assert.deepEqual(sess.world.hero.slots.slice(0,4),['staff','sword','hammer','axe']);assert.equal(sess.world.hero.stats.lifesteal,1);
function verifyEquip(equip,h){const old=JSON.stringify(h);assert(!equip(h,3,'staff'));assert(!equip(h,4,'axe'));assert(!equip(h,0,null));assert.equal(JSON.stringify(h),old);assert(equip(h,3,null));assert(equip(h,3,'axe'));assert(h.weaponCd[3]>=1&&h.weaponCd[3]<=5);}
for(const [idx,dest,id] of [[2,'crystal','axe'],[1,'deadforest','staff'],[0,'green','hammer']]){
 const cfg=routeConfigs[idx],map=maps[idx],s=structuredClone(sess.world.regions[cfg.id]),h=structuredClone(sess.world.hero);assert(proof());
 verifyEquip(cfg.api[cfg.p+'Equip'],h);const merchant=map.objects.find(o=>o.id===map.id+':merchant');walk(cfg,s,h,merchant.p,2,true);
 const before=h.crystals,l=h.weaponLevels[id];assert(cfg.api[cfg.p+'Upgrade'](s,h,id));assert.equal(h.weaponLevels[id],l+1);assert.equal(h.crystals,before-l*4);
 const prev=h.souls;assert(cfg.id==='marsh'?marsh.flMarshSpendSoul(s,h,'lifesteal'):cfg.spend(h,'lifesteal',proof()));assert.equal(h.souls,prev-5);
 walk(cfg,s,h,map.home,1,true);commit({region:cfg.id,local:s,hero:h},dest);console.log('RETURN EQUIP/UPGRADE',cfg.id,id,h.weaponLevels[id],h.stats.lifesteal,h.slots.slice(0,4));
}
const restored=world.flRestoreWinterWorldGreen(sess.world,da,ca,ma,fa);assert(restored&&restored.unlockedSlots===4&&proof());verifyEquip(gm.flEquip,restored);
const smith=gm.FL_OBJECTS.find(o=>o.id==='smith');for(const p of gm.flPath(restored,restored.hero,smith.p,1)){assert(gm.flMove(restored,p));gm.flStep(restored,undefined,undefined,proof());}
const before=restored.crystals,l=restored.weaponLevels.sword;assert(gm.flUpgradeWeapon(restored,'sword'));assert.equal(restored.weaponLevels.sword,l+1);assert.equal(restored.crystals,before-l*4);
assert(gm.flSpendSoul(restored,'lifesteal',proof()));for(const p of gm.flPath(restored,restored.hero,gm.FL_HOME,1)){assert(gm.flMove(restored,p));gm.flStep(restored,undefined,undefined,proof());}
commit({region:'green',state:restored,pet:sess.world.hero.pet},'deadforest');console.log('RETURN EQUIP/UPGRADE green',restored.weaponLevels.sword,restored.stats.lifesteal,restored.slots.slice(0,4));
for(const [id,dest] of [['deadforest','crystal'],['crystal','marsh'],['marsh','winter']])commit({region:id,local:sess.world.regions[id],hero:sess.world.hero},dest);
assert.equal(JSON.stringify(sess.world.regions.winter),frostSaved);const cfg=routeConfigs[3],map=maps[3],s=structuredClone(sess.world.regions.winter),h=structuredClone(sess.world.hero);verifyEquip(frost.flFrostEquip,h);const merchant=map.objects.find(o=>o.id==='frost:merchant');walk(cfg,s,h,merchant.p,2,true);const n=h.crystals,j=h.weaponLevels.axe;assert(frost.flFrostUpgrade(s,h,'axe'));assert.equal(h.crystals,n-4*j);assert.equal(h.weaponLevels.axe,j+1);assert(frost.flFrostSpendSoul(s,h,'lifesteal',proof()));assert.equal(h.stats.lifesteal,6);
const rules=await import(module('forgottenCombatRules')),grid={width:10,height:10,walkable:p=>p.x>=0&&p.x<10&&p.y>=0&&p.y<10},actor={id:'four-check',p:{x:4,y:4},home:{x:4,y:4},hp:10000,cd:0},hit=[],tester=structuredClone(h);tester.weaponCd.fill(0);rules.flWeaponPhase(grid,{x:3,y:4},tester,[actor],gm.FL_WEAPONS,1,()=>gm.flLevel(tester),stat=>gm.flEffective(tester,stat),()=>gm.flEffective(tester,'critDamage'),()=>gm.flEffective(tester,'attackSpeed'),()=>{},'four-check',undefined,undefined,(_m,d)=>hit.push(d));assert.equal(hit.length,4);assert(tester.weaponCd.slice(0,4).every(v=>v>0));
walk(cfg,s,h,map.home,1,true);commit({region:'winter',local:s,hero:h});console.log('RETURN EQUIP/UPGRADE winter',h.weaponLevels.axe,h.stats.lifesteal,h.slots.slice(0,4),'4 independent hits',hit);
const final=structuredClone(sess.world);assert.equal(final.hero.unlockedSlots,4);assert.equal(final.hero.stats.lifesteal,6);assert.equal(final.hero.slots[4],null);
for(const mutation of [w=>w.hero.unlockedSlots=3,w=>w.hero.unlockedSlots=5,w=>w.hero.slots[4]='axe',w=>w.hero.slots[3]='staff',w=>w.hero.stats.lifesteal=0,w=>w.hero.weaponLevels.axe=6,w=>w.hero.weaponCd[3]=6]){const forged=structuredClone(final);mutation(forged);assert.equal(world.flReadWinterWorld(JSON.stringify(forged),da,ca,ma,fa),null);}
assert.equal(data.get(gm.FORGOTTEN_SAVE_KEY),raw);console.log('FIVE REGION ROUNDTRIP',final.revision,final.hero.weaponLevels,final.hero.slots,'forgery rejects 7 cases');
