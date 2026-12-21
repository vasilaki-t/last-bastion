import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { chronicle } from '../../debug-view/src/fifthChronicle';

describe('Fifth Strike authored campaign catalog',()=>{
  it('gives five new chapters distinct settings and mission mixes',()=>{
    expect(chronicle).toHaveLength(17);
    const maps=[3,4,5,2,1];
    let stage=2;
    for (let chapter=3;chapter<=7;chapter++) {
      const missions=chronicle.filter(x=>x.chapter===chapter);
      expect(missions.length).toBeGreaterThanOrEqual(3);
      expect(new Set(missions.map(m=>m.kind)).size).toBeGreaterThanOrEqual(3);
      expect(new Set(missions.map(m=>m.map))).toEqual(new Set([maps[chapter-3]]));
      expect(missions.map(m=>m.chapterTitle.ru)).toEqual(missions.map(()=>missions[0].chapterTitle.ru));
    }
    for(const mission of chronicle){
      expect(mission.chapter).toBeGreaterThanOrEqual(stage);
      stage=mission.chapter;
    }
    expect(chronicle.at(-1)?.kind).toBe('finale');
  });
  it('has valid enemies, uniquely named bilingual missions and no empty encounters',()=>{
    for (const locale of ['ru','en'] as const) {
      expect(new Set(chronicle.map(m=>m.title[locale])).size).toBe(chronicle.length);
      for (const mission of chronicle) {
        expect(mission.intro[locale].length).toBeGreaterThan(40);
        expect(mission.objective[locale].length).toBeGreaterThan(20);
        expect(mission.after?.[locale].length).toBeGreaterThan(25);
      }
    }
    expect(chronicle.filter(m=>m.bonus)).toHaveLength(10);
    for(const mission of chronicle){
      expect(mission.encounters.length).toBeGreaterThanOrEqual(3);
      expect(mission.reward).toBeGreaterThan(0);
      if(mission.kind==='boss'||mission.kind==='finale')expect(mission.encounters.some(e=>!!e.boss)).toBe(true);
      if(mission.bonus)expect(mission.bonus.reward).toBeGreaterThan(0);
      for(const e of [...mission.encounters,...(mission.bonus?[mission.bonus.encounter]:[])]){
        expect(e.enemies.length).toBeGreaterThan(0);
        for(const id of e.enemies)expect(content.enemies[id],id).toBeDefined();
        if(e.boss)expect(content.enemies[e.boss],e.boss).toBeDefined();
      }
    }
  });
});
