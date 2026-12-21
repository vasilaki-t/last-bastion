import {expect,it} from 'vitest';
import {FIFTH_TOTAL,FINALE_SIEGE_WAVE,SIEGE_RESERVE_STAGE,FifthBattle,fifthMission,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
function approach(stars?:number[]){
 const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:FIFTH_TOTAL-1,smith:false,healer:false,stars};
 const b=new FifthBattle(p),g=b.g,w=g.w,h=g.heroId;
 expect(b.incomingAttack?.siege).toBe(0);
 expect(b.callIncomingAttack()).toBe(true);
 const first=b.waveGuards.map(e=>g.enemyTypes[w.type[e.id]]);
 for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
 expect(b.wave).toBe(FINALE_SIEGE_WAVE-1);
 const preview=b.incomingAttack?.siege;
 expect(b.callIncomingAttack()).toBe(true);
 return {first,preview,pack:b.waveGuards.map(e=>[g.enemyTypes[w.type[e.id]],w.gold[e.id],w.xp[e.id]]),boss:g.enemyTypes[w.type[b.boss!.id]]};
}
it('breaking the reserve removes only the finale’s second-attack catapult and warning',()=>{
 expect(fifthMission(SIEGE_RESERVE_STAGE)?.bonus?.title.en).toBe('Split the Column');
 const normal=approach(), changed=approach([SIEGE_RESERVE_STAGE]);
 expect(approach([18])).toEqual(normal);
 expect(normal.preview).toBe(1);
 expect(changed.preview).toBe(0);
 expect(normal.boss).toBe('siege_breaker');
 expect(changed.boss).toBe(normal.boss);
 expect(changed.first).toEqual(normal.first);
 expect(normal.pack[0][0]).toBe('catapult');
 expect(changed.pack[0][0]).toBe('crossbow');
 expect(changed.pack[0].slice(1)).toEqual(normal.pack[0].slice(1));
 expect(changed.pack.slice(1)).toEqual(normal.pack.slice(1));
});
