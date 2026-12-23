import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game,emptyBonus,canLearn,canPickTalent,skillsMaxed,type ExpeditionRun} from '../src';
import {nextTrainingCommand} from '../../debug-view/src/trainingGuide';
const expedition:ExpeditionRun={id:'autotrain01',bonus:[emptyBonus()],tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:1};
it('each hero buys only legal skill ranks and talents, preserving locked points and spending overflow only after mastery',()=>{
 for(const id of Object.keys(content.heroes)){
  const g=new Game(42,id,undefined,{difficulty:'normal',expedition});
  g.nextWaveIn=1e6;
  for(const level of [1,4,6,12,18,30,50]){
   g.hero.level=level;g.hero.points=5;
   let n=0;for(;n<30;n++){const c=nextTrainingCommand(g);if(!c)break;
    if(c.t==='learn'){expect(canLearn(g.hero,c.key,g.c)).toBe(true);expect(g.hero.points).toBeGreaterThan(0);}
    else if(c.t==='talent')expect(canPickTalent(g.hero,c.tier,g.c)).toBe(true);
    else if(c.t==='pointToStat'){expect(skillsMaxed(g.hero)).toBe(true);expect(c.stat).toBe(g.hero.def.primary);}
    else throw Error('invalid command');
    g.push(c);g.step();
   }
   expect(n).toBeLessThan(30);expect(g.hero.points).toBeGreaterThanOrEqual(0);
  }
  expect(nextTrainingCommand(new Game(42,id,undefined,{difficulty:'normal'}))).toBeUndefined();
 }
 const friend=new Game(42,'mage',undefined,{difficulty:'normal',expedition:{...expedition,id:'ch1autotrain1',route:'meadow',friendChallenge:1,heroBalance:undefined}});expect(friend.expedition?.friendChallenge).toBe(1);expect(nextTrainingCommand(friend)).toBeUndefined();
});
it('ordinary command replay produces identical training state; never spends while a rank is level-locked',()=>{
 const a=new Game(91,'mage',undefined,{difficulty:'normal',expedition}),b=new Game(91,'mage',undefined,{difficulty:'normal',expedition});
 for(const g of [a,b]){g.hero.level=12;g.hero.points=6;g.nextWaveIn=1e6;}
 for(let i=0;i<18;i++){const cmd=nextTrainingCommand(a);if(cmd){a.push(cmd);b.push(cmd);}a.step();b.step();expect(a.stateHash()).toEqual(b.stateHash());}
 expect(a.hero.skills).toEqual(b.hero.skills);expect(a.hero.talents).toEqual(b.hero.talents);
 a.hero.level=1;a.hero.points=2;for(const key of ['Q','W','E'])a.hero.skills[key]=1;
 expect(nextTrainingCommand(a)?.t).not.toBe('pointToStat');
});
