import {expect,it} from 'vitest';
import {emptyGuildPatrol,startGuildPatrol,bindGuildPatrol,advanceGuildPatrol,guildPatrolLeg,readGuildPatrol,portableGuildPatrol,mergeGuildPatrol,guildPatrolAvailable,resetGuildPatrol} from '../../debug-view/src/guildPatrol';
const team=['warrior','archer','mage'],base=emptyGuildPatrol();
it('requires distinct schools, grants only matched real solo victories, retries and persists three legs',()=>{
 expect(startGuildPatrol(base,['warrior','paladin','mage'],2)).toBe(base);
 expect(guildPatrolAvailable({seals:0,xp:89})).toBe(false);expect(guildPatrolAvailable({seals:0,xp:90})).toBe(true);
 let p=startGuildPatrol(base,team,2);
 for(let i=0;i<3;i++){const l=guildPatrolLeg(p)!;expect(l.hero).toBe(team[i]);const id='guildrun0'+i;p=bindGuildPatrol(p,id);const r={id,hero:l.hero,difficulty:'normal',route:l.route,contract:l.contract,won:true,cleared:10,medal:i!==1,solo:true};
  expect(advanceGuildPatrol(p,{...r,hero:'necro'}).matched).toBe(false);expect(advanceGuildPatrol(p,{...r,solo:false}).matched).toBe(false);expect(advanceGuildPatrol(p,{...r,difficulty:'hard'}).matched).toBe(false);expect(advanceGuildPatrol(p,{...r,id:'wrongid000'}).matched).toBe(false);
  const lost=advanceGuildPatrol(p,{...r,won:false});expect(lost.matched).toBe(true);expect(lost.profile.trail?.stars.length).toBe(i);expect(lost.profile.trail?.pending).toBeUndefined();
  p=bindGuildPatrol(lost.profile,id);const win=advanceGuildPatrol(p,r);expect(win.advanced).toBe(true);p=win.profile;expect(advanceGuildPatrol(p,r).matched).toBe(false);expect(readGuildPatrol(JSON.stringify(p))).toEqual(p);
 }
 expect(p.records[2]).toBe(2);expect(guildPatrolLeg(p)).toBeUndefined();
 expect(mergeGuildPatrol(base,p)).toEqual(p);
 const active=bindGuildPatrol(startGuildPatrol(base,team,1),'guildactive1');
 expect(portableGuildPatrol(active).trail?.pending).toBeUndefined();const merged=mergeGuildPatrol(active,p);expect(merged.trail).toEqual(active.trail);expect(merged.records[2]).toBe(2);
 expect(readGuildPatrol(JSON.stringify({...p,trail:{...p.trail,pending:'guildactive'}}))).toBeNull();
});

import {exportBackup,readBackup,planBackup,applyBackup} from '../../debug-view/src/profileBackup';
it('transfers guild record and cleared stages without overwriting a bound local attempt',()=>{
 let p=startGuildPatrol(base,team,2);p=bindGuildPatrol(p,'guildrun01');const l=guildPatrolLeg(p)!;
 p=advanceGuildPatrol(p,{id:'guildrun01',hero:l.hero,route:l.route,contract:l.contract,difficulty:'normal',won:true,cleared:10,medal:true,solo:true}).profile;
 p=bindGuildPatrol(p,'guildrun02');
 const store=(data:Record<string,string>)=>({getItem:(k:string)=>data[k]??null,setItem:(k:string,v:string)=>{data[k]=v;},removeItem:(k:string)=>{delete data[k];}});
 const src=store({lb_guild_patrol_v1:JSON.stringify(p)});const bk=readBackup(JSON.stringify(exportBackup(src).backup))!;
 const dest=store({});expect(applyBackup(dest,planBackup(dest,bk))).toBe('ok');
 const restored=readGuildPatrol(dest.getItem('lb_guild_patrol_v1'))!;expect(restored.trail?.stars).toEqual([true]);expect(restored.trail?.pending).toBeUndefined();
 const active=bindGuildPatrol(startGuildPatrol(base,team,1),'activegift1'),local=store({lb_guild_patrol_v1:JSON.stringify(active)});expect(planBackup(local,bk).changes).toEqual([]);
 expect(resetGuildPatrol({...p,records:{2:3}})).toEqual({version:1,records:{2:3}});
});

import {replaceGuildPatrolHero} from '../../debug-view/src/guildPatrol';
import {recommendGuildTeam,guildHeroReadiness} from '../../debug-view/src/guildPatrolPlan';
import {emptyExpedition,heroBuild} from '../../debug-view/src/expeditionProfile';
import {content} from '@lb/content';
it('plans by real allocations and records, allows reordering schools and replacing only the next unbound hero',()=>{
 const p=emptyExpedition();
 for(const id of team)p.heroes[id]={...heroBuild(p,id),xp:100};
 p.heroes.mage={...heroBuild(p,"mage"),xp:400,bonus:{str:0,agi:0,int:5},routes:{ash:2}};
 const suggested=recommendGuildTeam(p);expect(suggested[2]).toBe('mage');expect(new Set(suggested.map(id=>content.heroes[id].primary)).size).toBe(3);
 expect(guildHeroReadiness(p,'mage','ash').routeTier).toBe(2);
 const reordered=startGuildPatrol(base,['mage','warrior','archer'],2);expect(guildPatrolLeg(reordered)?.hero).toBe('mage');
 expect(replaceGuildPatrolHero(reordered,'warrior')).toBe(reordered);
 const alternate=Object.keys(content.heroes).find(id=>id!=='mage'&&content.heroes[id].primary===content.heroes.mage.primary)!;
 const changed=replaceGuildPatrolHero(reordered,alternate);expect(guildPatrolLeg(changed)?.hero).toBe(alternate);
 const bound=bindGuildPatrol(changed,'guildrun99');expect(replaceGuildPatrolHero(bound,'mage')).toBe(bound);
 const l=guildPatrolLeg(bound)!;const next=advanceGuildPatrol(bound,{id:'guildrun99',hero:l.hero,route:l.route,contract:l.contract,difficulty:'normal',won:true,cleared:10,medal:true,solo:true}).profile;
 expect(replaceGuildPatrolHero(next,'mage')).toBe(next);expect(next.trail?.heroes[0]).toBe(alternate);
});

