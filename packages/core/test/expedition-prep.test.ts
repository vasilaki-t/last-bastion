import {it,expect} from 'vitest';
import {Game,emptyBonus} from '../src/index';
import {manualPrep,recommendedPrep,readPrep,prepCommands,prepStyle} from '../../debug-view/src/expeditionPrep';
import {content as defs} from '@lb/content';
const build={id:'readyplan01',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:1 as const};
it('validates preferences without activating malformed settings',()=>{
 expect(readPrep(null)).toBeNull();expect(readPrep('{"version":1,"repair":true,"gear":true,"builder":false,"reserve":100}')).toBeNull();
 expect(readPrep('{"version":1,"repair":"false","gear":true,"builder":false,"reserve":0}')).toBeNull();
 for(const p of [manualPrep(),recommendedPrep(),{repair:false,gear:true,builder:true,reserve:2 as const}])expect(readPrep(JSON.stringify({version:1,...p}))).toEqual(p);
 expect(prepCommands(manualPrep(),'warrior',undefined)).toEqual([]);
 expect(prepCommands(recommendedPrep(),'warrior',undefined)).toEqual([{t:'autoRepair',on:true},{t:'autoGear',config:{style:'guardian',reserve:1}}]);
 expect(prepStyle('warrior','assault')).toBe('assault');
 expect(prepCommands({...recommendedPrep(),builder:true},'mage','balanced','warden').some(c=>c.t==='autoBuilder')).toBe(false);
});
it('every hero receives a legal recorded preparation, no free items or gold; replay matches',()=>{
 for(const hero of Object.keys(defs.heroes)){
  const a=new Game(8,hero,undefined,{expedition:{...build,contract:'fortifier'}}),b=new Game(8,hero,undefined,{expedition:{...build,contract:'fortifier'}});
  const initial=a.gold,cmds=prepCommands({...recommendedPrep(),builder:true,reserve:2},hero,'guardian','fortifier');
  for(const c of cmds){a.push(c);b.push(c);}a.step();b.step();
  expect(a.autoRepair).toBe(true);expect(a.autoGear).toEqual({style:'guardian',reserve:2});expect(a.autoBuilderOwner).toBe(0);
  expect(a.gold).toBeLessThanOrEqual(initial);expect(a.stateHash()).toBe(b.stateHash());
  a.run(60);b.run(60);expect(a.stateHash()).toBe(b.stateHash());
 }
});
