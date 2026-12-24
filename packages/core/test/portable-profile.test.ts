import {describe,it,expect} from 'vitest';
import {content} from '@lb/content';
import {BACKUP_FORMAT,BACKUP_KEYS,applyBackup,exportBackup,planBackup,readBackup,type BackupStore} from '../../debug-view/src/profileBackup';
import {PROFILE_KEY,freshProfile,awardCampaign,awardStory,readProfile,journeyProgress} from '../../debug-view/src/mastery';
import {ARENA_KEY,freshArena,beginDuel,duelTurn,readArena} from '../../debug-view/src/arena';
import {EXPEDITION_KEY,emptyExpedition,awardExpedition,heroBuild,parseExpedition,changeStat} from '../../debug-view/src/expeditionProfile';
import {ACADEMY_KEY,ACADEMY_V2_KEY,ACADEMY_OLD_KEY,academyCheckpoint} from '../../debug-view/src/academy';
import {FIFTH_KEY,FifthBattle} from '../../debug-view/src/fifthStrike';
import {RECORDS_KEY,SCOPED_RECORDS_KEY,readPersonalRecords} from '../../debug-view/src/recordData';
import {HISTORY_KEY,readHistory} from '../../debug-view/src/history';
import {STORY_REPLAY_RECORD_KEY} from '../../debug-view/src/storyReplayRecords';
import {FROST_RECORD_KEY} from '../../debug-view/src/frostRecord';

