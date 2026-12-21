import {describe,expect,it} from 'vitest';
import {improveFrostRecord,readFrostRecords} from '../../debug-view/src/frostRecord';
describe('Frost practice records',()=>{
  it('keeps per-hero fastest times and does not mutate the previous table',()=>{
    const a={warrior:2000};
    expect(improveFrostRecord(a,'warrior',2300)).toBeNull();
    expect(improveFrostRecord(a,'warrior',2000)).toBeNull();
    expect(improveFrostRecord(a,'warrior',1900)).toEqual({warrior:1900});
    expect(improveFrostRecord(a,'mage',1800)).toEqual({warrior:2000,mage:1800});
    expect(a).toEqual({warrior:2000});
  });
  it('ignores malformed data and unknown heroes',()=>{
    expect(readFrostRecords('bad')).toEqual({});
    expect(readFrostRecords('{"version":1,"byHero":{"bad":1,"warrior":900,"mage":"12","archer":0}}')).toEqual({warrior:900});
    expect(improveFrostRecord({},'__proto__',10)).toBeNull();
    expect(improveFrostRecord({},'warrior',Infinity)).toBeNull();
  });
});
