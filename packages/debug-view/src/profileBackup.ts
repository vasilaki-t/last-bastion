import {COMPANION_RECORD_KEY,readCompanionRecords,mergeCompanionRecords} from './companionRecords';
import {STORY_SNAPSHOTS_KEY,readStoryEntries,mergeStoryEntries} from './storySnapshots';
import {STORY_ROSTER_KEY,readStoryRoster,mergeStoryRoster,rosterWithActive,emptyStoryRoster} from './storyRoster';
import {STORY_CAMPAIGN_RECORD_KEY,readCampaignRecords,mergeCampaignRecords} from './campaignRecords';
import {content,campaignHeroesV4} from '@lb/content';
import {PROFILE_KEY,readProfile,type Profile} from './mastery';
import {mergeArenaBadges} from './arenaBadges';
import {ARENA_KEY,ARENA_HEROES,ARENA_CUPS,gauntletPending,readArena,type ArenaSave,type ArenaProgress,type ArenaHero} from './arena';
import {EXPEDITION_KEY,mergeExpedition,parseExpedition,emptyExpedition} from './expeditionProfile';
import {ACADEMY_KEY,ACADEMY_V2_KEY,ACADEMY_OLD_KEY,readAcademy} from './academy';
import {TITAN_ACADEMY_KEY,titanTrialRecord} from './titanAcademy';
import {REGIONAL_ACADEMY_KEY,regionalRecords} from './regionalAcademy';
import {TITAN_GAUNTLET_KEY,gauntletRecords,mergeGauntletRecords} from './titanGauntlet';
import {HISTORY_KEY,HISTORY_LIMIT,appendRun,readHistory} from './history';
import {RECORDS_KEY,SCOPED_RECORDS_KEY,scopedPersonalRecords,readPersonalRecords,mergePersonalRecords} from './recordData';
import {FIFTH_KEY,readFifth,type FifthCheckpoint} from './fifthStrike';
import {FROST_RECORD_KEY,readFrostRecords} from './frostRecord';
import {TACTIC_KEY,readTactics,mergeTactics} from './tacticPuzzles';
import {GRAND_KEY,readGrand,portableGrand,mergeGrand} from './grandJourney';
import {GUILD_PATROL_KEY,readGuildPatrol,portableGuildPatrol,mergeGuildPatrol} from './guildPatrol';
import {FRIENDLY_HISTORY_KEY,PRACTICE_HISTORY_KEY,parseDuelHistory,mergeDuelHistory} from './duelHistory';
import {FRIEND_CHALLENGE_KEY,readChallengeRecords,recordChallenge} from './friendChallenge';
import {STORY_REPLAY_RECORD_KEY,readReplayRecords,improveReplayRecord} from './storyReplayRecords';
import {FL_ADVENTURE_LEDGER_KEY,FL_CARAVAN_MEDALS,FL_TRIAL_MEDALS,caravanMedals,trialMedals,parseAdventureLedger,type AdventureLedger,type CaravanMedal,type TrialMedal} from '../../core/src/forgottenAdventureLedger';
import {DF_STEALTH_ROUTES} from '../../core/src/forgottenDeadForestStealth';

export const BACKUP_FORMAT='last-bastion-progress',BACKUP_MAX_BYTES=2_000_000;
export const BACKUP_KEYS=[PROFILE_KEY,EXPEDITION_KEY,ARENA_KEY,ACADEMY_OLD_KEY,ACADEMY_V2_KEY,ACADEMY_KEY,TITAN_ACADEMY_KEY,TITAN_GAUNTLET_KEY,REGIONAL_ACADEMY_KEY,
  HISTORY_KEY,RECORDS_KEY,SCOPED_RECORDS_KEY,STORY_REPLAY_RECORD_KEY,STORY_CAMPAIGN_RECORD_KEY,FROST_RECORD_KEY,'lb_siege_practice_v1','lb_rift_practice_v1',FIFTH_KEY,STORY_ROSTER_KEY,STORY_SNAPSHOTS_KEY,COMPANION_RECORD_KEY,FRIENDLY_HISTORY_KEY,PRACTICE_HISTORY_KEY,GRAND_KEY,GUILD_PATROL_KEY,TACTIC_KEY,FRIEND_CHALLENGE_KEY,FL_ADVENTURE_LEDGER_KEY] as const;
