import {expect,it} from 'vitest';
import {content,expeditionHeroesV6} from '@lb/content';
import {ACADEMY_HEROES,ACADEMY_LIMIT} from '../../debug-view/src/academy';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
import {REGIONAL_BOSSES,regionalCheckpoint,regionalId,regionalWin,regionalRecords,REGIONAL_ACADEMY_KEY,REGIONAL_TRIAL_STATS} from '../../debug-view/src/regionalAcademy';
it('all 176 regional trials use the exact eight bosses, legal gear and current heroes, independent of old academy',()=>{
 for(const hero of ACADEMY_HEROES)for(const boss of REGIONAL_BOSSES){const b=new FifthBattle(regionalCheckpoint(hero,boss),true,true,undefined,boss),g=b.g,id=b.boss!.id;expect(g.enemyTypes[g.w.type[id]]).toBe(boss);expect(g.hero.def).toEqual(expeditionHeroesV6[hero]);expect(g.raidTactics).toBe(true);expect(g.hero.level).toBe(12);expect(g.hero.items.length).toBe(5);expect(g.c.map.shops).toHaveLength(0);expect(g.w.gold[id]).toBe(0);expect(g.w.xp[id]).toBe(0);expect(g.w.maxHp[id]).toBe(REGIONAL_TRIAL_STATS[boss].hp);expect(content.enemies[boss].boss).toBeTruthy();g.damage(id,1e9,g.heroId);expect(b.update()).toBe('won');expect(b.nextCheckpoint()).toBeNull();}
});
it('uses actual marked strike, one life, and separate record, no story rewards',()=>{
 const b=new FifthBattle(regionalCheckpoint('druid','storm_regent'),true,true,undefined,'storm_regent'),g=b.g,w=g.w,h=g.heroId,id=b.boss!.id;w.hp[h]=w.maxHp[h]=1e6;w.dmg[h]=0;w.speed[id]=0;w.range[id]=.01;g.refreshGrid();
 let mark;for(let n=0;n<650&&!mark;n++){g.step();mark=g.raidBossStatus(id)?.warnings.find(a=>a.type==='marked_strike');}expect(mark).toBeTruthy();
 g.damage(h,1e9,id);expect(b.update()).toBe('lost');
 const records=regionalWin({},'druid','storm_regent',1000)!;expect(regionalWin(records,'druid','storm_regent',1001)).toBeNull();expect(regionalRecords(JSON.stringify({version:1,best:{...records,'nope:storm_regent':1,'druid:fake':1}}))).toEqual(records);expect(records[regionalId('druid','storm_regent')]).toBe(1000);
});
it('portable scores merge faster results without affecting titan or classic trials',async()=>{
 const {exportBackup,readBackup,planBackup,applyBackup}=await import('../../debug-view/src/profileBackup');
 class Mem{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const a=new Mem(),b=new Mem(),id=regionalId('druid','storm_regent'),other=regionalId('warrior','guardian');
 a.setItem(REGIONAL_ACADEMY_KEY,JSON.stringify({version:1,best:{[id]:1000,[other]:3000}}));b.setItem(REGIONAL_ACADEMY_KEY,JSON.stringify({version:1,best:{[id]:800}}));
 const backup=readBackup(JSON.stringify(exportBackup(a,1).backup))!;expect(applyBackup(b,planBackup(b,backup))).toBe('ok');expect(regionalRecords(b.getItem(REGIONAL_ACADEMY_KEY))).toEqual({[id]:800,[other]:3000});
});
it('keeps practice unchanged and four separate strictly increasing challenge tiers for every hero',async()=>{
 const {REGIONAL_TIERS,regionalScaling}=await import('../../debug-view/src/regionalChallengeBalance');
 for(const h of ACADEMY_HEROES){let prior=0;
  for(const tier of REGIONAL_TIERS){const scale=regionalScaling(h,tier);expect(scale.hp).toBeGreaterThan(prior);prior=scale.hp;for(const boss of REGIONAL_BOSSES){const b=new FifthBattle(regionalCheckpoint(h,boss),true,true,undefined,boss,tier),id=b.boss!.id;expect(b.g.w.maxHp[id]).toBeCloseTo(REGIONAL_TRIAL_STATS[boss].hp*scale.hp,2);expect(b.g.w.dmg[id]).toBeCloseTo(REGIONAL_TRIAL_STATS[boss].dmg*scale.damage,2);expect(b.regionalTier).toBe(tier);}}
 }
 const practice=regionalWin({},'druid','storm_regent',2000)!,hard=regionalWin(practice,'druid','storm_regent',3000,'hard')!;expect(regionalRecords(JSON.stringify({version:1,best:hard}))).toEqual(hard);expect(hard[regionalId('druid','storm_regent')]).toBe(2000);expect(hard[regionalId('druid','storm_regent','hard')]).toBe(3000);
});
it('derives cosmetic medals and next goal from actual highest tier, not duplicate or fictional lower records',async()=>{
 const {regionalCollection,regionalRoster}=await import('../../debug-view/src/regionalAcademy');
 let records={};const hero='warrior',boss='guardian';
 expect(regionalCollection(records,hero).next).toEqual({boss,tier:'practice'});
 records=regionalWin(records,hero,boss,1000)!;expect(regionalCollection(records,hero).next).toEqual({boss,tier:'easy'});
 records=regionalWin(records,hero,boss,2000,'hell')!;expect(regionalCollection(records,hero)).toMatchObject({stars:4,completed:1,rank:0,next:{boss:'swarm_queen',tier:'practice'}});
 records=regionalWin(records,hero,boss,1500,'normal')!;expect(regionalCollection(records,hero)).toMatchObject({stars:4,completed:2});
 for(const b of REGIONAL_BOSSES)records=regionalWin(records,hero,b,3000,'hard')??records;
 expect(regionalCollection(records,hero)).toMatchObject({rank:3,stars:25,next:{boss:'swarm_queen',tier:'hell'}});
 for(const b of REGIONAL_BOSSES)records=regionalWin(records,hero,b,1000,'hell')??records;
 expect(regionalCollection(records,hero)).toMatchObject({rank:4,stars:32,next:null});expect(regionalRoster(records)).toMatchObject({stars:32,legends:1});
 expect(regionalCollection({'warrior:guardian:hell':-5} as any,hero).stars).toBe(0);
});
it('after practice or a victory suggests only the next unearned medal of that particular boss',async()=>{
 const {nextRegionalMedal,regionalCollection}=await import('../../debug-view/src/regionalAcademy');
 const h='druid',b='storm_regent';let r=regionalWin({},h,b,4000)!;
 expect(nextRegionalMedal(r,h,b)).toBe('easy');r=regionalWin(r,h,b,7000,'easy')!;expect(nextRegionalMedal(r,h,b)).toBe('normal');
 r=regionalWin(r,h,b,8000,'hard')!;expect(nextRegionalMedal(r,h,b)).toBe('hell');expect(nextRegionalMedal(r,h,'guardian')).toBe('easy');
 r=regionalWin(r,h,b,9000,'hell')!;expect(nextRegionalMedal(r,h,b)).toBeNull();expect(regionalCollection(r,h).stars).toBe(4);
 expect(nextRegionalMedal(r,'fake',b)).toBeNull();
});
