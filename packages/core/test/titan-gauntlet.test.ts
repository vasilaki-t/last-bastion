import {it,expect} from 'vitest';
import {HUNT_BOSS_IDS} from '@lb/content';
import {GAUNTLET_ORDER,GAUNTLET_FULL,GAUNTLET_HP_REST,GAUNTLET_MANA_REST,gauntletUnlocked,startGauntlet,advanceGauntlet,restGauntlet,nextGauntletBoss,readGauntlet,gauntletRecords,mergeGauntletRecords} from '../../debug-view/src/titanGauntlet';
import {titanTrialId} from '../../debug-view/src/titanAcademy';

it('unlocks after three distinct victories, preserves HP and mana, requires a single rest choice, and ends after five',()=>{
 const hero='warrior',wins=Object.fromEntries(HUNT_BOSS_IDS.slice(0,3).map(b=>[titanTrialId(hero,b),1000]));
 expect(gauntletUnlocked(hero,wins)).toBe(true);expect(startGauntlet(hero,{})).toBeNull();expect(startGauntlet('mage',wins)).toBeNull();expect(startGauntlet('mage',{},'warrior')).toBeNull();expect(startGauntlet('mage',{},'mage')).toEqual({hero:'mage',cleared:0,hp:10000,mana:10000,ms:0,phase:'ready'});
 let run=startGauntlet(hero,wins)!;expect(run.hp).toBe(GAUNTLET_FULL);expect(run.mana).toBe(GAUNTLET_FULL);
 const seen=[];for(let i=0;i<5;i++){
  const boss=nextGauntletBoss(run)!;seen.push(boss);
  expect(advanceGauntlet(run,GAUNTLET_ORDER[(i+1)%5],.5,.3,1000)).toBeNull();
  const r=advanceGauntlet(run,boss,.5,.3,1000)!;expect(r.score).toEqual({cleared:i+1,hp:5000,ms:(i+1)*1000});
  if(i===4){expect(r.next).toBeNull();break;}
  expect(advanceGauntlet(r.next!,nextGauntletBoss(r.next!)!,1,1,1000)).toBeNull();
  const hp=restGauntlet(r.next!,'heal')!,mp=restGauntlet(r.next!,'mana')!;expect(hp.hp).toBe(5000+GAUNTLET_HP_REST);expect(hp.mana).toBe(3000);expect(mp.hp).toBe(5000);expect(mp.mana).toBe(3000+GAUNTLET_MANA_REST);
  expect(restGauntlet(hp,'heal')).toBeNull();run=readGauntlet(JSON.stringify({version:1,...hp}))!;expect(run).toEqual(hp);
 }
 expect(new Set(seen)).toEqual(new Set(HUNT_BOSS_IDS));
});
it('validates checkpoint and ranking and never replaces farther or faster best with worse result',()=>{
 const a={warrior:{cleared:3,ms:15000,hp:5000}},b={warrior:{cleared:2,ms:1000,hp:9000},mage:{cleared:5,ms:35000,hp:4000}};
 expect(mergeGauntletRecords(a,b)).toEqual({...a,mage:b.mage});
 expect(mergeGauntletRecords(a,{warrior:{cleared:3,ms:14000,hp:100}})).toEqual({warrior:{cleared:3,ms:14000,hp:100}});
 expect(gauntletRecords(JSON.stringify({version:1,best:{...a,'invalid':b.mage,mage:{cleared:5,ms:900001,hp:5000}}}))).toEqual(a);
 expect(readGauntlet(JSON.stringify({version:1,hero:'warrior',cleared:0,hp:9000,mana:10000,ms:0,phase:'ready'}))).toBeNull();
});
it('best scores merge through portable profile but active run is never exported or overwritten',async()=>{
 const {TITAN_GAUNTLET_KEY,TITAN_GAUNTLET_ACTIVE_KEY}=await import('../../debug-view/src/titanGauntlet');
 const {exportBackup,readBackup,planBackup,applyBackup}=await import('../../debug-view/src/profileBackup');
 class Memory{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const a=new Memory(),b=new Memory(),best={warrior:{cleared:5,ms:30000,hp:1000},mage:{cleared:3,ms:20000,hp:5000}},local={warrior:{cleared:5,ms:25000,hp:500}},active={version:1,hero:'warrior',cleared:2,ms:12000,hp:5000,mana:3000,phase:'rest'};
 a.setItem(TITAN_GAUNTLET_KEY,JSON.stringify({version:1,best}));a.setItem(TITAN_GAUNTLET_ACTIVE_KEY,JSON.stringify({...active,hero:'mage'}));
 b.setItem(TITAN_GAUNTLET_KEY,JSON.stringify({version:1,best:local}));b.setItem(TITAN_GAUNTLET_ACTIVE_KEY,JSON.stringify(active));
 const ex=exportBackup(a,1).backup;expect(ex.sections).not.toHaveProperty(TITAN_GAUNTLET_ACTIVE_KEY);
 const backup=readBackup(JSON.stringify(ex))!;expect(applyBackup(b,planBackup(b,backup))).toBe('ok');
 expect(gauntletRecords(b.getItem(TITAN_GAUNTLET_KEY))).toEqual({...best,...local});expect(JSON.parse(b.getItem(TITAN_GAUNTLET_ACTIVE_KEY)!)).toEqual(active);expect(planBackup(b,backup).changes).toEqual([]);
});
it('five rest states can be applied to actual Academy battles without restoring unwanted resources',async()=>{
 const {FifthBattle}=await import('../../debug-view/src/fifthStrike'),{titanCheckpoint}=await import('../../debug-view/src/titanAcademy');
 const hero='mage',wins=Object.fromEntries(HUNT_BOSS_IDS.slice(0,3).map(b=>[titanTrialId(hero,b),2000]));
 let run=startGauntlet(hero,wins)!;
 for(const boss of GAUNTLET_ORDER){const battle=new FifthBattle(titanCheckpoint(hero,boss),true,true,boss),g=battle.g,w=g.w,h=g.heroId;
  w.hp[h]=w.maxHp[h]*run.hp/GAUNTLET_FULL;g.mana=g.maxMana()*run.mana/GAUNTLET_FULL;
  expect(w.hp[h]/w.maxHp[h]).toBeCloseTo(run.hp/GAUNTLET_FULL);expect(g.mana/g.maxMana()).toBeCloseTo(run.mana/GAUNTLET_FULL);
  w.hp[h]=w.maxHp[h]*.18;g.mana=g.maxMana()*.15;g.damage(battle.boss!.id,1e9,h);expect(battle.update()).toBe('won');expect(g.gold).toBe(0);
  const result=advanceGauntlet(run,boss,w.hp[h]/w.maxHp[h],g.mana/g.maxMana(),5000)!;
  if(!result.next){expect(result.score.cleared).toBe(5);expect(result.score.ms).toBe(25000);break;}
  run=restGauntlet(result.next,'heal')!;expect(run.hp).toBe(1800+GAUNTLET_HP_REST);expect(run.mana).toBe(1500);
 }
});
