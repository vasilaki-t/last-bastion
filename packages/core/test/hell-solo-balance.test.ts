import {expect,it} from 'vitest';
import {hellSoloFactor,expeditionCurvePressure,expeditionDifficulty} from '@lb/content';
import {Game,emptyBonus,EXPEDITION_ROUTES,readExpedition} from '../src';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
import {expeditionBalanceRankId,localRanking,appendRun} from '../../debug-view/src/history';
const base={id:'hellsolo001',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
const next={...base,hellBalance:1 as const};
it('new Hell has exact regional fixed pressure, same opening and unchanged swamp v15',()=>{
 for(const {id:route} of EXPEDITION_ROUTES){
  const a=new Game(51,'warrior',undefined,{difficulty:'hell',expedition:{...base,route,...(route==='meadow'||route==='swamp'?{hellCurve:1 as const}:{})}}),b=new Game(51,'warrior',undefined,{difficulty:'hell',expedition:{...next,route}});
  for(const wave of [0,1,2,3,4,7,10]){
   a.wave=b.wave=wave;
   const p=expeditionCurvePressure(expeditionDifficulty.hell,'hell',wave,route,true,true,true,hellSoloFactor(route),route==='swamp');
   expect(b.diff.enemyHp).toBeCloseTo(p.enemyHp,8);expect(b.diff.enemyDmg).toBeCloseTo(p.enemyDmg,8);
   if(wave<=3||route==='swamp'){expect(a.diff.enemyHp).toBeCloseTo(b.diff.enemyHp,8);expect(a.diff.enemyDmg).toBeCloseTo(b.diff.enemyDmg,8);}
  }
 }
 expect(hellSoloFactor('__proto__')).toBeUndefined();
});
it('mutually exclusive ordinary versions; friends, tactical, co-op, easy/normal/hard unchanged',()=>{
 for(const flags of [{frontierOrders:1},{hellCurve:1,route:'meadow'},{regionalBalance:1},{friendChallenge:1,id:'ch1warriornormalmeadow42',route:'meadow'}])
  expect(readExpedition({...next,...flags},1)?.hellBalance).toBeUndefined();
 expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.hellBalance).toBeUndefined();
 for(const difficulty of ['easy','normal','hard']){const a=new Game(42,'warrior',undefined,{difficulty,expedition:base}),b=new Game(42,'warrior',undefined,{difficulty,expedition:next});expect(b.hellBalance).toBe(false);expect(a.stateHash()).toBe(b.stateHash());}
});
it('new Hell replay is deterministic and ranked apart from v15',async()=>{
 const meta={seed:42,hero:'mage',difficulty:'hell',endless:false,waves:10,expedition:{...next,route:'meadow' as const}};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(180);persist(true);
 const replay=await resume(()=>{},true);expect(replay?.hellBalance).toBe(true);expect(replay?.stateHash()).toBe(g.stateHash());clearSave(true);
 const old=expeditionBalanceRankId('hell',true,true,true,true,true,false,false,false,true,true,true,true),fresh=expeditionBalanceRankId('hell',true,true,true,true,true,false,false,false,true,true,true,false,false,false,false,true);
 expect(old).toBe('exp15-hell');expect(fresh).toBe('exp19-hell');
 const row={id:'old',hero:'mage',difficulty:old,mode:'expedition' as const,chapter:1,wave:10,level:30,kills:100,won:true,at:1,seconds:100};const rows=appendRun([row],{...row,id:'fresh',difficulty:fresh});
 expect(localRanking(rows,{difficulty:fresh,mode:'expedition',chapter:1}).map(x=>x.id)).toEqual(['fresh']);
 expect(appendRun(rows,{...row,id:'bad',difficulty:'exp19-normal'})).toEqual(rows);
});
