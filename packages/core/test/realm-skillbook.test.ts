import {describe,it,expect} from 'vitest';
import {expeditionHeroesV5,expeditionHeroesV8} from '@lb/content';
import {Game} from '../src/index';
import {describeAbility,localizedAbility,combatAbility} from '../../debug-view/src/abilityText';
describe('hero skill book',()=>{
 it('shows valid base and maximum descriptions for every skill and every hero in both modes',()=>{
  for(const roster of [expeditionHeroesV5,expeditionHeroesV8])for(const hero of Object.values(roster)){
   expect(hero.abilities.map(a=>a.key).sort()).toEqual(['E','Q','R','W']);
   for(const a of hero.abilities)for(const rank of [1,a.maxLevel]){
    const s=describeAbility(a,rank);expect(s).not.toMatch(/NaN|undefined/);expect(s.length).toBeGreaterThan(10);expect(localizedAbility(a,rank)).not.toMatch(/[А-Яа-яЁё]/);
   }
  }
 });
 it('uses the real tuned alchemist spell values and maximum rank',()=>{
  const a=expeditionHeroesV8.alchemist.abilities.find(x=>x.key==='Q')!;
  expect(describeAbility(a,1)).not.toBe(describeAbility(a,a.maxLevel));
  expect(describeAbility(a,1)).toContain(String(a.mana![0]));
 });
});

it('shows the same effective cooldown as the next real cast, not the base skillbook value',()=>{
 const g=new Game(1,'warrior');g.hero.level=60;g.hero.skills.Q=1;g.hero.talents[5]=1;g.syncHero(true);g.mana=g.maxMana();
 const cd=g.skillCooldown('Q');expect(cd).toBeCloseTo(6.3);expect(combatAbility(g,'Q')).toContain('6.3');
 expect(g.cast('Q')).toBe(true);expect(g.cds.Q).toBeCloseTo(cd);
 expect(combatAbility(g,'Q')).toMatch(/remaining|осталось/);
});

it('reports exact disabled reason without changing original cast failure category or consuming mana',()=>{
 const g=new Game(1,'warrior');g.hero.skills.Q=1;g.syncHero(true);g.mana=g.maxMana();const mana=g.mana;
 g.w.stun[g.heroId]=2;expect(g.skillDisabledReason()).toBe('stun');expect(g.canCast('Q')).toBe(false);expect(g.cast('Q')).toBe(false);
 expect(g.events.at(-1)).toMatchObject({t:'castFailed',reason:'disabled',blockedBy:'stun'});
 expect(g.mana).toBe(mana);expect(g.cds.Q).toBe(0);
 g.w.stun[g.heroId]=0;expect(g.skillDisabledReason()).toBeNull();expect(g.cast('Q')).toBe(true);
});

it('queries genuine in-range starting enemies for all pure mark and chain skills without modifying state',()=>{
 const heroes=['assassin','huntress','shaman','mirra'];
 for(const hero of heroes){
  const g=new Game(33,hero);const k=g.hero.def.abilities.find(a=>a.effects?.every(e=>e.type==='mark'||e.type==='chain'))!.key;
  g.hero.skills[k]=1;g.mana=g.maxMana();const h=g.heroId,w=g.w;g.nextWaveIn=1e6;
  const req=g.skillTargetRequirement(k)!;expect(req.target).toBe(-1);
  const hash=g.stateHash();expect(g.skillTargetRequirement(k)).toEqual(req);expect(g.stateHash()).toBe(hash);
  const target=g.spawnEnemyAt('raider',w.x[h]+req.range/2,w.y[h]);g.refreshGrid();
  expect(g.skillTargetRequirement(k)?.target).toBe(target);
  g.waitingBosses.add(target);expect(g.skillTargetRequirement(k)?.target).toBe(-1);
 }
 expect(new Game(1,'warrior').skillTargetRequirement('Q')).toBeNull();
});

it('Paladin intervention truthfully describes both actual invulnerable targets in RU and EN',()=>{
 const g=new Game(72,'paladin');g.hero.skills.R=1;g.hero.level=18;g.syncHero(true);g.mana=g.maxMana();g.nextWaveIn=1e6;
 const a=g.ability('R')!,h=g.heroId,b=g.bastionId;expect(describeAbility(a,1)).toContain('герой и Бастион неуязвимы 3 с');
 expect(localizedAbility(a,1)).toContain('Hero and Bastion invulnerable for 3 sec');
 expect(localizedAbility(a,1)).not.toMatch(/[А-Яа-яЁё]/);
 expect(g.damage(b,200,-1)).toBeGreaterThan(0);const before=g.w.hp[b];expect(g.cast('R')).toBe(true);expect(g.w.hp[b]).toBeGreaterThan(before);
 expect(g.damage(h,40,-1)).toBe(0);expect(g.damage(b,40,-1)).toBe(0);
 g.run(Math.ceil(3/g.dt)+2);expect(g.damage(h,40,-1)).toBeGreaterThan(0);expect(g.damage(b,40,-1)).toBeGreaterThan(0);
});
