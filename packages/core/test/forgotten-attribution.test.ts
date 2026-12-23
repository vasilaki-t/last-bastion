import {expect,it} from 'vitest';
import {FL_HOME,flStep,flStartRaid,newForgottenLands,readForgottenLands,serializeForgottenLands,flAbility} from '../src/forgottenLands';
const endgame=()=>{const s=newForgottenLands();Object.assign(s,{quest:6,completed:true,defense:3,unlockedSlots:2,gold:1000});s.kills.king=1;s.fort={hp:0,armor:3,towers:3,guards:3,autoRepair:true};return s;};
it('unattended fort patrols preserve their loot and experience without granting permanent stat or soul farming',()=>{
 const s=endgame();
 for(let i=0;i<100;i++){s.hero={...FL_HOME};expect(flStartRaid(s)).toBe(true);s.hero={x:1,y:1};let n=0;while(s.raidActive&&n++<900)flStep(s);expect(s.patrolRaids).toBe(i+1);}
 expect(s.gold).toBe(37997);expect(s.xp).toBe(28562);expect(s.stats.attackSpeed).toBe(0);expect(s.souls).toBe(0);expect(s.crystals).toBe(1479);
});
it('real hero hits and ability grant credit, respawn clears it, and fort assist survives serialization',()=>{
 const s=endgame();expect(flStartRaid(s)).toBe(true);s.tick=2;s.hero={...FL_HOME};
 const [a,b]=s.mobs.filter(m=>m.raid);a.p={x:24,y:18};b.p={x:26,y:18};a.hp=b.hp=20;
 flStep(s,a.id);expect(a.heroCredit).toBe(true);expect(b.heroCredit).toBeUndefined();expect(a.hp).toBeGreaterThan(0);
 const l=readForgottenLands(serializeForgottenLands(s))!;expect(l).not.toBeNull();l.hero={x:1,y:1};flStep(l);expect(l.stats.attackSpeed).toBe(1);expect(l.souls).toBe(1);expect(l.kills.raider).toBe(2);
 const w=l.mobs.find(m=>m.kind==='wolf')!;l.hero={x:28,y:20};w.p={x:29,y:20};w.hp=1;l.weaponCd.fill(0);flStep(l,w.id);expect(l.stats.moveSpeed).toBe(1);expect(l.souls).toBe(2);expect(w.heroCredit).toBe(true);l.tick=w.respawnAt-1;l.hero={x:1,y:1};flStep(l);expect(w.heroCredit).toBeUndefined();
 const a2=l.mobs.find(m=>m.kind==='wolf')!;a2.p={x:28,y:20};l.hero={x:27,y:20};l.shards=1;expect(flAbility(l)).toBe(true);expect(a2.heroCredit).toBe(true);expect(l.mobs.find(m=>m.kind==='king')!.heroCredit).toBeUndefined();
});
it('legacy active raid receives one grandfathered payout and previous permanent stats remain intact',()=>{
 const s=endgame();s.stats.attackSpeed=42;s.souls=39;expect(flStartRaid(s)).toBe(true);delete s.rewardAttribution;
 const l=readForgottenLands(serializeForgottenLands(s))!;expect(l.rewardAttribution).toBe(1);expect(l.stats.attackSpeed).toBe(42);expect(l.souls).toBe(39);expect(l.mobs.filter(m=>m.raid&&m.hp>0).every(m=>m.heroCredit)).toBe(true);
 l.hero={x:1,y:1};while(l.raidActive)flStep(l);l.hero={...FL_HOME};expect(flStartRaid(l)).toBe(true);expect(l.mobs.filter(m=>m.raid).every(m=>m.heroCredit===undefined)).toBe(true);
 const bad=JSON.parse(serializeForgottenLands(l));bad.mobs[0].heroCredit=false;expect(readForgottenLands(JSON.stringify(bad))).toBeNull();
});
