import {expect,it} from 'vitest';
import {ARENA_CUPS,ARENA_HEROES,beginCup,freshArena,type ArenaHero} from '../../debug-view/src/arena';
import {cupShareCode,cupShareLink,parseCupShare,parseCupShareInput,compareCupShare} from '../../debug-view/src/arenaCupShare';
it('round trips every fixed gear cup and hero without a save or external fetch',()=>{
 for(const hero of Object.keys(ARENA_HEROES) as ArenaHero[])for(const c of ARENA_CUPS){
  const record={rounds:c.limit,hp:100},code=cupShareCode(hero,c.id,record);
  expect(parseCupShareInput(cupShareLink('https://test.invalid/bastion/?old=1#x',code))).toEqual({hero,cup:c.id,record});
 }
});
it('rejects unknown heroes, cups, invalid limits and unsafe links',()=>{
 for(const raw of ['ac1.fake.stand.5.10','ac1.warrior.fake.5.10','ac1.warrior.stand.41.10','ac1.warrior.stand.0.10','ac1.warrior.stand.10.101','ac1.warrior.stand.10.0','javascript:ac1.warrior.stand.5.10','ac1.warrior.stand.5.10<script>'])expect(parseCupShareInput(raw)).toBeNull();
});
it('compares fewer turns then more health, and cannot unlock or change a hero',()=>{
 const friend=parseCupShare('ac1.warrior.stand.7.50')!;
 expect(compareCupShare(undefined,friend)).toBe('unplayed');
 expect(compareCupShare({rounds:6,hp:1},friend)).toBe('ahead');
 expect(compareCupShare({rounds:7,hp:49},friend)).toBe('behind');
 expect(compareCupShare({rounds:7,hp:50},friend)).toBe('tied');
 const p=freshArena().heroes[friend.hero];expect(beginCup(friend.hero,p,friend.cup)).toBe(p);expect(p.coins).toBe(150);expect(p.wins).toBe(0);
});
