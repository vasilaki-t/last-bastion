import {expect,it} from 'vitest';
import {Game,emptyBonus,type ExpeditionRun} from '../src';
import {appendRun,readHistory,runGearForHistory,type RunEntry} from '../../debug-view/src/history';
const base:RunEntry={id:'gear-run',hero:'warrior',difficulty:'exp29-normal',mode:'expedition',chapter:7,wave:8,level:20,kills:25,won:false,at:1,seconds:100};
it('records equipped items, paid upgrades and chosen style from a real game, preserving old rows and rejecting malformed optional gear',()=>{
 const expedition:ExpeditionRun={id:'gearjournal',bonus:[emptyBonus()],tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1};
 const g=new Game(42,'warrior',undefined,{expedition});g.gold=1e6;g.storyShopChapter=5;g.equipmentStyle='assault';
 expect(g.buy('boots',true)).toBe(true);expect(g.buy('wind_boots',true)).toBe(true);
 expect(g.reforge('wind_boots',true)).toBe(true);
 const gear=runGearForHistory(g)!;expect(gear.style).toBe('assault');expect(gear.items).toEqual([{id:'wind_boots',level:1,rank:1}]);
 const old={...base,id:'old',difficulty:'exp26-normal'},bad={...base,id:'bad',gear:{style:'assault',items:[{id:'bad-item',level:1,rank:1}]}} as RunEntry;
 const rows=appendRun(appendRun(appendRun([],old),bad),{...base,gear});
 const loaded=readHistory(JSON.stringify({version:1,runs:rows}));expect(loaded.find(r=>r.id===base.id)?.gear).toEqual(gear);expect(loaded.find(r=>r.id==='bad')?.gear).toBeUndefined();expect(loaded.length).toBe(3);
 expect(appendRun([],{...base,mode:'expedition-coop'})).toEqual([]);expect(appendRun([],{...base,chapter:1})).toEqual([]);
});
