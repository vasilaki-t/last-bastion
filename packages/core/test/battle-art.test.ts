/// <reference lib="dom" />
import { describe,expect,it } from 'vitest';
import { Game } from '../src/game';
import { content,HUNT_BOSS_IDS,CRYSTAL_WARDEN_IDS } from '@lb/content';
import { HERO_LOOKS,ENEMY_LOOKS,buildMerged } from '../../debug-view/src/chibi';
import { enemyModel } from '../../debug-view/src/models';
import { battleSprite,drawUnit2d } from '../../debug-view/src/battleArt2d';

describe('combat art roster',()=>{
  it('has a distinct, complete look for every real hero',()=>{
    const looks=Object.keys(content.heroes).map(id=>HERO_LOOKS[id]);
    expect(looks.every(Boolean)).toBe(true);
    expect(new Set(looks.map(l=>JSON.stringify(l))).size).toBe(looks.length);
  });
  it('boss variants are valid merged geometries, with unique silhouette pieces and bounded footprint',()=>{
    for(const id of ['siege_breaker','bog_matron','storm_regent',...HUNT_BOSS_IDS,...CRYSTAL_WARDEN_IDS]){
      const base=buildMerged(ENEMY_LOOKS[id],9),g=enemyModel(id,0x123456);
      expect(g.attributes.position.count).toBeGreaterThan(base.attributes.position.count);
      expect(g.attributes.normal.count).toBe(g.attributes.position.count);
      expect(g.attributes.color.count).toBe(g.attributes.position.count);
      expect(Array.from(g.attributes.position.array).every(Number.isFinite)).toBe(true);
      g.computeBoundingBox();expect(g.boundingBox!.max.y).toBeLessThan(3.3);
      expect(g.boundingBox!.max.x).toBeLessThan(1.8);expect(g.boundingBox!.min.x).toBeGreaterThan(-1.8);
      g.dispose();base.dispose();
    }
  });
  it('draws all hero and boss sprites once, with distinct drawing paths',()=>{
    const doc=globalThis.document;
    const outputs=new Map<string,string>();
    try{
      Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>{
        const ops:string[]=[];const canv={width:0,height:0,ops,getContext:()=>ctx};
        const ctx=new Proxy({}, {get:(_,prop)=> (...a:unknown[])=>{ops.push(String(prop)+JSON.stringify(a));},
          set:(_,prop,value)=>{ops.push(String(prop)+String(value));return true;}});
        return canv;
      }}});
      for(const [kind,ids] of [['hero',Object.keys(content.heroes)],['boss',[...Object.keys(content.enemies).filter(id=>content.enemies[id].boss),...HUNT_BOSS_IDS,...CRYSTAL_WARDEN_IDS]]] as const){
        for(const id of ids){
          const sprite=battleSprite(kind,id) as unknown as {ops:string[],width:number,height:number};
          expect(sprite.width).toBe(128);expect(sprite.height).toBe(128);expect(sprite.ops.length).toBeGreaterThan(20);
          expect(battleSprite(kind,id)).toBe(sprite);
          outputs.set(id,JSON.stringify(sprite.ops));
        }
      }
      const expected=Object.keys(content.heroes).length+new Set([...Object.keys(content.enemies).filter(id=>content.enemies[id].boss),...HUNT_BOSS_IDS,...CRYSTAL_WARDEN_IDS]).size;expect(outputs.size).toBe(expected);expect(new Set(outputs.values()).size).toBe(expected);
      const game=new Game(123,'warrior',undefined,{coop:['warrior','mage','niva','mirra']});
      const drawn:HTMLCanvasElement[]=[];
      const ctx=new Proxy({}, {get:(_,prop)=>prop==='drawImage'?(img:HTMLCanvasElement)=>drawn.push(img):()=>{},set:()=>true}) as CanvasRenderingContext2D;
      const ids=game.heroIds();
      for(const me of [0,2]){
        game.view(me);drawn.length=0;for(const id of ids)drawUnit2d(ctx,game,id);
        expect(drawn).toEqual(['warrior','mage','niva','mirra'].map(id=>battleSprite('hero',id)));
      }
    }finally{Object.defineProperty(globalThis,'document',{configurable:true,value:doc});}
  });
});
import {drawShop2d} from '../../debug-view/src/battleArt2d';
it('every building has a distinct drawing and is anchored at its actual center',()=>{
 const output=new Set<string>();
 for(const id of ['xp_altar','forge','training','arcane']){
  const ops:string[]=[];const c=new Proxy({}, {get:(_,prop)=>(...a:unknown[])=>ops.push(String(prop)+JSON.stringify(a)),set:(_,prop,value)=>{ops.push(String(prop)+String(value));return true;}}) as CanvasRenderingContext2D;
  drawShop2d(c,id,4,9);expect(ops).toContain('translate[4,9]');expect(ops).toContain('scale[2.15,2.15]');expect(ops.length).toBeGreaterThan(30);output.add(ops.join('|'));
 }
 expect(output.size).toBe(4);
});
