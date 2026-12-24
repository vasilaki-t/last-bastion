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
// Natural fifth region on exact #206 local schema. Fire codec staged branch; true test adapter only.
const winter=await import(module('forgottenFrostMountainsCombat')),wm=await import(module('forgottenFrostMountainsMissions')),winterMap=(await import(module('forgottenFrostMountainsMap'))).FROST_MOUNTAINS_MAP,wa=winter.FL_FROST_COMBAT_ADAPTER;
const fc=await import(module('forgottenFrostMountainsContracts')),fl=await import(module('forgottenFrostMountainsLandmarks')),fw=await import(module('forgottenFireWorld')),fstore=await import(module('forgottenFireStorage')),fire=await import(module('forgottenFireLandsCombat')),fa={...fire.FL_FIRE_COMBAT_ADAPTER,ready:true};
assert.equal(wa.ready,true);
let lease=fstore.flOpenFireStorage(store,da,ca,ma,wa,fa);assert(lease.ok);lease=lease.session;
function c6(c,d){const r=fstore.flCommitFireStorage(store,lease,lease.world.revision,c,da,ca,ma,wa,fa,d);assert(r.ok,JSON.stringify(r));lease=r.session;const l=fstore.flOpenFireStorage(store,da,ca,ma,wa,fa);assert(l.ok);assert.deepEqual(l.session.world,lease.world);}
c6({region:'marsh',local:lease.world.regions.marsh,hero:lease.world.hero},'winter');
const s=structuredClone(lease.world.regions.winter),h=structuredClone(lease.world.hero),beforeDeaths=h.deaths;
const cfg={id:'frost',api:winter,p:'flFrost',read:winter.flReadFrostMountains};
const merchant=winterMap.objects.find(o=>o.id==='frost:merchant');walk(cfg,s,h,merchant.p,2,true);
while(h.pots<9&&winter.flFrostBuy(s,h,'potion')){}
function st(goal){
 const t=goal.kind==='mob'?s.mobs.find(m=>m.id===goal.id):[...winterMap.objects,...winterMap.sites].find(m=>m.id===goal.id);assert(t);
 const range=goal.kind==='mob'?Math.max(...h.slots.filter(Boolean).map(k=>gm.FL_WEAPONS[k].range)):1;
 if(h.hp<gm.flMaxHp(h)*.45)winter.flFrostPotion(h);
 const boss=s.mobs.find(m=>m.kind==='frostDragon');
 if(boss.pending?.cells.some(p=>geo.flGridDistance(p,s.hero)===0)){
  const d=[[1,0],[-1,0],[0,1],[0,-1]].find(([x,y])=>winter.flFrostGrid(s).walkable({x:s.hero.x+x,y:s.hero.y+y})&&!boss.pending.cells.some(p=>p.x===s.hero.x+x&&p.y===s.hero.y+y));if(d&&s.tick%gm.flMoveInterval(h)===0)assert(winter.flFrostMove(s,{x:s.hero.x+d[0],y:s.hero.y+d[1]}));
 }else if(goal.kind!=='mob'&&geo.flGridDistance(s.hero,t.p)<=1)assert(winter.flFrostInteractResource(s,h,goal.id,true),'interact '+goal.id);
 else if(s.tick%gm.flMoveInterval(h)===0){const p=winter.flFrostPath(s,t.p,range,goal.kind==='mob')[0];if(p)assert(winter.flFrostMove(s,p));}
 cfgStep(cfg,s,h,goal.kind==='mob'?goal.id:undefined,true);
}
let n=0;while(!s.completed&&n++<12000)st(wm.flFrostMissionGoal(s));
assert(s.completed&&h.unlockedSlots===4);
for(const l of fl.FL_FROST_LANDMARKS)walk(cfg,s,h,l.p,0,true);
assert.equal(s.landmarks.length,10);assert(fl.flFrostPassSeal(s.landmarks));
walk(cfg,s,h,winterMap.objects.find(o=>o.id==='frost:keeper').p,1,true);
const q=fc.frostContractBoard(s,s.contracts).find(q=>q.goals.length===1&&q.goals[0].kind==='hunt'&&q.goals[0].need>=3);
assert(q);assert(fc.frostContractAccept(s,s.contracts,q.id));
let p0=fc.frostContractProgress(s,h,s.contracts)[0];assert.equal(p0.done,0);
for(let i=0;i<3000&&fc.frostContractProgress(s,h,s.contracts)[0].done===0;i++){
 const m=winter.flFrostAvailable(s).filter(m=>m.kind===q.goals[0].species&&!m.raid).sort((a,b)=>geo.flGridDistance(a.p,s.hero)-geo.flGridDistance(b.p,s.hero))[0];
 if(!m){cfgStep(cfg,s,h,undefined,true);continue;}st({kind:'mob',id:m.id});
}
let progress=fc.frostContractProgress(s,h,s.contracts)[0];assert(progress.done>0&&progress.done<progress.need,JSON.stringify(progress));
walk(cfg,s,h,winterMap.home,1,true);progress=fc.frostContractProgress(s,h,s.contracts)[0];assert(progress.done>0&&progress.done<progress.need,JSON.stringify(progress));
const frozen=JSON.stringify(s),contract=JSON.stringify(s.contracts),landmarks=[...s.landmarks],hero=structuredClone(h);
c6({region:'winter',local:s,hero:h},'fire');
assert.equal(JSON.stringify(lease.world.regions.winter),frozen);assert.deepEqual(lease.world.hero,hero);
assert.equal(fw.flReadFireWorld(lease.primaryRaw,da,ca,ma,wa,fa).regions.winter.contracts.active.id,q.id);
const fresh=structuredClone(lease.world.regions.fire);assert.equal(fresh.stage,0);c6({region:'fire',local:fresh,hero},'winter');
assert.equal(JSON.stringify(lease.world.regions.winter),frozen);assert.deepEqual(lease.world.hero,hero);
assert.equal(JSON.stringify(lease.world.regions.winter.contracts),contract);
assert.deepEqual(lease.world.regions.winter.landmarks,landmarks);
assert(fl.flFrostPassSeal(lease.world.regions.winter.landmarks));assert.deepEqual(fc.frostContractProgress(lease.world.regions.winter,lease.world.hero,lease.world.regions.winter.contracts)[0],progress);
const stale=structuredClone(lease.world.regions.winter);stale.landmarks.pop();
assert.deepEqual(fw.flPrepareFireWorldCandidate(lease.world,lease.world.revision,{region:'winter',local:stale,hero:lease.world.hero},da,ca,ma,wa,fa),{ok:false,reason:'invalid'});
const baseline=structuredClone(lease.world.regions.winter);baseline.contracts.active.startKills[q.goals[0].species]--;
assert.deepEqual(fw.flPrepareFireWorldCandidate(lease.world,lease.world.revision,{region:'winter',local:baseline,hero:lease.world.hero},da,ca,ma,wa,fa),{ok:false,reason:'invalid'});
console.log('NATURAL FROST CONTRACT/LANDMARK PRESERVATION:',JSON.stringify({ticks:s.tick,deaths:h.deaths-beforeDeaths,landmarks:s.landmarks.length,seal:true,contract:q.id,progress,revision:lease.world.revision,exactFrozen:true,forgedRollbackRejected:true}));
// Continue after natural Frost/Fire crossing audit, exact six-region v2 -> seven-region v3.
const kcore=await import(module('forgottenChaosLandsCombat')),km=await import(module('forgottenChaosLandsMissions')),kmap=(await import(module('forgottenChaosLandsMap'))).CHAOS_LANDS_MAP,ka={...kcore.FL_CHAOS_COMBAT_ADAPTER,ready:true};
const kWorld=await import(module('forgottenChaosWorld')),kStorage=await import(module('forgottenChaosStorage')),fm=await import(module('forgottenFireLandsMissions')),fmap=(await import(module('forgottenFireLandsMap'))).FIRE_LANDS_MAP;
assert.equal(kcore.FL_CHAOS_COMBAT_ADAPTER.ready,true);
let klease=kStorage.flOpenChaosStorage(store,da,ca,ma,wa,fa,ka);assert(klease.ok);klease=klease.session;
assert.equal(klease.world.v,2);assert(!kWorld.flChaosRebirthEligible(klease.world,da,ca,ma,wa,fa,ka));
function kcommit(cap,dest,adapter=ka){
 const r=kStorage.flCommitChaosStorage(store,klease,klease.world.revision,cap,da,ca,ma,wa,fa,adapter,dest);assert(r.ok,JSON.stringify(r));klease=r.session;
 const l=kStorage.flOpenChaosStorage(store,da,ca,ma,wa,fa,ka);assert(l.ok);assert.deepEqual(l.session.world,klease.world);
}
kcommit({region:'winter',local:klease.world.regions.winter,hero:klease.world.hero},'fire');
const earlier=structuredClone(klease.world.regions);
function naturalChapter(api,pre,map,state,hero,mission,bossKind,finalSlot){
 const cfg={id:pre,api,p:pre,read:pre==='flFire'?api.flReadFireLands:api.flReadChaosLands};
 const merchant=map.objects.find(o=>o.kind==='merchant');walk(cfg,state,hero,merchant.p,2,true);
 while(hero.pots<9&&api[pre+'Buy'](state,hero,'potion')){}
 let ticks=0,proof=false,winds=0,cycle=0;const deaths=hero.deaths;
 while(!state.completed&&ticks++<12000){
 const goal=mission(state),t=goal.kind==='mob'?state.mobs.find(m=>m.id===goal.id):[...map.objects,...map.sites].find(m=>m.id===goal.id);assert(t);
 const range=goal.kind==='mob'?Math.max(...hero.slots.filter(Boolean).map(k=>gm.FL_WEAPONS[k].range)):1;
 if(hero.hp<gm.flMaxHp(hero)*.45)api[pre+'Potion'](hero);
 const boss=state.mobs.find(m=>m.kind===bossKind);
 if(boss.pending?.cells.some(p=>geo.flGridDistance(p,state.hero)===0)){
 const d=[[1,0],[-1,0],[0,1],[0,-1]].find(([x,y])=>api[pre+'Grid'](state).walkable({x:state.hero.x+x,y:state.hero.y+y})&&!boss.pending.cells.some(p=>p.x===state.hero.x+x&&p.y===state.hero.y+y));if(d&&state.tick%gm.flMoveInterval(hero)===0)assert(api[pre+'Move'](state,{x:state.hero.x+d[0],y:state.hero.y+d[1]}));
 }else if(goal.kind!=='mob'&&geo.flGridDistance(state.hero,t.p)<=1){
 if(state.stage===4&&goal.id.endsWith(':keeper')){
 proof=true;assert.equal(state.kills[bossKind],1);
 if(pre==='flChaos'){
 const forged=structuredClone(hero);forged.unlockedSlots=5;
 assert.equal(kWorld.flPrepareChaosWorldCandidate(klease.world,klease.world.revision,{region:'chaos',local:state,hero:forged},da,ca,ma,wa,fa,ka).ok,false);
 kcommit({region:'chaos',local:state,hero});
 assert(!kWorld.flChaosRebirthEligible(klease.world,da,ca,ma,wa,fa,ka));
 }
 }
 assert(api[pre+'InteractResource'](state,hero,goal.id,true),'interact '+goal.id);
 }else if(state.tick%gm.flMoveInterval(hero)===0){const p=api[pre+'Path'](state,t.p,range,goal.kind==='mob')[0];if(p)assert(api[pre+'Move'](state,p));}
 cfgStep(cfg,state,hero,goal.kind==='mob'?goal.id:undefined,true);
 if((boss.cycle??0)>cycle){cycle=boss.cycle;winds++;}
 }
 assert(state.completed&&proof);assert.equal(hero.unlockedSlots,finalSlot);
 walk(cfg,state,hero,map.home,1,true);
 console.log('NATURAL CHAPTER',pre,state.tick,hero.deaths-deaths,winds);
}
const f=structuredClone(klease.world.regions.fire),fh=structuredClone(klease.world.hero);
naturalChapter(fire,'flFire',fmap,f,fh,fm.flFireMissionGoal,'demonLord',4);
assert(fh.gear.includes('emberMantle'));
const failed=kStorage.flCommitChaosStorage(store,klease,klease.world.revision,{region:'fire',local:f,hero:fh},da,ca,ma,wa,fa,{...kcore.FL_CHAOS_COMBAT_ADAPTER,ready:false},'chaos');assert(!failed.ok&&failed.candidateReason==='locked');
const oldLease=klease,realSet=store.setItem;store.setItem=(key,val)=>{if(key===oldSave.FORGOTTEN_WORLD_SAVE_KEY)throw Error('quota');realSet(key,val);};
const denied=kStorage.flCommitChaosStorage(store,klease,klease.world.revision,{region:'fire',local:f,hero:fh},da,ca,ma,wa,fa,ka,'chaos');
assert(!denied.ok&&denied.retrySession);assert.deepEqual(denied.retrySession.world,klease.world);assert.equal(data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY),klease.primaryRaw);
assert.equal(fw.flReadFireWorld(data.get(ws.FL_WORLD_BACKUP_KEY),da,ca,ma,wa,fa),null);
store.setItem=realSet;klease=denied.retrySession;
kcommit({region:'fire',local:f,hero:fh},'chaos');
assert.equal(klease.world.v,3);assert.deepEqual(kStorage.flCommitChaosStorage(store,oldLease,oldLease.world.revision,{region:'fire',local:f,hero:fh},da,ca,ma,wa,fa,ka,'chaos'),{ok:false,reason:'conflict'});
assert.equal(fw.flReadFireWorld(klease.primaryRaw,da,ca,ma,wa,fa),null);assert.equal(fw.flReadFireWorld(klease.backupRaw,da,ca,ma,wa,fa),null);
const k=structuredClone(klease.world.regions.chaos),kh=structuredClone(klease.world.hero);
naturalChapter(kcore,'flChaos',kmap,k,kh,km.flChaosMissionGoal,'chaosGod',5);
const fifth=gm.FL_WEAPONS.hook;
const merchantK=kmap.objects.find(o=>o.kind==='merchant');walk({id:'chaos',api:kcore,p:'flChaos',read:kcore.flReadChaosLands},k,kh,merchantK.p,2,true);
for(let i=0;i<5;i++)if(!kh.slots[i]){const unused=Object.keys(gm.FL_WEAPONS).find(w=>!kh.slots.includes(w));if(!kh.owned.includes(unused)){const need=gm.FL_WEAPONS[unused].ore;for(const o of kmap.objects.filter(x=>x.kind==='ore')){if(kh.ore>=need)break;walk({id:'chaos',api:kcore,p:'flChaos',read:kcore.flReadChaosLands},k,kh,o.p,1,true);if((k.nodes[o.id]??0)>k.tick)while((k.nodes[o.id]??0)>k.tick)kcore.flChaosStep(k,kh,undefined,true);assert(kcore.flChaosInteractResource(k,kh,o.id,true));}walk({id:'chaos',api:kcore,p:'flChaos',read:kcore.flReadChaosLands},k,kh,merchantK.p,2,true);assert(kcore.flChaosBuy(k,kh,unused));}assert(kcore.flChaosEquip(kh,i,unused));}assert.equal(kh.slots.filter(Boolean).length,5);
walk({id:'chaos',api:kcore,p:'flChaos',read:kcore.flReadChaosLands},k,kh,kmap.home,1,true);
kcommit({region:'chaos',local:k,hero:kh});
assert(kWorld.flChaosRebirthEligible(klease.world,da,ca,ma,wa,fa,ka));const finished=structuredClone(klease.world);
const bad=structuredClone(finished);bad.v=2;assert.equal(kWorld.flReadChaosWorld(JSON.stringify(bad),da,ca,ma,wa,fa,ka),null);
bad.v=3;bad.hero.unlockedSlots=4;assert.equal(kWorld.flReadChaosWorld(JSON.stringify(bad),da,ca,ma,wa,fa,ka),null);
for(const [a,b] of [['chaos','fire'],['fire','winter'],['winter','marsh'],['marsh','crystal'],['crystal','deadforest'],['deadforest','green']])kcommit({region:a,local:klease.world.regions[a],hero:klease.world.hero},b);
const g7=kWorld.flRestoreChaosWorldGreen(klease.world,da,ca,ma,wa,fa,ka);assert(g7&&g7.unlockedSlots===5);assert.deepEqual(g7.slots,kh.slots);assert(g7.gear.includes('emberMantle'));
assert(kWorld.flChaosRebirthEligible(klease.world,da,ca,ma,wa,fa,ka));for(const r of ['green','deadforest','crystal','marsh','winter','fire','chaos'])assert.deepEqual(klease.world.regions[r],finished.regions[r]);
kcommit({region:'green',state:g7,pet:klease.world.hero.pet},'deadforest');for(const [a,b] of [['deadforest','crystal'],['crystal','marsh'],['marsh','winter'],['winter','fire'],['fire','chaos']])kcommit({region:a,local:klease.world.regions[a],hero:klease.world.hero},b);
assert.deepEqual(klease.world.regions.chaos,finished.regions.chaos);assert.deepEqual(klease.world.hero,finished.hero);
console.log('NATURAL SEVEN v3 ROUNDTRIP',klease.world.revision,klease.world.hero.slots,klease.world.hero.stats.lifesteal,'rebirth eligible only');
{
// Actual opt-in v4 reset from the natural complete seven-region v3 world above.
const rebirth=await import(module('forgottenRebirthWorld'));
const adapters=[da,ca,ma,wa,fa,ka];
let rb=rebirth.flOpenRebirthStorage(store,...adapters);assert(rb.ok);rb=rb.session;
assert.equal(rb.world.v,3);assert.deepEqual(rb.world,klease.world);
const before=structuredClone(rb.world),oldBytes=data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY);
const p=rebirth.flPreviewRebirth(before,'vigor',...adapters);assert(p);assert.equal(p.revision,before.revision);assert.equal(p.cycle,'1');assert.equal(p.stats.lifesteal,0);
for(const key of Object.keys(gm.FL_STATS)){const want=key==='lifesteal'?0:Math.min(rebirth.FL_REBIRTH_STAT_CAP[key],Math.floor(before.hero.stats[key]*.25)+(key==='health'?3:0));assert.equal(p.stats[key],want);}
assert.deepEqual(kWorld.flReadChaosWorld(p.backupRaw,...adapters),before);
const cap={region:'rebirth',confirm:true,revision:before.revision,boon:'vigor',backupRaw:p.backupRaw};
assert.equal(rebirth.flPrepareRebirthCandidate(before,before.revision,{...cap,backupRaw:'{}'},undefined,...adapters).ok,false);
assert.equal(rebirth.flPrepareRebirthCandidate(before,before.revision,{...cap,revision:before.revision-1},undefined,...adapters).ok,false);
assert.equal(rebirth.flPrepareRebirthCandidate(before,before.revision,{...cap,confirm:false},undefined,...adapters).ok,false);
const away=structuredClone(before);const path=kcore.flChaosPath(away.regions.chaos,kmap.objects.find(o=>o.kind==='merchant').p,1);
for(const t of path.slice(0,4))assert(kcore.flChaosMove(away.regions.chaos,t));assert.equal(rebirth.flPreviewRebirth(away,'vigor',...adapters),null);
const resetter=store.setItem;store.setItem=(key,val)=>{if(key===oldSave.FORGOTTEN_WORLD_SAVE_KEY)throw Error('quota');resetter(key,val);};
const failedReset=rebirth.flCommitRebirthStorage(store,rb,rb.world.revision,cap,undefined,...adapters);assert(!failedReset.ok&&failedReset.retrySession);assert.deepEqual(failedReset.retrySession.world,before);assert.equal(data.get(oldSave.FORGOTTEN_WORLD_SAVE_KEY),oldBytes);
assert.equal(kWorld.flReadChaosWorld(data.get(ws.FL_WORLD_BACKUP_KEY),...adapters),null);
store.setItem=resetter;
const done=rebirth.flCommitRebirthStorage(store,failedReset.retrySession,rb.world.revision,cap,undefined,...adapters);assert(done.ok,JSON.stringify(done));rb=done.session;
assert.equal(rb.world.v,4);assert.equal(rb.world.cycle,'1');assert.equal(rb.world.boon,'vigor');const fresh=rebirth.flRebirthActive(rb.world);
assert.equal(fresh.v,2);assert.deepEqual(Object.keys(fresh.regions),['green']);assert.equal(fresh.hero.unlockedSlots,1);assert.equal(fresh.hero.pet,null);assert.deepEqual(fresh.hero.gear,[]);assert.deepEqual(fresh.hero.stats,p.stats);assert.equal(fresh.hero.stats.lifesteal,0);assert.deepEqual(fresh.hero.slots,['sword',null,null,null,null]);
assert.equal(fresh.regions.green.quest,0);assert.equal(fresh.regions.green.defense,0);assert.equal(fresh.regions.green.completed,false);
assert.equal(rb.world.history.recent.length,1);assert.equal(rb.world.history.recent[0].cycle,'0');assert.deepEqual(rb.world.history.recent[0].stats,before.hero.stats);assert.deepEqual(rb.world.history.recent[0].gear,before.hero.gear);assert.deepEqual(rb.world.history.recent[0].weaponLevels,before.hero.weaponLevels);
assert.equal(kWorld.flReadChaosWorld(rb.primaryRaw,...adapters),null);assert.equal(kWorld.flReadChaosWorld(rb.backupRaw,...adapters),null);
assert.equal(rebirth.flPreviewRebirth(rb.world,'precision',...adapters),null);assert.equal(rebirth.flPrepareRebirthCandidate(rb.world,rb.world.revision,cap,undefined,...adapters).ok,false);
const reopened=rebirth.flOpenRebirthStorage(store,...adapters);assert(reopened.ok);assert.deepEqual(reopened.session.world,rb.world);
const archive=structuredClone(rb.world.history),freshState=kWorld.flRestoreChaosWorldGreen(fresh,...adapters);assert(freshState);const move=gm.flPath(freshState,freshState.hero,{x:freshState.hero.x+2,y:freshState.hero.y},0)[0];assert(move&&gm.flMove(freshState,move));gm.flStep(freshState);
const played=rebirth.flCommitRebirthStorage(store,rb,rb.world.revision,{region:'green',state:freshState},undefined,...adapters);assert(played.ok);assert.deepEqual(played.session.world.history,archive);
const corrupted=structuredClone(played.session.world);corrupted.history.recent=[];assert.equal(rebirth.flReadRebirthWorld(JSON.stringify(corrupted),...adapters),null);
console.log('V4 REBIRTH NATURAL RESET',JSON.stringify({cycle:rb.world.cycle,boon:rb.world.boon,stats:fresh.hero.stats,archive:archive.recent[0].cycle,quotaRetry:true,oldReadersBlocked:true,duplicateRejected:true,newGreenPlayed:true}));
}
