import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game,ITEM_SLOTS} from '../src';
import {newBot,botCommands} from '../../sim/src/bot';
it('reference route is opt-in and direct complete recipe consumes an equipped ingredient at nine slots',()=>{
 const g=new Game(811,'ravna',undefined,{waves:50,campaignDifficultyRevision:true,campaignSoloV5:true});
 const route=g.equipmentRoute().map(i=>i.id);
 expect(route).toHaveLength(9);expect(route.at(-1)).toBe('vampire_maw');expect(g.hero.def.botGoals).toHaveLength(5);
 g.hero.items=[...route.slice(0,-1),'bloodthirst'];g.hero.backpack=[];g.gold=100000;
 const forge=g.c.map.shops.find(x=>x.id==='forge')!;g.w.x[g.heroId]=forge.x;g.w.y[g.heroId]=forge.y;g.syncHero(false);
 const strategy={...content.strategies.find(x=>x.id==='balanced')!,weights:{xp:0,stats:0,items:1,bastion:0}};
 const legacy=newBot(strategy,811),reference=newBot(strategy,811,false,false,true);
 expect(legacy.currentEquipment).toBe(false);expect(reference.currentEquipment).toBe(true);
 const expected=g.recipePlan(g.item('vampire_maw')!,route.slice(0,-1));expect(expected.use).toContain('bloodthirst');
 const cmds=botCommands(g,reference),buy=cmds.find(c=>c.t==='buy');expect(buy).toMatchObject({t:'buy',item:'vampire_maw'});
 for(const c of cmds)g.push(c);g.step();
 expect(g.events).toContainEqual(expect.objectContaining({t:'bought',what:'vampire_maw',cost:expected.cost}));
 expect(g.hero.items).toHaveLength(ITEM_SLOTS);expect(g.hero.items).toEqual(route);expect(g.hero.items).not.toContain('bloodthirst');
});
