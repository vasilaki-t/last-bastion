import {expect,it} from 'vitest';
import {SkillReview} from '../src/skillReview';
import {strongestSkillIssue,blockedSkillSummary,previousSkillRun} from '../../debug-view/src/skillCoach';
import type {RunEntry} from '../../debug-view/src/history';
it('names the single most blocked active ability and keeps mana/cooldown separate',()=>{
 const report=new SkillReview();for(let i=0;i<7;i++)report.failed(0,'Q','cooldown');report.failed(0,'E','mana');for(let i=0;i<9;i++)report.failed(0,'W','mana');
 const usage=report.snapshot(0);
 expect(strongestSkillIssue(usage,['Q','E','R'])).toEqual({key:'Q',reason:'cooldown',count:7});
 expect(strongestSkillIssue(usage,['Q','W','E','R'])).toEqual({key:'W',reason:'mana',count:9});
 expect(blockedSkillSummary(usage,'E')).toEqual({mana:1,cooldown:0,total:1});
 expect(strongestSkillIssue(new SkillReview().snapshot(0),['Q'])).toBeUndefined();
});
it('compares only older matching hero, map, mode, version and party size, without changing history',()=>{
 const a=new SkillReview();a.cast(0,'Q',30);const base:RunEntry={id:'current',hero:'mage',difficulty:'exp25-normal',mode:'expedition',chapter:1,wave:10,level:10,kills:1,won:false,at:10,seconds:100,skillUsage:a.snapshot(0)};
 const rows=[base,{...base,id:'good',at:8},{...base,id:'earlier',at:3},{...base,id:'future',at:11},{...base,id:'map',at:9,chapter:2},{...base,id:'hero',at:9,hero:'druid'},{...base,id:'version',at:9,difficulty:'exp24-normal'},{...base,id:'mode',at:9,mode:'expedition-coop' as const},{...base,id:'empty',at:9,skillUsage:undefined}];
 const before=JSON.stringify(rows);expect(previousSkillRun(rows,base)?.id).toBe('good');expect(JSON.stringify(rows)).toBe(before);
 const party={...base,mode:'expedition-coop' as const,partySize:2 as const};expect(previousSkillRun([{...party,id:'other',partySize:3}],party)).toBeUndefined();
});
