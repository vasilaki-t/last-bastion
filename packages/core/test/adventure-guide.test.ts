import {it,expect} from 'vitest';
import {HUNT_BOSS_IDS} from '@lb/content';
import {adventureGuide} from '../../debug-view/src/adventureGuide';
import {emptyExpedition} from '../../debug-view/src/expeditionProfile';
import {titanTrialId} from '../../debug-view/src/titanAcademy';
import {academyId} from '../../debug-view/src/academy';
const base=()=>({storyTotal:21,preferred:'mage',fresh:false,profile:emptyExpedition(),academy:{},titans:{},gauntletBest:{}});
it('preserves all active compatible independent modes, newest battle first, without offering a replacement checkpoint',()=>{
 const p=adventureGuide({...base(),defense:{hero:'warrior',wave:5,savedAt:10,compatible:true},expedition:{hero:'lera',wave:4,savedAt:20,compatible:true},chapter:{hero:'warrior',chapter:2},story:{hero:'mage',stage:7},gauntlet:{hero:'sokol',cleared:2,hp:5000,mana:5000,ms:30000,phase:'rest'},grand:{hero:'mage',trail:{tier:2,legs:[]}}});
 expect(p.active.map(x=>x.action)).toEqual(['resume-expedition','resume-defense','story','gauntlet']);expect(p.goal).toBeUndefined();
 const q=adventureGuide({...base(),defense:{hero:'bad',wave:4,compatible:true},expedition:{hero:'mage',wave:9,compatible:false},chapter:{hero:'warrior',chapter:2},story:{hero:'mage',stage:21}});
 expect(q.active).toEqual([{action:'chapter-checkpoint',hero:'warrior',progress:2}]);
});
it('fresh intro stays uncluttered and completed story suggests playable next modes from the current hero',()=>{
 expect(adventureGuide({...base(),fresh:true})).toEqual({active:[]});
 const i={...base(),story:{hero:'mage',stage:21}};expect(adventureGuide(i).goal).toEqual({action:'expedition',hero:'mage',route:'meadow'});
 i.profile.heroes.mage={xp:100,bonus:{str:0,agi:0,int:0},claims:{},routes:{meadow:1}};
 expect(adventureGuide(i).goal?.action).toBe('academy');
 const academy=Object.fromEntries([3,6,9].map(s=>[academyId('mage',s as 3|6|9),1000]));
 expect(adventureGuide({...i,academy}).goal?.action).toBe('titans');
 const titans=Object.fromEntries(HUNT_BOSS_IDS.slice(0,3).map(id=>[titanTrialId('mage',id),2000]));
 expect(adventureGuide({...i,academy,titans}).goal?.action).toBe('gauntlet');
 const full=Object.fromEntries(HUNT_BOSS_IDS.map(id=>[titanTrialId('mage',id),1000]));
 const result=adventureGuide({...i,academy,titans:full,gauntletBest:{mage:{cleared:5,ms:1000,hp:1000}}});
 expect(result.goal?.action).toBe('expedition');expect(result.goal?.route).not.toBe('sunken');
});
