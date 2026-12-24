import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const urls=new Map();function mod(n){if(urls.has(n))return urls.get(n);let c=ts.transpileModule(fs.readFileSync('packages/core/src/'+n+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;for(const d of new Set([...c.matchAll(/(?:from\s+|import\s*)['"]\.\/([^'"]+)['"]/g)].map(x=>x[1])))c=c.replaceAll("'./"+d+"'",JSON.stringify(mod(d))).replaceAll('"./'+d+'"',JSON.stringify(mod(d)));const u='data:text/javascript;base64,'+Buffer.from(c).toString('base64');urls.set(n,u);return u;}
const C=await import(mod('forgottenLands'));
const cadence=process.argv.includes('--cadence');
const {FL_WEAPONS,FL_OBJECTS,FL_HOME,flMove,flStep,flPath,flDistance,flInteraction,flInteract,flPotion,flMaxHp,flCombatReach,flBuy,flEquip,flQuestReady,flFortify,flStartRaid,flReadGreen}=C;
function route(weapon){
 const s=C.newForgottenLands(),record={weapon,firstPurchased:null,guardian:null,king:null,hidden:null,raidTicks:[],deaths:0,tick:0};
 function step(target){flStep(s,target);assert(C.readForgottenLands(C.serializeForgottenLands(s)),'invalid save '+weapon+' tick '+s.tick);}
 function walk(to,range=1){for(let n=0;n<600&&flDistance(s.hero,to)>range;n++){const p=flPath(s,s.hero,to,range)[0];assert(p,'path');if(!cadence||s.tick%C.flMoveInterval(s)===0)assert(flMove(s,p));step();}assert(flDistance(s.hero,to)<=range,'walk limit');}
 function act(id){const o=FL_OBJECTS.find(x=>x.id===id);walk(o.p);assert(flInteract(s,id),'interact '+id);}
 function fight(id){const m=s.mobs.find(x=>x.id===id);let start=s.tick,death=s.deaths;for(let n=0;n<500&&m.hp>0;n++){if(s.hp<flMaxHp(s)*.45)flPotion(s);const range=Math.max(...s.slots.filter(Boolean).map(id=>FL_WEAPONS[id].range));if(!flCombatReach(s,s.hero,m.p,range)){const p=flPath(s,s.hero,m.p,range,true)[0];if(p&&(!cadence||s.tick%C.flMoveInterval(s)===0))flMove(s,p)}step(id);}assert.equal(m.hp,0,'fight '+weapon+' '+id);return {ticks:s.tick-start,deaths:s.deaths-death};}
 for(const id of ['wolf0','wolf1','wolf2'])fight(id);assert(flQuestReady(s));act('elder');for(const id of ['ore1','ore2','ore3','wood1','wood2'])act(id);act('smith');
 if(weapon!=='sword'){while(s.ore<FL_WEAPONS[weapon].ore){let gathered=false;for(const id of ['ore1','ore2','ore3']){const o=FL_OBJECTS.find(x=>x.id===id);walk(o.p);if(flInteract(s,id))gathered=true;if(s.ore>=FL_WEAPONS[weapon].ore)break;}if(!gathered){for(let i=0;i<30;i++)step();}assert(s.tick<1000,'ore acquisition');}
 walk(FL_OBJECTS.find(o=>o.id==='merchant').p);if(s.gold<FL_WEAPONS[weapon].price){fight('boar0');walk(FL_OBJECTS.find(o=>o.id==='merchant').p);}assert(flBuy(s,weapon),'purchase '+weapon+' '+s.gold);assert(flEquip(s,0,weapon));record.firstPurchased=s.tick;}
 for(const id of ['goblin0','goblin1','goblin2'])fight(id);
 for(const id of ['prisoner','crate2','hiddenChest','chest','relic','scout','secretGate'])act(id);
 record.hidden=fight('hidden');record.guardian=fight('guard');act('scout');record.king=fight('king');
 // story milestone grants the real second slot; sword build takes axe as secondary.
 if(weapon==='sword'){walk(FL_OBJECTS.find(o=>o.id==='merchant').p);assert(flBuy(s,'axe'));assert(flEquip(s,1,'axe'));}else assert(flEquip(s,1,'sword'));
 act('elder');act('wood1');act('wood2');walk(FL_OBJECTS.find(o=>o.id==='bastion').p);assert(flFortify(s,'towers'));assert(flFortify(s,'guards'));assert(flFortify(s,'autoRepair'));
 for(let w=0;w<3;w++){walk(FL_HOME);if(!s.raidActive)assert(flStartRaid(s));let first=s.tick;for(let n=0;n<900&&s.raidActive;n++){if(s.hp<flMaxHp(s)*.5)flPotion(s);step();}assert.equal(s.defense,w+1);record.raidTicks.push(s.tick-first);}
 act('elder');assert(s.completed);record.deaths=s.deaths;record.tick=s.tick;record.gold=s.gold;record.stats=s.stats;record.fortHP=s.bastionHp;return record;
}
for(const weapon of Object.keys(FL_WEAPONS)){try{console.log(cadence?'CADENCE':'NATURAL',JSON.stringify(route(weapon)));}catch(e){console.log('FAILED',weapon,e.message);}}
for(const weapon of ['sword','axe','hammer','staff','hook']){
 const rates=[];for(let start=0;start<5;start++){
 const s=C.newForgottenLands();s.hero={x:27,y:20};s.mobs=[s.mobs[0]];const m=s.mobs[0];m.p={x:28,y:20};m.hp=1e9;s.owned=['sword',...weapon==='sword'?[]:[weapon]];s.slots[0]=weapon;s.stats.critDamage=20;s.stats.regen=100;s.stats.armor=1000;s.tick=start;let hits=0,crits=0,min=Infinity,max=0;
 const expected=FL_WEAPONS[weapon].power+C.flLevel(s);
 while(hits<100){const before=m.hp;flStep(s,m.id);const damage=before-m.hp;if(damage>0){hits++;if(damage>expected+.01)crits++;min=Math.min(min,damage);max=Math.max(max,damage);}}rates.push({start,crits,min,max});
 }
 console.log('PHASE_LOCK',weapon,JSON.stringify(rates));
}
