import {expect,it} from 'vitest';
import {appendRun,readHistory,localRanking,runReviewForHistory,HISTORY_KEY,type RunEntry} from '../../debug-view/src/history';
import {exportBackup,readBackup,planBackup,applyBackup,type BackupStore} from '../../debug-view/src/profileBackup';
const old:RunEntry={id:'old',hero:'warrior',difficulty:'exp14-normal',mode:'expedition',chapter:1,wave:10,level:30,kills:100,won:false,at:1,seconds:100};
const snap={wallDamage:999.8,worstWave:9,worstWaveDamage:400.3,topEnemy:{id:'catapult',damage:599.5},repairCount:2,autoRepairs:1,repairGold:130,repairHp:500,falls:2};
const review=runReviewForHistory(snap,10)!;const updated={...old,id:'new',at:2,won:true,review};
class Mem implements BackupStore{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
it('rounds and retains compact combat review while old records and ranking remain intact',()=>{
 expect(review).toEqual({wallDamage:1000,worstWave:9,worstWaveDamage:400,topEnemy:{id:'catapult',damage:600},repairCount:2,autoRepairs:1,repairGold:130,repairHp:500,falls:2});
 const rows=readHistory(JSON.stringify({version:1,runs:appendRun([old],updated)}));
 expect(rows).toEqual([updated,old]);expect(localRanking(rows,{difficulty:old.difficulty,mode:old.mode,chapter:old.chapter})).toEqual([updated]);
 expect(runReviewForHistory({...snap,wallDamage:0,worstWave:null,worstWaveDamage:0,topEnemy:null,repairCount:0,autoRepairs:0,repairGold:0,repairHp:0,falls:0},10)).toBeUndefined();
});
it('rejects malformed optional reports without discarding valid historical results or affecting ranks',()=>{
 for(const invalid of [{...review,topEnemy:{id:'<script>',damage:2}},{...review,wallDamage:-1},{...review,worstWave:99},{...review,autoRepairs:99},{...review,topEnemy:{id:'catapult',damage:1001}},{...review,repairGold:1e15}]){
  const rows=readHistory(JSON.stringify({version:1,runs:[{...updated,review:invalid},old]}));expect(rows).toHaveLength(2);expect(rows[0].review).toBeUndefined();expect(rows[1]).toEqual(old);
 }
});
it('exports and restores diagnostics with portable history, preserving existing records',()=>{
 const source=new Mem(),target=new Mem();
 source.setItem(HISTORY_KEY,JSON.stringify({version:1,runs:[updated]}));target.setItem(HISTORY_KEY,JSON.stringify({version:1,runs:[old]}));
 const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;
 expect(applyBackup(target,planBackup(target,backup))).toBe('ok');
 expect(readHistory(target.getItem(HISTORY_KEY))).toEqual([updated,old]);
 expect(planBackup(target,backup).changes).toEqual([]);
});
it('keeps a valid last fall in journal and portable backup; invalid optional fall drops only that field',()=>{
 const lastFall={wave:10,player:0,enemy:'storm_regent'};
 const value=runReviewForHistory({...snap,lastFall},10)!;expect(value.lastFall).toEqual(lastFall);
 const row={...updated,review:value},source=new Mem(),target=new Mem();
 source.setItem(HISTORY_KEY,JSON.stringify({version:1,runs:[row]}));const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;
 expect(applyBackup(target,planBackup(target,backup))).toBe('ok');expect(readHistory(target.getItem(HISTORY_KEY))[0].review?.lastFall).toEqual(lastFall);
 for(const bad of [{...lastFall,wave:11},{...lastFall,enemy:'<script>'},{...lastFall,player:5}]){
  const rows=readHistory(JSON.stringify({version:1,runs:[{...row,review:{...value,lastFall:bad}}]}));expect(rows[0].review).toEqual(review);
 }
});
