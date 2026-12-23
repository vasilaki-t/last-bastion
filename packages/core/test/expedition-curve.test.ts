import {afterEach,expect,it} from 'vitest';
import {expeditionDifficulty,expeditionCurvePressure,EXPEDITION_FINAL_STAGES,EXPEDITION_FINAL_BASTION_DAMAGE} from '../../content/src/index';
import {Game,readExpedition,EXPEDITION_ROUTES} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const empty={str:0,agi:0,int:0};
const old={id:'curvebalance1',bonus:[empty],tactics:1 as const,balance:2 as const,route:'meadow' as const};
const revised={...old,curve:1 as const};
afterEach(()=>clearSave(true));
it('fixed progressive pressure preserves first three waves; all difficulties remain ordered on every route',()=>{
 for(const route of EXPEDITION_ROUTES.map(r=>r.id)){
  for(let wave=1;wave<=10;wave++){
   const p=Object.entries(expeditionDifficulty).map(([id,base])=>expeditionCurvePressure(base,id,wave,route));
   for(let i=1;i<p.length;i++){expect(p[i].enemyHp).toBeGreaterThan(p[i-1].enemyHp);expect(p[i].enemyDmg).toBeGreaterThan(p[i-1].enemyDmg);}
   if(wave<=3)expect(p).toEqual(Object.values(expeditionDifficulty).map(b=>({enemyHp:b.enemyHp,enemyDmg:b.enemyDmg})));
  }
  for(const [id,base] of Object.entries(expeditionDifficulty))for(let wave=4;wave<=10;wave++){
   const a=expeditionCurvePressure(base,id,wave-1,route),b=expeditionCurvePressure(base,id,wave,route);
   expect(b.enemyHp).toBeGreaterThanOrEqual(a.enemyHp);expect(b.enemyDmg).toBeGreaterThanOrEqual(a.enemyDmg);
  }
 }
 const g=new Game(21,'warrior',undefined,{expedition:old}),n=new Game(21,'warrior',undefined,{expedition:revised});
 g.wave=n.wave=10;expect(g.diff.enemyHp).toBe(expeditionDifficulty.normal.enemyHp);
 expect(n.diff.enemyHp).toBe(expeditionCurvePressure(expeditionDifficulty.normal,'normal',10,'meadow').enemyHp);
});
function final(curve=true,dmg=1){
 const g=new Game(81,'warrior',undefined,{expedition:curve?revised:old}),w=g.w,h=g.heroId;
 g.wave=10;g.nextWaveIn=1e8;w.dmg[h]=dmg;(g as any).startFinal();g.refreshGrid();return g;
}
function wake(g:Game,n:number){
 const w=g.w,h=g.heroId,m=g.finalBossMarkers()[n-1];
 w.x[h]=w.x[m.id]+3;w.y[h]=w.y[m.id];w.hp[h]=w.maxHp[h];g.refreshGrid();g.step();return g.finalBossMarkers()[n-1];
}
it('on the new curve final HP/damage are fixed rather than inflated by hero DPS and HP',()=>{
 const a=final(true,10),b=final(true,1e6);
 expect(a.finalBossMarkers().map(m=>[a.w.maxHp[m.id],a.w.dmg[m.id]])).toEqual(b.finalBossMarkers().map(m=>[b.w.maxHp[m.id],b.w.dmg[m.id]]));
 const oldA=final(false,10),oldB=final(false,1e6);
 expect(oldB.w.maxHp[oldB.finalBossMarkers()[0].id]).toBeGreaterThan(oldA.w.maxHp[oldA.finalBossMarkers()[0].id]);
});
it('player chooses activation order; each boss gets its fixed rank once, even if defeated/reused',()=>{
 const g=final(),w=g.w,first=g.finalBossMarkers()[2],second=g.finalBossMarkers()[0],hp=w.maxHp[first.id],dmg=w.dmg[first.id],hp2=w.maxHp[second.id];
 expect(g.finalAwakened).toBe(0);
 expect(wake(g,3).awakened).toBe(1);expect(w.maxHp[first.id]).toBeCloseTo(hp*EXPEDITION_FINAL_STAGES[0].hp,2);
 expect(w.dmg[first.id]).toBeCloseTo(dmg*EXPEDITION_FINAL_STAGES[0].damage,2);
 g.damage(first.id,1e10,g.heroId);expect(g.finalAwakened).toBe(1);
 expect(wake(g,1).awakened).toBe(2);expect(w.maxHp[second.id]).toBeCloseTo(hp2*EXPEDITION_FINAL_STAGES[1].hp,2);
 const max=w.maxHp[second.id];g.run(5);expect(w.maxHp[second.id]).toBe(max);
});
it('visible bastion protection only affects direct damage from awakened final portal bosses',()=>{
 const g=final(),w=g.w,b=g.bastionId,m=wake(g,2);
 const a=g.spawnEnemyAt('raider',40,40);w.hp[b]=w.maxHp[b]=1e6;
 const ordinary=g.damage(b,100,a);w.hp[b]=w.maxHp[b]=1e6;
 const boss=g.damage(b,100,m.id);expect(boss/ordinary).toBeCloseTo(EXPEDITION_FINAL_BASTION_DAMAGE,4);
 const oldG=final(false),om=wake(oldG,2),ob=oldG.bastionId,oa=oldG.spawnEnemyAt('raider',40,40);
 oldG.w.hp[ob]=oldG.w.maxHp[ob]=1e6;const oldOrd=oldG.damage(ob,100,oa);expect(oldG.damage(ob,100,om.id)/oldOrd).toBeCloseTo(1,4);
});
it('validated explicit curve metadata and old/new command logs replay exactly',async()=>{
 expect(readExpedition({...old,curve:3},1)?.curve).toBeUndefined();
 expect(readExpedition({...old,balance:undefined,curve:1},1)?.curve).toBeUndefined();
 for(const expedition of [old,revised]){
  const meta={seed:38,hero:'niva',difficulty:'normal',endless:false,waves:10,expedition};
  const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
  const r=await resume(()=>{},true);expect(r?.expedition?.curve).toBe(expedition===revised?1:undefined);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 }
});
it('progressive revision has its own ranking and does not overwrite older expedition results',()=>{
 const prev:RunEntry={id:'old',hero:'sokol',difficulty:'exp2-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const key=expeditionBalanceRankId('normal',true);const rows=readHistory(JSON.stringify({version:1,runs:appendRun([prev],{...prev,id:'new',difficulty:key,at:2})}));
 expect(rows.length).toBe(2);expect(localRanking(rows,{difficulty:key,mode:'expedition',chapter:1})[0].id).toBe('new');
});

import {finaleTargets} from '../../debug-view/src/finaleTargets';
it('recommends weakest sleeping boss by real stats, but never overrides explicit focus or active fight',()=>{
 const g=final(),w=g.w,h=g.heroId,rows=finaleTargets(g).rows;
 const near=rows[0],weak=rows[2];
 for(const row of rows){w.maxHp[row.id]=w.hp[row.id]=20000;w.dmg[row.id]=300;w.atkInt[row.id]=1;}
 w.maxHp[weak.id]=w.hp[weak.id]=10000;w.dmg[weak.id]=100;
 w.x[h]=w.x[near.id]+25;w.y[h]=w.y[near.id];g.refreshGrid();
 expect(finaleTargets(g).ready).toBe(true);expect(finaleTargets(g).preferred?.id).toBe(weak.id);
 // Explicit choice still wins regardless of recommendation.
 g.push({t:'attack',target:near.id});g.step();expect(finaleTargets(g).preferred?.id).toBe(near.id);
 g.waitingBosses.delete(weak.id);(g as any).focus=-1;
 expect(finaleTargets(g).preferred?.id).toBe(weak.id);expect(finaleTargets(g).ready).toBe(false);
});
it('preparation is safe only when all surviving portals sleep and their adds are cleared',()=>{
 const g=final(),w=g.w,h=g.heroId;
 expect(finaleTargets(g).ready).toBe(true);
 const m=wake(g,2);expect(finaleTargets(g).ready).toBe(false);
 g.damage(m.id,1e10,h);
 const add=g.spawnEnemyAt('raider',42,42);g.refreshGrid();
 const status=finaleTargets(g);expect(status.ready).toBe(false);expect(status.betweenCleanup).toBe(true);expect(status.cleanup).toBe(add);
 g.damage(add,1e10,h);
 expect(finaleTargets(g).ready).toBe(true);
});

import {finaleManaRecovery,finaleThreatRank} from '../../debug-view/src/finaleRecovery';
it('finale recovery checks learned abilities and actual mana, and leaves ordinary matches unchanged',()=>{
 const g=final();g.mana=0;
 expect(finaleManaRecovery(g).starved).toBe(false);
 g.hero.skills.Q=1;expect(finaleManaRecovery(g).starved).toBe(true);
 g.mana=g.maxMana();expect(finaleManaRecovery(g).starved).toBe(false);
 const old=final(false);old.hero.skills.Q=1;old.mana=0;expect(finaleManaRecovery(old).starved).toBe(false);
 for(const m of g.finalBossMarkers()){g.waitingBosses.delete(m.id);g.damage(m.id,1e10,g.heroId);}
 g.mana=0;expect(finaleManaRecovery(g).starved).toBe(false);
});
it('shows current active boss rank and next rank only for sleeping portals',()=>{
 const g=final();const m=wake(g,2);
 expect(finaleThreatRank(g,m.id)).toBe(1);
 expect(finaleThreatRank(g,g.finalBossMarkers()[0].id)).toBe(2);
 g.damage(m.id,1e10,g.heroId);
 const second=wake(g,1);expect(finaleThreatRank(g,second.id)).toBe(2);
 expect(finaleThreatRank(g,g.finalBossMarkers()[2].id)).toBe(3);
});

import {finaleScout} from '../../debug-view/src/finaleScout';
it('scouting lists actual sleeping portal enemies with next-rank stats and real abilities, no state mutation',()=>{
 const g=final(),w=g.w,hash=g.stateHash(),plan=finaleScout(g)!;
 expect(plan.rank).toBe(1);expect(plan.rows).toHaveLength(4);
 expect(plan.rows.filter(r=>r.recommended)).toHaveLength(1);
 for(const r of plan.rows){
  expect(r.hp).toBe(Math.ceil(w.maxHp[r.id]*EXPEDITION_FINAL_STAGES[0].hp));
  expect(r.damage).toBe(Math.ceil(w.dmg[r.id]*EXPEDITION_FINAL_STAGES[0].damage));
  const def=g.c.enemies[g.enemyTypes[w.type[r.id]]];expect(r.name).toBe(def.name);expect(r.advice.length).toBe(def.abilities?.length??0);
 }
 expect(g.stateHash()).toBe(hash);
 const first=wake(g,2);expect(finaleScout(g)).toBeNull();g.damage(first.id,1e10,g.heroId);
 const next=finaleScout(g)!;expect(next.rank).toBe(2);expect(next.rows).toHaveLength(3);
 expect(next.rows.some(r=>r.id===first.id)).toBe(false);
 const add=g.spawnEnemyAt('raider',42,42);expect(finaleScout(g)).toBeNull();g.damage(add,1e10,g.heroId);expect(finaleScout(g)?.rows).toHaveLength(3);
 expect(finaleScout(final(false))).toBeNull();
});
