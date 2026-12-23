import {expect,it} from 'vitest';
import {academyCheckpoint} from '../../debug-view/src/academy';
import {FifthBattle,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
import {storyReplayBase,captureStoryEntry,emptyStoryEntries,readStoryEntries,mergeStoryEntries} from '../../debug-view/src/storySnapshots';
import {replayRecordId,improveReplayRecord,readReplayRecords} from '../../debug-view/src/storyReplayRecords';
it('captures exact entry gear once, never final gear or detached replay, and separates original replay records',()=>{
 const start=academyCheckpoint('warrior',3),current={...start,stage:5,carry:structuredClone(start.carry)};current.carry![0].gold+=1000;
 const rows=captureStoryEntry(emptyStoryEntries(),start);expect(captureStoryEntry(rows,{...start,carry:current.carry})).toBe(rows);
 const replay=storyReplayBase(current,3,rows)!;expect(replay.carry).toEqual(start.carry);expect(replay.replayOrigin).toBe('entry');
 expect(new FifthBattle(replay).g.heroClassOf(0)).toBe('warrior');expect(captureStoryEntry(rows,replay)).toBe(rows);
 expect(replayRecordId(replay)).not.toBe(replayRecordId(start));expect(readStoryEntries(JSON.stringify(rows))).toEqual(rows);
 const result=improveReplayRecord({},replayRecordId(replay),{falls:0,ms:1000})!;expect(readReplayRecords(JSON.stringify({version:1,scores:result}))).toEqual(result);
});
it('reopens the first stage at fresh equipment without original gear, and only replays completed stages',()=>{
 const cp=academyCheckpoint('mage',3),replay=storyReplayBase(cp,0,emptyStoryEntries())!;
 expect(replay).toMatchObject({hero:'mage',stage:0,replayOrigin:'entry'});expect(replay.carry).toBeUndefined();
 expect(storyReplayBase(cp,1,emptyStoryEntries())).toBeNull();expect(storyReplayBase(cp,3,emptyStoryEntries())).toBeNull();
 expect(improveReplayRecord({},replayRecordId(replay),{falls:0,ms:1000})).not.toBeNull();
});
it('keeps independent hero entries and local branch/seed, rejects a mismatched stage',()=>{
 const a=academyCheckpoint('mage',3),b=academyCheckpoint('warrior',3),rows=captureStoryEntry(emptyStoryEntries(),a),others=captureStoryEntry(emptyStoryEntries(),b);
 expect(Object.keys(mergeStoryEntries(rows,others).heroes)).toEqual(['warrior','mage']);
 const divergent=captureStoryEntry(emptyStoryEntries(),{...a,seed:a.seed+1});
 expect(mergeStoryEntries(rows,divergent)).toEqual(rows);
 const bad=structuredClone(rows);bad.heroes.mage.stages[3].stage=4;expect(readStoryEntries(JSON.stringify(bad))).toBeNull();
});
import {STORY_SNAPSHOTS_KEY} from '../../debug-view/src/storySnapshots';
import {exportBackup,readBackup,planBackup,applyBackup} from '../../debug-view/src/profileBackup';
it('moves original entry gear through a portable profile and preserves a local snapshot on a divergent campaign',()=>{
 const create=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}};
 const a=create(),b=create(),p=academyCheckpoint('mage',3),rows=captureStoryEntry(emptyStoryEntries(),p);
 a.setItem(STORY_SNAPSHOTS_KEY,JSON.stringify(rows));const exported=exportBackup(a,1);expect(exported.skipped).not.toContain(STORY_SNAPSHOTS_KEY);
 const backup=readBackup(JSON.stringify(exported.backup))!;expect(applyBackup(b,planBackup(b,backup))).toBe('ok');expect(readStoryEntries(b.getItem(STORY_SNAPSHOTS_KEY))).toEqual(rows);
 const local=captureStoryEntry(emptyStoryEntries(),{...p,seed:p.seed+1});b.setItem(STORY_SNAPSHOTS_KEY,JSON.stringify(local));expect(planBackup(b,backup).changes).toEqual([]);
});
