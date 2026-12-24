import {expect,it} from 'vitest';
import {FL_HOME,FL_OBJECTS,FL_REGIONS,FL_WEAPONS,FL_MOBS,FL_STATS,flAbility,flBuy,flCombatReach,flDistance,flEquip,flFortify,flInteract,flLevel,flMaxHp,flMove,flDash,flPath,flPotion,flQuestReady,flSpendSoul,flStartRaid,flStep,flTerrain,flUpgradeWeapon,flWalkable,newForgottenLands,readForgottenLands,serializeForgottenLands,type FlState,type FlPoint,type FlObjectId} from '../src/forgottenLands';
const walk=(s:FlState,to:FlPoint,range=1)=>{
 for(let n=0;n<180&&flDistance(s.hero,to)>range;n++){const step=flPath(s,s.hero,to,range)[0];expect(step).toBeDefined();expect(flMove(s,step)).toBe(true);flStep(s);}
 expect(flDistance(s.hero,to)).toBeLessThanOrEqual(range);
};
const interact=(s:FlState,id:FlObjectId)=>{const o=FL_OBJECTS.find(x=>x.id===id)!;walk(s,o.p);expect(flInteract(s,id)).toBe(true);};
function fight(s:FlState,id:string){
 const m=s.mobs.find(x=>x.id===id)!;for(let n=0;n<200&&m.hp>0;n++){
  if(s.hp<flMaxHp(s)*.45)flPotion(s);
  const range=Math.max(...s.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range));
  if(!flCombatReach(s,s.hero,m.p,range)){const p=flPath(s,s.hero,m.p,range,true)[0];if(p)flMove(s,p);}
  flStep(s,id);
 }expect(m.hp).toBe(0);
}
it('seven exact regions configured, three implemented, and all ten stats present',()=>{
 const s=newForgottenLands();expect(FL_REGIONS).toHaveLength(7);expect(FL_REGIONS.filter(r=>r.ready).map(r=>r.id)).toEqual(['green','deadforest','crystal','marsh','winter','fire','chaos']);expect(FL_STATS).toHaveProperty('lifesteal');expect(Object.keys(s.stats)).toHaveLength(10);
 expect(flSpendSoul({...s,souls:100},'lifesteal')).toBe(false);expect(s.slots).toHaveLength(5);expect(flEquip(s,1,'sword')).toBe(false);expect(flPath(s,FL_HOME,{x:3,y:3})).toEqual([]);expect(flWalkable({x:44,y:29},s)).toBe(false);
});
it('real progression, renewable mobs/resources, permanent stats, all quests, weapon unlock and defense',()=>{
 const s=newForgottenLands();
 for(const id of ['wolf0','wolf1','wolf2'])fight(s,id);
 expect(s.stats.moveSpeed).toBeGreaterThanOrEqual(3);expect(flQuestReady(s)).toBe(true);interact(s,'elder');
 for(const id of ['ore1','ore2','ore3','wood1','wood2'] as const)interact(s,id);
 interact(s,'smith');expect(s.quest).toBe(2);
 walk(s,FL_OBJECTS.find(o=>o.id==='merchant')!.p);expect(flBuy(s,'staff')).toBe(true);expect(flEquip(s,0,'staff')).toBe(true);
 for(const id of ['goblin0','goblin1','goblin2'])fight(s,id);
 interact(s,'prisoner');interact(s,'crate2');interact(s,'hiddenChest');interact(s,'chest');interact(s,'relic');interact(s,'scout');expect(s.quest).toBe(3);
 interact(s,'secretGate');fight(s,'hidden');expect(s.kills.hidden).toBe(1);expect(s.stats.regen).toBeGreaterThan(0);
 fight(s,'guard');interact(s,'scout');expect(s.quest).toBe(4);
 fight(s,'king');expect(s.unlockedSlots).toBe(2);expect(flEquip(s,1,'sword')).toBe(true);expect(flEquip(s,2,'axe')).toBe(false);expect(flEquip(s,0,'sword')).toBe(false);
 interact(s,'elder');expect(s.quest).toBe(5);
 // Collect wood from a respawn and build base defense; resources and gold are earned, not seeded.
 interact(s,'wood1');interact(s,'wood2');walk(s,FL_OBJECTS.find(o=>o.id==='bastion')!.p);expect(flFortify(s,'towers')).toBe(true);walk(s,FL_OBJECTS.find(o=>o.id==='bastion')!.p);expect(flFortify(s,'guards')).toBe(true);
 expect(flFortify(s,'autoRepair')).toBe(true);const gold=s.gold;
 for(let waves=0;waves<3;waves++){walk(s,FL_HOME,1);if(!s.raidActive)expect(flStartRaid(s)).toBe(true);for(let n=0;n<900&&s.raidActive;n++){if(s.hp<flMaxHp(s)*.5)flPotion(s);flStep(s);}expect(s.defense).toBe(waves+1);}
 expect(s.gold).toBeGreaterThan(gold);interact(s,'elder');expect(s.completed).toBe(true);
 const loaded=readForgottenLands(serializeForgottenLands(s));expect(loaded).toEqual(s);expect(loaded?.unlockedSlots).toBe(2);expect(loaded?.stats.lifesteal).toBe(0);
 walk(s,FL_HOME,1);expect(flStartRaid(s,true)).toBe(false);expect(flStartRaid(s)).toBe(true);for(let n=0;n<900&&s.raidActive;n++)flStep(s);expect(s.patrolRaids).toBe(1);expect(s.defense).toBe(3);expect(s.completed).toBe(true);expect(readForgottenLands(serializeForgottenLands(s))?.patrolRaids).toBe(1);
});
it('rejects impossible save and respects exclusive independent slot cooldown / no free gear or stat',()=>{
 const s=newForgottenLands();expect(flBuy(s,'staff')).toBe(false);expect(flUpgradeWeapon(s,'sword')).toBe(false);expect(flSpendSoul(s,'health')).toBe(false);expect(flAbility(s)).toBe(false);
 expect(readForgottenLands(serializeForgottenLands(s))).toEqual(s);
 expect(readForgottenLands(JSON.stringify({...s,unlockedSlots:5}))).toBeNull();expect(readForgottenLands(JSON.stringify({...s,stats:{...s.stats,lifesteal:1}}))).toBeNull();
});
it('all weapons have real different combat effects, independent cooldowns and paid upgrades',()=>{
 const s=newForgottenLands();s.gold=1000;s.ore=10;s.crystals=20;s.hero={x:22,y:19};
 for(const w of ['axe','hammer','staff','hook'] as const)expect(flBuy(s,w)).toBe(true);
 s.hero={x:26,y:17};expect(flUpgradeWeapon(s,'hammer')).toBe(true);expect(s.crystals).toBe(16);expect(s.weaponLevels.hammer).toBe(2);
 const a=s.mobs[0],b=s.mobs[1];s.hero={x:27,y:20};a.p={x:28,y:20};b.p={x:28,y:21};
 expect(flEquip(s,0,'axe')).toBe(true);const hp=b.hp;flStep(s,a.id);expect(b.hp).toBeLessThan(hp);
 expect(flEquip(s,0,'hammer')).toBe(true);s.weaponCd[0]=0;a.hp=28;a.p={x:28,y:20};flStep(s,a.id);expect(a.stun).toBeGreaterThan(0);
 expect(flEquip(s,0,'hook')).toBe(true);s.weaponCd[0]=0;a.hp=28;a.p={x:31,y:20};flStep(s,a.id);expect(a.p.x).toBeLessThan(31);
 s.unlockedSlots=2;expect(flEquip(s,0,'sword')).toBe(true);expect(flEquip(s,1,'staff')).toBe(true);s.weaponCd=[0,0,0,0,0];a.hp=28;a.p={x:28,y:20};flStep(s,a.id);expect(s.weaponCd[0]).toBeGreaterThan(0);expect(s.weaponCd[1]).toBeGreaterThan(0);expect(a.hp).toBeLessThan(14);
 s.shards=1;expect(flAbility(s)).toBe(true);expect(s.shards).toBe(0);expect(s.abilityUnlocked).toBe(true);expect(flAbility(s)).toBe(false);
});
it('river collisions and actual bridges agree with ground tiles and all green content is reachable',()=>{
 const s=newForgottenLands();s.quest=5;s.claimed.push('secretGate');
 for(const m of s.mobs)expect(flWalkable(m.home,s),m.id).toBe(true);
 for(const o of FL_OBJECTS.filter(o=>o.p.x<47))expect(flPath(s,FL_HOME,o.p,1).length>0||flDistance(FL_HOME,o.p)<=1,o.id).toBe(true);
 const route=flPath(s,FL_HOME,{x:8,y:12});expect(route.length>0).toBe(true);
 expect(route.some(p=>flTerrain(p)==='bridge')).toBe(true);expect(route.every(p=>flTerrain(p)!=='water'&&flTerrain(p)!=='cliff')).toBe(true);
 expect(flWalkable({x:19,y:15},s)).toBe(false);expect(flWalkable({x:19,y:17},s)).toBe(true);
});