class Mem implements BackupStore{
 m=new Map<string,string>(); fail:string|null=null;
 getItem(k:string){return this.m.get(k)??null;}
 setItem(k:string,v:string){if(this.fail===k)throw Error('quota');this.m.set(k,v);}
 removeItem(k:string){this.m.delete(k);}
 put(k:string,v:unknown){this.setItem(k,JSON.stringify(v));}
}
const row=(id:string,at:number)=>({id,hero:'warrior',difficulty:'v4-easy',mode:'solo',chapter:1,wave:10,level:5,kills:60,won:false,at,seconds:30});
function incoming(){
 const a=new Mem(),p=awardStory(awardCampaign(freshProfile(),'mage',1,50,true).profile,'mage',6).profile;
 a.put(PROFILE_KEY,p);
 const e=awardExpedition(emptyExpedition(),'mage','testbackup1',10,true).profile;a.put(EXPEDITION_KEY,changeStat(e,'mage','int'));
 const arena=freshArena();arena.heroes.mage={...arena.heroes.mage,wins:3,coins:220,records:{0:{rounds:7,hp:80}}};a.put(ARENA_KEY,arena);
 a.put(ACADEMY_KEY,{version:3,best:{'mage:3':9000}});a.put(ACADEMY_OLD_KEY,{version:1,best:{'mage:6':7500}});a.put(ACADEMY_V2_KEY,{version:2,best:{'mage:9':8000}});
 a.put(FIFTH_KEY,academyCheckpoint('mage',3));a.put(HISTORY_KEY,{version:1,runs:[row('a',200),row('x',100)]});
 a.put(RECORDS_KEY,{'mage|v4-easy|c':{wave:50,level:30,kills:400,won:true,at:201}});
 a.put(STORY_REPLAY_RECORD_KEY,{version:1,scores:{'mage:3:same':{falls:0,ms:2000}}});a.put(FROST_RECORD_KEY,{version:1,byHero:{mage:2100}});
 a.put('lb_run_v1',{sentinel:'private active run'});a.put('lb_expedition_run_v1',{sentinel:'active expedition'});
 return a;
}
describe('portable progress',()=>{
 it('exports only known sections and restores a real story checkpoint on a fresh device',()=>{
  const a=incoming(),ex=exportBackup(a,1000);expect(ex.skipped).toEqual([]);
  expect(ex.backup.format).toBe(BACKUP_FORMAT);expect(Object.keys(ex.backup.sections).every(k=>BACKUP_KEYS.includes(k as any))).toBe(true);
  expect(JSON.stringify(ex.backup)).not.toContain('private active run');
  const b=new Mem(),backup=readBackup(JSON.stringify(ex.backup))!,plan=planBackup(b,backup);
  expect(plan.story).toBe('restored');expect(applyBackup(b,plan)).toBe('ok');
  const story=JSON.parse(b.getItem(FIFTH_KEY)!);expect(new FifthBattle(story).g.hero.level).toBe(12);
  const p=readProfile(b.getItem(PROFILE_KEY));expect(p.campaign.mage?.[1]).toEqual({wave:50,won:true});
  expect(heroBuild(parseExpedition(b.getItem(EXPEDITION_KEY))!,'mage').bonus.int).toBe(1);
  expect(planBackup(b,backup).changes).toEqual([]);
 });
 it('merges records without adding experience, duplicate journal entries or replacing a running save',()=>{
  const backup=readBackup(JSON.stringify(exportBackup(incoming(),100).backup))!,b=new Mem();
  b.put(PROFILE_KEY,awardCampaign(freshProfile(),'mage',2,20).profile);
  const e=awardExpedition(emptyExpedition(),'mage','testbackup2',10,true).profile;b.put(EXPEDITION_KEY,e);
  b.put(ACADEMY_KEY,{version:3,best:{'mage:3':6000}});
  b.put(HISTORY_KEY,{version:1,runs:[row('x',100),row('local',300)]});
  b.put(RECORDS_KEY,{'mage|v4-easy|c':{wave:60,level:35,kills:500,won:true,at:999}});
  b.put(STORY_REPLAY_RECORD_KEY,{version:1,scores:{'mage:3:same':{falls:1,ms:1000}}});
  b.put(FIFTH_KEY,academyCheckpoint('warrior',3));
  b.put('lb_run_v1',{keep:1});b.put('lb_expedition_run_v1',{keep:2});
  const arena=freshArena();arena.heroes.mage=beginDuel('mage',arena.heroes.mage);b.put(ARENA_KEY,arena);
  const original=[FIFTH_KEY,'lb_run_v1','lb_expedition_run_v1',ARENA_KEY].map(k=>b.getItem(k));
  const plan=planBackup(b,backup);expect(plan.arenaActiveKept).toBe(1);expect(plan.story).toBe('kept');
  expect(applyBackup(b,plan)).toBe('ok');
  expect([FIFTH_KEY,'lb_run_v1','lb_expedition_run_v1',ARENA_KEY].map(k=>b.getItem(k))).toEqual(original);
  const p=readProfile(b.getItem(PROFILE_KEY));expect(p.campaign.mage?.[2]?.wave).toBe(20);
  expect(heroBuild(parseExpedition(b.getItem(EXPEDITION_KEY))!,'mage').xp).toBe(heroBuild(e,'mage').xp);
  expect(JSON.parse(b.getItem(ACADEMY_KEY)!).best['mage:3']).toBe(6000);
  expect(journeyProgress(p,'mage',{academy:JSON.parse(b.getItem(ACADEMY_KEY)!).best,previousAcademy:{'mage:6':7500,'mage:9':8000}}).academyCleared).toBe(3);
  expect(readHistory(b.getItem(HISTORY_KEY)).map(r=>r.id)).toEqual(['local','a','x']);
  expect(readPersonalRecords(b.getItem(RECORDS_KEY))['mage|v4-easy|c'].wave).toBe(60);
  expect(JSON.parse(b.getItem(STORY_REPLAY_RECORD_KEY)!).scores['mage:3:same']).toEqual({falls:0,ms:2000});
  expect(planBackup(b,backup).changes).toEqual([]);
 });
 it('merges best unlocked cup records while preserving arena coins and the chosen build',()=>{
  const a=new Mem(),b=new Mem(),src=freshArena(),local=freshArena();
  src.heroes.mage={...src.heroes.mage,wins:12,coins:220,cups:{discipline:{rounds:5,hp:70},legend:{rounds:15,hp:50}}};
  local.heroes.mage={...local.heroes.mage,wins:12,coins:340,cups:{discipline:{rounds:6,hp:95},tempo:{rounds:8,hp:80}}};
  a.put(ARENA_KEY,src);b.put(ARENA_KEY,local);
  const backup=readBackup(JSON.stringify(exportBackup(a,1).backup))!;
  expect(applyBackup(b,planBackup(b,backup))).toBe('ok');
  const p=readArena(b.getItem(ARENA_KEY)).heroes.mage;
  expect(p.coins).toBe(340);expect(p.wins).toBe(12);
  expect(p.cups).toEqual({discipline:{rounds:5,hp:70},tempo:{rounds:8,hp:80},legend:{rounds:15,hp:50}});
  expect(planBackup(b,backup).changes).toEqual([]);
 });
 it('does not combine arena currency or invalid gear and retains the coherent higher-ladder build',()=>{
  const a=incoming(),b=new Mem(),local=freshArena();local.heroes.mage.coins=999;b.put(ARENA_KEY,local);
  const plan=planBackup(b,readBackup(JSON.stringify(exportBackup(a,1).backup))!);
  expect(applyBackup(b,plan)).toBe('ok');
  const p=readArena(b.getItem(ARENA_KEY)).heroes.mage;expect([p.wins,p.coins]).toEqual([3,220]);
 });
 it('rejects malicious or invalid envelopes and preserves an unknown local format',()=>{
  const valid=exportBackup(incoming(),4).backup;
  expect(readBackup(JSON.stringify({...valid,sections:{...valid.sections,unknown:{}}}))).toBeNull();
  expect(readBackup(JSON.stringify({...valid,version:99}))).toBeNull();
  expect(readBackup(JSON.stringify({...valid,sections:{[PROFILE_KEY]:{version:9,campaign:{}}}}))).toBeNull();
  expect(readBackup('{"format":"last-bastion-progress","version":1,"createdAt":4,"sections":{"lb_fifth_strike_v1":{"__proto__":{}}}}')).toBeNull();
  const bad=structuredClone(valid),p=bad.sections[FIFTH_KEY] as any;p.carry[0].hero.def={};
  expect(readBackup(JSON.stringify(bad))).toBeNull();
  const s=new Mem();s.put(PROFILE_KEY,{version:99,keep:1});const plan=planBackup(s,valid);expect(plan.skipped).toBe(1);expect(applyBackup(s,plan)).toBe('ok');expect(JSON.parse(s.getItem(PROFILE_KEY)!)).toEqual({version:99,keep:1});
 });
 it('transfers full story inventory, backpack, legal upgrades and auto-buy configuration',()=>{
  const source=new Mem(),story=academyCheckpoint('mage',3),carry=story.carry![0],h=carry.hero;
  const gear=content.items.filter(i=>!i.consumable);
  const up=gear.find(i=>!!i.levels)!;
  h.items=[up.id,...gear.filter(i=>i.id!==up.id).slice(0,8).map(i=>i.id)];
  h.backpack=gear.filter(i=>!h.items.includes(i.id)).slice(0,6).map(i=>i.id);
  h.itemLevels={[up.id]:up.levels!.max};h.boons=['fury','source'];h.books={str_book:1};h.bookStats={str:3};
  carry.autoGear={style:'assault',reserve:2};carry.gold=50000;source.put(FIFTH_KEY,story);
  const exported=exportBackup(source,1);expect(exported.skipped).toEqual([]);
  const other=new Mem();expect(applyBackup(other,planBackup(other,readBackup(JSON.stringify(exported.backup))!))).toBe('ok');
  const loaded=new FifthBattle(JSON.parse(other.getItem(FIFTH_KEY)!));
  expect(loaded.g.hero.items).toEqual(h.items);expect(loaded.g.hero.backpack).toEqual(h.backpack);
  expect(loaded.g.hero.itemLevels).toEqual(h.itemLevels);expect(loaded.g.autoGear).toEqual(carry.autoGear);
 });
 it('does not overwrite a concurrent change to a later section during import',()=>{
  const backup=exportBackup(incoming(),1).backup;
  const b=new class extends Mem{
    override setItem(k:string,v:string){super.setItem(k,v);if(k===PROFILE_KEY)super.setItem(EXPEDITION_KEY,'concurrent change');}
  };
  const plan=planBackup(b,backup);expect(applyBackup(b,plan)).toBe('changed');
  expect(b.getItem(PROFILE_KEY)).toBeNull();expect(b.getItem(EXPEDITION_KEY)).toBe('concurrent change');
 });
 it('detects a changed preview and rolls back all earlier writes if storage fails',()=>{
  const a=incoming(),backup=exportBackup(a,1).backup,b=new Mem();
  const preview=planBackup(b,backup);b.put(PROFILE_KEY,{version:1,campaign:{}});expect(applyBackup(b,preview)).toBe('changed');
  const before=[...b.m],retry=planBackup(b,backup);b.fail=EXPEDITION_KEY;expect(applyBackup(b,retry)).toBe('failed');expect([...b.m]).toEqual(before);
 });
});

