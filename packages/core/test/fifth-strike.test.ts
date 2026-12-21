import { describe, expect, it } from 'vitest';
import { FifthBattle, readFifth, type FifthCheckpoint } from '../../debug-view/src/fifthStrike';
const fresh:FifthCheckpoint={version:1,hero:'warrior',seed:11,stage:0,smith:false,healer:false};
const move = (b:FifthBattle,x:number,y:number)=>{const g=b.g;g.w.x[g.heroId]=x;g.w.y[g.heroId]=y;g.refreshGrid();};
const defeat = (b:FifthBattle, group:readonly {id:number;gen:number}[])=>{
  for(const e of group)if(b.alive(e))b.g.damage(e.id,1e8,b.g.heroId);
};

describe('The Fifth Strike checkpoints',()=>{
  it('rescue requires living hero beside the landmark and its guards defeated',()=>{
    const b=new FifthBattle(fresh),[smith,healer]=b.spots;
    move(b,smith.x,smith.y);b.update();expect(b.smith).toBe(false);
    defeat(b,smith.guards);b.update();expect(b.smith).toBe(true);expect(b.healer).toBe(false);
    defeat(b,healer.guards);b.update();expect(b.healer).toBe(false);
    move(b,healer.x,healer.y);expect(b.update()).toBe('won');
    expect(readFifth(JSON.stringify(b.nextCheckpoint()))).toMatchObject({stage:1,smith:true,healer:true});
  });

  it('no rescue leaves the exposed ridge open; one or both allies unlock distinct paths',()=>{
    const b=new FifthBattle(fresh);b.clock=0;expect(b.update()).toBe('won');
    const mk=(smith:boolean,healer:boolean,path?:'short'|'sheltered')=>new FifthBattle({...b.nextCheckpoint()!,stage:2,smith,healer,path});
    const ridge=mk(false,false),short=mk(true,false),shelter=mk(false,true),choice=mk(true,true,'sheltered');
    expect([ridge.routeName,short.routeName,shelter.routeName,choice.routeName]).toEqual(['ridge','short','sheltered','sheltered']);
    expect(short.route.length).toBeLessThan(shelter.route.length);
    expect(new Set([ridge,short,shelter].map(s=>JSON.stringify(s.wagon))).size).toBe(3);
    expect(short.g.gold-ridge.g.gold).toBe(250);
  });

  it('escort stops because of distance and ambushes; defeating each permits completion',()=>{
    const b=new FifthBattle({...fresh,stage:2,smith:true});
    const start={...b.wagon};
    move(b,0,0);b.update();expect(b.wagon).toEqual(start);expect(b.remaining()).toBe(0);
    move(b,b.wagon.x,b.wagon.y);b.update();expect(b.remaining()).toBe(2);expect(b.wagon).toEqual(start);
    for(let t=0;t<3000&&!b.result;t++){
      move(b,b.wagon.x,b.wagon.y);defeat(b,b.waveGuards);b.update();
    }
    expect(b.result).toBe('won');
    expect(b.nextCheckpoint()?.stage).toBe(3);
  });

  it('two real encounters lead to the pass boss; rewards are separate, and losing does not advance',()=>{
    const b=new FifthBattle({...fresh,stage:3,healer:true});
    for(let i=0;i<3;i++){
      b.wait=0;b.update();
      expect(b.remaining()).toBeGreaterThan(0);
      if(i===2){
        expect(b.boss).not.toBeNull();
        expect(b.g.w.gold[b.boss!.id]).toBe(450);
        expect(b.g.w.xp[b.boss!.id]).toBe(350);
      }
      defeat(b,b.waveGuards);
    }
    expect(b.update()).toBe('won');
    expect(b.nextCheckpoint()?.stage).toBe(4);
    const lost=new FifthBattle({...fresh,stage:1});
    lost.g.damage(lost.g.bastionId,1e8,-1);
    expect(lost.update()).toBe('lost');expect(lost.nextCheckpoint()).toBeNull();
  });
});

import { FIFTH_TOTAL, fifthMission } from '../../debug-view/src/fifthStrike';

