import {expect,it} from 'vitest';
import {content,CRYSTAL_WARDEN_IDS} from '@lb/content';
import {ACADEMY_HEROES,ACADEMY_LIMIT} from '../../debug-view/src/academy';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
import {regionalCheckpoint,regionalWin,regionalCollection,crystalRegionalCollection,regionalRecords,regionalId,REGIONAL_BOSSES,REGIONAL_TRIAL_STATS,REGIONAL_ACADEMY_KEY,nextRegionalMedal} from '../../debug-view/src/regionalAcademy';
import {REGIONAL_TIERS} from '../../debug-view/src/regionalChallengeBalance';
import {bossPracticeTarget} from '../../debug-view/src/bossPractice';
it('all 24 heroes can practice every real Warden in a fair court with legal gear, one life and no story reward',()=>{
 for(const hero of ACADEMY_HEROES)for(const boss of CRYSTAL_WARDEN_IDS){
  const b=new FifthBattle(regionalCheckpoint(hero,boss),true,true,undefined,boss),g=b.g,id=b.boss!.id,h=g.heroId;
  expect(g.enemyTypes[g.w.type[id]]).toBe(boss);expect(g.raidTactics).toBe(true);expect(g.hero.level).toBe(12);expect(g.hero.items.length).toBe(5);
  expect(g.c.map.shops).toHaveLength(0);expect(g.w.xp[id]).toBe(0);expect(g.w.gold[id]).toBe(0);expect(g.w.maxHp[id]).toBe(REGIONAL_TRIAL_STATS[boss].hp);
  expect([g.w.x[h],g.w.y[h],g.w.x[id],g.w.y[id]]).toEqual([-3,0,3,0]);
  expect(g.c.enemies[boss].abilities?.length).toBeGreaterThan(1);g.damage(id,1e9,h);expect(b.update()).toBe('won');expect(b.nextCheckpoint()).toBeNull();
 }
 for(const boss of CRYSTAL_WARDEN_IDS){const b=new FifthBattle(regionalCheckpoint('warrior',boss),true,true,undefined,boss);b.g.damage(b.g.heroId,1e9,b.boss!.id);expect(b.update()).toBe('lost');expect(bossPracticeTarget('warrior',boss)).toEqual({hero:'warrior',kind:'regional',boss});}
});
it('the old 32-star legend remains intact; wardens have a separate 16-star record and replayable tiers',()=>{
 let records={};for(const boss of REGIONAL_BOSSES)records=regionalWin(records,'warrior',boss,1000,'hell')!;
 expect(regionalCollection(records,'warrior')).toMatchObject({rank:4,stars:32});
 expect(crystalRegionalCollection(records,'warrior')).toMatchObject({rank:0,stars:0});
 for(const boss of CRYSTAL_WARDEN_IDS)records=regionalWin(records,'warrior',boss,1100,'hell')!;
 expect(crystalRegionalCollection(records,'warrior')).toMatchObject({rank:4,stars:16,next:null});expect(regionalCollection(records,'warrior')).toMatchObject({rank:4,stars:32});
 expect(nextRegionalMedal(records,'warrior','glacier_lancer')).toBeNull();
 expect(nextRegionalMedal({},'warrior','prism_sentinel')).toBe('easy');
 expect(regionalRecords(JSON.stringify({version:1,best:records}))).toEqual(records);
 for(const hero of ACADEMY_HEROES)for(const boss of CRYSTAL_WARDEN_IDS){let old=0;for(const tier of REGIONAL_TIERS){const b=new FifthBattle(regionalCheckpoint(hero,boss),true,true,undefined,boss,tier),hp=b.g.w.hp[b.boss!.id];expect(hp).toBeGreaterThan(old);old=hp;}}
});
it('the ordinary portable profile merges genuine crystal scores without removing former legend scores',async()=>{
 const {exportBackup,readBackup,planBackup,applyBackup}=await import('../../debug-view/src/profileBackup');
 class Mem{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const a=new Mem(),b=new Mem(),old=regionalId('warrior','guardian','hell'),newId=regionalId('warrior','glacier_lancer','normal');
 a.setItem(REGIONAL_ACADEMY_KEY,JSON.stringify({version:1,best:{[newId]:2000}}));b.setItem(REGIONAL_ACADEMY_KEY,JSON.stringify({version:1,best:{[old]:1000}}));
 const backup=readBackup(JSON.stringify(exportBackup(a,1).backup))!;expect(applyBackup(b,planBackup(b,backup))).toBe('ok');expect(regionalRecords(b.getItem(REGIONAL_ACADEMY_KEY))).toEqual({[old]:1000,[newId]:2000});
});
