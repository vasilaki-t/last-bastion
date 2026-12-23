import {content} from '@lb/content';
import {FIFTH_KEY,readFifth,type FifthCheckpoint} from './fifthStrike';
export const STORY_ROSTER_KEY='lb_story_roster_v1';
export type StoryRoster={version:1;heroes:Record<string,FifthCheckpoint>};
type Store={getItem(k:string):string|null;setItem(k:string,v:string):void;removeItem(k:string):void};
export const emptyStoryRoster=():StoryRoster=>({version:1,heroes:{}});
export function readStoryRoster(raw:string|null,validate=readFifth):StoryRoster|null{
 if(raw===null)return emptyStoryRoster();
 try{const v=JSON.parse(raw);if(v?.version!==1||!v.heroes||typeof v.heroes!=='object'||Array.isArray(v.heroes))return null;
 const heroes:StoryRoster['heroes']={};
 for(const [id,cp] of Object.entries(v.heroes)){if(!Object.hasOwn(content.heroes,id))return null;const p=validate(JSON.stringify(cp));if(!p||p.hero!==id)return null;heroes[id]=p;}
 return {version:1,heroes};}catch{return null;}
}
export function storyForHero(s:Pick<Store,'getItem'>,hero:string):FifthCheckpoint|null{
 const active=readFifth(s.getItem(FIFTH_KEY));
 return active?.hero===hero?active:readStoryRoster(s.getItem(STORY_ROSTER_KEY))?.heroes[hero]??null;
}
/** Local branched saves take precedence; never overwrite a different route with an imported one. */
export function mergeStoryRoster(local:StoryRoster,incoming:StoryRoster):StoryRoster{
 return {version:1,heroes:{...incoming.heroes,...local.heroes}};
}
export function rosterWithActive(roster:StoryRoster,active:FifthCheckpoint|null):StoryRoster{
 return active?{version:1,heroes:{...roster.heroes,[active.hero]:active}}:roster;
}
/** Write both keys together, without discarding a hero on a failed second write. */
export function persistStorySelection(s:Store,previous:FifthCheckpoint|null,next:FifthCheckpoint|null,expectedActive?:string|null):boolean{
 let oldRoster:string|null,oldActive:string|null;
 try{oldRoster=s.getItem(STORY_ROSTER_KEY);oldActive=s.getItem(FIFTH_KEY);}catch{return false;}
 // A stale tab must never overwrite an entry written by another tab.
 if(expectedActive!==undefined&&oldActive!==expectedActive)return false;
 if(next&&!readFifth(JSON.stringify(next)))return false;
 if(previous&&!readFifth(JSON.stringify(previous)))return false;
 const parsed=readStoryRoster(oldRoster);if(!parsed)return false;
 const roster=rosterWithActive(parsed,previous);
 if(next)roster.heroes[next.hero]=next;else if(previous)delete roster.heroes[previous.hero];
 const newRoster=JSON.stringify(roster),newActive=next?JSON.stringify(next):null;
 try{
  s.setItem(STORY_ROSTER_KEY,newRoster);if(s.getItem(STORY_ROSTER_KEY)!==newRoster)throw Error('roster not retained');
  if(newActive===null)s.removeItem(FIFTH_KEY);else s.setItem(FIFTH_KEY,newActive);
  if(s.getItem(FIFTH_KEY)!==newActive)throw Error('active not retained');
  return true;
 }catch{
  // Roll back only writes that still equal the value we attempted.
  try{if(s.getItem(FIFTH_KEY)===newActive){if(oldActive===null)s.removeItem(FIFTH_KEY);else s.setItem(FIFTH_KEY,oldActive);}if(s.getItem(STORY_ROSTER_KEY)===newRoster){if(oldRoster===null)s.removeItem(STORY_ROSTER_KEY);else s.setItem(STORY_ROSTER_KEY,oldRoster);}}catch{}
  return false;
 }
}

/** Reconcile an idle story menu with the latest stored branch. Never replace
 * in-memory progress which could not be saved, or adopt malformed data. */
export function reconcileIdleStory(memory:FifthCheckpoint|null,expected:string|null,actual:string|null){
 if(actual===expected)return {kind:'unchanged' as const,memory,expected};
 const durable=readFifth(expected),fresh=readFifth(actual);
 if(JSON.stringify(memory)!==JSON.stringify(durable)||(actual!==null&&!fresh))
   return {kind:'conflict' as const,memory,expected};
 return {kind:'updated' as const,memory:fresh,expected:actual};
}
