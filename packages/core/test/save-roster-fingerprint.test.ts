import {expect,it} from 'vitest';
import {content,expeditionHeroes} from '@lb/content';
import {saveFingerprint,ROSTER_22_IDS,CURRENT_BUILD,ROSTER_22_BUILD,isCurrentRosterBuild} from '../../debug-view/src/saveFingerprint';
it('retains exactly the previous fingerprint for unchanged old heroes when a new hero is appended',()=>{
 const original=saveFingerprint(content,expeditionHeroes,ROSTER_22_IDS),added={...content,heroes:{...content.heroes,newhero:structuredClone(content.heroes.mage)}},newExp={...expeditionHeroes,newhero:structuredClone(expeditionHeroes.mage)};
 expect(saveFingerprint(added,newExp)).not.toBe(original);
 expect(saveFingerprint(added,newExp,ROSTER_22_IDS)).toBe(original);
 for(const id of ROSTER_22_IDS)expect(isCurrentRosterBuild(ROSTER_22_BUILD,id)).toBe(true);
 expect(CURRENT_BUILD).toBe(saveFingerprint());
});
it('does not accept a changed established hero or altered map as a roster-only change',()=>{
 const altered={...content,heroes:{...content.heroes,warrior:{...content.heroes.warrior,baseHp:content.heroes.warrior.baseHp+1}}};
 expect(saveFingerprint(altered,expeditionHeroes,ROSTER_22_IDS)).not.toBe(ROSTER_22_BUILD);
 const map={...content,map:{...content.map,size:content.map.size+1}};
 expect(saveFingerprint(map,expeditionHeroes,ROSTER_22_IDS)).not.toBe(ROSTER_22_BUILD);
});

import fixture from './roster22-save-fixture.json';
import {resume,savedRun,store,clearSave} from '../../debug-view/src/save';
it('resumes actual pre-expansion campaign and expedition command logs exactly',async()=>{
 expect(ROSTER_22_BUILD).toBe(fixture.ROSTER_22_BUILD);
 expect(CURRENT_BUILD).not.toBe(fixture.CURRENT_BUILD);
 for(const f of fixture.fixtures){
  store().setItem(f.realm?'lb_expedition_run_v1':'lb_run_v1',f.raw);
  expect(savedRun(f.realm)?.compatible).toBe(true);expect(savedRun(f.realm)?.legacyBalance).toBe(false);
  const game=await resume(()=>{},f.realm);expect(game?.tick).toBe(f.tick);expect(game?.stateHash()).toBe(f.hash);clearSave(f.realm);
 }
});

import fixture23 from './roster23-save-fixture.json';
import {ROSTER_23_BUILD,ROSTER_23_IDS} from '../../debug-view/src/saveFingerprint';
it('resumes real 23-hero Alchemist v28 save without changing the original version',async()=>{
 expect(ROSTER_23_BUILD).toBe(fixture23.CURRENT_BUILD);
 expect(ROSTER_22_BUILD).toBe(fixture23.ROSTER_22_BUILD);
 for(const id of ROSTER_23_IDS)expect(isCurrentRosterBuild(ROSTER_23_BUILD,id)).toBe(true);
 expect(isCurrentRosterBuild(ROSTER_23_BUILD,'saira')).toBe(false);
 const f=fixture23.fixture;store().setItem('lb_expedition_run_v1',f.raw);
 expect(savedRun(true)?.compatible).toBe(true);expect(savedRun(true)?.legacyBalance).toBe(false);
 const game=await resume(()=>{},true);expect(game?.tick).toBe(f.tick);expect(game?.stateHash()).toBe(f.hash);expect(game?.expedition?.alchemistCurve).toBe(1);clearSave(true);
});
