import type { GameEvent } from '@lb/core';
/** Aggregate only actual income paid on the wave-start tick, never kill gold or an expected reward. */
export function waveCash(events:readonly GameEvent[]){
  let wave=0,interest=0,early=0;
  if(events.some(e=>e.t==='waveStarted')){
    for(const e of events)if(e.t==='gold'){
      if(e.reason==='wave')wave+=e.amount;
      if(e.reason==='interest')interest+=e.amount;
      if(e.reason==='earlyCall')early+=e.amount;
    }
  }
  return {wave,interest,early,total:wave+interest+early};
}

/** Campaign simulation keeps a global wave number; the map counter uses its local number. */
export function localWave(globalWave:number,offset:number){return Math.max(0,globalWave-offset);}
