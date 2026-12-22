import {expect,it} from 'vitest';
import {content,DIFFICULTY_IDS,expeditionDifficulty,expeditionCurvePressure,expeditionGroupPressure,expeditionGroupFactors,EXPEDITION_FINAL_STAGES} from '../../content/src/index';
import {Game,emptyBonus,EXPEDITION_ROUTES,readExpedition,type ExpeditionRouteId} from '../src';
import {Lockstep,type Start,type Transport,type NetPeer} from '../../debug-view/src/lockstep';
import {appendRun,readHistory,localRanking,expeditionBalanceRankId,type RunEntry} from '../../debug-view/src/history';
const roster=['warrior','niva','mage','paladin'];
const make=(size:number,group=true,difficulty='normal',route:ExpeditionRouteId='meadow')=>new Game(913,'warrior',undefined,{coop:roster.slice(0,size),difficulty,expedition:{id:'groupcurve913',bonus:roster.slice(0,size).map(emptyBonus),route,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,party:1,bond:1,...(group?{groupCurve:1 as const}:{})}});
it('fixed group pressure is continuous, preserves the first three waves, ordered by difficulty and roster size everywhere',()=>{
 for(const {id:route} of EXPEDITION_ROUTES)for(let wave=0;wave<=10;wave++){
  for(let size=1;size<=4;size++){
   const values=DIFFICULTY_IDS.map(id=>expeditionGroupPressure(expeditionDifficulty[id],id,wave,route,size,true,true,true));
   for(let i=0;i<4;i++){const key=DIFFICULTY_IDS[i],base=expeditionCurvePressure(expeditionDifficulty[key],key,wave,route,true,true,true),v=values[i];
    if(wave<=3||size===1)expect(v).toEqual(base);
    if(wave>3&&size>1){if(route==='sunken')expect(v.enemyHp*(1+content.combat.coopHpPerPlayer*(size-1))).toBeGreaterThan(base.enemyHp);else{expect(v.enemyHp).toBeGreaterThanOrEqual(base.enemyHp);expect(v.enemyDmg).toBeGreaterThanOrEqual(base.enemyDmg);}}
    if(i>0){expect(v.enemyHp).toBeGreaterThan(values[i-1].enemyHp);expect(v.enemyDmg).toBeGreaterThan(values[i-1].enemyDmg);}
    if(size>1&&(route!=='sunken'||size>2)){const prev=expeditionGroupPressure(expeditionDifficulty[key],key,wave,route,size-1,true,true,true);expect(v.enemyHp).toBeGreaterThanOrEqual(prev.enemyHp);expect(v.enemyDmg).toBeGreaterThanOrEqual(prev.enemyDmg);}
    if(wave>0){const prev=expeditionGroupPressure(expeditionDifficulty[key],key,wave-1,route,size,true,true,true);expect(v.enemyHp).toBeGreaterThanOrEqual(prev.enemyHp);expect(v.enemyDmg).toBeGreaterThanOrEqual(prev.enemyDmg);}
   }
  }
 }
});
it('real spawned enemies and final portal bosses scale for two/three/four players without changing equipment economy or early waves',()=>{
 for(const size of [2,3,4])for(const diff of DIFFICULTY_IDS){
  const before=make(size,false,diff),after=make(size,true,diff);
  expect(before.groupCurve).toBe(false);expect(after.groupCurve).toBe(true);
  for(const wave of [1,3,4,7,10]){
   before.wave=after.wave=wave;
   const a=before.spawnEnemyAt('raider',40,40),b=after.spawnEnemyAt('raider',40,40),f=expeditionGroupFactors(diff,size,wave);
   expect(after.w.maxHp[b]/before.w.maxHp[a]).toBeCloseTo(f.hp,2);expect(after.w.dmg[b]/before.w.dmg[a]).toBeCloseTo(f.damage,2);
   expect(after.w.gold[b]).toBe(before.w.gold[a]);expect(after.w.xp[b]).toBe(before.w.xp[a]);
  }
  before.wave=after.wave=10;(before as any).startFinal();(after as any).startFinal();
  const f=expeditionGroupFactors(diff,size,10),a=before.finalBossMarkers(),b=after.finalBossMarkers();
  expect(b).toHaveLength(a.length);for(let i=0;i<a.length;i++){expect(after.w.maxHp[b[i].id]/before.w.maxHp[a[i].id]).toBeCloseTo(f.hp,2);expect(after.w.dmg[b[i].id]/before.w.dmg[a[i].id]).toBeCloseTo(f.damage,2);}
  const first=b[0],hp=after.w.maxHp[first.id],dmg=after.w.dmg[first.id],h=after.heroIds()[0];after.w.x[h]=after.w.x[first.id]+3;after.w.y[h]=after.w.y[first.id];after.refreshGrid();after.step();
  expect(after.finalBossMarkers()[0].awakened).toBe(1);expect(after.w.maxHp[first.id]/hp).toBeCloseTo(EXPEDITION_FINAL_STAGES[0].hp,3);expect(after.w.dmg[first.id]/dmg).toBeCloseTo(EXPEDITION_FINAL_STAGES[0].damage,3);
 }
});
it('solo and old group metadata are never silently upgraded; corrupt partial revisions are ignored',()=>{
 const g=make(4),exp=g.expedition!;
 expect(readExpedition({...exp,groupCurve:2},4)?.groupCurve).toBeUndefined();
 expect(readExpedition({...exp,bond:undefined},4)?.groupCurve).toBeUndefined();
 expect(readExpedition({...exp,party:undefined},4)?.groupCurve).toBeUndefined();
 expect(readExpedition({...exp,bonus:[emptyBonus()]},1)?.groupCurve).toBeUndefined();
 const a=make(1,false),b=make(1,true);a.wave=b.wave=10;
 expect(a.diff.enemyHp).toBe(b.diff.enemyHp);expect(a.diff.enemyDmg).toBe(b.diff.enemyDmg);expect(a.stateHash()).toBe(b.stateHash());
 expect(expeditionGroupFactors('unknown',4,10)).toEqual({hp:1,damage:1});
});
it('actual three-player lockstep with group rules yields identical hashes at late wave after ordered inputs',()=>{
 const players=['one','two','three'],games=players.map(()=>make(3)),states=players.map(()=>({} as Record<string,unknown>));
 const start:Start={rules:32,gid:'curve-lock',seed:913,diff:'normal',endless:false,players,heroes:roster.slice(0,3),expedition:games[0].expedition};
 const peers=(me:number):NetPeer[]=>players.map((id,i)=>({id,me:i===me,state:states[i]}));
 const ls=games.map((g,i)=>new Lockstep(g,start,i,{kind:'local',me:players[i],connected:()=>true,diag:()=>'',set:patch=>Object.assign(states[i],structuredClone(patch)),onPeers:()=>{},peers:()=>peers(i)} as Transport));
 for(const g of games){g.wave=9;g.nextWaveIn=1e8;}
 for(const l of ls)l.send({t:'learn',key:'Q'});ls[0].send({t:'callWave'});
 for(let n=0;n<180;n++){for(const l of ls)l.publish();for(let i=0;i<3;i++)ls[i].receive(peers(i));for(let i=0;i<3;i++)if(games[i].tick<ls[i].limit()){ls[i].feed();games[i].step();games[i].view(i);ls[i].stepped();}}
 expect(games.every(g=>g.wave===10)).toBe(true);expect(games.every(g=>g.stateHash()===games[0].stateHash())).toBe(true);expect(ls.every(l=>!l.desync)).toBe(true);
});
it('exp10 records keep protection stats and compare only same roster size; old exp9 and solo remain valid',()=>{
 const old=expeditionBalanceRankId('normal',true,true,true,true,true,true,true),key=expeditionBalanceRankId('normal',true,true,true,true,true,true,true,true);
 expect(old).toBe('exp9-normal');expect(key).toBe('exp10-normal');
 const past:RunEntry={id:'old',hero:'warrior',difficulty:old,mode:'expedition-coop',chapter:1,wave:10,level:10,kills:120,won:true,at:1,seconds:60,protected:50};
 const next:RunEntry={...past,id:'duo-new',difficulty:key,partySize:2,wave:8,at:2};
 const trio:RunEntry={...next,id:'trio-new',partySize:3,wave:9,at:3};
 const quad:RunEntry={...next,id:'quad-new',partySize:4,wave:10,at:4};
 const invalid={...quad,id:'bad-solo',mode:'expedition' as const},badSize={...quad,id:'bad-size',partySize:undefined};
 const rows=readHistory(JSON.stringify({version:1,runs:[past,next,trio,quad,invalid,badSize]}));
 expect(rows.map(r=>r.id)).toEqual(['quad-new','trio-new','duo-new','old']);
 expect(localRanking(rows,{mode:'expedition-coop',chapter:1,difficulty:key,partySize:2})).toEqual([next]);
 expect(localRanking(rows,{mode:'expedition-coop',chapter:1,difficulty:key,partySize:3})).toEqual([trio]);
 expect(localRanking(rows,{mode:'expedition-coop',chapter:1,difficulty:key,partySize:4})).toEqual([quad]);
 expect(localRanking(rows,{mode:'expedition-coop',chapter:1,difficulty:old})).toEqual([past]);
 expect(appendRun(rows,badSize)).toEqual(rows);
});
