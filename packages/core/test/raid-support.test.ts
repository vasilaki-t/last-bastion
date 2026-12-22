import {afterEach,expect,it} from 'vitest';
import {Game,RAID_HEAL_RESERVE,RAID_HEAL_AURA_RATE,RAID_HEAL_PULSE,RAID_OPENING_DAMAGE,readExpedition} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {enemyPriority} from '../../debug-view/src/enemyPriority';
import {appendRun,localRanking,readHistory,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const base={id:'healsupport1',bonus:[{str:0,agi:0,int:0}],tactics:1 as const,balance:2 as const,curve:1 as const};
const revised={...base,support:1 as const};
function fixture(support=true){
 const g=new Game(81,'vera',undefined,{expedition:support?revised:base}),w=g.w,h=g.heroId;
 g.wave=10;g.nextWaveIn=1e8;w.x[h]=1;w.y[h]=0;w.dmg[h]=0;w.speed[h]=0;
 const boss=g.spawnEnemyAt('void_herald',30,30);
 w.hp[boss]=60000;w.maxHp[boss]=100000;w.speed[boss]=0;w.dmg[boss]=0;
 const sources=[g.spawnEnemyAt('plate',32,30),g.spawnEnemyAt('plate',30,32)];
 for(const i of sources){(g as any).ext[i].aura=2;w.speed[i]=0;w.dmg[i]=0;w.hp[i]=w.maxHp[i];}
 g.refreshGrid();return {g,w,h,boss,sources};
}
afterEach(()=>clearSave(true));
it('two elite regeneration auras share a cap on boss healing in new runs but legacy has original stacking',()=>{
 for(const support of [false,true]){
  const {g,w,boss}=fixture(support);const hp=w.hp[boss];g.run(20);
  const heal=w.hp[boss]-hp;
  expect(heal).toBeCloseTo(100000*(support?RAID_HEAL_AURA_RATE:.04),0);
  if(support){const status=g.raidHealingStatus(boss)!;expect(status.sources).toHaveLength(2);expect(status.regenPerSecond).toBe(350);expect(status.remaining).toBeCloseTo(100000*RAID_HEAL_RESERVE-heal,0);}
  else expect(g.raidHealingStatus(boss)).toBeNull();
 }
});
it('the shared lifetime reserve caps both healer pulses and aura regen; ordinary enemies keep their aura healing',()=>{
 const {g,w,boss,sources}=fixture();let h=w.hp[boss];
 for(let i=0;i<12;i++){
  (g as any).healEnemy(boss,.1,3);g.run(10);
  if(i===0)expect(w.hp[boss]-h).toBeLessThanOrEqual(w.maxHp[boss]*(RAID_HEAL_PULSE+RAID_HEAL_AURA_RATE*.5)+1);
 }
 expect(w.hp[boss]-h).toBeCloseTo(w.maxHp[boss]*RAID_HEAL_RESERVE,0);
 const healed=w.hp[boss];g.run(200);expect(w.hp[boss]).toBe(healed);
 expect(g.raidHealingStatus(boss)!.remaining).toBeLessThan(1);
 const c=sources[0];w.hp[c]=w.maxHp[c]*.5;g.run(20);expect(w.hp[c]).toBeGreaterThan(w.maxHp[c]*.5);
});
it('only actual in-range living sources are listed and killing one exposes its supported boss',()=>{
 const {g,w,h,boss,sources}=fixture();
 expect(enemyPriority(g.c.enemies[g.enemyTypes[w.type[sources[0]]]],g.enemyRegenAura(sources[0]))).toBe('healer');
 const far=g.spawnEnemyAt('plate',70,70);(g as any).ext[far].aura=2;
 g.refreshGrid();expect(g.raidHealingStatus(boss)!.sources.map(s=>s.id)).not.toContain(far);
 const before=g.damage(boss,100,h);g.damage(far,1e10,h);expect(g.raidBossStatus(boss)!.opening).toBe(0);
 g.damage(sources[0],1e10,h);expect(g.raidBossStatus(boss)!.opening).toBeGreaterThan(2);
 const exposed=g.damage(boss,100,h);expect(exposed/before).toBeCloseTo(RAID_OPENING_DAMAGE,3);
 expect(g.raidHealingStatus(boss)!.sources.map(s=>s.id)).toEqual([sources[1]]);
 const old=sources[0];const recycled=g.spawnEnemyAt('raider',32,30);expect(recycled).toBe(old);
 expect(g.raidHealingStatus(boss)!.sources.map(s=>s.id)).not.toContain(recycled);
});
it('waiting final bosses cannot be healed before awakening and do not offer a false healing source',()=>{
 const {g,w,boss}=fixture();g.waitingBosses.add(boss);const hp=w.hp[boss];
 expect((g as any).healEnemy(boss,.50,2)).toBe(false);g.run(20);expect(w.hp[boss]).toBe(hp);
 expect(g.raidHealingStatus(boss)).toBeNull();
});
it('new and historical expedition saves retain their precise support revision and replay hash',async()=>{
 expect(readExpedition({...base,curve:undefined,support:1},1)?.support).toBeUndefined();
 for(const expedition of [base,revised]){
  const meta={seed:25,hero:'vera',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.support).toBe(expedition===revised?1:undefined);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 }
});
it('new support revision separates local rankings from previous curve',()=>{
 const prev:RunEntry={id:'old',hero:'vera',difficulty:'exp3-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const key=expeditionBalanceRankId('normal',true,true),rows=readHistory(JSON.stringify({version:1,runs:appendRun([prev],{...prev,id:'new',difficulty:key,at:2})}));
 expect(rows.length).toBe(2);expect(localRanking(rows,{difficulty:key,mode:'expedition',chapter:1})[0].id).toBe('new');
});
