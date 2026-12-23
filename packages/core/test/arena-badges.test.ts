import {expect,it} from 'vitest';
import {ARENA_ENEMIES,beginDuel,duelTurn,freshArena,readArena,type ArenaTurn} from '../../debug-view/src/arena';
import {earnedArenaBadges,mergeArenaBadges,readArenaBadges} from '../../debug-view/src/arenaBadges';
import {exportBackup,readBackup,planBackup,applyBackup,type BackupStore} from '../../debug-view/src/profileBackup';
import {ARENA_KEY} from '../../debug-view/src/arena';
class Mem implements BackupStore{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
it('actual won duel awards permanent technique badges without extra gold, XP or combat bonuses',()=>{
 const old=beginDuel('warrior',freshArena().heroes.warrior),p={...old,fight:{...old.fight!,p:2,e:3,enemyHp:1,stamina:8}};
 const result=duelTurn('warrior',p,'skill');expect(result.fight?.status).toBe('won');
 expect(result.badges).toMatchObject({finisher:1,reserve:1});expect(result.xp).toBe(ARENA_ENEMIES[0].xp);expect(result.coins).toBe(150+ARENA_ENEMIES[0].coins);
 const replay=beginDuel('warrior',result,0),v=duelTurn('warrior',{...replay,fight:{...replay.fight!,p:2,e:3,enemyHp:1,stamina:8}},'skill');
 expect(v.badges).toEqual(result.badges);expect(v.coins).toBe(result.coins);expect(v.xp).toBe(result.xp);
 const profile=freshArena();profile.heroes.warrior=v;expect(readArena(JSON.stringify(profile)).heroes.warrior.badges).toEqual(v.badges);
});
it('uses only verified actions from actual won turn sequence; no claim for a missing or lost fight',()=>{
 const before={hp:90,enemyHp:30,stamina:6,enemyStamina:6,gap:1};
 const turns:ArenaTurn[]=[{round:5,action:'guard',intent:'heavy',before,after:{...before,hp:83},log:''},{round:6,action:'retreat',intent:'heavy',before:{...before,hp:83},after:{...before,hp:83,gap:2},log:''},{round:7,action:'skill',intent:'advance',before:{...before,hp:83,gap:2},after:{...before,hp:83,enemyHp:0,gap:1},log:''}];
 expect(earnedArenaBadges(turns,9,83,100,6)).toEqual({guard:3,evade:3,finisher:3,reserve:3});
 expect(earnedArenaBadges(turns.slice(0,2),9,83,100,6)).toEqual({});
 expect(earnedArenaBadges([],9,90,100,6)).toEqual({});expect(readArenaBadges({guard:3,evade:1,unknown:3},4)).toEqual({evade:1});
});
it('separate device trophies merge monotonically and do not combine arena currency',()=>{
 expect(mergeArenaBadges({guard:1,reserve:2},{guard:2,finisher:2},8)).toEqual({guard:2,reserve:2,finisher:2});
 const a=freshArena(),b=freshArena();a.heroes.warrior={...a.heroes.warrior,wins:4,coins:123,badges:{guard:1}};b.heroes.warrior={...b.heroes.warrior,wins:8,coins:321,badges:{guard:2,evade:2}};
 const source=new Mem(),target=new Mem();source.setItem(ARENA_KEY,JSON.stringify(b));target.setItem(ARENA_KEY,JSON.stringify(a));const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;
 expect(applyBackup(target,planBackup(target,backup))).toBe('ok');const result=readArena(target.getItem(ARENA_KEY)).heroes.warrior;expect(result.coins).toBe(321);expect(result.badges).toEqual({guard:2,evade:2});
});
