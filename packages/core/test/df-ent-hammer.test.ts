import {expect,it} from 'vitest';
import {newForgottenLands,serializeForgottenLands} from '../src/forgottenLands';
import {flCreateDeadForest,flDfStep,dfId,flReadDeadForest} from '../src/forgottenDeadForestCombat';
import {flMigrateGreenSave} from '../src/forgottenWorldSave';

const fixtureHero=(speed:number)=>{
 const h={...flMigrateGreenSave(serializeForgottenLands(newForgottenLands()))!.hero,pet:null};
 h.owned.push('hammer');h.slots[0]='hammer';h.stats.attackSpeed=speed;h.stats.health=500;h.hp=2600;
 return h;
};
it.each([0,10,25])('Ancient Ent keeps telegraphs and interruptible attacks with hammer speed %i',speed=>{
 const h=fixtureHero(speed),s=flCreateDeadForest();
 // Valid local stage-4 fixture, high test-only HP prevents death hiding telegraphs.
 s.stage=4;s.claimed=['camp','rescue','shrine','cryptGate','secretChest','ruin','relic','bossGate'].map(dfId);
 for(const k of ['cryptWarden','groveGuardian'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 const ent=s.mobs.find(m=>m.kind==='ancientEnt')!;
 s.hero={x:41,y:4};expect(flReadDeadForest(s)).not.toBeNull();
 let ticks=0,completed=0,cancelled=0;
 while(ent.hp>0&&ticks++<300){
  const prior=ent.pending,cycle=ent.cycle!;
  flDfStep(s,h,ent.id);
  if(prior&&!ent.pending&&ent.hp>0){
   if(!ent.stun){completed++;expect(prior.left).toBe(1);}
   else {cancelled++;expect(cycle%2).toBe(1);}
  }
  expect(flReadDeadForest(s)).not.toBeNull();
 }
 expect(ent.hp).toBe(0);expect(completed).toBeGreaterThan(0);expect(cancelled).toBeGreaterThan(0);
});
it('ordinary DF monsters still take the hammer stun',()=>{
 const s=flCreateDeadForest(),h=fixtureHero(10);
 const wolf=s.mobs.find(m=>m.kind==='ashWolf')!;
 s.hero={...wolf.p};flDfStep(s,h,wolf.id);
 expect(wolf.hp).toBeGreaterThan(0);expect(wolf.hp).toBeLessThan(105);expect(wolf.stun).toBe(2);
});