export type BackupKey=typeof BACKUP_KEYS[number];
export type BackupStore={getItem(k:string):string|null;setItem(k:string,v:string):void;removeItem(k:string):void};
export type Backup={format:typeof BACKUP_FORMAT;version:1;createdAt:number;sections:Partial<Record<BackupKey,unknown>>};
export type BackupChange={key:BackupKey;before:string|null;after:string};
export type BackupPlan={changes:BackupChange[];story:'none'|'restored'|'kept';arenaActiveKept:number;heroCount:number;historyCount:number;skipped:number};
const json=JSON.stringify;
const object=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o);
const integer=(v:unknown,max:number,min=0):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const finite=(v:unknown,max=1e12):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
const keySet=new Set<string>(BACKUP_KEYS);
// A bounded JSON tree also prevents prototype pollution from imported objects.
function safeTree(value:unknown,depth=0):boolean{
  if(depth>22)return false;
  if(typeof value==='string')return value.length<=1500;
  if(value===null||typeof value==='boolean')return true;
  if(typeof value==='number')return Number.isFinite(value);
  if(Array.isArray(value))return value.length<=4000&&value.every(v=>safeTree(v,depth+1));
  if(object(value)){
    const entries=Object.entries(value);return entries.length<=3000&&entries.every(([k,v])=>k.length<=128&&!['__proto__','constructor','prototype'].includes(k)&&safeTree(v,depth+1));
  }
  return false;
}
const items=new Map(content.items.map(i=>[i.id,i]));
const itemIds=new Set(items.keys());
const itemList=(v:unknown,max:number):v is string[]=>Array.isArray(v)&&v.length<=max&&v.every(id=>typeof id==='string'&&itemIds.has(id));
const numMap=(v:unknown,max=1e9,keys?:readonly string[])=>object(v)&&Object.entries(v).every(([id,n])=>/^[a-zA-Z0-9_]{1,60}$/.test(id)&&(!keys||keys.includes(id))&&finite(n,max));
const knownHeroFields=new Set(['level','xp','points','books','bookStats','skills','statBuys','items','stacks','pointStats','masteryLevels','talents','itemLevels','backpack','reforges','autoLearn','boons']);
function trustedCheckpoint(raw:string|null):FifthCheckpoint|null{
  const p=readFifth(raw);if(!p||p.replayOrigin||!Number.isSafeInteger(p.seed)||!safeTree(p))return null;
  if(p.carry===undefined)return p;
  if(!Array.isArray(p.carry)||p.carry.length!==1)return null;
  const c=p.carry[0],h=c?.hero,def=campaignHeroesV4[p.hero]??content.heroes[p.hero];
  if(!c||c.heroClass!==p.hero||!object(h)||Object.keys(h).some(k=>!knownHeroFields.has(k))||!finite(c.gold)||!integer(h.level,content.stats.maxLevel,1)||!finite(h.xp)||!integer(h.points,10000)||typeof h.autoLearn!=='boolean'||
     !itemList(h.items,9)||!itemList(h.backpack,6)||!Array.isArray(h.talents)||h.talents.length>(def.talents?.length??0)||!h.talents.every(i=>[-1,0,1].includes(i))||
     !object(h.skills)||Object.keys(h.skills).length!==4||!def.abilities.every(a=>integer(h.skills[a.key],a.maxLevel))||
     !numMap(h.statBuys,1e6,['str','agi','int'])||!numMap(h.pointStats,1e6,['str','agi','int'])||
     !['str','agi','int'].every(k=>Object.hasOwn(h.statBuys,k)&&Object.hasOwn(h.pointStats,k))||
     !numMap(h.stacks,10000)||!numMap(h.itemLevels,100)||Object.entries(h.stacks).some(([k,v])=>!items.has(k)||!integer(v,items.get(k)?.stack??10000))||Object.entries(h.itemLevels).some(([k,v])=>!items.has(k)||!integer(v,items.get(k)?.levels?.max??1,1)))return null;
  if((h.books!==undefined&&!numMap(h.books,1e6))||(h.bookStats!==undefined&&!numMap(h.bookStats,1e6,['str','agi','int']))||
     (h.masteryLevels!==undefined&&!integer(h.masteryLevels,10000))||(h.reforges!==undefined&&!numMap(h.reforges,5))||
     (h.boons!==undefined&&(!Array.isArray(h.boons)||h.boons.length>100||h.boons.some(v=>!['fury','swift','vigor','leech','eye','arcane','thunder','thorns','mason','towers','greed','wisdom','phoenix','source'].includes(v))))||
     (c.bastionDamage!==undefined&&!finite(c.bastionDamage))||(c.bastion!==undefined&&!numMap(c.bastion,1e6,['hp','armor','dps']))||
     (c.autoRepair!==undefined&&typeof c.autoRepair!=='boolean'))return null;
  if(c.autoGear!==undefined&&(!object(c.autoGear)||!['balanced','assault','guardian'].includes(String(c.autoGear.style))||![0,1,2].includes(c.autoGear.reserve)))return null;
  return p;
}
function canonical(key:BackupKey,raw:string):unknown|null{
  let v:unknown;try{v=JSON.parse(raw);}catch{return null;}
  if(!safeTree(v))return null;
  if(key===FRIENDLY_HISTORY_KEY||key===PRACTICE_HISTORY_KEY)return parseDuelHistory(raw,key===PRACTICE_HISTORY_KEY);
  if(!object(v))return null;
  // Parsers already discard unknown IDs and impossible scores. A broken envelope is rejected, not imported as empty.
  switch(key){
    case FL_ADVENTURE_LEDGER_KEY:{const p=parseAdventureLedger(raw);return p.ok?p.ledger:null;}
    case TACTIC_KEY:return readTactics(raw);
    case GRAND_KEY:{const p=readGrand(raw);return p?portableGrand(p):null;}
    case GUILD_PATROL_KEY:{const p=readGuildPatrol(raw);return p?portableGuildPatrol(p):null;}
    case PROFILE_KEY:return v.version===1&&object(v.campaign)?readProfile(raw):null;
    case EXPEDITION_KEY:return parseExpedition(raw);
    case ARENA_KEY:return v.version===1&&object(v.heroes)&&typeof v.hero==='string'&&Object.hasOwn(ARENA_HEROES,v.hero)?readArena(raw,()=>10000):null;
    case ACADEMY_OLD_KEY:case ACADEMY_V2_KEY:case ACADEMY_KEY:{
      const version=key===ACADEMY_OLD_KEY?1:key===ACADEMY_V2_KEY?2:3;
      return v.version===version&&object(v.best)?{version,best:readAcademy(raw)}:null;
    }
    case TITAN_GAUNTLET_KEY:return v.version===1&&object(v.best)?{version:1,best:gauntletRecords(raw)}:null;
    case REGIONAL_ACADEMY_KEY:return v.version===1&&object(v.best)?{version:1,best:regionalRecords(raw)}:null;
    case TITAN_ACADEMY_KEY:return v.version===1&&object(v.best)?{version:1,best:titanTrialRecord(raw)}:null;
    case FRIEND_CHALLENGE_KEY:return v.version===1&&Array.isArray(v.records)?{version:1,records:readChallengeRecords(raw)}:null;
    case HISTORY_KEY:return v.version===1&&Array.isArray(v.runs)?{version:1,runs:readHistory(raw)}:null;
    case RECORDS_KEY:return readPersonalRecords(raw);
    case SCOPED_RECORDS_KEY:return scopedPersonalRecords(readPersonalRecords(raw));
    case STORY_CAMPAIGN_RECORD_KEY:return v.version===1&&object(v.scores)?{version:1,scores:readCampaignRecords(raw)}:null;
    case STORY_REPLAY_RECORD_KEY:return v.version===1&&object(v.scores)?{version:1,scores:readReplayRecords(raw)}:null;
    case FROST_RECORD_KEY:case 'lb_siege_practice_v1':case 'lb_rift_practice_v1':
      return v.version===1&&object(v.byHero)?{version:1,byHero:readFrostRecords(raw)}:null;
    case FIFTH_KEY:return trustedCheckpoint(raw);
    case STORY_ROSTER_KEY:return readStoryRoster(raw,trustedCheckpoint);
    case STORY_SNAPSHOTS_KEY:return readStoryEntries(raw,trustedCheckpoint);
    case COMPANION_RECORD_KEY:return v.version===1&&Array.isArray(v.records)?{version:1,records:readCompanionRecords(raw)}:null;
  }
}
export function exportBackup(s:BackupStore,createdAt=Date.now()):{backup:Backup;skipped:BackupKey[]}{
  const sections:Backup['sections']={},skipped:BackupKey[]=[];
  for(const k of BACKUP_KEYS){const raw=s.getItem(k);if(raw===null)continue;const data=raw.length<=BACKUP_MAX_BYTES?canonical(k,raw):null;if(data===null)skipped.push(k);else sections[k]=data;}
  return {backup:{format:BACKUP_FORMAT,version:1,createdAt,sections},skipped};
}
export function readBackup(raw:string):Backup|null{
  if(raw.length>BACKUP_MAX_BYTES)return null;
  try{
    const b=JSON.parse(raw);if(!object(b)||b.format!==BACKUP_FORMAT||b.version!==1||!integer(b.createdAt,253402300799999)||!object(b.sections)||!safeTree(b))return null;
    const sections:Backup['sections']={};for(const [k,v] of Object.entries(b.sections)){
      if(!keySet.has(k))return null;const data=canonical(k as BackupKey,json(v));if(data===null)return null;sections[k as BackupKey]=data;
    }
    return {format:BACKUP_FORMAT,version:1,createdAt:b.createdAt,sections};
  }catch{return null;}
}
function mergeProfile(a:Profile,b:Profile):Profile{
  const result:Profile={version:1,campaign:{...a.campaign},...(a.story?{story:{...a.story}}:{})};
  for(const [hero,marks] of Object.entries(b.campaign)){if(!marks)continue;const own=a.campaign[hero]??{},merged={...own};
    for(const [chapter,mark] of Object.entries(marks)){if(!mark)continue;const old=own[Number(chapter)];merged[Number(chapter)]={wave:Math.max(old?.wave??0,mark.wave),won:!!old?.won||mark.won};}result.campaign[hero]=merged;}
  for(const [id,count] of Object.entries(b.story??{}))if(count!==undefined){(result.story??={})[id]=Math.max(a.story?.[id]??0,count);}
  return result;
}
const emptyArenaHero=(p:ArenaProgress)=>!p.wins&&p.coins===150&&!p.fight&&!p.owned?.length&&!Object.keys(p.gear).length;
function mergeArena(a:ArenaSave,b:ArenaSave):{value:ArenaSave;activeKept:number}{
  const heroes={...a.heroes};let activeKept=0;
  for(const id of Object.keys(ARENA_HEROES) as ArenaHero[]){
    const own=a.heroes[id],src=b.heroes[id];
    if((own.fight?.status==='active'||gauntletPending(own))&&src.wins>own.wins){activeKept++;continue;}
    // Never add currency or merge separately spent inventories. Keep one coherent build.
    const chosen=src.wins>own.wins||emptyArenaHero(own)&&!emptyArenaHero(src)?src:own;
    const best={...chosen.records};
    for(const p of [own,src])for(const [slot,v] of Object.entries(p.records??{})){
      const k=Number(slot),old=best[k];if(v&&k<chosen.wins&&(!old||v.rounds<old.rounds||v.rounds===old.rounds&&v.hp>old.hp))best[k]=v;
    }
    const cups={...chosen.cups};
    for(const c of ARENA_CUPS){if(chosen.wins<c.unlock)continue;
      for(const p of [own,src]){const v=p.cups?.[c.id],old=cups[c.id];if(v&&(!old||v.rounds<old.rounds||v.rounds===old.rounds&&v.hp>old.hp))cups[c.id]=v;}
    }
    let gauntletBest=chosen.gauntletBest;for(const p of [own,src]){const v=p.gauntletBest;if(chosen.wins>=4&&v&&(!gauntletBest||v.rounds<gauntletBest.rounds||v.rounds===gauntletBest.rounds&&v.hp>gauntletBest.hp))gauntletBest=v;}
    const badges=mergeArenaBadges(own.badges,src.badges,chosen.wins);
    heroes[id]={...chosen,...(Object.keys(badges).length?{badges}:{}),...(Object.keys(best).length?{records:best}:{}),...(Object.keys(cups).length?{cups}:{}),...(gauntletBest?{gauntletBest}:{})};
  }
  return {value:{...a,heroes},activeKept};
}
const minMerge=(a:Record<string,number|undefined>,b:Record<string,number|undefined>)=>{
  const out={...a};for(const [k,v] of Object.entries(b))if(v!==undefined)out[k]=Math.min(out[k]??Infinity,v);return out;
};
/** Only cosmetic album records travel. No regional saves, XP, currency or
 * milestone proofs can enter this merge. Canonical order also lets equal/older
 * imports retain the exact bytes of a local v1, v2 or v3 record. */
