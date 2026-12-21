import {expect,it} from 'vitest';
import {ARMORY_ARMOR_REDUCTION,FifthBattle,FORGE_ARMORY_STAGE,LAST_INGOT_STAGE} from '../../debug-view/src/fifthStrike';

function ambushes(stars:number[]){
 const b=new FifthBattle({version:1,stage:LAST_INGOT_STAGE,hero:'warrior',seed:42,smith:true,healer:true,stars});
 const g=b.g,w=g.w,h=g.heroId,rows:(number|string)[][][]=[];
 for(let i=0;i<2000&&b.wave<3;i++){
  w.x[h]=b.wagon.x;w.y[h]=b.wagon.y;
  for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
  b.update();
  if(b.wave>rows.length)rows.push(b.waveGuards.map(e=>[g.enemyTypes[w.type[e.id]],w.armor[e.id],w.maxHp[e.id],w.gold[e.id],w.xp[e.id]]));
 }
 return rows;
}

it('uses the earlier optional armory star to lower only the second ambush heavy guard armor',()=>{
 const ordinary=ambushes([]),won=ambushes([FORGE_ARMORY_STAGE]);
 expect(ordinary).toHaveLength(3);
 expect(won).toEqual(ordinary.map((row,w)=>row.map((e)=>w===1&&e[0]==='plate'?[e[0],Number(e[1])-ARMORY_ARMOR_REDUCTION,...e.slice(2)]:e)));
 expect(won).not.toEqual(ordinary);
});
