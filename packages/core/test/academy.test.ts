import {expect,it,describe} from 'vitest';
import {campaignHeroesV4,content,academyCourt} from '@lb/content';
import {obstacles,trees,lanterns} from '../src/props';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
import {ACADEMY_BOSSES,ACADEMY_HEROES,ACADEMY_LIMIT,academyCheckpoint,academyId,academyWin,readAcademy,academyMerge,academyHistory} from '../../debug-view/src/academy';

describe('Academy independent hero trials',()=>{
 it('plays all 23 heroes against all three real bosses with fixed legal loadouts and no campaign checkpoint',()=>{
  expect(ACADEMY_HEROES).toHaveLength(Object.keys(content.heroes).length);
  for(const h of ACADEMY_HEROES) for(const stage of ACADEMY_BOSSES){
   const p=academyCheckpoint(h,stage),before=JSON.stringify(p),b=new FifthBattle(p,true,true),g=b.g,id=b.boss!.id;
   expect(g.academy).toBe(true);expect(g.c.map.trainingArena).toBe(academyCourt(stage).trainingArena);expect(g.hero.def).toEqual(campaignHeroesV4[h]);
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
  w.x[h]=-g.c.map.size/2+2;w.y[h]=-g.c.map.size/2+2;
  for(let n=0;n<100;n++){g.step();b.update();}
  expect(g.farmHome.size).toBe(0);expect(g.campAlive()).toBe(0);expect(g.wave).toBe(3);expect(g.hero.items).toHaveLength(5);
  expect(g.gold).toBe(0);expect(g.autoGear).toBeNull();expect(w.hp[id]).toBeLessThanOrEqual(hp);expect(w.hp[g.bastionId]).toBe(w.maxHp[g.bastionId]);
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

it('uses a genuine unobstructed court with fair start and preserves every historic win without comparing old times',()=>{
 for(const stage of ACADEMY_BOSSES){
  const b=new FifthBattle(academyCheckpoint('mage',stage),true,true),g=b.g,w=g.w,h=g.heroId,e=b.boss!.id;
  expect(obstacles(g.c.map)).toEqual([]);expect(trees(g.c.map)).toEqual([]);expect(lanterns(g.c.map)).toEqual([]);
  expect(g.c.map.shops).toEqual([]);expect(g.camp).toBeUndefined();
  expect([w.x[h],w.y[h],w.x[e],w.y[e]]).toEqual([-3,0,3,0]);
  // A kiting player still faces the boss, not a hidden Bastion at an off-map location.
  w.x[h]=-20;w.y[h]=-20;for(let n=0;n<150;n++){g.step();b.update();if(b.result)break;}
  expect(w.validTarget(e)).toBe(h);expect(w.hp[g.bastionId]).toBe(w.maxHp[g.bastionId]);
  expect(Math.abs(w.x[e])).toBeLessThanOrEqual(g.c.map.size/2);
  expect(Math.abs(w.y[e])).toBeLessThanOrEqual(g.c.map.size/2);
 }
 const v1={'warrior:3':1000,'roma:3':2000,'vera:6':3000},v2={'warrior:3':900,'roma:3':5000};
 const history=academyHistory(v1,v2);expect(history).toEqual({'warrior:3':900,'roma:3':5000,'vera:6':3000});
 expect(academyWin({},'warrior',3,10000)).toEqual({'warrior:3':10000});
 expect(readAcademy(JSON.stringify({version:3,best:{'warrior:3':10000}}))).toEqual({'warrior:3':10000});
});