function mergeAdventureAlbum(a:AdventureLedger,b:AdventureLedger):AdventureLedger{
  const stealth:AdventureLedger['stealth']={};
  for(const route of DF_STEALTH_ROUTES){
    const old=a.stealth[route],src=b.stealth[route];
    if(old!==undefined||src!==undefined)stealth[route]=Math.min(old??Infinity,src??Infinity);
  }
  const caravan:Partial<Record<CaravanMedal,true>>={},old=caravanMedals(a),src=caravanMedals(b);
  for(const id of FL_CARAVAN_MEDALS)if(old[id]||src[id])caravan[id]=true;
  const trials:Partial<Record<TrialMedal,true>>={},oldTrials=trialMedals(a),srcTrials=trialMedals(b);
  for(const id of FL_TRIAL_MEDALS)if(oldTrials[id]||srcTrials[id])trials[id]=true;
  if(Object.keys(trials).length)return {v:3,stealth,caravan,trials};
  return Object.keys(caravan).length?{v:2,stealth,caravan}:{v:1,stealth};
}
export function planBackup(s:BackupStore,b:Backup):BackupPlan{
  const changes:BackupChange[]=[];let story:BackupPlan['story']='none',arenaActiveKept=0,historyCount=0,skipped=0;
  const importedHeroes=new Set<string>();
  for(const key of BACKUP_KEYS){if(!Object.hasOwn(b.sections,key))continue;
    const incoming=json(b.sections[key]),src=canonical(key,incoming);if(src===null)throw new Error('invalid section');
    const before=s.getItem(key),local=before===null?null:canonical(key,before);
    if(before!==null&&local===null){skipped++;continue;} // never overwrite an unrecognized local save
    let result:unknown=src;
    switch(key){
      case PROFILE_KEY:{const a=readProfile(before),b=readProfile(incoming);result=mergeProfile(a,b);Object.keys(b.campaign).forEach(id=>importedHeroes.add(id));Object.keys(b.story??{}).forEach(id=>importedHeroes.add(id));break;}
      case EXPEDITION_KEY:{const a=parseExpedition(before)??emptyExpedition(),p=parseExpedition(incoming)!;result=mergeExpedition(a,p);Object.keys(p.heroes).forEach(id=>importedHeroes.add(id));break;}
      case ARENA_KEY:{const p=readArena(incoming,()=>10000);if(local){const merged=mergeArena(readArena(before,()=>10000),p);result=merged.value;arenaActiveKept=merged.activeKept;}Object.entries(p.heroes).forEach(([id,v])=>{if(!emptyArenaHero(v))importedHeroes.add(id);});break;}
      case ACADEMY_OLD_KEY:case ACADEMY_V2_KEY:case ACADEMY_KEY:{
        const v=key===ACADEMY_OLD_KEY?1:key===ACADEMY_V2_KEY?2:3;result={version:v,best:minMerge(readAcademy(before),readAcademy(incoming))};break;
      }
      case TITAN_GAUNTLET_KEY:result={version:1,best:mergeGauntletRecords(gauntletRecords(before),gauntletRecords(incoming))};break;
      case REGIONAL_ACADEMY_KEY:result={version:1,best:minMerge(regionalRecords(before),regionalRecords(incoming))};break;
      case TITAN_ACADEMY_KEY:result={version:1,best:minMerge(titanTrialRecord(before),titanTrialRecord(incoming))};break;
      case FRIEND_CHALLENGE_KEY:{const a=readChallengeRecords(before),p=readChallengeRecords(incoming);let records=a;for(const r of p)records=recordChallenge(records,r.code,r.score,r.at);historyCount+=records.filter(r=>!a.some(x=>x.code===r.code)).length;result={version:1,records};break;}
      case HISTORY_KEY:{const a=readHistory(before),p=readHistory(incoming);let merged=a;for(const row of p)merged=appendRun(merged,row);historyCount=merged.filter(r=>!a.some(x=>x.id===r.id)).length;result={version:1,runs:merged.slice(0,HISTORY_LIMIT)};break;}
      case RECORDS_KEY:result=mergePersonalRecords(readPersonalRecords(before),readPersonalRecords(incoming));break;
      case SCOPED_RECORDS_KEY:result=mergePersonalRecords(scopedPersonalRecords(readPersonalRecords(before)),scopedPersonalRecords(readPersonalRecords(incoming)));break;
      case STORY_CAMPAIGN_RECORD_KEY:result={version:1,scores:mergeCampaignRecords(readCampaignRecords(before),readCampaignRecords(incoming))};break;
      case STORY_REPLAY_RECORD_KEY:{let scores=readReplayRecords(before);for(const [id,v] of Object.entries(readReplayRecords(incoming)))if(v)scores=improveReplayRecord(scores,id,v)??scores;result={version:1,scores};break;}
      case FROST_RECORD_KEY:case 'lb_siege_practice_v1':case 'lb_rift_practice_v1':result={version:1,byHero:minMerge(readFrostRecords(before),readFrostRecords(incoming))};break;
      case FL_ADVENTURE_LEDGER_KEY:{
        const own=local===null?{v:1,stealth:{}} as const:local as AdventureLedger;
        result=mergeAdventureAlbum(own,src as AdventureLedger);
        if(json(own)===json(result))continue; // includes an empty import into a fresh browser
        break;
      }
      case TACTIC_KEY:result=mergeTactics(readTactics(before)!,readTactics(incoming)!);break;
      case GUILD_PATROL_KEY:{const a=readGuildPatrol(before)!,p=readGuildPatrol(incoming)!;result=mergeGuildPatrol(a,p);p.trail?.heroes.forEach(id=>importedHeroes.add(id));break;}
      case GRAND_KEY:{const a=readGrand(before)!,b=readGrand(incoming)!;result=mergeGrand(a,b);Object.keys(b.heroes).forEach(id=>importedHeroes.add(id));break;}
      case FRIENDLY_HISTORY_KEY:case PRACTICE_HISTORY_KEY:{const practice=key===PRACTICE_HISTORY_KEY,a=parseDuelHistory(before,practice)!,b=parseDuelHistory(incoming,practice)!,merged=mergeDuelHistory(a,b);historyCount+=merged.filter(r=>!a.some(x=>x.gid===r.gid)).length;result=merged;break;}
      case STORY_ROSTER_KEY:continue;
      case STORY_SNAPSHOTS_KEY:result=mergeStoryEntries(readStoryEntries(before,trustedCheckpoint)!,readStoryEntries(incoming,trustedCheckpoint)!);break;
      case COMPANION_RECORD_KEY:result={version:1,records:mergeCompanionRecords(readCompanionRecords(before),readCompanionRecords(incoming))};break;
      case FIFTH_KEY:{
        if(before!==null){story='kept';continue;}
        const roster=readStoryRoster(s.getItem(STORY_ROSTER_KEY),trustedCheckpoint),source=src as FifthCheckpoint;
        // An inactive local branch is still a save. Importing it as active would shadow it.
        if(!roster){skipped++;story='kept';continue;}
        if(roster.heroes[source.hero]){story='kept';continue;}
        story='restored';break;
      }
    }
    const after=json(result);if(local!==null&&json(local)===after)continue;
    if(before!==after)changes.push({key,before,after});
  }
  // Import inactive hero campaigns independently; the current local story and
  // any locally chosen branches remain authoritative.
  const sourceActive=Object.hasOwn(b.sections,FIFTH_KEY)?trustedCheckpoint(json(b.sections[FIFTH_KEY])):null;
  const localActive=trustedCheckpoint(s.getItem(FIFTH_KEY));
  const incomingRoster=Object.hasOwn(b.sections,STORY_ROSTER_KEY)?readStoryRoster(json(b.sections[STORY_ROSTER_KEY]),trustedCheckpoint):null;
  if(incomingRoster||sourceActive&&localActive&&sourceActive.hero!==localActive.hero){
    const before=s.getItem(STORY_ROSTER_KEY),local=readStoryRoster(before,trustedCheckpoint);
    if(local){
      const incoming=rosterWithActive(incomingRoster??emptyStoryRoster(),sourceActive);
      const merged=mergeStoryRoster(rosterWithActive(local,localActive),incoming);
      Object.keys(incoming.heroes).forEach(id=>importedHeroes.add(id));
      const after=json(merged);
      if(before!==after&&json(local)!==after)changes.push({key:STORY_ROSTER_KEY,before,after});
    }else skipped++;
  }
  return {changes,story,arenaActiveKept,heroCount:importedHeroes.size,historyCount,skipped};
}
/** Apply the confirmed preview only to the same snapshot; roll back touched keys on error. */
export function applyBackup(s:BackupStore,plan:BackupPlan):'ok'|'changed'|'failed'|'rollback-failed'{
  const written:BackupChange[]=[];let concurrent=false;
  const same=()=>plan.changes.every(c=>s.getItem(c.key)===c.before);
  try{
    if(!same())return 'changed';
    for(const c of plan.changes){
      if(s.getItem(c.key)!==c.before){concurrent=true;throw Error('changed');}
      written.push(c);
      s.setItem(c.key,c.after);
      if(s.getItem(c.key)!==c.after)throw Error('write not retained');
    }
    return 'ok';
  }catch{
    let clean=true;
    for(const c of written.reverse()){
      try{
        const actual=s.getItem(c.key);
        if(actual===c.before)continue;
        // A concurrent tab may have written its own result. Never overwrite that data.
        if(actual!==c.after){concurrent=true;continue;}
        if(c.before===null)s.removeItem(c.key);else s.setItem(c.key,c.before);
        if(s.getItem(c.key)!==c.before)clean=false;
      }catch{try{if(s.getItem(c.key)!==c.before)clean=false;}catch{clean=false;}}
    }
    return !clean?'rollback-failed':concurrent?'changed':'failed';
  }
}
