import {afterEach,expect,it} from 'vitest';
import {Game,emptyBonus} from '../src';
import {SkillReview} from '../src/skillReview';
import {clearSave,track,persist,resume} from '../../debug-view/src/save';
import {appendRun,readHistory,skillUsageForHistory,type RunEntry} from '../../debug-view/src/history';
const exp={id:'skillreview01',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
afterEach(()=>clearSave(true));
it('counts only actual cast and mana/cooldown failures, never passives or potion attempts',()=>{
 const g=new Game(42,'mage',undefined,{expedition:exp});
 expect(g.cast('Q')).toBe(false);expect(g.skillUsage().Q.casts).toBe(0);
 g.push({t:'learn',key:'Q'});g.step();const cost=g.manaCost('Q');
 expect(cost).toBeGreaterThan(0);g.mana=0;expect(g.cast('Q')).toBe(false);
 g.mana=g.maxMana();expect(g.cast('Q')).toBe(true);expect(g.cast('Q')).toBe(false);
 expect(g.skillUsage().Q).toEqual({casts:1,mana:cost,blockedMana:1,blockedCooldown:1});
 const copy=g.skillUsage();copy.Q.casts=99;expect(g.skillUsage().Q.casts).toBe(1);
});
it('rebuilds usage on deterministic resume without changing hashes or player slots',async()=>{
 const meta={seed:42,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition:exp};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);
 g.push({t:'learn',key:'Q'});g.step();g.push({t:'cast',key:'Q'});g.step();g.push({t:'cast',key:'Q'});g.step();persist(true);
 expect(g.skillUsage().Q.casts).toBe(1);const restored=await resume(()=>{},true);
 expect(restored?.skillUsage()).toEqual(g.skillUsage());expect(restored?.stateHash()).toBe(g.stateHash());
 const a=new SkillReview();a.cast(1,'Q',44);a.failed(0,'W','mana');expect(a.snapshot(1).Q.casts).toBe(1);expect(a.snapshot(0).Q.casts).toBe(0);expect(a.snapshot(0).W.blockedMana).toBe(1);
});
it('keeps validated optional usage in journal and drops malformed reports without losing runs',()=>{
 const a=new SkillReview();a.cast(0,'Q',12.5);a.failed(0,'R','mana');const usage=skillUsageForHistory(a.snapshot(0))!;
 expect(usage.Q.mana).toBe(13);
 const old:RunEntry={id:'old',hero:'mage',difficulty:'exp24-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:10,won:false,at:1,seconds:100};
 const r={...old,id:'new',at:2,skillUsage:usage};
 expect(readHistory(JSON.stringify({version:1,runs:appendRun([old],r)}))).toEqual([r,old]);
 const bad={...r,skillUsage:{...usage,Q:{...usage.Q,mana:-4}}};
 expect(readHistory(JSON.stringify({version:1,runs:[bad,old]}))).toEqual([{...old,id:'new',at:2},old]);
});
