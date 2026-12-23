import {afterEach,expect,it} from 'vitest';
import {content,expeditionHeroes,expeditionHeroesV2,expeditionHeroesV3,expeditionCurvePressure,expeditionDifficulty,validateContent} from '../../content/src/index';
import {Game,readExpedition,EXPEDITION_ROUTES} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const empty={str:0,agi:0,int:0};
const prev={id:'rolebalance1',bonus:[empty],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const};
const next={...prev,roles:1 as const};
function create(hero:string,revised=true){const g=new Game(219,hero,undefined,{expedition:revised?next:prev});g.nextWaveIn=1e6;return g;}
function cast(g:Game,k:'Q'|'W'|'E'|'R'){g.hero.skills[k]=1;g.mana=g.maxMana();g.push({t:'cast',key:k});g.step();expect(g.events.some(e=>e.t==='cast'&&e.key===k)).toBeTruthy();g.events.length=0;}
afterEach(()=>clearSave(true));
it('third raid roster covers all current heroes and preserves the prior revision and campaign',()=>{
 expect(Object.keys(expeditionHeroesV3)).toHaveLength(Object.keys(content.heroes).length);
 expect(validateContent({...content,heroes:expeditionHeroesV3})).toEqual([]);
 for(const id of Object.keys(content.heroes)){
  expect(create(id).hero.def).toBe(expeditionHeroesV3[id]);expect(create(id,false).hero.def).toBe(expeditionHeroesV2[id]);
  expect(new Game(12,id,undefined,{expedition:{...prev,balance:undefined,curve:undefined,support:undefined}}).hero.def).toBe(expeditionHeroes[id]);
 }
 expect(content.heroes.berserk.baseHp).toBe(expeditionHeroesV2.berserk.baseHp);
 expect(expeditionHeroesV3.berserk.baseHp).toBeGreaterThan(expeditionHeroesV2.berserk.baseHp);
 expect(expeditionHeroesV3.engineer.abilities[0].effects![0].duration).toBeLessThan(expeditionHeroesV2.engineer.abilities[0].effects![0].duration as number);
 expect(expeditionHeroesV3.warrior).toBe(expeditionHeroesV2.warrior);
});
it('bloodlust and frenzy coexist and expire independently, old run keeps its original overwrite rule',()=>{
 for(const revised of [true,false]){
  const g=create('berserk',revised),h=g.heroId,w=g.w;
  w.hp[h]-=100;cast(g,'W');const hp=w.hp[h];
  g.run(40);cast(g,'R');
  expect(g.buff.attackSpeed).toBeGreaterThan(0);
  if(revised){expect(g.buff.lifesteal).toBeGreaterThan(0);expect(g.buff.armor).toBeGreaterThan(0);expect(g.activeSkillBuffs().map(b=>b.key).sort()).toEqual(['R','W']);expect(hp).toBeGreaterThan(w.maxHp[h]-50);}
  else{expect(g.buff.lifesteal).toBe(0);expect(g.activeSkillBuffs()).toEqual([]);}
  g.run(105);
  expect(g.buff.lifesteal).toBe(0);
  expect(g.buff.attackSpeed).toBeGreaterThan(0);
  if(revised)expect(g.activeSkillBuffs().map(b=>b.key)).toEqual(['R']);
  g.run(80);expect(g.buff.t).toBeLessThanOrEqual(0);
 }
});
it('new mark and chain honor selected living enemy in range instead of nearest',()=>{
 for(const hero of ['huntress','mirra'])for(const revised of [true,false]){
  const g=create(hero,revised),w=g.w,h=g.heroId;w.x[h]=15;w.y[h]=15;w.dmg[h]=0;w.speed[h]=0;
  const close=g.spawnEnemyAt('plate',17,15),target=g.spawnEnemyAt('plate',20,15);
  for(const id of [close,target]){w.maxHp[id]=w.hp[id]=1e5;w.speed[id]=w.dmg[id]=0;}
  g.refreshGrid();g.push({t:'attack',target});g.step();expect(g.focusedEnemy()).toBe(target);
  cast(g,hero==='huntress'?'E':'Q');
  if(hero==='huntress'){
   const vuln=(g as any).vulnT as Float32Array;
   expect(vuln[revised?target:close]).toBeGreaterThan(0);expect(vuln[revised?close:target]).toBe(0);
  }else expect(1e5-w.hp[revised?target:close]).toBeGreaterThan(1e5-w.hp[revised?close:target]);
 }
});
it('huntress net deals damage while slowing, and Vera guard restores real HP',()=>{
 const g=create('huntress'),w=g.w,h=g.heroId;w.x[h]=15;w.y[h]=15;w.dmg[h]=0;w.speed[h]=0;
 const enemy=g.spawnEnemyAt('plate',16,15);w.maxHp[enemy]=w.hp[enemy]=1e5;w.speed[enemy]=w.dmg[enemy]=0;g.refreshGrid();cast(g,'W');expect(w.hp[enemy]).toBeLessThan(1e5);expect(w.slowT[enemy]).toBeGreaterThan(0);
 const v=create('vera');v.w.hp[v.heroId]-=130;const hp=v.w.hp[v.heroId];cast(v,'W');expect(v.w.hp[v.heroId]-hp).toBeGreaterThan(80);expect(v.shield).toBeGreaterThan(100);
});
it('cooperative buff timers belong to their hero, not the last player view',()=>{
 const g=new Game(25,'berserk',undefined,{coop:['berserk','chronist'],expedition:{...next,bonus:[empty,empty]}});g.nextWaveIn=1e6;
 cast(g,'W');g.view(1);expect(g.activeSkillBuffs()).toEqual([]);g.hero.skills.E=1;g.mana=g.maxMana();g.push({t:'cast',key:'E',p:1});g.run(3);expect(g.activeSkillBuffs().map(b=>b.key)).toEqual(['E']);
 const hash=g.stateHash();g.view(0);expect(g.activeSkillBuffs().map(b=>b.key)).toEqual(['W']);expect(g.stateHash()).toBe(hash);
 g.damage(g.heroId,1e9,-1);expect(g.activeSkillBuffs()).toEqual([]);g.view(1);expect(g.activeSkillBuffs().map(b=>b.key)).toEqual(['E']);
});
it('old and new roles metadata, replay, and rank are separate',async()=>{
 expect(readExpedition({...prev,support:undefined,roles:1},1)?.roles).toBeUndefined();
 for(const expedition of [prev,next]){
  const meta={seed:25,hero:'berserk',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.roles).toBe(expedition===next?1:undefined);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 }
 const old:RunEntry={id:'old',hero:'berserk',difficulty:'exp4-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const key=expeditionBalanceRankId('normal',true,true,true);const rows=readHistory(JSON.stringify({version:1,runs:appendRun([old],{...old,id:'new',difficulty:key,at:2})}));
 expect(rows.length).toBe(2);expect(localRanking(rows,{difficulty:key,mode:'expedition',chapter:1})[0].id).toBe('new');
});

it('role difficulty pressure is ordered and does not alter earlier raid revisions',()=>{
 for(const r of EXPEDITION_ROUTES)for(let wave=1;wave<=10;wave++){
  const ps=Object.entries(expeditionDifficulty).map(([id,b])=>expeditionCurvePressure(b,id,wave,r.id,true,true));
  for(let k=1;k<ps.length;k++){expect(ps[k].enemyHp).toBeGreaterThan(ps[k-1].enemyHp);expect(ps[k].enemyDmg).toBeGreaterThan(ps[k-1].enemyDmg);}
  if(wave<=3)expect(ps).toEqual(Object.values(expeditionDifficulty).map(b=>({enemyHp:b.enemyHp,enemyDmg:b.enemyDmg})));
 }
 const a=create('berserk',false),b=create('berserk',true);a.wave=b.wave=10;
 expect(a.diff.enemyHp).toBeCloseTo(3.10,8);
 expect(b.diff.enemyHp).toBe(expeditionCurvePressure(expeditionDifficulty.normal,'normal',10,'meadow',true,true).enemyHp);
 expect(a.diff.enemyHp).not.toBe(b.diff.enemyHp);
});