describe('Extended chronicle',()=>{
  it('continues pilot completion into chapter three and verifies all authored mission rules',()=>{
    const oldCampaign=new FifthBattle(fresh);
    oldCampaign.clock=0;oldCampaign.update();
    const initial=oldCampaign.nextCheckpoint()!;
    let save=readFifth(JSON.stringify({...initial,stage:4}))!;
    expect(fifthMission(save.stage)?.chapter).toBe(3);
    expect(FIFTH_TOTAL).toBe(21);
    const kinds=new Set<string>();
    for(let stage=4;stage<FIFTH_TOTAL;stage++){
      expect(save.stage).toBe(stage);
      const b=new FifthBattle(save), mission=b.mission!;
      kinds.add(mission.kind);
      expect(b.chapter).toBe(mission.map);
      expect(mission.encounters.length).toBeGreaterThan(0);
      expect(mission.encounters.flatMap(e=>[...e.enemies,...(e.boss?[e.boss]:[])])
        .every(id=>b.g.enemyTypes.includes(id))).toBe(true);
      const initialGold=b.g.gold;
      for(let ticks=0;ticks<10000&&!b.result;ticks++){
        if(b.ward){move(b,b.ward.x,b.ward.y);defeat(b,b.wardGuards);}
        else if(mission.kind==='escort')move(b,b.wagon.x,b.wagon.y);
        else if(b.site)move(b,b.site.x,b.site.y);
        defeat(b,b.waveGuards);b.update();
      }
      expect(b.result,`stage ${stage+1}`).toBe('won');
      save=readFifth(JSON.stringify(b.nextCheckpoint()))!;
      expect(save.carry![0].gold).toBeGreaterThanOrEqual(initialGold+mission.reward);
    }
    expect(save.stage).toBe(FIFTH_TOTAL);
    expect(kinds).toEqual(new Set(['defense','escort','assault','capture','refuge','boss','finale']));
  });
});

it('late boss ward blocks finishing damage until its ward is captured',()=>{
  const stage=Array.from({length:FIFTH_TOTAL},(_,i)=>i).find(i=>{
    const m=fifthMission(i);return m&&m.chapter>=5&&m.encounters.some(e=>e.boss);
  })!;
  const b=new FifthBattle({...fresh,stage});
  for(let i=0;i<10000&&!b.ward;i++){
    if(b.site)move(b,b.site.x,b.site.y);
    defeat(b,b.waveGuards);b.update();
  }
  expect(b.ward).not.toBeNull();
  expect(b.wardStatus).toMatchObject({guards:2,progress:0});
  const id=b.boss!.id,g=b.g,w=g.w;
  expect(w.hp[id]).toBeGreaterThan(1);
  expect(g.damage(id,1e9,g.heroId)).toBe(0);
  const ward={...b.ward!};
  move(b,ward.x,ward.y);defeat(b,b.wardGuards);b.update();
  expect(b.wardStatus).toMatchObject({guards:0,nearby:true});
  expect(b.wardStatus!.progress).toBeGreaterThan(0);
  move(b,ward.x+6,ward.y);b.update();
  expect(b.wardStatus).toMatchObject({nearby:false,progress:0});
  move(b,ward.x,ward.y);
  for(let i=0;i<120&&b.ward;i++)b.update();
  expect(b.wardStatus).toBeNull();
  expect(b.ward).toBeNull();expect(g.storyWard).toBeUndefined();
  expect(g.damage(id,1e9,g.heroId)).toBeGreaterThan(0);
});

it('opted-in side encounters reward their star once; skip still saves main success',()=>{
  const b1=new FifthBattle(fresh);b1.clock=0;b1.update();
  const stage=4,m=fifthMission(stage)!;
  const setup={...b1.nextCheckpoint()!,stage,bonusRequested:true};
  const clearMain=(b:FifthBattle)=>{
    for(let i=0;i<10000&&!b.bonusActive;i++){
      if(b.site)move(b,b.site.x,b.site.y);
      defeat(b,b.waveGuards);b.update();
    }
    expect(b.bonusActive).toBe(true);expect(b.result).toBeNull();
  };
  const b=new FifthBattle(setup);clearMain(b);
  expect(b.remaining()).toBeGreaterThan(0);
  defeat(b,b.waveGuards);move(b,b.site!.x,b.site!.y);
  expect(b.update()).toBe('won');
  expect(b.nextCheckpoint()?.stars).toEqual([stage]);
  expect(b.nextCheckpoint()?.carry?.[0].gold).toBe(Math.floor(b.g.gold)+m.reward+m.bonus!.reward);
  expect(readFifth(JSON.stringify(b.nextCheckpoint()))?.stars).toEqual([stage]);
  const skipped=new FifthBattle(setup);clearMain(skipped);skipped.skipBonus();
  expect(skipped.nextCheckpoint()?.stage).toBe(5);
  expect(skipped.nextCheckpoint()?.stars).toBeUndefined();
  expect(skipped.nextCheckpoint()?.carry?.[0].gold).toBe(Math.floor(skipped.g.gold)+m.reward);
  const defeated=new FifthBattle(setup);clearMain(defeated);
  defeated.g.damage(defeated.g.bastionId,1e9,-1);
  expect(defeated.update()).toBe('won');expect(defeated.nextCheckpoint()?.stage).toBe(5);
  expect(defeated.nextCheckpoint()?.stars).toBeUndefined();
});
