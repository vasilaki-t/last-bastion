import { expect,it } from 'vitest';
import { Game } from '../src/index';
import { waveCash } from '../../debug-view/src/waveFeedback';
it('shows paid wave income rather than a hypothetical reward on wave-clear',()=>{
 const g=new Game(17,'warrior',undefined,{difficulty:'easy'});
 expect(waveCash([{t:'waveCleared',wave:1},{t:'gold',reason:'kill',amount:20}]).total).toBe(0);
 const before=g.gold;g.push({t:'callWave'});g.step();
 const first=waveCash(g.events);expect(first.total).toBe(g.gold-before);expect(first.early).toBeGreaterThan(0);
 g.events.length=0;g.wave=1;g.nextWaveIn=0;
 const later=g.gold;g.step();const second=waveCash(g.events);
 expect(second.wave).toBeGreaterThan(0);expect(second.total).toBe(g.gold-later);
 expect(second.total).toBe(second.wave+second.interest+second.early);
});
