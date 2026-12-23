import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {STAT_KEYS} from '../src';
import {emptyExpedition,heroBuild,changeStat,changeEquipmentStyle,saveHeroLoadout,applyHeroLoadout,parseExpedition,mergeExpedition,readHeroLoadouts,freePoints,LOADOUT_SLOTS,EXPEDITION_KEY,type ExpeditionProfile} from '../../debug-view/src/expeditionProfile';
import {exportBackup,readBackup,planBackup,applyBackup,type BackupStore} from '../../debug-view/src/profileBackup';
class Mem implements BackupStore{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
const personal=(id:string,xp=980):ExpeditionProfile=>({version:1,heroes:{[id]:{xp,bonus:{str:0,agi:0,int:0},claims:{sample123:7},medals:{warden:1}}}});
it('all 22 heroes can independently save and apply three builds without earning any XP or extra attributes',()=>{
 for(const id of Object.keys(content.heroes)){
  let p=personal(id);const original=heroBuild(p,id);
  for(const slot of LOADOUT_SLOTS){
   p=changeStat(p,id,null);for(let i=0;i<6;i++)p=changeStat(p,id,STAT_KEYS[slot]);
   p=changeEquipmentStyle(p,id,(['assault','guardian','balanced'] as const)[slot]);p=saveHeroLoadout(p,id,slot,slot+1);
  }
  for(const slot of LOADOUT_SLOTS){
   const h=heroBuild(applyHeroLoadout(p,id,slot),id);expect(h.bonus[STAT_KEYS[slot]]).toBe(6);expect(Object.values(h.bonus).reduce((a,b)=>a+b,0)).toBe(6);expect(freePoints(h)).toBe(6);expect(h.xp).toBe(original.xp);expect(h.claims).toEqual(original.claims);expect(h.medals).toEqual(original.medals);expect(h.loadouts).toEqual(heroBuild(p,id).loadouts);
  }
  expect(parseExpedition(JSON.stringify(p))?.heroes[id]?.loadouts).toEqual(heroBuild(p,id).loadouts);
 }
});
it('rejects unknown slots, negative or over-budget attributes and invalid styles without deleting valid profiles',()=>{
 const p=personal('mage',50),x={bonus:{str:1,agi:0,int:1},style:'guardian',at:1};
 expect(readHeroLoadouts({0:x,1:{...x,bonus:{str:3,agi:1,int:0}},2:{...x,style:'free'},3:x},2)).toEqual({0:x});
 expect(readHeroLoadouts({0:{...x,at:-1},1:{...x,bonus:{str:-1,agi:0,int:1}},2:{...x,bonus:{str:1,agi:0,int:1.5}}},2)).toEqual({});
 expect(applyHeroLoadout(p,'mage',0)).toBe(p);expect(saveHeroLoadout(p,'unknown',0,1)).toBe(p);
 const restored=parseExpedition(JSON.stringify({version:1,heroes:{mage:{...heroBuild(p,'mage'),loadouts:{0:{...x,bonus:{str:6,agi:6,int:6}}}}}}))!;
 expect(restored.heroes.mage?.xp).toBe(50);expect(restored.heroes.mage?.loadouts).toBeUndefined();
});
it('portable backup merges separate slots and latest intentional save without summing XP or changing local active style',()=>{
 let a=changeStat(personal('mage',140),'mage','int');a=saveHeroLoadout(a,'mage',0,1);a=changeEquipmentStyle(a,'mage','guardian');a=saveHeroLoadout(a,'mage',1,5);
 let b=changeStat(personal('mage',830),'mage','str');b=changeEquipmentStyle(b,'mage','assault');b=saveHeroLoadout(b,'mage',0,10);b=saveHeroLoadout(b,'mage',2,10);
 const combined=mergeExpedition(a,b),h=heroBuild(combined,'mage');
 expect(h.xp).toBe(830);expect(h.style).toBe('guardian');expect(h.loadouts?.[0]?.style).toBe('assault');expect(h.loadouts?.[1]?.style).toBe('guardian');expect(h.loadouts?.[2]?.bonus.str).toBe(1);
 const source=new Mem(),target=new Mem();source.setItem(EXPEDITION_KEY,JSON.stringify(b));target.setItem(EXPEDITION_KEY,JSON.stringify(a));
 const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;expect(applyBackup(target,planBackup(target,backup))).toBe('ok');expect(parseExpedition(target.getItem(EXPEDITION_KEY))?.heroes.mage?.loadouts).toEqual(h.loadouts);
});
