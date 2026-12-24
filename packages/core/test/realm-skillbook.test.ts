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

it('moving zones describe their real caster tracking and static zones remain stationary',()=>{
 for(const [hero,key,follow] of [['warrior','R',true],['berserk','Q',true],['stoneguard','R',true],['roma','R',true],['saira','R',true],['paladin','W',false]] as const){
  const g=new Game(47,hero);g.hero.skills[key]=1;g.hero.level=18;g.syncHero(true);g.mana=g.maxMana();g.nextWaveIn=1e6;
  const h=g.heroId,a=g.ability(key)!;g.w.x[h]=15;g.w.y[h]=15;
  expect(describeAbility(a,1).includes('движется за героем')).toBe(follow);
  expect(localizedAbility(a,1).includes('follows hero')).toBe(follow);
  expect(localizedAbility(a,1)).not.toMatch(/[А-Яа-яЁё]/);
  expect(g.cast(key)).toBe(true);const z=g.debugShapes().zones.at(-1)!;expect(z).toBeDefined();
  g.w.x[h]+=3;g.w.y[h]+=2;g.step();const actual=g.debugShapes().zones.at(-1)!;expect(actual).toBeDefined();
  expect(actual.x).toBeCloseTo(follow?g.w.x[h]:z.x);expect(actual.y).toBeCloseTo(follow?g.w.y[h]:z.y);
 }
});
it('zones with per-pulse damage distinguish it from damage per second in both languages',()=>{
 const warrior=new Game(23,'warrior'),saira=new Game(23,'saira');
 for(const [g,perPulse] of [[warrior,true],[saira,false]] as const){
  const a=g.ability('R')!,z=a.effects!.find(e=>e.type==='zone')!;
  expect(!z.perSecond).toBe(perPulse);
  expect(describeAbility(a,1).includes('/импульс')).toBe(perPulse);
  expect(localizedAbility(a,1).includes('per pulse')).toBe(perPulse);
  expect(localizedAbility(a,1)).not.toMatch(/[А-Яа-яЁё]/);
  g.hero.skills.R=1;g.hero.level=18;g.syncHero(true);g.mana=g.maxMana();g.nextWaveIn=1e6;
  const h=g.heroId;g.w.x[h]=15;g.w.y[h]=15;expect(g.cast('R')).toBe(true);
  const enemy=g.spawnEnemyAt('raider',19,15);g.refreshGrid();
  const calls:Parameters<Game['damage']>[]=[];const original=g.damage.bind(g);
  g.damage=(...args)=>{calls.push(args);return original(...args);};g.step();
  const raw=z.amount==='damage'?a.damage![0]:Array.isArray(z.amount)?z.amount[0]:z.amount!;
  const expected=raw*g.stats.spellPower*(z.perSecond?z.tick??.5:1);
  expect(calls.some(([id,dmg,source,,skill])=>id===enemy&&source===h&&skill===true&&Math.abs(dmg-expected)<1e-7)).toBe(true);
 }
});


it('projectile tooltips report real range and distinguish piercing from explosive hits',()=>{
 for(const [hero,key,range,pierce] of [['sokol','Q',10,true],['archer','Q',11,true],['necromancer','E',13,true],['mage','Q',12,false],['alchemist','Q',12,false]] as const){
  const g=new Game(47,hero);g.hero.skills[key]=1;g.hero.level=18;g.syncHero(true);g.mana=g.maxMana();g.nextWaveIn=1e6;
  const a=g.ability(key)!,h=g.heroId;g.w.x[h]=15;g.w.y[h]=15;
  expect(describeAbility(a,1)).toContain('дальность '+range+' м');
  expect(localizedAbility(a,1)).toContain('range '+range+' m');
  expect(describeAbility(a,1).includes('пронзает врагов')).toBe(pierce);
  expect(localizedAbility(a,1).includes('pierces enemies')).toBe(pierce);
  const first=g.spawnEnemyAt('raider',17.5,15),second=g.spawnEnemyAt('raider',24,15);
  for(const id of [first,second]){g.w.speed[id]=0;g.w.hp[id]=g.w.maxHp[id]=10000;}g.refreshGrid();
  const hits=new Set<number>(),original=g.damage.bind(g);
  g.damage=(...args)=>{if(args[2]===h&&args[4]===true&&[first,second].includes(args[0]))hits.add(args[0]);return original(...args);};
  expect(g.cast(key,27,15)).toBe(true);g.run(45);expect(hits.has(first)).toBe(true);expect(hits.has(second)).toBe(pierce);
 }
});

it.each(['shaman','mirra'])('%s chain text matches actual falloff, hit cap and jump geometry across early/late ranks',hero=>{
 for(const chapter of [1,5]) for(const late of [false,true]){
  const g=new Game(8,hero,undefined,{chapter,waves:50,campaignSoloV6:true,campaignDifficultyRevision:true});
  const a=g.ability('Q')!,e=a.effects!.find(e=>e.type==='chain')!,rank=late?a.maxLevel:1;
  g.hero.level=late?60:1;g.hero.skills.Q=rank;g.hero.pointStats.int=late?70:0;
  g.syncHero(true);g.mana=g.maxMana();g.nextWaveIn=1e6;
  const n=Number(Array.isArray(e.count)?e.count[rank-1]:e.count!);
  const amount=Number(e.amount==='damage'?a.damage![rank-1]:Array.isArray(e.amount)?e.amount[rank-1]:e.amount!);
  const h=g.heroId;g.w.x[h]=-20;g.w.y[h]=0;g.w.dmg[h]=0;
  // An actual chain can reach farther than the initial cast range, but
  // independently checks each next enemy's distance from the last impact.
  const ids=Array.from({length:n+1},(_,i)=>g.spawnEnemyAt('raider',-18+i*(e.radius!-0.5),0));
  for(const id of ids){g.w.hp[id]=g.w.maxHp[id]=1e9;g.w.speed[id]=0;}g.refreshGrid();
  const hits:{id:number;raw:number}[]=[],orig=g.damage.bind(g);
  g.damage=(...args)=>{if(args[2]===h&&args[4]===true)hits.push({id:args[0],raw:args[1]});return orig(...args);};
  const ru=describeAbility(a,rank),en=localizedAbility(a,rank);
  expect(ru).toContain(`молния до ${n} целей: первый удар ${Math.round(amount)}, каждый следующий на 12% слабее`);
  expect(ru).toContain(`дальность первой цели ${e.range} м, прыжка ${e.radius} м`);
  expect(en).toContain('each subsequent hit is 12% weaker');expect(en).not.toMatch(/[А-Яа-яЁё]/);
  expect(g.cast('Q')).toBe(true);
  expect(hits.map(x=>x.id)).toEqual(ids.slice(0,n));
  for(let i=0;i<n;i++)expect(hits[i].raw).toBeCloseTo(amount*g.stats.spellPower*Math.pow(.88,i),6);
  expect(hits.at(-1)!.raw).toBeLessThan(hits[0].raw);
 }
});
it('checks every actual tuned classic hero/rank in both early and late chapters',()=>{
 for(const id of Object.keys(expeditionHeroesV8))for(const chapter of [1,5]){
  const g=new Game(11,id,undefined,{chapter,waves:50,campaignSoloV6:true,campaignDifficultyRevision:true});
  for(const a of g.hero.def.abilities) for(const rank of [1,a.maxLevel]){
   expect(describeAbility(a,rank)).not.toMatch(/NaN|undefined/);
   expect(localizedAbility(a,rank)).not.toMatch(/[А-Яа-яЁё]/);
  }
 }
});
