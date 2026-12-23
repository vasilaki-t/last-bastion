import {expect,it} from 'vitest';
import {newForgottenLands,readForgottenLands,serializeForgottenLands,flClaimWatchQuest} from '../src/forgottenLands';
import {FL_WATCH,flWatchActive,flWatchGoal,flWatchSatisfied} from '../src/forgottenLandsWatch';
it('watch is optional, sequential, nearby, exactly once, and migrates old saves',()=>{
 const s=newForgottenLands();const old={...s} as Partial<typeof s>;delete old.watchQuest;expect(readForgottenLands(JSON.stringify(old))?.watchQuest).toBe(0);
 expect(flWatchActive(s)).toBeUndefined();s.quest=1;expect(flWatchGoal(s)).toEqual({kind:'object',id:'crate1'});s.breaks.push('crate1');s.kills.rare=1;expect(flWatchSatisfied(s,0)).toBe(true);
 expect(flClaimWatchQuest(s,'scout')).toBe(false);s.hero={x:24,y:19};const before=[s.gold,s.crystals,s.souls,s.xp];expect(flClaimWatchQuest(s,'elder')).toBe(false);expect(flClaimWatchQuest(s,'scout')).toBe(true);expect([s.gold,s.crystals,s.souls,s.xp]).toEqual(before.map((v,i)=>v+[30,3,2,20][i]));expect(s.quest).toBe(1);expect(flClaimWatchQuest(s,'scout')).toBe(false);expect(readForgottenLands(serializeForgottenLands(s))?.watchQuest).toBe(1);
 for(const watchQuest of [3,null,1.5,false,-1])expect(readForgottenLands(JSON.stringify({...s,watchQuest}))).toBeNull();
 s.quest=3;expect(flWatchGoal(s)).toEqual({kind:'object',id:'secretGate'});s.claimed.push('secretGate','ruinCamp');s.kills.hidden=1;expect(flClaimWatchQuest(s,'scout')).toBe(true);expect(s.quest).toBe(3);expect(s.watchQuest).toBe(2);expect(flWatchActive(s)).toBeUndefined();
 s.quest=6;s.completed=true;s.defense=3;s.kills.king=1;s.unlockedSlots=2;s.fort.guards=1;expect(flWatchSatisfied(s,2)).toBe(false);s.patrolRaids=1;s.hero={x:21,y:18};expect(flWatchSatisfied(s,2)).toBe(true);expect(flClaimWatchQuest(s,'elder')).toBe(true);expect(flClaimWatchQuest(s,'elder')).toBe(false);expect(s.watchQuest).toBe(FL_WATCH.length);expect(readForgottenLands(serializeForgottenLands(s))?.watchQuest).toBe(3);
});
