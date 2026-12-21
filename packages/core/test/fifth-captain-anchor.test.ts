import {expect,it} from 'vitest';
import {FifthBattle,FIFTH_TOTAL,HIDDEN_ANCHOR_STAGE,fifthMission,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const base:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:FIFTH_TOTAL-1,smith:false,healer:false};
function guards(stars?:number[],captain=true){
  const b=new FifthBattle({...base,stars}),g=b.g,h=g.heroId;
  for(let n=0;n<600;n++){
    if(b.site){g.w.x[h]=b.site.x;g.w.y[h]=b.site.y;}
    for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
    b.update();
    if(b.ward&&(!captain||g.enemyTypes[g.w.type[b.boss!.id]]==='void_herald'))return b.wardStatus?.guards;
    for(const e of b.wardGuards)if(b.alive(e))g.damage(e.id,1e6,h);
    if(b.ward){
      g.w.x[h]=b.ward.x;g.w.y[h]=b.ward.y;
      for(let i=0;i<120&&b.ward;i++)b.update();
    }
  }
}
it('the hidden anchor star reduces only the First Captain’s ward escort',()=>{
  expect(fifthMission(HIDDEN_ANCHOR_STAGE)?.bonus?.title.en).toBe('The Uncharted Anchor');
  expect(guards()).toBe(2);
  expect(guards([17])).toBe(2);
  expect(guards([HIDDEN_ANCHOR_STAGE],false)).toBe(2);
  expect(guards([HIDDEN_ANCHOR_STAGE])).toBe(1);
});
