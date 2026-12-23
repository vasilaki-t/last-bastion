import {expect,it} from 'vitest';
import {FL_BOSS_STRIKES,FL_MOBS,flCombatReach,flPath,flStep,flAbility,flDash,flWalkable,newForgottenLands,readForgottenLands,serializeForgottenLands,type FlState} from '../src/forgottenLands';
function only(s:FlState,id:string){for(const m of s.mobs)if(m.id!==id)m.hp=0;return s.mobs.find(m=>m.id===id)!;}
it('combat reach and approach respect actual river, bridge, cliff and gate geometry',()=>{
 const s=newForgottenLands();
 expect(flCombatReach(s,{x:17,y:15},{x:21,y:15},4)).toBe(false);
 expect(flCombatReach(s,{x:17,y:17},{x:21,y:17},4)).toBe(true);
 expect(flCombatReach(s,{x:30,y:6},{x:33,y:6},4)).toBe(false);
 const route=flPath(s,{x:17,y:15},{x:21,y:15},4,true);expect(route.length).toBeGreaterThan(0);expect(route.every(p=>flWalkable(p,s))).toBe(true);expect(flCombatReach(s,route.at(-1)!,{x:21,y:15},4)).toBe(true);
 const m=only(s,'wolf0');s.owned.push('staff');s.slots[0]='staff';s.hero={x:17,y:15};m.p={x:21,y:15};const hp=m.hp;flStep(s,m.id);expect(m.hp).toBe(hp);expect(m.heroCredit).toBeUndefined();expect(s.weaponCd[0]).toBe(0);
 s.hero={x:17,y:17};m.p={x:21,y:17};flStep(s,m.id);expect(m.hp).toBeLessThan(hp);expect(m.heroCredit).toBe(true);
 s.hero={x:30,y:6};m.p={x:33,y:6};s.shards=1;const before=m.hp;expect(flAbility(s)).toBe(true);expect(m.hp).toBe(before);
 const e=newForgottenLands(),sprite=only(e,'sprite0');e.hero={x:17,y:29};sprite.p={x:17,y:31};e.weaponCd[0]=5;const h=e.hp;flStep(e);expect(e.hp).toBe(h);
});
function boss(id:'king'|'hidden'){const s=newForgottenLands();s.quest=4;s.claimed.push('secretGate');const m=only(s,id);s.hero=id==='king'?{x:44,y:29}:{x:12,y:31};s.weaponCd[0]=5;return {s,m,rule:FL_BOSS_STRIKES[id]!};}
for(const id of ['king','hidden'] as const)it(id+' telegraphs actual strike, dodge and stun counterplay, persists across reload',()=>{
 const x=boss(id),{s,m,rule}=x;const hp=s.hp;flStep(s);expect(m.windup?.left).toBe(rule.windup);expect(m.windup?.p).toEqual(s.hero);expect(s.hp).toBe(hp);
 const l=readForgottenLands(serializeForgottenLands(s))!;expect(l).toEqual(s);for(let i=1;i<rule.windup;i++){s.weaponCd[0]=5;flStep(s);expect(s.hp).toBe(hp);}s.weaponCd[0]=5;flStep(s);expect(s.hp).toBeCloseTo(hp-FL_MOBS[id].atk*rule.scale);expect(m.windup).toBeUndefined();
 const dodge=boss(id);flStep(dodge.s);expect(flDash(dodge.s,id==='king'?0:-1,id==='king'?-1:0)).toBe(true);const before=dodge.s.hp;for(let i=0;i<rule.windup;i++){dodge.s.weaponCd[0]=5;flStep(dodge.s);}expect(dodge.s.hp).toBe(before);expect(dodge.m.windup).toBeUndefined();
 const stop=boss(id);flStep(stop.s);stop.m.stun=1;flStep(stop.s);expect(stop.m.windup).toBeUndefined();expect(stop.m.cd).toBeGreaterThanOrEqual(3);
 const bad=JSON.parse(serializeForgottenLands(l));bad.mobs.find((p:{id:string})=>p.id===id).windup.left=100;expect(readForgottenLands(JSON.stringify(bad))).toBeNull();
});
