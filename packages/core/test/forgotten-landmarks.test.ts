import {expect,it} from 'vitest';
import {FL_HOME,newForgottenLands,flPath,flMove,flVisitLandmarks,flWalkable,flStep,readForgottenLands,serializeForgottenLands} from '../src/forgottenLands';
import {FL_LANDMARKS} from '../src/forgottenLandmarks';
it('discovers real reachable landmarks only once without rewards, keeps progress across reload',()=>{
 const s=newForgottenLands();const base={gold:s.gold,xp:s.xp,stats:{...s.stats},souls:s.souls};expect(s.landmarks).toEqual(['green.haven']);
 for(const l of FL_LANDMARKS.filter(l=>!['green.ruins','green.secret'].includes(l.id))){expect(flWalkable(l.p,s)).toBe(true);for(const p of flPath(s,s.hero,l.p))expect(flMove(s,p)).toBe(true);expect(s.landmarks).toContain(l.id);}
 expect(s.landmarks).toHaveLength(8);expect(flVisitLandmarks(s)).toEqual([]);expect({gold:s.gold,xp:s.xp,stats:s.stats,souls:s.souls}).toEqual(base);expect(readForgottenLands(serializeForgottenLands(s))?.landmarks).toEqual(s.landmarks);
});
it('legacy saves migrate without awarding visits, gate discovery cannot bypass story, malformed ids rejected',()=>{
 const s=newForgottenLands();const legacy=JSON.parse(serializeForgottenLands(s));delete legacy.landmarks;const old=readForgottenLands(JSON.stringify(legacy));expect(old?.landmarks).toEqual([]);if(!old)throw Error('legacy');flStep(old);expect(old.landmarks).toContain('green.haven');
 s.hero={x:42,y:26};expect(flVisitLandmarks(s)).not.toContain('green.ruins');s.quest=3;expect(flVisitLandmarks(s)).toContain('green.ruins');
 s.hero={x:13,y:29};expect(flVisitLandmarks(s)).not.toContain('green.secret');s.claimed.push('secretGate');expect(flVisitLandmarks(s)).toContain('green.secret');expect(readForgottenLands(serializeForgottenLands(s))?.landmarks).toContain('green.secret');
 for(const landmarks of [null,['bogus'],['green.haven','green.haven']])expect(readForgottenLands(JSON.stringify({...s,landmarks}))).toBeNull();
 expect(readForgottenLands(JSON.stringify({...s,hero:FL_HOME,quest:0,claimed:[],landmarks:['green.ruins']}))).toBeNull();
});