import {FRIENDLY_HISTORY_KEY,PRACTICE_HISTORY_KEY,parseDuelHistory,mergeDuelHistory,type DuelHistoryEntry} from '../../debug-view/src/duelHistory';
import {FRIENDLY_RULES,beginFriendly,resolveFriendly} from '../../debug-view/src/friendlyDuel';
import {choosePracticeAction} from '../../debug-view/src/friendlyPractice';
import {outcome} from '../../debug-view/src/friendlyReplay';
function duelRecord(gid:string,side:0|1=0,practice=false):DuelHistoryEntry{
 const replay={rules:FRIENDLY_RULES,kits:[{hero:'warrior' as const,alt:true},{hero:'mage' as const,alt:false}] as const,moves:[] as [import('../../debug-view/src/arena').ArenaAction,import('../../debug-view/src/arena').ArenaAction][],side};
 let s=beginFriendly([{...replay.kits[0]},{...replay.kits[1]}]);
 while(s.winner===null){const a=choosePracticeAction(s,'tactician',0)!,b=choosePracticeAction(s,'novice',1)!;replay.moves.push([a,b]);s=resolveFriendly(s,[a,b]);}
 return {gid,hero:s.players[side].hero,opponent:s.players[1-side].hero,result:outcome(s,side)!,rounds:s.round,at:1234,replay:{...replay,kits:[{...replay.kits[0]},{...replay.kits[1]}]},...(practice?{level:'novice' as const}:{})};
}
describe('portable friendly and practice history',()=>{
 it('exports both complete replay tapes, restores on another device, and never grants ranked rewards',()=>{
  const a=new Mem(),friend=duelRecord('friend-123'),practice=duelRecord('practice-123',0,true);
  a.put(FRIENDLY_HISTORY_KEY,[friend]);a.put(PRACTICE_HISTORY_KEY,[practice]);
  const ex=exportBackup(a,9);expect(ex.skipped).toEqual([]);expect(Object.keys(ex.backup.sections)).toEqual([FRIENDLY_HISTORY_KEY,PRACTICE_HISTORY_KEY]);
  const b=new Mem(),backup=readBackup(JSON.stringify(ex.backup))!,plan=planBackup(b,backup);
  expect(plan.historyCount).toBe(2);expect(applyBackup(b,plan)).toBe('ok');expect(parseDuelHistory(b.getItem(FRIENDLY_HISTORY_KEY))).toEqual([friend]);expect(parseDuelHistory(b.getItem(PRACTICE_HISTORY_KEY),true)).toEqual([practice]);
  expect(b.getItem(ARENA_KEY)).toBeNull();expect(b.getItem(PROFILE_KEY)).toBeNull();expect(planBackup(b,backup).changes).toEqual([]);
 });
 it('preserves local perspective on duplicate gid and enriches matching legacy summaries',()=>{
  const friend=duelRecord('friend-123'),other=duelRecord('friend-123',1),{replay,...old}=friend;
  expect(mergeDuelHistory([other],[friend])).toEqual([other]);
  expect(mergeDuelHistory([old],[friend])).toEqual([friend]);
  const a=new Mem(),b=new Mem();a.put(FRIENDLY_HISTORY_KEY,[friend]);b.put(FRIENDLY_HISTORY_KEY,[other]);
  expect(planBackup(b,exportBackup(a,1).backup).changes).toEqual([]);
  b.put(FRIENDLY_HISTORY_KEY,[old]);const plan=planBackup(b,exportBackup(a,1).backup);expect(plan.historyCount).toBe(0);expect(applyBackup(b,plan)).toBe('ok');expect(parseDuelHistory(b.getItem(FRIENDLY_HISTORY_KEY))).toEqual([friend]);
 });
 it('rejects forged results, incomplete records, and duplicate IDs; preserves unrecognized local history',()=>{
  const friend=duelRecord('friend-123'),a=new Mem();a.put(FRIENDLY_HISTORY_KEY,[friend]);const backup=exportBackup(a,1).backup;
  const bad=structuredClone(backup),r=(bad.sections[FRIENDLY_HISTORY_KEY] as DuelHistoryEntry[])[0];r.result=r.result==='win'?'loss':'win';
  expect(readBackup(JSON.stringify(bad))).toBeNull();
  expect(parseDuelHistory(JSON.stringify([{...friend,replay:{...friend.replay,moves:friend.replay!.moves.slice(0,-1)}}]))).toBeNull();
  expect(parseDuelHistory(JSON.stringify([friend,friend]))).toBeNull();
  const b=new Mem();b.put(FRIENDLY_HISTORY_KEY,[{...friend,rounds:99}]);const old=b.getItem(FRIENDLY_HISTORY_KEY);const plan=planBackup(b,backup);expect(plan.skipped).toBe(1);expect(applyBackup(b,plan)).toBe('ok');expect(b.getItem(FRIENDLY_HISTORY_KEY)).toBe(old);
 });
 it('limits merged records to 50 and rolls back if the second history cannot be written',()=>{
  const friend=duelRecord('friend-123'),practice=duelRecord('practice-123',0,true),records=Array.from({length:50},(_,i)=>({...friend,gid:'match-'+i,at:i}));
  const newest={...friend,gid:'newest',at:100};const merged=mergeDuelHistory(records,[newest]);expect(merged).toHaveLength(50);expect(merged[0]).toEqual(newest);expect(merged.some(x=>x.gid==='match-0')).toBe(false);
  const source=new Mem(),target=new Mem();source.put(FRIENDLY_HISTORY_KEY,[friend]);source.put(PRACTICE_HISTORY_KEY,[practice]);target.fail=PRACTICE_HISTORY_KEY;
  const plan=planBackup(target,exportBackup(source,1).backup);expect(applyBackup(target,plan)).toBe('failed');expect(target.getItem(FRIENDLY_HISTORY_KEY)).toBeNull();expect(target.getItem(PRACTICE_HISTORY_KEY)).toBeNull();
 });
});

