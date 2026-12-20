// Story: each chapter's own Вестник steps out on the chapter's last boss wave, with that wave's strength.
import { describe, expect, it } from 'vitest';
import { story, chapters, content } from '@lb/content';
import { Game } from '../src/index';

type Inner = { wave: number; nextWaveIn: number; queue: { type: number; bossAs?: number }[]; enemyTypes: string[] };
function bossOf(chapter: number, waves: number, at: number) {
  const g = new Game(5, 'warrior', undefined, { chapter, waves }), I = g as unknown as Inner;
  I.wave = at - 1; I.nextWaveIn = 0; g.step();
  const b = I.queue.find(s => I.enemyTypes[s.type] && g.c.enemies[I.enemyTypes[s.type]].boss);
  return b ? { id: I.enemyTypes[b.type], as: b.bossAs } : null;
}
describe('story line', () => {
  it('the chapter boss replaces the last boss wave, keeping that slot’s strength', () => {
    expect(bossOf(1, 20, 20)).toEqual({ id: 'guardian', as: 20 });
    expect(bossOf(1, 20, 10)).toEqual({ id: 'guardian', as: undefined });
    expect(bossOf(4, 30, 30)).toEqual({ id: 'frost_titan', as: 30 });
    expect(bossOf(5, 50, 50)).toEqual({ id: 'void_herald', as: undefined });
  });
  it('every chapter has its scenes and every hero a reason to come', () => {
    for (const c of chapters) { const s = story.chapters[String(c.id)]; expect(s.intro.length).toBeGreaterThan(0); expect(s.win.length).toBeGreaterThan(0); expect(c.mainBoss).toBeTruthy(); }
    expect(Object.keys(story.heroes).sort()).toEqual(Object.keys(content.heroes).sort());
  });
});
