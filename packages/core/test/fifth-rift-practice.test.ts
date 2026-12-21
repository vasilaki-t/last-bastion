import {expect,it} from 'vitest';
import {FifthBattle} from '../../debug-view/src/fifthStrike';

it('isolates Rift practice from the main campaign and uses the readable fire ring',()=>{
 const b=new FifthBattle({version:1,stage:6,hero:'warrior',seed:42,smith:false,healer:false},true),g=b.g;
 expect(b.practiceBoss).toBe('rift_lord');
 const id=b.boss!.id;
 expect(g.storyRift?.id).toBe(id);
 expect(b.waveGuards).toHaveLength(1);
 expect([g.w.gold[id],g.w.xp[id]]).toEqual([0,0]);
 expect(g.w.dmg[id]).toBeCloseTo(g.w.maxHp[g.heroId]*.047,3);
 g.damage(id,1e6,g.heroId);b.update();
 expect(b.result).toBe('won');
 expect(b.nextCheckpoint()).toBeNull();
});

it('ends a fallen practice attempt immediately without advancing the story',()=>{
 const b=new FifthBattle({version:1,stage:6,hero:'warrior',seed:42,smith:false,healer:false},true),g=b.g;
 g.damage(g.heroId,1e6,b.boss!.id);
 expect(b.update()).toBe('lost');
 expect(b.nextCheckpoint()).toBeNull();
});
