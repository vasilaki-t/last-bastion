import {expect,it,describe} from 'vitest';
import {campaignHeroesV4,content} from '@lb/content';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
import {ACADEMY_BOSSES,ACADEMY_HEROES,ACADEMY_LIMIT,academyCheckpoint,academyId,academyWin,readAcademy,academyMerge} from '../../debug-view/src/academy';

describe('Academy independent hero trials',()=>{
 it('plays all 22 heroes against all three real bosses with fixed legal loadouts and no campaign checkpoint',()=>{
  expect(ACADEMY_HEROES).toHaveLength(22);
  for(const h of ACADEMY_HEROES) for(const stage of ACADEMY_BOSSES){
   const p=academyCheckpoint(h,stage),before=JSON.stringify(p),b=new FifthBattle(p,true,true),g=b.g,id=b.boss!.id;
   expect(g.academy).toBe(true);expect(g.hero.def).toEqual(campaignHeroesV4[h]);
   expect(g.hero.level).toBe(12);expect(g.hero.items).toHaveLength(5);
   expect(g.hero.items.every(id=>content.items.some(i=>i.id===id))).toBe(true);
   expect(g.hero.skills.R).toBeGreaterThan(0);
   expect(g.gold).toBe(0);expect(g.wave).toBe(3);expect(g.w.gold[id]).toBe(0);
   g.damage(id,1e8,g.heroId);expect(b.update()).toBe('won');expect(b.nextCheckpoint()).toBeNull();
   expect(JSON.stringify(p)).toBe(before);
  }
 });
 it('ignores economy / wave calls, no farming or bastion attacks, and avoids rewarding summoned enemies',()=>{
  const b=new FifthBattle(academyCheckpoint('warrior',3),true,true),g=b.g,w=g.w,h=g.heroId,id=b.boss!.id;
  const hp=w.hp[id];g.push({t:'callWave'});g.push({t:'sell',slot:0});g.push({t:'autoGear',config:{style:'balanced',reserve:0}});
  w.x[h]=g.farm.x;w.y[h]=g.farm.y;
  for(let n=0;n<100;n++){g.step();b.update();}
  expect(g.farmHome.size).toBe(0);expect(g.campAlive()).toBe(0);expect(g.wave).toBe(3);expect(g.hero.items).toHaveLength(5);
  expect(g.gold).toBe(0);expect(g.autoGear).toBeNull();expect(w.hp[id]).toBe(hp);
  const add=g.spawnEnemyAt('raider',w.x[h],w.y[h]);
  expect([w.gold[add],w.xp[add]]).toEqual([0,0]);
  g.damage(add,1e8,h);expect(g.gold).toBe(0);expect(g.hero.level).toBe(12);
 });
 it('loses on first fall and on timeout, while existing story practice keeps historical rules',()=>{
  for(const stage of ACADEMY_BOSSES){
   const b=new FifthBattle(academyCheckpoint('mage',stage),true,true),g=b.g;g.damage(g.heroId,1e8,b.boss!.id);expect(b.update()).toBe('lost');
   const c=new FifthBattle(academyCheckpoint('mage',stage),true,true);c.g.tick=Math.floor(ACADEMY_LIMIT/c.g.dt)+1;expect(c.update()).toBe('lost');
  }
  const old=new FifthBattle(academyCheckpoint('mage',3),true);
  expect(old.g.academy).toBe(false);expect(old.g.w.hp[old.boss!.id]).not.toBe(2300);
 });
 it('only updates valid, strictly faster per-hero/boss records',()=>{
  let p=academyWin({},'warrior',3,15000)!;
  expect(academyWin(p,'warrior',3,16000)).toBeNull();
  expect(academyWin(p,'warrior',3,14000)?.[academyId('warrior',3)]).toBe(14000);
  p=academyWin(p,'mage',9,20000)!;
  expect(academyWin(p,'bad',3,4)).toBeNull();
  expect(academyWin(p,'mage',9,180001)).toBeNull();
  expect(readAcademy(JSON.stringify({version:1,best:{...p,'invalid:9':1,'warrior:6':-1,'mage:3':'1'}}))).toEqual(p);
 });
});

it('keeps previous academy records separate for heroes that actually changed',()=>{
 const old={'warrior:3':14000,'roma:3':9000,'vera:6':8000},current={'roma:3':12000};
 expect(academyMerge(old,current)).toEqual({'warrior:3':14000,'roma:3':12000});
 expect(old['roma:3']).toBe(9000);expect(old['vera:6']).toBe(8000);
 expect(readAcademy(JSON.stringify({version:2,best:current}))).toEqual(current);
});
