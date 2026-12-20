import { describe, expect, it } from 'vitest';
import { Game, readBonus, emptyBonus, readExpedition, EXPEDITION_WAVES } from '../src/index';
import { content } from '@lb/content';
import { emptyExpedition, heroBuild, changeStat, awardExpedition, mergeExpedition, parseExpedition, freePoints } from '../../debug-view/src/expeditionProfile';

describe('persistent private expeditions',()=>{
  const id='exampleabc1';
  it('pays once per wave milestone and victory, with an early earned point',()=>{
    let p=emptyExpedition();
    expect(awardExpedition(p,'lera',id,3,false).gain).toBe(0);
    const five=awardExpedition(p,'lera',id,5,false);expect(five.gain).toBe(20);p=five.profile;
    expect(freePoints(heroBuild(p,'lera'))).toBe(1);
    p=changeStat(p,'lera','int');
    expect(heroBuild(p,'lera').bonus.int).toBe(1);
    expect(freePoints(heroBuild(p,'lera'))).toBe(0);
    expect(awardExpedition(p,'lera',id,5,false).gain).toBe(0);
    const end=awardExpedition(p,'lera',id,10,true);
    expect(end.gain).toBe(80);
    expect(awardExpedition(end.profile,'lera',id,10,true).gain).toBe(0);
    expect(awardExpedition(end.profile,'lera','latergame1',10,true,true).gain).toBe(115);
    expect(heroBuild(end.profile,'warrior').xp).toBe(0);
  });
  it('backup imports only greater XP and merges deduplication, not points from both backups',()=>{
    const a=awardExpedition(emptyExpedition(),'warrior',id,10,false).profile;
    const e=awardExpedition(emptyExpedition(),'warrior','exampleabc2',10,true).profile;
    const b=changeStat(e,'warrior','str');
    const both=mergeExpedition(a,parseExpedition(JSON.stringify(b))!);
    expect(heroBuild(both,'warrior')).toMatchObject({xp:100,bonus:{str:1,agi:0,int:0}});
    expect(awardExpedition(both,'warrior',id,10,false).gain).toBe(0);
    expect(awardExpedition(both,'warrior','exampleabc2',10,true).gain).toBe(0);
    expect(parseExpedition('{"version":99}')).toBeNull();
  });
  it('caps profiles and rejects unbounded or malformed network values',()=>{
    expect(readBonus({str:5,agi:5,int:5})).toEqual(emptyBonus());
    expect(readBonus({str:7,agi:0,int:0})).toEqual(emptyBonus());
    expect(readBonus({str:0,agi:'6',int:0})).toEqual(emptyBonus());
    expect(readExpedition({id,bonus:[emptyBonus()]},2)).toBeUndefined();
    for(const cls of Object.keys(content.heroes)) {
      const base=new Game(91,cls,undefined,{expedition:{id,bonus:[emptyBonus()]}}), full=new Game(91,cls,undefined,{expedition:{id,bonus:[{str:6,agi:0,int:6}]},chapter:4,waves:100,endless:true});
      expect(full.chapter.id).toBe(1);expect(full.lastWave).toBe(EXPEDITION_WAVES);expect(full.endless).toBe(false);
      expect(full.gold).toBe(base.gold);expect(full.hero.items).toEqual(base.hero.items);
      expect(full.stats.moveSpeed).toBe(base.stats.moveSpeed);
      expect(full.stats.hp-base.stats.hp).toBe(content.stats.perStr.hp*6);
      expect(full.stats.damage-base.stats.damage).toBeLessThanOrEqual(6);
    }
  });
  it('both co-op clients start with the same individual builds and ordinary games stay unchanged',()=>{
    const set={coop:['warrior','lera'],expedition:{id,bonus:[emptyBonus(),{str:0,agi:0,int:6}]}};
    const a=new Game(9,'warrior',undefined,set),b=new Game(9,'warrior',undefined,set);
    const normal=new Game(9,'warrior',undefined,{coop:set.coop});
    expect(a.stats.damage).toBe(normal.stats.damage);
    a.view(1);normal.view(1);expect(a.stats.damage-normal.stats.damage).toBeCloseTo(6);
    for(const g of [a,b]){g.push({t:'callWave',p:1});g.run(100);}
    expect(a.stateHash()).toBe(b.stateHash());
    expect(a.heroClassOf(0)).toBe('warrior');
  });
});
