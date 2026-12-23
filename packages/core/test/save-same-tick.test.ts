import {afterEach,expect,it} from 'vitest';
import {Game,emptyBonus,RETURN_SCROLL,type ExpeditionRun} from '../src';
import {track,persist,resume,savedRun,clearSave} from '../../debug-view/src/save';
const expedition:ExpeditionRun={id:'sametick137',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
const meta={seed:77,hero:'warrior',difficulty:'normal',endless:false,waves:10,expedition};
afterEach(()=>clearSave(true));
it('keeps a command sent on the same tick as an existing pagehide checkpoint',async()=>{
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);persist(true);
 g.push({t:'autoRepair',on:true});persist(true);
 expect(savedRun(true)?.tick).toBe(0);
 expect(savedRun(true)?.cmds).toEqual([[0,{t:'autoRepair',on:true}]]);
 const r=await resume(()=>{},true);expect(r).not.toBeNull();g.step();r!.step();expect(r!.autoRepair).toBe(true);expect(r!.stateHash()).toBe(g.stateHash());
});
it('restores the same-tick return order with one real scroll, without premature consumption',async()=>{
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);
 g.push({t:'buy',item:RETURN_SCROLL,plaza:true});g.push({t:'moveTo',x:20,y:0});g.run(110);
 expect(g.canReturnScroll()).toBe(true);persist(true);
 g.push({t:'returnScroll'});persist(true);expect(savedRun(true)?.cmds.at(-1)).toEqual([g.tick,{t:'returnScroll'}]);
 const r=await resume(()=>{},true);expect(r?.returnScrolls()).toBe(1);g.step();r!.step();expect(r?.returnAt).toBeGreaterThan(0);expect(r?.stateHash()).toBe(g.stateHash());
 g.run(80);r!.run(80);expect(r?.returnScrolls()).toBe(0);expect(r?.stateHash()).toBe(g.stateHash());
});
