import { afterEach, expect, it } from 'vitest';
import { Game, type Command } from '../src/index';
import { legacyContent, persist, resume, savedRun, stopTracking, store } from '../../debug-view/src/save';
import { appendRun, balanceRankId, localRanking, type RunEntry } from '../../debug-view/src/history';

afterEach(() => { stopTracking(); store().removeItem('lb_run_v1'); });
it('opens a v7 campaign deterministically and can save/continue it again on its old balance', async () => {
  const opts={difficulty:'nightmare',waves:20,legacyBalance:true};
  const direct=new Game(811,'warrior',legacyContent,opts);
  const cmds:[number,Command][]=[[0,{t:'callWave'}],[14,{t:'moveTo',x:1,y:6}],[90,{t:'learn',key:'Q'}]];
  for(let i=0;i<460;i++){for(const [tick,c] of cmds)if(tick===direct.tick)direct.push(c);direct.step();}
  store().setItem('lb_run_v1',JSON.stringify({v:1,build:269835977,seed:811,hero:'warrior',...opts,legacyBalance:undefined,endless:false,tick:460,wave:direct.wave,level:direct.hero.level,savedAt:10,cmds}));
  expect(savedRun()?.compatible).toBe(true);
  const replay=await resume(()=>{});
  expect(replay?.difficultyId).toBe('nightmare');
  expect(replay?.stateHash()).toBe(direct.stateHash());
  persist(true);
  expect((await resume(()=>{}))?.stateHash()).toBe(direct.stateHash());
});
it('keeps old and new personal scores under distinct balance rules',()=>{
  const old:RunEntry={id:'old',hero:'warrior',difficulty:'normal',mode:'solo',chapter:1,wave:50,won:true,level:3,kills:20,at:460,seconds:40};
  const key=balanceRankId('normal',false);
  const rows=appendRun([old],{...old,id:'new',difficulty:key,wave:21,won:false});
  expect(localRanking(rows,{difficulty:key,mode:'solo',chapter:1}).map(x=>x.id)).toEqual(['new']);
  expect(localRanking(rows,{difficulty:'normal',mode:'solo',chapter:1}).map(x=>x.id)).toEqual(['old']);
});
