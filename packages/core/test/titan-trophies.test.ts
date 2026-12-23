import {it,expect} from 'vitest';
import {HUNT_BOSS_IDS} from '@lb/content';
import {improveTitanTrophies,mergeTitanTrophies,readTitanTrophies,trophyMastery} from '../../debug-view/src/titanTrophies';
it('records distinct highest difficulty trophies only, ignoring other bosses and invalid tiers',()=>{
 const a=improveTitanTrophies({},[HUNT_BOSS_IDS[0],HUNT_BOSS_IDS[0],'guardian'],2);expect(trophyMastery(a)).toBe(20);
 expect(improveTitanTrophies(a,[HUNT_BOSS_IDS[0]],1)).toEqual(a);
 const b=improveTitanTrophies(a,[HUNT_BOSS_IDS[0],HUNT_BOSS_IDS[1]],4);expect(trophyMastery(b)).toBe(80);
 expect(mergeTitanTrophies(a,b)).toEqual(b);expect(mergeTitanTrophies(b,a)).toEqual(b);
 expect(readTitanTrophies({[HUNT_BOSS_IDS[0]]:5,[HUNT_BOSS_IDS[1]]:-1,guardian:4})).toEqual({});
 expect(trophyMastery(improveTitanTrophies({},HUNT_BOSS_IDS,4))).toBe(200);
});
it('persists per-hero trophies, merges best tier independently of expedition XP, and never awards other modes',async()=>{
 const {emptyExpedition,awardTitanTrophies,heroBuild,parseExpedition,mergeExpedition,awardCodex,awardExpedition}=await import('../../debug-view/src/expeditionProfile');
 const {journeyProgress,freshProfile}=await import('../../debug-view/src/mastery');
 const id=HUNT_BOSS_IDS[0],p=emptyExpedition();
 expect(awardTitanTrophies(p,'mage','normal',[id],false).profile).toBe(p);
 const a=awardTitanTrophies(p,'mage','normal',[id,'guardian'],true);expect(a.gain).toBe(20);
 expect(heroBuild(a.profile,'mage').xp).toBe(0);expect(heroBuild(a.profile,'mage').bonus).toEqual({str:0,agi:0,int:0});expect(a.profile.codex).toBeUndefined();
 expect(awardTitanTrophies(a.profile,'mage','easy',[id],true).profile).toBe(a.profile);
 const b=awardTitanTrophies(awardCodex(emptyExpedition(),[id]),'mage','hard',[id,HUNT_BOSS_IDS[1]],true).profile;
 const own=awardExpedition(a.profile,'mage','trophytest01',10,true).profile;
 const merged=mergeExpedition(own,b);expect(heroBuild(merged,'mage').xp).toBe(100);expect(heroBuild(merged,'mage').trophies).toEqual({[id]:3,[HUNT_BOSS_IDS[1]]:3});expect(merged.codex).toEqual([id]);
 const loaded=parseExpedition(JSON.stringify(merged))!;expect(loaded).toEqual(merged);
 expect(journeyProgress(freshProfile(),'mage',{expedition:loaded})).toMatchObject({trophyCount:2,trophyPoints:60,expedition:60,shared:60});
 expect(journeyProgress(freshProfile(),'warrior',{expedition:loaded}).shared).toBe(0);
});
it('portable backup keeps highest personal trophies and never adds XP or another hero’s points',async()=>{
 const {EXPEDITION_KEY,emptyExpedition,awardTitanTrophies,heroBuild,parseExpedition,awardExpedition}=await import('../../debug-view/src/expeditionProfile');
 const {exportBackup,readBackup,planBackup,applyBackup}=await import('../../debug-view/src/profileBackup');
 class Memory{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const source=new Memory(),destination=new Memory(),a=awardTitanTrophies(emptyExpedition(),'mage','hard',[HUNT_BOSS_IDS[0]],true).profile,b=awardTitanTrophies(awardExpedition(emptyExpedition(),'mage','trophybackup1',10,true).profile,'mage','easy',[HUNT_BOSS_IDS[0],HUNT_BOSS_IDS[1]],true).profile;
 source.setItem(EXPEDITION_KEY,JSON.stringify(a));destination.setItem(EXPEDITION_KEY,JSON.stringify(b));const copy=readBackup(JSON.stringify(exportBackup(source,5).backup))!;
 expect(applyBackup(destination,planBackup(destination,copy))).toBe('ok');const p=parseExpedition(destination.getItem(EXPEDITION_KEY))!;
 expect(heroBuild(p,'mage').trophies).toEqual({[HUNT_BOSS_IDS[0]]:3,[HUNT_BOSS_IDS[1]]:1});expect(heroBuild(p,'mage').xp).toBe(100);expect(heroBuild(p,'warrior').trophies).toBeUndefined();expect(planBackup(destination,copy).changes).toEqual([]);
});
