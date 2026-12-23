import {expect,it} from 'vitest';
import {expeditionInsights} from '../../debug-view/src/journalInsights';
import type {RunEntry} from '../../debug-view/src/history';
const base:RunEntry={id:'testbattle1',hero:'mage',difficulty:'exp26-normal',mode:'expedition',chapter:1,wave:8,level:20,kills:10,won:false,at:1,seconds:100,review:{wallDamage:300,worstWave:7,worstWaveDamage:200,topEnemy:{id:'healer',damage:120},repairCount:1,autoRepairs:1,repairGold:20,repairHp:100,falls:2}};
it('counts only real unique solo expedition results and describes actual reviewed losses without mixing balance versions',()=>{
 const old={...base,id:'testbattle2',difficulty:'exp18-normal',won:true},win={...base,id:'testbattle3',won:true},loss={...base,id:'testbattle4',hero:'druid',review:{...base.review!,topEnemy:{id:'healer',damage:70}}};
 const rows=[base,base,old,win,loss,{...base,id:'testbattle5',mode:'arena' as const},{...base,id:'testbattle6',mode:'expedition-coop' as const}];
 const current=expeditionInsights(rows);expect(current.played).toBe(3);expect(current.wins).toBe(1);expect(current.tiers[1]).toEqual({level:'normal',played:3,wins:1});expect(current.reviewed).toBe(2);expect(current.threat).toEqual({id:'healer',count:2,damage:190});expect(current.worstWave).toEqual([7,2]);expect(current.heroes.map(h=>h.id)).toEqual(['mage','druid']);expect(expeditionInsights(rows,'all').played).toBe(4);expect(expeditionInsights([]).threat).toBeUndefined();
});

it('filters all totals, recent results and loss diagnostics by actual hero and region without rewriting history',()=>{
 const rows=[base,{...base,id:'otherhero',hero:'druid',won:true,at:20},{...base,id:'othermap',chapter:3,at:25},{...base,id:'selected',won:true,at:30},{...base,id:'old',difficulty:'exp18-normal',won:true,at:40}];
 const before=JSON.stringify(rows),x=expeditionInsights(rows,'current',{hero:'mage',chapter:1});
 expect(x.played).toBe(2);expect(x.wins).toBe(1);expect(x.recent.map(r=>r.id)).toEqual(['selected','testbattle1']);expect(x.reviewed).toBe(1);
 expect(expeditionInsights(rows,'all',{hero:'mage',chapter:1}).recent.map(r=>r.id)).toEqual(['old','selected','testbattle1']);
 expect(expeditionInsights(rows,'current',{hero:'druid',chapter:6}).played).toBe(0);expect(JSON.stringify(rows)).toBe(before);
});
it('includes current Crystal Wardens results and prepares the same hero, region and tier without starting a game',async()=>{
 const {journalRetryPlan}=await import('../../debug-view/src/journalInsights');
 const crystal={...base,id:'crystalnew',chapter:7,difficulty:'exp29-hard'},bad={...base,id:'wrongregion',chapter:1,difficulty:'exp29-hard'};
 expect(expeditionInsights([crystal,bad]).played).toBe(1);
 expect(expeditionInsights([crystal,bad],'all').played).toBe(2);
 expect(journalRetryPlan(crystal)).toEqual({hero:'mage',route:'crystal',difficulty:'hard'});
 expect(journalRetryPlan({...crystal,mode:'expedition-coop'})).toBeNull();
 expect(journalRetryPlan({...crystal,chapter:99})).toBeNull();
});
