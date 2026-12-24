import {describe,expect,it} from 'vitest';
import {recKey,readPersonalRecords,mergePersonalRecords} from '../../debug-view/src/recordData';

describe('personal record scopes',()=>{
 const r={wave:40,level:10,kills:300,won:false,at:1800000000000},win={...r,wave:50,won:true};
 it('keeps legacy mixed results without interpreting them as solo',()=>{
   const legacy=recKey('warrior','v4-normal',false),solo=recKey('warrior','v4-normal',false,1),duo=recKey('warrior','v4-normal',false,2),trio=recKey('warrior','v4-normal',false,3),four=recKey('warrior','v4-normal',false,4);
   expect(new Set([legacy,solo,duo,trio,four]).size).toBe(5);
   const saved=readPersonalRecords(JSON.stringify({[legacy]:win,[solo]:r,[duo]:r,[trio]:win,[four]:r}));
   expect(saved).toEqual({[legacy]:win,[solo]:r,[duo]:r,[trio]:win,[four]:r});
   expect(mergePersonalRecords(saved,{[duo]:win})).toEqual({...saved,[duo]:win});
 });
 it('keeps endless results separate and rejects malformed new scopes',()=>{
   const party=recKey('warrior','v4-normal',true,3),solo=recKey('warrior','v4-normal',true,1);
   expect(party).not.toEqual(solo);
   expect(readPersonalRecords(JSON.stringify({[party]:r,[solo]:win,'warrior|v4-normal|p5e':win,'warrior|v4-normal|p0c':win}))).toEqual({[party]:r,[solo]:win});
 });
});
