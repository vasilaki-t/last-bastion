import {afterEach,expect,it} from 'vitest';
import {expeditionCurvePressure,expeditionGroupPressure,expeditionDifficulty,regionalHellCurve} from '@lb/content';
import {Game,emptyBonus,readExpedition,EXPEDITION_ROUTES} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const old={id:'regionaltest',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
const revised={...old,hellCurve:1 as const};
afterEach(()=>clearSave(true));
it('regional calibration affects just new solo Hell on two maps, preserves opening waves and monotone difficulty',()=>{
 for(const r of EXPEDITION_ROUTES)for(let wave=1;wave<=10;wave++){
  const all=Object.entries(expeditionDifficulty).map(([id,d])=>expeditionCurvePressure(d,id,wave,r.id,true,true,true,undefined,true));
  for(let i=1;i<all.length;i++){expect(all[i].enemyHp).toBeGreaterThan(all[i-1].enemyHp);expect(all[i].enemyDmg).toBeGreaterThan(all[i-1].enemyDmg);}
  for(const [id,d] of Object.entries(expeditionDifficulty)){
   const a=expeditionCurvePressure(d,id,wave,r.id,true,true,true),b=expeditionCurvePressure(d,id,wave,r.id,true,true,true,undefined,true);
   if(wave<=3||!regionalHellCurve(r.id,id))expect(b).toEqual(a);
   else if(r.id==='meadow'){expect(b.enemyHp).toBeLessThan(a.enemyHp);expect(b.enemyDmg).toBeLessThan(a.enemyDmg);}
   else {expect(b.enemyHp).toBeGreaterThan(a.enemyHp);expect(b.enemyDmg).toBeGreaterThan(a.enemyDmg);}
  }
 }
 expect(expeditionCurvePressure(expeditionDifficulty.hell,'hell',10,'meadow',true,true,true,undefined,true)).toEqual({enemyHp:4.29,enemyDmg:3.43});
 const swamp=expeditionCurvePressure(expeditionDifficulty.hell,'hell',10,'swamp',true,true,true,undefined,true);
 expect(swamp.enemyHp).toBeCloseTo(4.6*.96);expect(swamp.enemyDmg).toBeCloseTo(3.78*.96);
});
it('only new validated solo runs can use regional pressure, group and other modes unchanged',()=>{
 for(const {id:route} of EXPEDITION_ROUTES)for(const difficulty of ['easy','normal','hard','hell']){
  const a=new Game(21,'sokol',undefined,{difficulty,expedition:{...old,route}}),b=new Game(21,'sokol',undefined,{difficulty,expedition:{...revised,route}});
  a.wave=b.wave=10;expect(b.regionalHell).toBe(regionalHellCurve(route,difficulty));
  if(b.regionalHell)expect(a.diff.enemyHp).not.toBe(b.diff.enemyHp);else{expect(a.diff.enemyHp).toBe(b.diff.enemyHp);expect(a.stateHash()).toBe(b.stateHash());}
 }
 const party=new Game(21,'sokol',undefined,{difficulty:'hell',coop:['sokol','mirra'],expedition:{...revised,bonus:[emptyBonus(),emptyBonus()],route:'swamp',party:1,bond:1,groupCurve:1}});
 party.wave=10;expect(party.regionalHell).toBe(false);expect(party.expedition?.hellCurve).toBeUndefined();
 expect(party.diff.enemyHp).toBe(expeditionGroupPressure(expeditionDifficulty.hell,'hell',10,'swamp',2,true,true,true).enemyHp);
 expect(readExpedition({...revised,soloBalance:1},1)?.hellCurve).toBeUndefined();expect(readExpedition({...revised,scrollBelt:undefined},1)?.hellCurve).toBeUndefined();
});
it('both historical and regional commands reload deterministically; no mixed ranks',async()=>{
 for(const expedition of [old,revised]){
  const meta={seed:42,hero:'mage',difficulty:'hell',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);
  track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
  const r=await resume(()=>{},true);expect(r?.regionalHell).toBe(expedition===revised);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 }
 const a=expeditionBalanceRankId('hell',true,true,true,true,true,false,false,false,true,true,true),b=expeditionBalanceRankId('hell',true,true,true,true,true,false,false,false,true,true,true,true);
 expect(a).toBe('exp14-hell');expect(b).toBe('exp15-hell');expect(expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true,true)).toBe('exp14-normal');
 const row:RunEntry={id:'old',hero:'mage',difficulty:a,mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};
 const entries=appendRun(appendRun([row],{...row,id:'new',difficulty:b}),{...row,id:'bad',chapter:2,difficulty:b});
 expect(readHistory(JSON.stringify({version:1,runs:entries}))).toHaveLength(2);expect(localRanking(entries,{difficulty:b,mode:'expedition',chapter:1}).map(r=>r.id)).toEqual(['new']);
});
