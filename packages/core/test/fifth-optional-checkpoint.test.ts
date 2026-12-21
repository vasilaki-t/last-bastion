import {expect,it} from 'vitest';
import {FifthBattle,fifthMission,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
function reachBonus(){
 const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:18,smith:true,healer:false,bonusRequested:true,stars:[13]};
 const b=new FifthBattle(p),g=b.g,w=g.w,h=g.heroId;
 for(let i=0;i<1000&&!b.bonusActive;i++){
   if(b.site){w.x[h]=b.site.x;w.y[h]=b.site.y;}
   for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
   b.update();
 }
 expect(b.bonusActive).toBe(true);
 return {b,g,w,h,p};
}
it('offers the next checkpoint immediately, without a bonus star or bonus gold',()=>{
 const {b,g,p}=reachBonus(),saved=b.takePrimaryCheckpoint()!;
 expect(saved).toMatchObject({stage:19,smith:true,stars:[13]});
 expect(saved.bonusRequested).toBeUndefined();
 expect(saved.carry![0].gold).toBe(g.gold+fifthMission(18)!.reward);
 expect(b.takePrimaryCheckpoint()).toBeNull();
 expect(b.nextCheckpoint()).toBeNull();
 expect(p.stage).toBe(18);
 b.skipBonus();
 expect(b.nextCheckpoint()).toEqual(saved);
});
it('can still replace the draft checkpoint with the completed side objective once',()=>{
 const {b,g,w,h}=reachBonus(),saved=b.takePrimaryCheckpoint()!,atBonus=g.gold;
 for(let i=0;i<1000&&!b.result;i++){
   const site=b.ward??b.site;if(site){w.x[h]=site.x;w.y[h]=site.y;}
   for(const e of [...b.waveGuards,...b.wardGuards])if(b.alive(e))g.damage(e.id,1e6,h);
   b.update();
 }
 const next=b.nextCheckpoint()!;
 expect(next.stage).toBe(saved.stage);
 expect(next.stars).toEqual([13,18]);
 expect(next.carry![0].gold-saved.carry![0].gold).toBe(g.gold-atBonus+fifthMission(18)!.bonus!.reward);
 expect(saved.stars).toEqual([13]);
});
