import {describe,it,expect} from 'vitest';
import {content} from '@lb/content';
import {realmRoster} from '../../debug-view/src/realmRoster';
import {emptyExpedition,awardExpedition,changeStat} from '../../debug-view/src/expeditionProfile';
describe('expedition hero gallery',()=>{
 it('shows every hero exactly once, divided by primary stat',()=>{
  const p=emptyExpedition(),rows=realmRoster(p);expect(rows.length).toBe(Object.keys(content.heroes).length);
  expect(new Set(rows.map(r=>r.id)).size).toBe(rows.length);
  expect(['str','agi','int'].flatMap(k=>realmRoster(p,k as 'str'|'agi'|'int')).map(x=>x.id).sort()).toEqual(rows.map(x=>x.id).sort());
  expect(realmRoster(p,'new').length).toBe(rows.length);expect(realmRoster(p,'experienced')).toEqual([]);
 });
 it('sorts actual rank and XP, reports free points without modifying profiles',()=>{
  let p=awardExpedition(emptyExpedition(),'alchemist','alchem0001',10,true).profile;
  p=changeStat(p,'alchemist','int');p=awardExpedition(p,'mage','mage000001',5,false).profile;
  const before=JSON.stringify(p),rows=realmRoster(p,'experienced','progress');
  expect(rows.map(r=>r.id)).toEqual(['alchemist','mage']);expect(rows[0]).toMatchObject({xp:100,rank:3,unspent:2,next:140,primary:'int'});
  expect(realmRoster(p,'new').some(r=>r.id==='alchemist')).toBe(false);expect(JSON.stringify(p)).toBe(before);
 });
});
