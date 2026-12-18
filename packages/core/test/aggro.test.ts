// Enemies put the hero first when the hero is nearer than what they are attacking.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/index';

describe('enemy targeting', () => {
  it('an enemy hitting the Bastion turns on the hero who comes closer', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
    w.x[h] = 30; w.y[h] = 30; w.dmg[h] = 0; w.dmg[b] = 0;
    const r = w.r[b], e = g.spawnEnemyAt('raider', 0, r + 1.5); g.refreshGrid();
    for (let i = 0; i < 20; i++) g.step();
    expect(w.validTarget(e)).toBe(b);
    w.x[h] = w.x[e] + 0.5; w.y[h] = w.y[e] + 1.2; // hero steps in right next to it
    for (let i = 0; i < 3; i++) g.step();
    expect(w.validTarget(e)).toBe(h);
  });
  it('heroes come first: a hero within reach is attacked even when the Bastion is closer', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
    w.dmg[h] = 0; w.dmg[b] = 0;
    const e = g.spawnEnemyAt('raider', 0, w.r[b] + 1.5); g.refreshGrid();
    w.x[h] = 30; w.y[h] = 30;
    for (let i = 0; i < 20; i++) g.step();
    expect(w.validTarget(e)).toBe(b);
    w.x[h] = w.x[e] + 5; w.y[h] = w.y[e] + 2; // ~5.4 m away: farther than the wall, but within reach
    for (let i = 0; i < 3; i++) g.step();
    expect(w.validTarget(e)).toBe(h);
  });
  it('a far-away hero does not pull enemies off the Bastion', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
    w.x[h] = 30; w.y[h] = 30; w.dmg[h] = 0; w.dmg[b] = 0;
    const e = g.spawnEnemyAt('raider', 0, w.r[b] + 1.5); g.refreshGrid();
    for (let i = 0; i < 20; i++) g.step();
    expect(w.validTarget(e)).toBe(b);
  });
});

describe('new enemy abilities', () => {
  it('a hound leaps onto the hero from range and bites', () => {
    const g = new Game(7, 'warrior'), w = g.w, h = g.heroId;
    w.x[h] = 40; w.y[h] = 40; w.dmg[h] = 0;
    const e = g.spawnEnemyAt('hound', 45.5, 40); w.speed[e] = 0; g.refreshGrid();
    const hp0 = w.hp[h]; let leaped = false;
    for (let i = 0; i < 200 && !leaped; i++) { w.x[e] = 45.5; w.y[e] = 40; w.x[h] = 40; w.y[h] = 40; g.step(); leaped = g.events.some(ev => ev.t === 'enemyAbility' && ev.ability === 'leap'); g.events.length = 0; }
    expect(leaped).toBe(true);
    expect(w.gap(e, h)).toBeLessThan(1);
    expect(w.hp[h]).toBeLessThan(hp0);
  });
  it('plate raises a shield wall for a few seconds while fighting', () => {
    const g = new Game(7, 'warrior'), w = g.w, h = g.heroId;
    w.x[h] = 40; w.y[h] = 40; w.dmg[h] = 0;
    const e = g.spawnEnemyAt('plate', 41.5, 40); w.speed[e] = 0; g.refreshGrid();
    const a0 = w.armor[e]; let up = -1;
    for (let i = 0; i < 400 && up < 0; i++) { g.step(); if (w.armor[e] > a0) up = i; g.events.length = 0; }
    expect(up).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < 70; i++) g.step();
    expect(w.armor[e]).toBe(a0);
  });
});

describe('catapult', () => {
  it('stops out of the Bastion\'s reach, smashes it from afar and ignores the hero', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
    w.x[h] = 60; w.y[h] = 60; w.dmg[h] = 0;
    const e = g.spawnEnemyAt('catapult', 0, 26); g.refreshGrid();
    const hp0 = w.hp[b], ehp0 = w.hp[e];
    for (let i = 0; i < 20 * 20; i++) g.step();
    expect(w.alive[e]).toBe(1);
    expect(w.gap(e, b)).toBeGreaterThan(w.range[b]); // the Bastion cannot shoot back
    expect(w.hp[e]).toBe(ehp0);
    expect(w.hp[b]).toBeLessThan(hp0);
  });
});

it('a nearby hero draws a raider but never the catapult, then stealth restores fallback', () => {
  const g = new Game(5, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
  w.x[h] = 4; w.y[h] = 6; w.dmg[h] = w.dmg[b] = 0;
  const r = g.spawnEnemyAt('raider', 0, 5.5), cat = g.spawnEnemyAt('catapult', 2, 8);
  w.setTarget(r, b); g.step();
  expect(w.validTarget(r)).toBe(h);
  expect(w.validTarget(cat)).toBe(b);
  g.stealthT = 5; g.step();
  expect(w.validTarget(r)).toBe(b);
  expect(w.validTarget(cat)).toBe(b);
});