import {mergeGuildHistory,GUILD_HISTORY_LIMIT} from '../../debug-view/src/guildPatrol';
it('records only completed three-leg teams with exact stars, deduplicates portable history and bounds retention',()=>{
 let p=startGuildPatrol(base,team,2);
 for(let i=0;i<3;i++){const l=guildPatrolLeg(p)!,id='historyrun'+i;p=bindGuildPatrol(p,id);const r={id,hero:l.hero,route:l.route,contract:l.contract,difficulty:'normal',solo:true,won:true,cleared:10,medal:i!==1};p=advanceGuildPatrol(p,r,1000+i).profile;expect(p.history?.length??0).toBe(i===2?1:0);}
 expect(p.history?.[0]).toEqual({id:'historyrun2',tier:2,heroes:team,stars:[true,false,true],at:1002});
 expect(mergeGuildPatrol(p,p).history).toEqual(p.history);
 expect(resetGuildPatrol(p).history).toEqual(p.history);
 expect(readGuildPatrol(JSON.stringify(p))).toEqual(p);
 expect(readGuildPatrol(JSON.stringify({...p,history:[{...p.history![0],stars:[true]}]}))).toBeNull();
 const rows=Array.from({length:30},(_,i)=>({...p.history![0],id:'historyid'+i,at:i}));
 const bounded=mergeGuildHistory(rows,rows);expect(bounded.length).toBe(GUILD_HISTORY_LIMIT);expect(bounded[0].at).toBe(29);
 const store=(data:Record<string,string>)=>({getItem:(k:string)=>data[k]??null,setItem:(k:string,v:string)=>{data[k]=v;},removeItem:(k:string)=>{delete data[k];}});
 const src=store({lb_guild_patrol_v1:JSON.stringify(p)}),dst=store({});const bk=readBackup(JSON.stringify(exportBackup(src).backup))!;
 expect(applyBackup(dst,planBackup(dst,bk))).toBe('ok');expect(planBackup(dst,bk).changes).toEqual([]);
 expect(readGuildPatrol(dst.getItem('lb_guild_patrol_v1'))?.history).toEqual(p.history);
});

import {GUILD_FRONTIER_LEGS,guildPatrolLegs} from '../../debug-view/src/guildPatrol';
it('Far Frontiers uses three new maps and keeps original patrol records and portable progress separate',()=>{
 const old={...base,records:{2:3}};
 expect(guildPatrolAvailable({xp:980,seals:32,frontier:false},'frontier')).toBe(false);
 expect(guildPatrolAvailable({xp:980,seals:32,frontier:true},'frontier')).toBe(true);
 let p=startGuildPatrol(old,team,2,'frontier');
 expect(guildPatrolLegs('frontier')).toEqual(GUILD_FRONTIER_LEGS);
 for(const [i,step] of GUILD_FRONTIER_LEGS.entries()){
  const l=guildPatrolLeg(p)!,id='farfrontier'+i;expect(l.route).toBe(step.route);expect(l.contract).toBe(step.contract);p=bindGuildPatrol(p,id);
  const r={id,hero:l.hero,route:l.route,contract:l.contract,difficulty:'normal',solo:true,won:true,cleared:10,medal:i!==1};
  expect(advanceGuildPatrol(p,{...r,route:'meadow'}).matched).toBe(false);
  if(i===1){p=advanceGuildPatrol(p,{...r,won:false,cleared:7}).profile;expect(p.trail?.stars).toEqual([true]);expect(p.trail?.series).toBe('frontier');p=bindGuildPatrol(p,id);}
  p=advanceGuildPatrol(p,r,100+i).profile;
  expect(readGuildPatrol(JSON.stringify(p))).toEqual(p);
 }
 expect(p.records).toEqual({2:3});expect(p.frontierRecords).toEqual({2:2});expect(p.history?.[0].series).toBe('frontier');
 expect(portableGuildPatrol(p).trail?.series).toBe('frontier');expect(mergeGuildPatrol(old,p).frontierRecords).toEqual({2:2});
 expect(resetGuildPatrol(p).frontierRecords).toEqual({2:2});
 const store=(data:Record<string,string>)=>({getItem:(k:string)=>data[k]??null,setItem:(k:string,v:string)=>{data[k]=v;},removeItem:(k:string)=>{delete data[k];}});
 const src=store({lb_guild_patrol_v1:JSON.stringify(p)}),dst=store({});const bk=readBackup(JSON.stringify(exportBackup(src).backup))!;
 expect(applyBackup(dst,planBackup(dst,bk))).toBe('ok');expect(readGuildPatrol(dst.getItem('lb_guild_patrol_v1'))?.frontierRecords).toEqual({2:2});
 expect(readGuildPatrol(dst.getItem('lb_guild_patrol_v1'))?.history?.[0].series).toBe('frontier');
});
