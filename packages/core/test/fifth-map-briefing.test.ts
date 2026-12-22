import {expect,it} from 'vitest';
import {housePos} from '../src/props';
import {FifthBattle,FIFTH_TOTAL,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
import {fifthMapBriefing,fifthMapChapter} from '../../debug-view/src/fifthMapBriefing';

it('draws the real battlefield geometry in the briefing for every main mission',()=>{
  const root:FifthCheckpoint={version:1,hero:'warrior',seed:19,stage:0,smith:true,healer:true};
  const carry=new FifthBattle(root).g.carryOut();
  for(let stage=0;stage<FIFTH_TOTAL;stage++){
    const battle=new FifthBattle({...root,stage,carry}),m=battle.g.c.map;
    expect(fifthMapChapter(stage)?.id).toBe(battle.chapter);
    const svg=fifthMapBriefing(stage,true);
    expect(svg).toContain(`viewBox="${-m.size/2} ${-m.size/2} ${m.size} ${m.size}"`);
    for(const gate of m.gates)expect(svg).toContain(`data-stage-road="${gate.id}" points="${gate.road.map(q=>q.join(',')).join(' ')}"`);
    for(const shop of m.shops){const p=housePos(shop);expect(svg).toContain(`data-stage-shop="${shop.id}" x="${p.x-2.5}" y="${p.y-2.5}"`);}
    expect(svg).toContain(`data-stage-bastion cx="${m.bastion.x}" cy="${m.bastion.y}" r="${m.bastion.radius}"`);
    expect(svg).toContain(`data-stage-fountain cx="${m.fountain.x}" cy="${m.fountain.y}" r="${m.fountain.radius}"`);
  }
  expect(fifthMapBriefing(FIFTH_TOTAL,true)).toBe('');
});

it('highlights the exact wagon waypoints for every escort and alternate pass route',()=>{
  const root:FifthCheckpoint={version:1,hero:'warrior',seed:19,stage:0,smith:true,healer:true};
  const carry=new FifthBattle(root).g.carryOut();
  const choices=[{smith:true,healer:true,path:'short' as const},{smith:true,healer:true,path:'sheltered' as const},{smith:false,healer:false}];
  for(let stage=0;stage<FIFTH_TOTAL;stage++)for(const choice of choices){
    const battle=new FifthBattle({...root,stage,carry,...choice});
    const svg=fifthMapBriefing(stage,true,choice);
    if(battle.route.length){
      expect(svg).toContain(`data-stage-escort points="${battle.route.map(p=>`${p.x},${p.y}`).join(' ')}"`);
      expect(svg).toContain('data-escort-legend');
    }else expect(svg).not.toContain('data-stage-escort');
  }
  expect(fifthMapBriefing(2,true,choices[0])).not.toEqual(fifthMapBriefing(2,true,choices[1]));
});
