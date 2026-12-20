import { expect, it } from 'vitest';
import { content, validateContent } from '@lb/content';
import { Game } from '../src';
import { beginDuel, freshArena, readArena } from '../../debug-view/src/arena';

it('Ravna shields herself and slows and damages a nearby wave',()=>{
  const g = new Game(47,'ravna');
  const h = g.heroId;
  g.hero.skills.Q = g.hero.skills.W = 1;
  g.mana=1000;
  g.w.x[h]=30; g.w.y[h]=20;
  const enemy=g.spawnEnemyAt('raider',32,20);
  const hp=g.w.hp[enemy];g.refreshGrid();
  expect(g.cast('W')).toBe(true);
  expect(g.cast('Q')).toBe(true);
  expect(g.w.hp[enemy]).toBeLessThan(hp);
});
it('Mirra jumps between targets and places a delayed blast at the selected point',()=>{
  const g = new Game(47,'mirra');
  const h=g.heroId;g.hero.skills.Q=g.hero.skills.R=1;g.mana=1000;
  g.w.x[h]=30;g.w.y[h]=20;
  const first=g.spawnEnemyAt('raider',34,20), second=g.spawnEnemyAt('raider',36,20);
  g.refreshGrid();g.events=[];
  expect(g.cast('Q')).toBe(true);
  expect(g.events.filter(e=>e.t==='chain')).toHaveLength(2);
  expect(g.cast('R',35,20)).toBe(true);
  expect(g.run(Math.ceil(1.2/g.dt)).some(e=>e.t==='damage'&&e.target===second)).toBe(true);
});
it('new item trees are valid and previous Arena profiles retain progress',()=>{
  expect(validateContent(content)).toEqual([]);
  const previous=freshArena();
  previous.heroes.warrior=beginDuel('warrior',previous.heroes.warrior);
  const legacy = JSON.parse(JSON.stringify(previous));
  delete legacy.heroes.ravna;
  delete legacy.heroes.mirra;
  const restored=readArena(JSON.stringify(legacy));
  expect(restored).toEqual(previous);
  for(const id of ['ravna','mirra'] as const) {
    restored.hero=id;restored.heroes[id]=beginDuel(id,restored.heroes[id]);
    expect(readArena(JSON.stringify(restored))).toEqual(restored);
  }
});

it('Vera, Sokol and Niva fill three stats and can share a co-op expedition roster',()=>{
  const g=new Game(8,'vera',undefined,{coop:['vera','sokol','niva']});
  expect(g.heroIds().map((_,slot)=>g.heroClassOf(slot))).toEqual(['vera','sokol','niva']);
  expect(['vera','sokol','niva'].map(id=>content.heroes[id].primary)).toEqual(['str','agi','int']);
});
it('each new hero can use their signature defensive move',()=>{
  for(const id of ['vera','sokol','niva']) {
    const g=new Game(8,id), h=g.heroId;
    g.w.x[h]=40;g.w.y[h]=40;
    g.hero.skills.W=1;g.mana=10000;
    expect(g.cast('W'),id).toBe(true);
    if(id==='vera') expect(g.shield).toBeGreaterThan(0);
    else if(id==='sokol') expect(Math.hypot(g.w.x[h]-40,g.w.y[h]-40)).toBeGreaterThan(3);
    else expect(g.debugShapes().zones).toHaveLength(1);
  }
});
