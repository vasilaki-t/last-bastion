import {expect,it} from 'vitest';
import {readClassicLobbyPlan} from '../../debug-view/src/classicLobby';
it('shares only real classic lobby settings and rejects malformed plans',()=>{
 const plan={difficulty:'hard',waves:30,endless:false,adaptive:true};
 expect(readClassicLobbyPlan({...plan,token:'secret'})).toEqual(plan);
 for(const bad of [{...plan,difficulty:'__proto__'},{...plan,waves:9},{...plan,waves:'30'},{...plan,endless:'false'},{...plan,adaptive:null}])expect(readClassicLobbyPlan(bad)).toBeUndefined();
});
