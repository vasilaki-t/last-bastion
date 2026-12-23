import {expect,it} from 'vitest';
import {content,HUNT_BOSS_IDS,CRYSTAL_WARDEN_IDS} from '@lb/content';
import {codexEntries,codexAdvice,codexRole} from '../../debug-view/src/enemyCodex';
import {emptyExpedition,awardCodex,parseExpedition,mergeExpedition,changeEquipmentStyle,heroBuild} from '../../debug-view/src/expeditionProfile';
it('all actual content enemies are covered with bilingual data-derived advice',()=>{
 const rows=codexEntries();expect(rows.length).toBe(Object.keys(content.enemies).length+HUNT_BOSS_IDS.length+CRYSTAL_WARDEN_IDS.length);expect(new Set(rows.map(([id])=>id)).size).toBe(rows.length);
 for(const [id,d] of rows){if(content.enemies[id])expect(content.enemies[id]).toBe(d);else expect([...HUNT_BOSS_IDS,...CRYSTAL_WARDEN_IDS]).toContain(id);expect(codexRole(d).ru).toBeTruthy();expect(codexAdvice(d).length).toBeGreaterThan(0);for(const a of codexAdvice(d)){expect(a.ru).toBeTruthy();expect(a.en).toBeTruthy();}}
 expect(codexAdvice(content.enemies.healer).some(x=>x.en.includes('Eliminate the healer first'))).toBe(true);
});
it('discoveries are global, idempotent, bounded by actual enemies, and preserve stats and backup merges',()=>{
 let p=emptyExpedition();p=awardCodex(p,['healer','healer','__proto__','unknown','guardian']);
 expect(p.codex).toEqual(['healer','guardian']);expect(awardCodex(p,['guardian'])).toBe(p);
 expect(heroBuild(p,'warrior').xp).toBe(0);p=changeEquipmentStyle(p,'warrior','guardian');expect(p.codex).toEqual(['healer','guardian']);
 const imported=awardCodex(emptyExpedition(),['plate']);const m=mergeExpedition(p,imported);expect(m.codex).toEqual(['plate','healer','guardian']);
 expect(parseExpedition(JSON.stringify(m))).toEqual(m);
 expect(parseExpedition(JSON.stringify({...m,codex:['constructor',{},'healer','healer']}))?.codex).toEqual(['healer']);
});
it('portable backup restores only union of legitimate discoveries without changing hero progression',async()=>{
 const {exportBackup,readBackup,applyBackup,planBackup}=await import('../../debug-view/src/profileBackup');
 const {EXPEDITION_KEY}=await import('../../debug-view/src/expeditionProfile');
 class Mem{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const a=awardCodex(emptyExpedition(),['guardian']),b=awardCodex(emptyExpedition(),['healer']);
 const source=new Mem(),target=new Mem();source.setItem(EXPEDITION_KEY,JSON.stringify(a));target.setItem(EXPEDITION_KEY,JSON.stringify(b));
 const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;expect(applyBackup(target,planBackup(target,backup))).toBe('ok');
 expect(parseExpedition(target.getItem(EXPEDITION_KEY))?.codex).toEqual(['healer','guardian']);
 expect(planBackup(target,backup).changes).toEqual([]);
});
