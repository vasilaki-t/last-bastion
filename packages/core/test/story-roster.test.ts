import {expect,it} from 'vitest';
import {FIFTH_KEY,FifthBattle} from '../../debug-view/src/fifthStrike';
import {academyCheckpoint} from '../../debug-view/src/academy';
import {STORY_ROSTER_KEY,readStoryRoster,persistStorySelection,storyForHero} from '../../debug-view/src/storyRoster';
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
