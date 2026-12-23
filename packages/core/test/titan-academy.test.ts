import {it,expect} from 'vitest';
import {HUNT_BOSS_IDS,content} from '@lb/content';
import {ACADEMY_HEROES,ACADEMY_LIMIT,academyCheckpoint} from '../../debug-view/src/academy';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
import {titanCheckpoint,titanTrialRecord,titanTrialWin,titanTrialId} from '../../debug-view/src/titanAcademy';
it('all 110 titan trials are real unique enemies with fixed legal gear, separate from original academy',()=>{
 for(const hero of ACADEMY_HEROES)for(const boss of HUNT_BOSS_IDS){const p=titanCheckpoint(hero,boss),b=new FifthBattle(p,true,true,boss),g=b.g,id=b.boss!.id;expect(g.titanPractice).toBe(true);expect(g.raidTactics).toBe(true);expect(g.raidAim).toBe(true);expect(g.raidSupport).toBe(true);expect(g.raidRoles).toBe(true);expect(g.enemyTypes[g.w.type[id]]).toBe(boss);expect(g.hero.level).toBe(12);expect(g.hero.items.length).toBe(5);expect(g.gold).toBe(0);expect(g.w.gold[id]).toBe(0);expect(g.w.xp[id]).toBe(0);expect(g.c.map.shops).toHaveLength(0);expect(g.c.enemies[boss].abilities!.length).toBeGreaterThan(0);expect(content.enemies[boss]).toBeUndefined();g.damage(id,1e9,g.heroId);expect(b.update()).toBe('won');expect(b.nextCheckpoint()).toBeNull();}
 const old=new FifthBattle(academyCheckpoint('warrior',3),true,true);expect(old.g.titanPractice).toBe(false);expect(old.g.raidTactics).toBe(false);
});
it('keeps separate valid faster records and fails on time or first fall',()=>{
 const boss=HUNT_BOSS_IDS[0],p=titanTrialWin({},'warrior',boss,1000)!;expect(titanTrialWin(p,'warrior',boss,1001)).toBeNull();expect(titanTrialRecord(JSON.stringify({version:1,best:{...p,'mage:bad':3,'abc:iron_colossus':1}}))).toEqual(p);expect(p[titanTrialId('warrior',boss)]).toBe(1000);
 const a=new FifthBattle(titanCheckpoint('mage',boss),true,true,boss);a.g.tick=Math.ceil(ACADEMY_LIMIT/a.g.dt)+1;expect(a.update()).toBe('lost');
 const b=new FifthBattle(titanCheckpoint('mage',boss),true,true,boss);b.g.damage(b.g.heroId,1e9,b.boss!.id);expect(b.update()).toBe('lost');
});
it('exports and merges only legitimate fastest titan times without touching original academy or campaign',async()=>{
 const {TITAN_ACADEMY_KEY}=await import('../../debug-view/src/titanAcademy');
 const {ACADEMY_KEY}=await import('../../debug-view/src/academy');
 const {FIFTH_KEY}=await import('../../debug-view/src/fifthStrike');
 const {exportBackup,readBackup,planBackup,applyBackup}=await import('../../debug-view/src/profileBackup');
 class Memory{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const source=new Memory(),target=new Memory(),key=titanTrialId('mage','iron_colossus'),other=titanTrialId('warrior','void_oracle');
 source.setItem(TITAN_ACADEMY_KEY,JSON.stringify({version:1,best:{[key]:3000,[other]:4000,'bad:rime_hunter':1,'mage:fake':1}}));
 target.setItem(TITAN_ACADEMY_KEY,JSON.stringify({version:1,best:{[key]:2000}}));target.setItem(ACADEMY_KEY,JSON.stringify({version:3,best:{'mage:3':1250}}));target.setItem(FIFTH_KEY,JSON.stringify(academyCheckpoint('warrior',3)));
 const before=[target.getItem(ACADEMY_KEY),target.getItem(FIFTH_KEY)],backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;
 expect(applyBackup(target,planBackup(target,backup))).toBe('ok');expect(titanTrialRecord(target.getItem(TITAN_ACADEMY_KEY))).toEqual({[key]:2000,[other]:4000});
 expect([target.getItem(ACADEMY_KEY),target.getItem(FIFTH_KEY)]).toEqual(before);expect(planBackup(target,backup).changes).toEqual([]);
 const {journeyProgress,freshProfile}=await import('../../debug-view/src/mastery');const titans=titanTrialRecord(target.getItem(TITAN_ACADEMY_KEY));expect(journeyProgress(freshProfile(),'mage',{titans}).titans).toBe(20);expect(journeyProgress(freshProfile(),'warrior',{titans}).titans).toBe(20);
});
it('practice preserves actual raid telegraphs, dodge opening and healing cap mechanics',()=>{
 const b=new FifthBattle(titanCheckpoint('warrior','ember_judge'),true,true,'ember_judge'),g=b.g,w=g.w,h=g.heroId,id=b.boss!.id;
 w.x[h]=-3;w.y[h]=0;w.x[id]=3;w.y[id]=0;w.speed[id]=0;w.range[id]=.01;w.dmg[h]=0;w.hp[h]=w.maxHp[h]=1000000;g.refreshGrid();
 let mark;for(let n=0;n<650&&!mark;n++){g.step();mark=g.raidBossStatus(id)?.warnings.find(a=>a.type==='marked_strike');}
 expect(mark).toBeTruthy();const p=mark!;
 for(let n=0;n<Math.ceil(p.seconds/g.dt)+2;n++){w.x[h]=p.x;w.y[h]=p.y+7;g.step();}
 expect(g.raidBossStatus(id)?.opening).toBeGreaterThan(0);
 const brood=new FifthBattle(titanCheckpoint('warrior','venom_broodmother'),true,true,'venom_broodmother');
 expect(brood.g.raidHealingStatus(brood.boss!.id)?.remaining).toBeGreaterThan(0);
});
