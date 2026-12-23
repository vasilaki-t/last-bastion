import {expect,it} from 'vitest';
import {FIFTH_KEY,FifthBattle} from '../../debug-view/src/fifthStrike';
import {academyCheckpoint} from '../../debug-view/src/academy';
import {STORY_ROSTER_KEY,readStoryRoster,persistStorySelection,storyForHero,reconcileIdleStory} from '../../debug-view/src/storyRoster';
import {applyBackup,exportBackup,planBackup,readBackup} from '../../debug-view/src/profileBackup';
class Mem{
 m=new Map<string,string>();fail=false;
 getItem(k:string){return this.m.get(k)??null}
 setItem(k:string,v:string){if(this.fail&&k===FIFTH_KEY)throw Error('failed');this.m.set(k,v)}
 removeItem(k:string){this.m.delete(k)}
}
it('migrates legacy single checkpoint and switches between actual separate hero equipment and branches',()=>{
 const s=new Mem(),a=academyCheckpoint('mage',3),b=academyCheckpoint('warrior',3);
 s.setItem(FIFTH_KEY,JSON.stringify(a));expect(persistStorySelection(s,a,b)).toBe(true);
 expect(storyForHero(s,'mage')).toEqual(a);expect(storyForHero(s,'warrior')).toEqual(b);
 expect(persistStorySelection(s,b,a)).toBe(true);expect(new FifthBattle(storyForHero(s,'mage')!).g.hero.level).toBe(12);
 expect(persistStorySelection(s,a,null)).toBe(true);expect(storyForHero(s,'mage')).toBeNull();expect(storyForHero(s,'warrior')).toEqual(b);
});
it('rolls back archive and current save on second write failure and rejects unknown hero keys',()=>{
 const s=new Mem(),a=academyCheckpoint('mage',3),b=academyCheckpoint('warrior',3);s.setItem(FIFTH_KEY,JSON.stringify(a));s.fail=true;
 expect(persistStorySelection(s,a,b)).toBe(false);expect(s.getItem(STORY_ROSTER_KEY)).toBeNull();expect(storyForHero(s,'mage')).toEqual(a);
 expect(readStoryRoster(JSON.stringify({version:1,heroes:{warrior:a}}))).toBeNull();
});
it('portable profile restores multiple heroes while retaining the receiving hero and its own branches',()=>{
 const s=new Mem(),a=academyCheckpoint('mage',3),b=academyCheckpoint('warrior',3),c=academyCheckpoint('lera',3);expect(persistStorySelection(s,null,a)).toBe(true);expect(persistStorySelection(s,a,b)).toBe(true);
 const backup=readBackup(JSON.stringify(exportBackup(s,1).backup))!;const other=new Mem();other.setItem(FIFTH_KEY,JSON.stringify(c));
 const plan=planBackup(other,backup);expect(plan.story).toBe('kept');expect(applyBackup(other,plan)).toBe('ok');
 expect(storyForHero(other,'lera')).toEqual(c);expect(storyForHero(other,'mage')).toEqual(a);expect(storyForHero(other,'warrior')).toEqual(b);
 expect(planBackup(other,backup).changes).toEqual([]);
});

it('does not shadow an inactive local campaign with an imported same-hero active branch',()=>{
 for(const legacy of [true,false]){
  const local=new Mem(),source=new Mem(),a=academyCheckpoint('warrior',3),b=academyCheckpoint('archer',3),incoming={...a,seed:a.seed+1};
  expect(persistStorySelection(local,null,a)).toBe(true);expect(persistStorySelection(local,a,b)).toBe(true);expect(persistStorySelection(local,b,null)).toBe(true);
  if(legacy)source.setItem(FIFTH_KEY,JSON.stringify(incoming));
  else {expect(persistStorySelection(source,null,b)).toBe(true);expect(persistStorySelection(source,b,incoming)).toBe(true);}
  const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!,plan=planBackup(local,backup);
  expect(plan.story).toBe('kept');expect(applyBackup(local,plan)).toBe('ok');expect(local.getItem(FIFTH_KEY)).toBeNull();
  expect(storyForHero(local,'warrior')).toEqual(a);if(!legacy)expect(storyForHero(local,'archer')).toEqual(b);
  expect(persistStorySelection(local,null,storyForHero(local,'warrior'))).toBe(true);expect(storyForHero(local,'warrior')).toEqual(a);
  expect(planBackup(local,backup).changes).toEqual([]);
 }
});

it('rejects a stale campaign advance or reset after another tab saves a new stage',()=>{
 const s=new Mem(),old=academyCheckpoint('mage',3),advance={...old,seed:old.seed+1},stale={...old,seed:old.seed+2};
 expect(persistStorySelection(s,null,old,null)).toBe(true);
 const expected=s.getItem(FIFTH_KEY);
 expect(persistStorySelection(s,old,advance,expected)).toBe(true);
 const roster=s.getItem(STORY_ROSTER_KEY),active=s.getItem(FIFTH_KEY);
 expect(persistStorySelection(s,old,stale,expected)).toBe(false);
 expect(persistStorySelection(s,old,null,expected)).toBe(false);
 expect(s.getItem(FIFTH_KEY)).toBe(active);expect(s.getItem(STORY_ROSTER_KEY)).toBe(roster);
 expect(storyForHero(s,'mage')).toEqual(advance);
});
it('never poisons the campaign archive with invalid stage data',()=>{
 const s=new Mem(),old=academyCheckpoint('warrior',3);expect(persistStorySelection(s,null,old)).toBe(true);
 const active=s.getItem(FIFTH_KEY),roster=s.getItem(STORY_ROSTER_KEY);
 expect(persistStorySelection(s,old,{...old,carry:undefined},active)).toBe(false);
 expect(s.getItem(FIFTH_KEY)).toBe(active);expect(s.getItem(STORY_ROSTER_KEY)).toBe(roster);
});

it('adopts fresh saves in an idle menu with no unsaved changes, including deletion',()=>{
 const a=academyCheckpoint('mage',3),b=academyCheckpoint('warrior',3),old=JSON.stringify(a),fresh=JSON.stringify(b);
 expect(reconcileIdleStory(a,old,fresh)).toEqual({kind:'updated',memory:b,expected:fresh});
 expect(reconcileIdleStory(a,old,null)).toEqual({kind:'updated',memory:null,expected:null});
 const s=new Mem();s.setItem(FIFTH_KEY,fresh);
 const sync=reconcileIdleStory(a,old,fresh);
 expect(persistStorySelection(s,sync.memory,b,sync.expected)).toBe(true);
});
it('retains unsaved stage progress and rejects malformed external data rather than clobbering memory',()=>{
 const a=academyCheckpoint('mage',3),b={...a,stage:a.stage+1},old=JSON.stringify(a),external=JSON.stringify({...a,seed:a.seed+1});
 expect(reconcileIdleStory(b,old,external)).toEqual({kind:'conflict',memory:b,expected:old});
 expect(reconcileIdleStory(a,old,'{}')).toEqual({kind:'conflict',memory:a,expected:old});
});
