import { expect,it } from 'vitest';
import { Game } from '../src/index';
it('reports the actual delayed area and countdown for each delayed skill in both combat modes',()=>{
 for(const [hero,key] of [['mage','R'],['berserk','E'],['engineer','W'],['lancer','R'],['mirra','R']] as const){
  for(const expedition of [false,true]){
   const g=new Game(91,hero,undefined,expedition?{expedition:{id:'shapecheck',bonus:[{str:0,agi:0,int:0}]}}:{});
   const a=g.ability(key)!,d=a.effects!.find(e=>e.type==='delayed')!;
   const radius=Math.max(...d.effects!.map(e=>e.radius??0));
   g.hero.skills[key]=1;g.mana=1e5;
   expect(g.cast(key,g.w.x[g.heroId]+5,g.w.y[g.heroId]),hero).toBe(true);
   const shape=g.debugShapes().delayed[0];
   expect(shape.radius,hero).toBe(radius);
   expect(shape.progress).toBeCloseTo(0);
   g.step();
   expect(g.debugShapes().delayed[0].progress).toBeGreaterThan(0);
  }
 }
});
