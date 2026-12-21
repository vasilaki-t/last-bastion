import {expect,it} from 'vitest';
import {BROKEN_AMBUSH_STAGE,ROAD_HOME_STAGE,FifthBattle,fifthMission,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
function third(stars?:number[]){
 const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:ROAD_HOME_STAGE,smith:false,healer:false,stars};
 const b=new FifthBattle(p),g=b.g,w=g.w,h=g.heroId;
 for(let i=0;i<2000&&b.wave<3;i++){
  w.x[h]=b.wagon.x;w.y[h]=b.wagon.y;
  for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
  b.update();
 }
 expect(b.wave).toBe(3);
 return b.waveGuards.map(e=>[g.enemyTypes[w.type[e.id]],w.gold[e.id],w.xp[e.id]]);
}
it('changes the third Road Home ambush only after the broken crossing star',()=>{
 expect(fifthMission(BROKEN_AMBUSH_STAGE)?.bonus?.title.en).toBe('Ambush Broken');
 expect(fifthMission(ROAD_HOME_STAGE)?.title.en).toBe('The Road Home');
 const normal=third(), changed=third([BROKEN_AMBUSH_STAGE]);
 expect(third([12])).toEqual(normal);
 expect(normal[0][0]).toBe('catapult');
 expect(changed[0][0]).toBe('crossbow');
 expect(changed.slice(1)).toEqual(normal.slice(1));
 expect(changed[0].slice(1)).toEqual(normal[0].slice(1));
});
