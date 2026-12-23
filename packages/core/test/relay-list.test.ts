import {expect,it} from 'vitest';
import {readListedRelayRooms} from '../../debug-view/src/relayTransport';
it('public room list validates codes, slots and rule version; never imports player state',()=>{
 const good={code:'OPEN12',players:2,expedition:true,rules:36,route:'crystal',difficulty:'normal',token:'SECRET',peer:'abc',bonus:{str:6}};
 const rows=readListedRelayRooms({t:'rooms',version:1,rooms:[good,{...good,code:'OPEN12'},{...good,code:'BAD!!'},{...good,code:'FULL12',players:4},{...good,code:'WRNG12',expedition:false},{...good,code:'BADR12',route:'fake'},{...good,code:'BADD12',difficulty:'unknown'}]},true);
 expect(rows).toEqual([{code:'OPEN12',players:2,expedition:true,rules:36,route:'crystal',difficulty:'normal'}]);
 expect(readListedRelayRooms({t:'rooms',version:1,rooms:[]},false)).toEqual([]);
 expect(readListedRelayRooms({t:'rooms',version:2,rooms:[]},false)).toBeUndefined();
 expect(readListedRelayRooms({t:'rooms',version:1,rooms:Array(33).fill(good)},true)).toBeUndefined();
});
