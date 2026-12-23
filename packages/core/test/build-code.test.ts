import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {emptyExpedition,heroBuild,saveHeroLoadout,type ExpeditionProfile} from '../../debug-view/src/expeditionProfile';
import {parseBuildCode,encodeBuildCode,buildCodeBudget,applyBuildCode} from '../../debug-view/src/buildCode';
it('roundtrips all heroes and three equipment styles; shares only allocations',()=>{
 for(const hero of Object.keys(content.heroes))for(const style of ['balanced','assault','guardian'] as const){
  const spec={hero,style,bonus:{str:4,agi:4,int:4}};
  expect(parseBuildCode(encodeBuildCode(spec))).toEqual(spec);
 }
 for(const raw of ['b2.mage.guardian.1.1.1','b1.unknown.assault.1.1.1','b1.mage.gold.1.1.1','b1.mage.assault.7.0.0','b1.mage.assault.6.6.1','b1.mage.assault.01.0.0','<script>','b1.mage.assault.1.1.1.extra'])expect(parseBuildCode(raw)).toBeUndefined();
});
it('cannot grant unearned attributes, XP, marks, items or overwrite the source presets',()=>{
 const code=parseBuildCode('b1.mage.guardian.1.0.2')!,empty=emptyExpedition();expect(buildCodeBudget(empty,code)).toEqual({required:3,available:0,missing:3});expect(applyBuildCode(empty,code)).toBe(empty);
 let p:ExpeditionProfile={version:1,heroes:{mage:{xp:90,bonus:{str:0,agi:0,int:3},claims:{sample123:7},medals:{warden:1},style:'assault'},vera:{xp:0,bonus:{str:0,agi:0,int:0},claims:{}}}};
 p=saveHeroLoadout(p,'mage',0,1);const next=applyBuildCode(p,code);expect(heroBuild(next,'mage')).toEqual({...heroBuild(p,'mage'),style:'guardian',bonus:{str:1,agi:0,int:2}});expect(next.heroes.vera).toEqual(p.heroes.vera);
 expect(buildCodeBudget(next,code)).toEqual({required:3,available:3,missing:0});
});