it('preserves a real arena turn history on another device without duplicating currency or overwriting an active local duel',()=>{
 const a=new Mem(),b=new Mem(),remote=freshArena();
 remote.heroes.warrior=duelTurn('warrior',beginDuel('warrior',remote.heroes.warrior),'advance');a.put(ARENA_KEY,remote);
 const backup=readBackup(JSON.stringify(exportBackup(a,5).backup))!;
 expect(applyBackup(b,planBackup(b,backup))).toBe('ok');
 const restored=readArena(b.getItem(ARENA_KEY));expect(restored.heroes.warrior.fight?.turns).toEqual(remote.heroes.warrior.fight?.turns);
 expect(restored.heroes.warrior.coins).toBe(150);expect(planBackup(b,backup).changes).toEqual([]);
 const local=freshArena();local.heroes.warrior=duelTurn('warrior',beginDuel('warrior',local.heroes.warrior),'guard');b.put(ARENA_KEY,local);
 expect(applyBackup(b,planBackup(b,backup))).toBe('ok');expect(readArena(b.getItem(ARENA_KEY)).heroes.warrior.fight?.turns?.[0].action).toBe('guard');
});

it('transfers completed arena archives with the coherent selected build and does not add coins',()=>{
 const a=new Mem(),b=new Mem(),state=freshArena(),p=beginDuel('warrior',state.heroes.warrior);
 const finish=duelTurn('warrior',{...p,fight:{...p.fight!,p:2,e:3,enemyHp:1}},'quick');
 state.heroes.warrior=beginDuel('warrior',finish,0);a.put(ARENA_KEY,state);
 const backup=readBackup(JSON.stringify(exportBackup(a,55).backup))!;
 expect(applyBackup(b,planBackup(b,backup))).toBe('ok');
 const restored=readArena(b.getItem(ARENA_KEY)).heroes.warrior;
 expect(restored.archive).toEqual(state.heroes.warrior.archive);expect(restored.fight).toEqual(state.heroes.warrior.fight);
 expect(restored.coins).toBe(finish.coins);expect(planBackup(b,backup).changes).toEqual([]);
});


