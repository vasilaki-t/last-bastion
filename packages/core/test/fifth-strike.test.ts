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