it('dash is a collision-checked movement-only action with saved cooldown and legacy save migration',()=>{
 const s=newForgottenLands();const before={...s.stats};s.hero={x:20,y:15};expect(flWalkable({x:19,y:15},s)).toBe(false);expect(flDash(s,-1,0)).toBe(false);expect(s.dodgeCd).toBe(0);
 s.hero={x:28,y:20};expect(flDash(s,1,0)).toBe(true);expect(s.hero).toEqual({x:30,y:20});expect(s.dodgeCd).toBe(12);expect(s.stats).toEqual(before);expect(flDash(s,1,0)).toBe(false);
 const loaded=readForgottenLands(serializeForgottenLands(s));expect(loaded?.dodgeCd).toBe(12);for(let n=0;n<12;n++)flStep(s);expect(s.dodgeCd).toBe(0);
 const legacy=JSON.parse(JSON.stringify(newForgottenLands()));delete legacy.dodgeCd;expect(readForgottenLands(JSON.stringify(legacy))?.dodgeCd).toBe(0);
 expect(flDash(s,1,1)).toBe(false);
});
it('abandoned camp requires secret passage, no duplicate or loss of old early claim',()=>{
 const s=newForgottenLands();const camp=FL_OBJECTS.find(o=>o.id==='ruinCamp')!;
 for(const p of flPath(s,s.hero,camp.p,1))expect(flMove(s,p)).toBe(true);
 expect(flWalkable(camp.p,s)).toBe(false);expect(flInteract(s,'ruinCamp')).toBe(false);expect(s.gold).toBe(25);expect(s.pots).toBe(2);
 const old=JSON.parse(serializeForgottenLands(s));old.claimed.push('ruinCamp');old.gold=75;old.pots=3;const recovered=readForgottenLands(JSON.stringify(old))!;
 expect(recovered?.gold).toBe(75);expect(recovered?.pots).toBe(3);expect(flInteract(recovered,'ruinCamp')).toBe(false);
 s.quest=3;const gate=FL_OBJECTS.find(o=>o.id==='secretGate')!;
 for(const p of flPath(s,s.hero,gate.p,1))expect(flMove(s,p)).toBe(true);expect(flInteract(s,'secretGate')).toBe(true);
 for(const p of flPath(s,s.hero,camp.p,1))expect(flMove(s,p)).toBe(true);expect(flInteract(s,'ruinCamp')).toBe(true);expect(s.gold).toBe(75);expect(s.pots).toBe(3);expect(flInteract(s,'ruinCamp')).toBe(false);
});