it('exports and restores scoped record keys, merging best and preserving old mixed records',()=>{
 const r={wave:40,level:10,kills:300,won:false,at:1800000000000},win={...r,wave:50,won:true};
 const a=new Mem(), b=new Mem();
 a.put(RECORDS_KEY,{'warrior|v4-normal|c':r});a.put(SCOPED_RECORDS_KEY,{'warrior|v4-normal|p1c':win,'warrior|v4-normal|p3c':r,'warrior|v4-normal|c':win});
 b.put(RECORDS_KEY,{'warrior|v4-normal|c':win});b.put(SCOPED_RECORDS_KEY,{'warrior|v4-normal|p2c':r,'warrior|v4-normal|p3c':win});
 const backup=readBackup(JSON.stringify(exportBackup(a,100).backup))!;
 expect(backup.sections[SCOPED_RECORDS_KEY]).toEqual({'warrior|v4-normal|p1c':win,'warrior|v4-normal|p3c':r});
 expect(applyBackup(b,planBackup(b,backup))).toBe('ok');
 expect(readPersonalRecords(b.getItem(SCOPED_RECORDS_KEY))).toEqual({'warrior|v4-normal|p1c':win,'warrior|v4-normal|p2c':r,'warrior|v4-normal|p3c':win});
 expect(readPersonalRecords(b.getItem(RECORDS_KEY))).toEqual({'warrior|v4-normal|c':win});
});
