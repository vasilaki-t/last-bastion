import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const urls=new Map();function mod(n){if(urls.has(n))return urls.get(n);let c=ts.transpileModule(fs.readFileSync('packages/core/src/'+n+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;for(const d of new Set([...c.matchAll(/(?:from\s+|import\s*)['"]\.\/([^'"]+)['"]/g)].map(x=>x[1])))c=c.replaceAll("'./"+d+"'",JSON.stringify(mod(d))).replaceAll('"./'+d+'"',JSON.stringify(mod(d)));const u='data:text/javascript;base64,'+Buffer.from(c).toString('base64');urls.set(n,u);return u;}
const C=await import(mod('forgottenLands')), W=await import(mod('forgottenWorldSave'));
const world=JSON.parse(fs.readFileSync(process.argv[2]??'../chaos-natural-fixture-212/natural-chaos-complete-v3.json','utf8'));
const policy={unlockedSlots:5,lifestealUnlocked:true,legendaryUnlocked:true};
const {pet,...hero}=world.hero, original={v:1,...world.regions.green,...hero};
const read=s=>C.readForgottenGreenForWorld(JSON.stringify(s),policy);
const prepare=()=>{const s=read(original);assert(s);s.hero={x:24,y:18};assert(C.flWalkable(s.hero,s));return s;};
const newGame=C.newForgottenLands();assert.equal(C.flPeriodicRaidStatus(newGame).phase,'disabled');assert.equal(C.flSetPeriodicRaids(newGame,true),false);assert(!C.readForgottenLands(JSON.stringify({...newGame,periodicRaid:{dueAt:900,active:false}})));
let s=prepare(); const start=s.tick;
assert.equal(C.flSetPeriodicRaids(s,true),true);assert.equal(s.periodicRaid.dueAt,start+900);
assert.equal(C.flSetPeriodicRaids(s,true),true);assert.equal(s.periodicRaid.dueAt,start+900);
const initialKills=structuredClone(s.kills),initialPatrol=s.patrolRaids,initialStats=structuredClone(s.stats),initialContracts=structuredClone(s.contracts),initialXp=s.xp,initialCrystals=s.crystals,initialSouls=s.souls;
let warned=0;
for(let i=1;i<=900;i++){C.flStep(s,undefined,undefined,true);assert(read(s),'valid tick '+i);if(i===599)assert.equal(C.flPeriodicRaidStatus(s).phase,'waiting');if(i===600){assert.equal(C.flPeriodicRaidStatus(s).phase,'warning');assert.equal(C.flPeriodicRaidStatus(s).remaining,300);assert(s.log.includes('periodicWarning'));assert(!C.flStartRaid(s));warned++;} if(i===899)assert(!s.raidActive);}
assert.equal(warned,1);assert(s.raidActive);assert.equal(s.periodicRaid.active,true);assert.equal(s.mobs.filter(m=>m.raid).length,6);assert(!C.flSetPeriodicRaids(s,false));
const firstActive=JSON.stringify(s);assert.deepEqual(read(s),read(s));assert.equal(JSON.stringify(s),firstActive);
let activeTicks=0;while(s.raidActive&&activeTicks++<1000){C.flStep(s,undefined,undefined,true);assert(read(s),'valid fight '+activeTicks);}
assert(!s.raidActive);assert(s.log.includes('periodicWon'));assert.equal(s.periodicRaid.dueAt,s.tick+900);assert.equal(s.patrolRaids,initialPatrol);assert.deepEqual(s.kills,initialKills);assert.deepEqual(s.stats,initialStats);assert.deepEqual(s.contracts,initialContracts);assert.equal(s.xp,initialXp);assert.equal(s.crystals,initialCrystals);assert.equal(s.souls,initialSouls);
const victory=structuredClone(s);assert(C.flSetPeriodicRaids(s,false));assert.equal(C.flPeriodicRaidStatus(s).phase,'disabled');assert(read(s));
const envelope=W.flMigrateGreenForWorld(JSON.stringify(victory),policy);assert(envelope);assert.deepEqual(envelope.regions.green.periodicRaid,victory.periodicRaid);assert.deepEqual(W.flRestoreGreenStateForWorld(envelope,policy),victory);
for(const mutation of [
 t=>t.periodicRaid.dueAt=t.tick+901,t=>t.periodicRaid.active=true,t=>t.periodicRaid={dueAt:1,active:false},t=>t.periodicRaid.extra=1,
 t=>t.mobs.push({...t.mobs[0],id:'periodicRaid0'}),t=>t.periodicRaid=null
]){let bad=structuredClone(victory);mutation(bad);assert.equal(read(bad),null);}
for(const mutation of [t=>delete t.periodicRaid,t=>t.mobs.find(m=>m.raid).kind='king',t=>t.mobs.find(m=>m.raid).respawnAt=10]){let bad=JSON.parse(firstActive);mutation(bad);assert.equal(read(bad),null);}
console.log('actual natural five-slot Green revisit: 900 active ticks, warning@600, victory fight ticks',activeTicks,'fort',s.bastionHp,'patrol/kills/stats/xp/resources/contracts unchanged; 9 forged rejects; save roundtrip pass');
// Controlled follow-up: keep a real earned completed region, but isolate hero from combat
// at a lawful tile beyond all attack ranges. No quest/kill milestones fabricated.
function away(t){for(let y=2;y<31;y++)for(let x=2;x<45;x++){let p={x,y};if(C.flWalkable(p,t)&&C.flDistance(p,C.FL_HOME)>8&&t.mobs.every(m=>C.flDistance(p,m.home)>8)&&[[2,17],[45,17],[24,2],[24,31]].every(([a,b])=>C.flDistance(p,{x:a,y:b})>8))return p;}throw Error('no safe tile');}
function raidScenario(mode){let t=prepare();assert(C.flSetPeriodicRaids(t,true));t.hero=away(t);if(mode==='fort'){t.fort.towers=3;t.fort.guards=3;t.fort.armor=3;}else{t.fort.towers=0;t.fort.guards=0;t.fort.armor=0;t.gold=mode==='repair'?80:0;t.fort.autoRepair=mode==='repair';}
const start=t.tick,base=t.bastionHp,wallet=t.gold,stats=JSON.stringify(t.stats),kills=JSON.stringify(t.kills),patrol=t.patrolRaids;let minHP=base,repairEvents=0,prevGold=t.gold;
for(let i=0;i<2000;i++){C.flStep(t,undefined,undefined,true);assert(read(t),'scenario state '+mode+' '+i);minHP=Math.min(minHP,t.bastionHp);if(t.gold===prevGold-40)repairEvents++;prevGold=t.gold;if(t.tick>=start+900&&!t.raidActive&&t.periodicRaid.dueAt>t.tick)break;}
assert(!t.raidActive);assert.equal(t.patrolRaids,patrol);assert.equal(JSON.stringify(t.stats),stats);assert.equal(JSON.stringify(t.kills),kills);assert.equal(t.periodicRaid.dueAt,t.tick+900);
if(mode==='fort'){assert(t.log.includes('periodicWon'));assert.equal(t.bastionHp,base);}else{assert(t.log.includes('periodicLost'));assert.equal(t.bastionHp,t.bastionMax);assert.equal(repairEvents,mode==='repair'?2:0);assert.equal(t.gold,0);}
console.log(mode,'ticks',t.tick-start,'min fort HP',minHP,'repair transactions',repairEvents,'gold',wallet,'→',t.gold,'result',t.log.at(-1));return t;}
raidScenario('fort');raidScenario('loss');raidScenario('repair');
// Last kill by immediate active skill must not leave an unpersistable active-but-empty raid.
let ability=JSON.parse(firstActive);for(const m of ability.mobs.filter(m=>m.raid)){m.p={...ability.hero};m.hp=1;}ability.abilityCd=0;ability.abilityUnlocked=true;assert(read(ability));assert(C.flAbility(ability));assert(!ability.raidActive);assert(read(ability));assert.equal(ability.patrolRaids,initialPatrol);assert.deepEqual(ability.kills,initialKills);
// Existing manual patrol still works during waiting state and retains its original contract reward.
let manual=prepare();assert(C.flSetPeriodicRaids(manual,true));let manualDue=manual.periodicRaid.dueAt;assert(C.flStartRaid(manual));assert(!manual.periodicRaid.active);for(let i=0;manual.raidActive&&i<1000;i++){C.flStep(manual,undefined,undefined,true);assert(read(manual));}assert(!manual.raidActive);assert.equal(manual.patrolRaids,initialPatrol+1);assert.equal(manual.periodicRaid.dueAt,manualDue);
console.log('Immediate ability victory save valid; existing manual patrol reward and timer preserved.');
