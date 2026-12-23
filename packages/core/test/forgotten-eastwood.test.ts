import {expect,it} from 'vitest';
import {FL_HOME,FL_OBJECTS,FL_WIDTH,flInteract,flMove,flPath,flTerrain,flWalkable,newForgottenLands,readForgottenLands,serializeForgottenLands,flStartRaid} from '../src/forgottenLands';
const finish=()=>{const s=newForgottenLands();s.quest=5;s.defense=3;s.kills.king=1;s.unlockedSlots=2;s.hero={x:21,y:18};expect(flInteract(s,'elder')).toBe(true);return s;};
it('Eastwood opens only after real final story turn-in; all new objects and mobs reachable and returnable',()=>{
 const fresh=newForgottenLands();expect(FL_WIDTH).toBe(58);expect(flWalkable({x:47,y:9},fresh)).toBe(false);expect(flWalkable({x:47,y:19},fresh)).toBe(false);
 expect(flPath(fresh,FL_HOME,{x:55,y:21})).toEqual([]);expect(fresh.mobs.some(m=>m.id.startsWith('east'))).toBe(false);
 const s=finish();expect(s.completed).toBe(true);expect(s.mobs.filter(m=>m.id.startsWith('east'))).toHaveLength(4);
 for(const y of [9,19]){expect(flWalkable({x:47,y},s)).toBe(true);expect(flWalkable({x:52,y},s)).toBe(true);expect(flTerrain({x:53,y})).toBe('bridge');expect(flWalkable({x:52,y:y-1},s)).toBe(false);}
 const reachable=new Set<string>();for(let y=0;y<34;y++)for(let x=47;x<58;x++)if(flWalkable({x,y},s)&&flPath(s,FL_HOME,{x,y}).length)reachable.add(x+','+y);expect(reachable.size).toBe(137);
 for(const o of FL_OBJECTS.filter(o=>o.id.startsWith('east'))){expect(flPath(s,FL_HOME,o.p).length).toBeGreaterThan(0);expect(flPath(s,o.p,FL_HOME).length).toBeGreaterThan(0);}
 for(const m of s.mobs.filter(m=>m.id.startsWith('east')))expect(flPath(s,FL_HOME,m.p).length).toBeGreaterThan(0);
 const cache=FL_OBJECTS.find(o=>o.id==='eastCache')!;for(const p of flPath(s,s.hero,cache.p,1))expect(flMove(s,p)).toBe(true);
 const before=s.gold;expect(flInteract(s,'eastCache')).toBe(true);expect(s.gold).toBe(before+50);expect(flInteract(s,'eastCache')).toBe(false);
 const l=readForgottenLands(serializeForgottenLands(s))!;expect(l).toEqual(s);expect(l.hero.x).toBeGreaterThan(47);expect(flPath(l,l.hero,FL_HOME).length).toBeGreaterThan(0);
});
it('legacy completed save adds four spawns only once, preserves contract and active raid, and rejects malformed annex',()=>{
 const s=finish();s.hero={...FL_HOME};s.patrolRaids=9;expect(flStartRaid(s)).toBe(true);
 const old=JSON.parse(serializeForgottenLands(s));old.mobs=old.mobs.filter((m:{id:string})=>!m.id.startsWith('east'));
 const migrated=readForgottenLands(JSON.stringify(old))!;expect(migrated.mobs).toHaveLength(old.mobs.length+4);expect(migrated.mobs.length).toBeLessThanOrEqual(42);expect(migrated.contracts).toEqual(s.contracts);expect(migrated.raidActive).toBe(true);expect(readForgottenLands(serializeForgottenLands(migrated))).toEqual(migrated);
 const partial=JSON.parse(serializeForgottenLands(migrated));partial.mobs=partial.mobs.filter((m:{id:string})=>m.id!=='eastRare');expect(readForgottenLands(JSON.stringify(partial))).toBeNull();
 const early=newForgottenLands();early.claimed.push('eastCache');expect(readForgottenLands(serializeForgottenLands(early))).toBeNull();
});
