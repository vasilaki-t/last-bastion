import {expect,it} from 'vitest';
import {Game,EXPEDITION_ROUTES,emptyBonus} from '../src';
import {titanHuntPlan,bestHuntRoute,huntPotential,nextTitanEncounter} from '../../debug-view/src/titanHuntPlan';
it('preview matches actual hunt bosses on all six maps and suggests only open missing-trophy routes',()=>{
 for(const {id:route} of EXPEDITION_ROUTES){
  const g=new Game(42,'mage',undefined,{difficulty:'normal',expedition:{id:'huntplan01',bonus:[emptyBonus()],route,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,bossHunt:1}});
  const p=titanHuntPlan(route);
  for(const row of p.encounters){g.wave=row.wave-1;(g as any).queue=[];(g as any).startWave();const boss=(g as any).queue.find((s:any)=>g.c.enemies[g.enemyTypes[s.type]].boss);expect(g.enemyTypes[boss.type]).toBe(row.id);}
  (g as any).queue=[];g.wave=10;(g as any).startFinal();expect(g.finalBossMarkers().map(m=>g.enemyTypes[g.w.type[m.id]])).toEqual(p.final);
 }
 expect(bestHuntRoute('meadow',{},2,{seals:0,xp:0})?.id).toBe('meadow');expect(huntPotential('meadow',{},2).gain).toBe(100);
 const trophies={iron_colossus:2 as const};expect(huntPotential('meadow',trophies,2).earlyGain).toBe(0);expect(bestHuntRoute('meadow',trophies,2,{seals:0,xp:999999})?.earlyGain).toBe(20);
});

it('forecasts only the immediately upcoming actual Titan wave on all routes',()=>{for(const {id} of EXPEDITION_ROUTES){const plan=titanHuntPlan(id);for(let wave=0;wave<=10;wave++)expect(nextTitanEncounter(id,wave)).toBe(plan.encounters.find(e=>e.wave===wave+1)?.id);}});
