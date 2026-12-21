import {expect,it} from 'vitest';
import {FifthBattle,FERRYMAN_STAGE,FOURTH_BEACON_STAGE,fifthMission,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
function setup(stars?:number[]){
 const p:FifthCheckpoint={version:1,hero:'mage',seed:42,stage:FERRYMAN_STAGE,smith:false,healer:false,stars};
 const b=new FifthBattle(p),g=b.g,w=g.w,h=g.heroId;
 b.update();
 expect(b.wave).toBe(1);
 for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
 const escort=()=>{w.x[h]=b.wagon.x;w.y[h]=b.wagon.y;b.update();};
 const signature=()=>b.waveGuards.map(e=>[g.enemyTypes[w.type[e.id]],w.maxHp[e.id],w.gold[e.id],w.xp[e.id]]);
 return {b,g,w,h,escort,signature};
}
it('the fourth beacon enables optional preemption, not an extra ambush or a reward loop',()=>{
 expect(fifthMission(FOURTH_BEACON_STAGE)?.bonus?.title.en).toBe('The Fourth Beacon');
 const ordinary=setup(),scouted=setup([FOURTH_BEACON_STAGE]),optOut=setup([FOURTH_BEACON_STAGE]);
 expect(ordinary.b.ferryAmbush).toBeNull();
 expect(ordinary.b.pullFerryAmbush()).toBe(false);
 expect(scouted.b.ferryAmbush?.ready).toBe(false);
 expect(scouted.b.markers()).toEqual(expect.arrayContaining([expect.objectContaining({color:'#a4e0fb'})]));
 for(const x of [ordinary,optOut])for(let i=0;i<2000&&x.b.wave<2;i++)x.escort();
 expect(optOut.signature()).toEqual(ordinary.signature());
 const {b,w,h,g}=scouted;
 const mark=b.ferryAmbush!;
 w.x[h]=mark.x;w.y[h]=mark.y;
 expect(b.pullFerryAmbush()).toBe(true);
 expect(b.pullFerryAmbush()).toBe(false);
 expect(b.wave).toBe(2);
 expect(b.wagonLeg).toBe(0);
 expect(scouted.signature()).toEqual(ordinary.signature());
 expect(b.markers().some(m=>m.color==='#a4e0fb')).toBe(false);
 for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
 for(let i=0;i<2000&&b.wagonLeg<1;i++)scouted.escort();
 expect(b.wagonLeg).toBe(1);
 expect(b.wave).toBe(2);
 expect(b.remaining()).toBe(0);
 for(let i=0;i<2000&&b.wave<3;i++)scouted.escort();
 expect(b.wave).toBe(3);
 expect(b.wagonLeg).toBe(2);
});
