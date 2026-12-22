import { beforeEach, describe, expect, it } from 'vitest';
import { Game } from '../src';
import { CAMPAIGN_CHECKPOINT_KEY, chapterEntry, chapterMatches, checkpointMeta, clearChapterCheckpoint, nextChapterCheckpoint, parseChapterCheckpoint, readChapterCheckpoint, writeChapterCheckpoint } from '../../debug-view/src/campaignCheckpoint';
import { clearSave, persist, resume, savedRun, store, track } from '../../debug-view/src/save';
const s=store();
beforeEach(()=>{clearChapterCheckpoint(s);clearSave();clearSave(true);});
function victory(hero='warrior',chapter=1){
  const g=new Game(321,hero,undefined,{chapter,difficulty:'hard',adaptive:true,waves:30});
  g.hero.level=12;g.hero.xp=83;g.hero.statBuys.str=5;g.hero.items=['boots','titan_plate'];g.hero.itemLevels.titan_plate=2;g.gold=888;
  g.bastionLevels.armor=2;g.autoRepair=true;g.state='won';return g;
}
describe('persistent chapter checkpoint',()=>{
  it('migrates the original next-chapter card and preserves the exact carry',()=>{
    const g=victory(),n=nextChapterCheckpoint(g)!;
    const {phase,...old}=n;s.setItem(CAMPAIGN_CHECKPOINT_KEY,JSON.stringify(old));
    const cp=readChapterCheckpoint(s)!;expect(cp.phase).toBe('ready');expect(cp.carry).toEqual(g.carryOut());
    const meta=checkpointMeta(cp,100),next=new Game(meta.seed,meta.hero,undefined,meta);
    expect(next.chapter.id).toBe(2);expect(next.hero.level).toBe(12);expect(next.hero.items).toEqual(g.hero.items);
    expect(next.hero.itemLevels.titan_plate).toBe(2);expect(next.gold).toBe(888);expect(next.bastionLevels.armor).toBe(2);expect(next.autoRepair).toBe(true);
    expect(next.difficultyId).toBe('hard');expect(next.adaptive).toBe(true);expect(next.lastWave).toBe(30);
  });
  it('keeps the input state, not failed-attempt purchases or gold, after loss and reload',async()=>{
    const n=nextChapterCheckpoint(victory())!,meta=checkpointMeta(n,100),g=new Game(meta.seed,meta.hero,undefined,meta);
    const cp=chapterEntry(g,meta)!;expect(cp.phase).toBe('retry');expect(writeChapterCheckpoint(s,cp)).toBe(true);
    track(g,meta);persist(true);expect(savedRun()?.tick).toBe(0);
    g.hero.items.push('dagger');g.hero.level=99;g.gold+=9000;g.state='lost';persist(true);
    expect(savedRun()).toBeNull();
    const saved=readChapterCheckpoint(s)!;expect(saved.carry).toEqual(n.carry);expect(chapterMatches(saved,g)).toBe(true);
    const retried=checkpointMeta(saved,101),retry=new Game(retried.seed,retried.hero,undefined,retried);
    expect(retry.seed).toBe(101);expect(retry.hero.level).toBe(12);expect(retry.hero.items).toEqual(['boots','titan_plate']);expect(retry.gold).toBe(888);
    track(retry,retried);retry.push({t:'moveTo',x:2,y:1});retry.run(100);persist(true);expect((await resume(()=>{}))?.stateHash()).toBe(retry.stateHash());
  });
  it('advances just once after victory and does not overwrite solo checkpoint for other modes',()=>{
    const g=victory('mage',2),cp=nextChapterCheckpoint(g)!;expect(cp.chapter).toBe(3);
    expect(writeChapterCheckpoint(s,cp)).toBe(true);
    const endless=new Game(1,'mage',undefined,{endless:true}),co=new Game(1,'mage',undefined,{coop:['mage','warrior']}),
      exp=new Game(1,'mage',undefined,{expedition:{id:'chaptertest',bonus:[{str:0,agi:0,int:0}]}});
    for(const other of [endless,co,exp]){other.state='won';expect(nextChapterCheckpoint(other)).toBeNull();expect(chapterEntry(other,{seed:1,hero:'mage',difficulty:'normal',endless:false})).toBeNull();expect(chapterMatches(cp,other)).toBe(false);}
    expect(readChapterCheckpoint(s)).toEqual(cp);
    expect(nextChapterCheckpoint(victory('mage',5))).toBeNull();
  });
  it('validates corrupt data and clones the original carry to protect the checkpoint',()=>{
    const cp=nextChapterCheckpoint(victory())!,raw=JSON.stringify(cp);
    expect(parseChapterCheckpoint(raw)).toEqual(cp);
    for(const value of [{...cp,hero:'unknown'},{...cp,chapter:9},{...cp,carry:[]},{...cp,carry:[{heroClass:'warrior'}]},{...cp,level:13},{...cp,difficulty:'unknown'}])
      expect(parseChapterCheckpoint(JSON.stringify(value))).toBeNull();
    const meta=checkpointMeta(cp,101);meta.carry![0].hero.items.push('dagger');expect(cp.carry![0].hero.items).toEqual(['boots','titan_plate']);
  });
  it('keeps historical balance and permits a fresh first chapter without carry',()=>{
    const g=new Game(1,'warrior',undefined,{difficulty:'easy'}),entry=chapterEntry(g,{seed:1,hero:'warrior',difficulty:'easy',endless:false})!;
    expect(entry.chapter).toBe(1);expect(entry.carry).toBeUndefined();expect(entry.level).toBe(1);
    expect(writeChapterCheckpoint(s,entry)).toBe(true);expect(readChapterCheckpoint(s)?.legacyBalance).toBe(false);
    expect(checkpointMeta(readChapterCheckpoint(s)!,2).difficulty).toBe('easy');
  });
});
