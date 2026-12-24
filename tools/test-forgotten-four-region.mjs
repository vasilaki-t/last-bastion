import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const dir='packages/core/src/',urls=new Map();
function module(name){if(urls.has(name))return urls.get(name);let code=ts.transpileModule(fs.readFileSync(dir+name+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;for(const dep of new Set([...code.matchAll(/(?:from\s+|import\s*)['"]\.\/([^'"]+)['"]/g)].map(x=>x[1])))code=code.replaceAll("'./"+dep+"'",JSON.stringify(module(dep))).replaceAll('"./'+dep+'"',JSON.stringify(module(dep)));const u='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(name,u);return u;}
const gm=await import(module('forgottenLands')),df=await import(module('forgottenDeadForestCombat')),cm=await import(module('forgottenCrystalMinesCombat')),marsh=await import(module('forgottenCursedMarshCombat')),world=await import(module('forgottenMarshWorld')),save=await import(module('forgottenMarshStorage')),oldSave=await import(module('forgottenWorldSave')),ws=await import(module('forgottenWorldStorage')),geo=await import(module('forgottenRegionalCombat')),dm=await import(module('forgottenDeadForestMissions')),cmm=await import(module('forgottenCrystalMinesMissions')),mm=await import(module('forgottenCursedMarshMissions'));
const maps=[(await import(module('forgottenDeadForestMap'))).DEAD_FOREST_MAP,(await import(module('forgottenCrystalMinesMap'))).CRYSTAL_MINES_MAP,(await import(module('forgottenCursedMarshMap'))).CURSED_MARSH_MAP],da=df.FL_DF_COMBAT_ADAPTER,ca=cm.FL_CM_COMBAT_ADAPTER;
assert.equal(marsh.FL_MARSH_COMBAT_ADAPTER.ready,true);assert.equal(maps[2].ready,true);const ma=marsh.FL_MARSH_COMBAT_ADAPTER;
const all={...gm,...df,...oldSave,...dm,...geo,map:maps[0],expect:(actual)=>({toBe:x=>assert.equal(actual,x),toBeDefined:()=>assert.notEqual(actual,undefined),toBeLessThanOrEqual:x=>assert(actual<=x),toBeGreaterThanOrEqual:x=>assert(actual>=x),toBeGreaterThan:x=>assert(actual>x),toMatchObject:x=>{for(const k in x)assert.deepEqual(actual[k],x[k])},toEqual:x=>assert.deepEqual(actual,x)})};
let src=fs.readFileSync('packages/core/test/forgotten-deadforest-engine.test.ts','utf8');src=src.slice(0,src.indexOf("it('actual Green campaign")).replace(/^import .*$/gm,'');const compiled=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;const g=new Function(...Object.keys(all),compiled+';const green=naturalGreen();walk(green,FL_HOME,1);return green;')(...Object.values(all));
const raw=gm.serializeForgottenLands(g),data=new Map([[gm.FORGOTTEN_SAVE_KEY,raw]]),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,v);}};
let o=save.flOpenMarshStorage(store,da,ca,ma);assert(o.ok);let sess=o.session;
function commit(cap,dest,adapter=ma){const result=save.flCommitMarshStorage(store,sess,sess.world.revision,cap,da,ca,adapter,dest);assert(result.ok,JSON.stringify(result));sess=result.session;o=save.flOpenMarshStorage(store,da,ca,ma);assert(o.ok);assert.deepEqual(o.session.world,sess.world);assert(world.flReadMarshWorld(data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY),da,ca,ma));return sess.world;}
commit({region:'green',state:g},'deadforest');
const routeConfigs=[{id:'deadforest',api:df,p:'flDf',mission:dm.flDfMissionGoal,boss:'ancientEnt',read:df.flReadDeadForest,spend:df.flDfSpendSoul},{id:'crystal',api:cm,p:'flCm',mission:cmm.flCmMissionGoal,boss:'stoneTitan',read:cm.flReadCrystalMines,spend:cm.flCmSpendSoul},{id:'marsh',api:marsh,p:'flMarsh',mission:mm.flMarshMissionGoal,boss:'necromancer',read:marsh.flReadCursedMarsh,spend:marsh.flMarshSpendSoul}];
function cfgStep(cfg,s,h,target,proof=false){cfg.api[cfg.p+'Step'](s,h,target,proof);assert(cfg.read(s),'invalid local '+cfg.id+' '+s.tick);}
function walk(cfg,s,h,point,range=1,proof=false){for(let n=0;geo.flGridDistance(s.hero,point)>range&&n<500;n++){const p=cfg.api[cfg.p+'Path'](s,point,range)[0];assert(p,'no path '+cfg.id);assert(cfg.api[cfg.p+'Move'](s,p));cfgStep(cfg,s,h,undefined,proof);}assert(geo.flGridDistance(s.hero,point)<=range);}
const counts=[];
for(let i=0;i<routeConfigs.length;i++){
 const cfg=routeConfigs[i],map=maps[i],s=structuredClone(sess.world.regions[cfg.id]),h=structuredClone(sess.world.hero),deaths=h.deaths;let ticks=0,winds=0,last=0,ambush=0,checked=0,preKill=false;
 const merchant=map.objects.find(o=>o.id===cfg.id+':merchant');walk(cfg,s,h,merchant.p,2);while(h.pots<9&&cfg.api[cfg.p+'Buy'](s,h,'potion')){}
 function step(goal){
  const t=goal.kind==='mob'?s.mobs.find(m=>m.id===goal.id):[...map.objects,...map.sites].find(m=>m.id===goal.id);assert(t);
  const range=goal.kind==='mob'?Math.max(...h.slots.filter(Boolean).map(k=>gm.FL_WEAPONS[k].range)):1;
  if(h.hp<gm.flMaxHp(h)*.45)cfg.api[cfg.p+'Potion'](h);
  const boss=s.mobs.find(m=>m.kind===cfg.boss);
  if(boss.pending?.cells.some(p=>geo.flGridDistance(p,s.hero)===0)){
   const d=[[1,0],[-1,0],[0,1],[0,-1]].find(([x,y])=>cfg.api[cfg.p+'Grid'](s).walkable({x:s.hero.x+x,y:s.hero.y+y})&&!boss.pending.cells.some(p=>p.x===s.hero.x+x&&p.y===s.hero.y+y));if(d&&s.tick%gm.flMoveInterval(h)===0)assert(cfg.api[cfg.p+'Move'](s,{x:s.hero.x+d[0],y:s.hero.y+d[1]}));
  }else if(goal.kind!=='mob'&&geo.flGridDistance(s.hero,t.p)<=1)assert(cfg.api[cfg.p+'InteractResource'](s,h,goal.id),'interact '+goal.id);
  else if(s.tick%gm.flMoveInterval(h)===0){const p=cfg.api[cfg.p+'Path'](s,t.p,range,goal.kind==='mob')[0];if(p)assert(cfg.api[cfg.p+'Move'](s,p));}
  cfgStep(cfg,s,h,goal.kind==='mob'?goal.id:undefined);if(boss.cycle>last){last=boss.cycle;winds++;if(boss.pending?.id==='spiritAmbush')ambush++;}
  for(const mob of cfg.api[cfg.p+'Available'](s)){assert(map.walkable(mob.p,cfg.api[cfg.p+'Gates'](s)));checked++;}
  if(!s.completed){assert.equal(h.stats.lifesteal,0);if(cfg.id==='marsh'){const before=h.souls;assert(!marsh.flMarshSpendSoul(s,h,'lifesteal'));assert.equal(h.souls,before);}}
  if(cfg.id==='marsh'&&!s.completed&&s.kills.necromancer===1&&!preKill){preKill=true;const forged=structuredClone(h);forged.stats.lifesteal=1;const r=save.flCommitMarshStorage(store,sess,sess.world.revision,{region:'marsh',local:s,hero:forged},da,ca,ma);assert(!r.ok&&r.reason==='candidate');commit({region:'marsh',local:s,hero:h});}
 }
 while(!s.completed&&ticks++<12000){const optional=cfg.id==='marsh'&&(mm.flMarshOptionalGoal(s,'village')||mm.flMarshOptionalGoal(s,'crypt'));step(optional||cfg.mission(s));}
 assert(s.completed);if(cfg.id==='crystal'){walk(cfg,s,h,merchant.p,2);assert(cm.flCmBuy(s,h,'hammer'));assert(cm.flCmEquip(h,2,'hammer'));}
 if(cfg.id==='marsh'){assert(preKill);assert.equal(h.stats.lifesteal,1);assert.equal(h.unlockedSlots,3);assert.equal(s.kills.cryptWarden,1);assert.equal(s.kills.necromancer,1);}
 walk(cfg,s,h,map.home,1);const cap={region:cfg.id,local:s,hero:h};if(cfg.id==='crystal'){const locked=save.flCommitMarshStorage(store,sess,sess.world.revision,cap,da,ca,{...ma,ready:false},'marsh');assert(!locked.ok&&locked.reason==='candidate'&&locked.candidateReason==='locked');}
 counts.push({id:cfg.id,tick:s.tick,deaths:h.deaths-deaths,winds,ambush,checked,rank:h.stats.lifesteal});commit(cap,i<2?routeConfigs[i+1].id:'crystal');
}
console.log('NATURAL STORAGE',counts);
assert.equal(sess.world.hero.stats.lifesteal,1);assert.equal(sess.world.hero.slots[2],'hammer');const marshSaved=JSON.stringify(sess.world.regions.marsh),oldRaw=data.get(gm.FORGOTTEN_SAVE_KEY);assert.equal(oldRaw,raw);
function worldProof(){const validated=world.flReadMarshWorld(data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY),da,ca,ma);assert(validated);return ma.necromancerClaimed(validated.regions.marsh);}
function healRegional(cfg,map){
 const s=structuredClone(sess.world.regions[cfg.id]),h=structuredClone(sess.world.hero);const proof=worldProof();assert(proof);
 const souls=h.souls;assert(!cfg.spend(h,'lifesteal'));assert.equal(h.souls,souls);assert(cfg.spend(h,'lifesteal',proof));assert.equal(h.souls,souls-5);
 const target=cfg.api[cfg.p+'Available'](s).find(m=>['crystalCrawler','ashWolf'].includes(m.kind));assert(target);
 // Natural travel to weapon range, no location or kill fabrication.
 walk(cfg,s,h,target.p,Math.max(...h.slots.filter(Boolean).map(k=>gm.FL_WEAPONS[k].range)),proof);
 const a=structuredClone(s),b=structuredClone(s),ha=structuredClone(h),hb=structuredClone(h);ha.hp=hb.hp=gm.flMaxHp(h)*.45;ha.weaponCd.fill(0);hb.weaponCd.fill(0);
 cfgStep(cfg,a,ha,target.id,false);cfgStep(cfg,b,hb,target.id,proof);assert(hb.hp>=ha.hp);
 // If enemy drifted outside, repeat a few matched steps until a real hit.
 for(let i=0;i<20&&hb.hp===ha.hp;i++){cfgStep(cfg,a,ha,target.id,false);cfgStep(cfg,b,hb,target.id,proof);}
 assert(hb.hp>ha.hp,cfg.id+' direct heal failed');assert.deepEqual(a.kills,b.kills);assert.deepEqual(ha.stats,hb.stats);assert.equal(ha.gold,hb.gold);
 console.log('returned region',cfg.id,'real heal delta',hb.hp-ha.hp,'rank',hb.stats.lifesteal);
 walk(cfg,b,hb,map.home,1,proof);return {region:cfg.id,local:b,hero:hb};
}
commit(healRegional(routeConfigs[1],maps[1]),'deadforest');commit(healRegional(routeConfigs[0],maps[0]),'green');
const green=world.flRestoreMarshWorldGreen(sess.world,da,ca,ma);assert(green&&worldProof());const souls=green.souls;assert(!gm.flSpendSoul(green,'lifesteal'));assert(gm.flSpendSoul(green,'lifesteal',worldProof()));assert.equal(green.souls,souls-5);
const target=gm.flAvailableMobs(green).find(m=>m.kind==='wolf');assert(target);
for(let i=0;i<500&&!gm.flCombatReach(green,green.hero,target.p,4);i++){const p=gm.flPath(green,green.hero,target.p,4,true)[0];assert(p);assert(gm.flMove(green,p));if(gm.flCombatReach(green,green.hero,target.p,4))break;gm.flStep(green,target.id,undefined,worldProof());}
const ga=structuredClone(green),gb=structuredClone(green);ga.hp=gb.hp=gm.flMaxHp(green)*.45;ga.weaponCd.fill(0);gb.weaponCd.fill(0);gm.flStep(ga,target.id);gm.flStep(gb,target.id,undefined,worldProof());assert(gb.hp>ga.hp);assert.deepEqual(ga.kills,gb.kills);assert.deepEqual(ga.stats,gb.stats);console.log('returned region green real heal delta',gb.hp-ga.hp,'rank',gb.stats.lifesteal);
for(const p of gm.flPath(gb,gb.hero,gm.FL_HOME,1)){assert(gm.flMove(gb,p));gm.flStep(gb,undefined,undefined,worldProof());}
commit({region:'green',state:gb,pet:sess.world.hero.pet},'deadforest');commit({region:'deadforest',local:sess.world.regions.deadforest,hero:sess.world.hero},'crystal');commit({region:'crystal',local:sess.world.regions.crystal,hero:sess.world.hero},'marsh');
assert.equal(JSON.stringify(sess.world.regions.marsh),marshSaved);assert.equal(sess.world.hero.stats.lifesteal,4);assert.equal(sess.world.hero.slots[2],'hammer');
console.log('RETURN REVISIT STORAGE OK',sess.world.revision,sess.world.activeRegion,sess.world.hero.stats.lifesteal, data.get(ws.FL_WORLD_BACKUP_KEY)?.length);
