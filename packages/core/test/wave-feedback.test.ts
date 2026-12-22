import { expect,it } from 'vitest';
import { Game, KIND, FLAG } from '../src/index';
import { localWave,waveCash } from '../../debug-view/src/waveFeedback';
it('shows paid wave income rather than a hypothetical reward on wave-clear',()=>{
 const g=new Game(17,'warrior',undefined,{difficulty:'easy'});
 expect(waveCash([{t:'waveCleared',wave:1},{t:'gold',reason:'kill',amount:20}]).total).toBe(0);
 const before=g.gold;g.push({t:'callWave'});g.step();
 const first=waveCash(g.events);expect(first.total).toBe(g.gold-before);expect(first.early).toBeGreaterThan(0);
 g.events.length=0;(g as unknown as {queue:unknown[]}).queue.length=0;
 for(let i=0;i<g.w.n;i++)if(g.w.alive[i]&&g.w.kind[i]===KIND.enemy&&!(g.w.flags[i]&FLAG.neutral))g.w.remove(i);
 g.wave=1;g.nextWaveIn=0;
 const later=g.gold;g.step();const second=waveCash(g.events);
 expect(second.wave).toBeGreaterThan(0);expect(second.total).toBe(g.gold-later);
 expect(second.total).toBe(second.wave+second.interest+second.early);
});

it('counts local waves consistently for all maps and supports nonzero offsets',()=>{
 expect(localWave(51,50)).toBe(1);
 for(let chapter=1;chapter<=5;chapter++){
  const g=new Game(17,'warrior',undefined,{chapter});
  const off=g.chapter.waveOffset,total=g.lastWave-off;
  expect(localWave(off,off)).toBe(0);
  expect(localWave(off+1,off)).toBe(1);
  expect(localWave(g.lastWave,off)).toBe(total);
  expect(total).toBeGreaterThan(0);
 }
});
