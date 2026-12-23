import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {gauntletShareCode,parseGauntletShare,parseGauntletShareInput,gauntletShareLink,compareGauntletShare} from '../../debug-view/src/titanGauntletShare';
it('shares bounded equal-hero results for all heroes without importing rank or progress',()=>{
 for(const h of Object.keys(content.heroes)){
  const score={cleared:5,ms:35000,hp:7000},code=gauntletShareCode(h,score),q=parseGauntletShare(code)!;expect(q).toEqual({version:1,hero:h,score});
  const url=gauntletShareLink('https://example.test/game/?release=abc#x',h,score);expect(new URL(url).searchParams.get('titan')).toBe(code);expect(new URL(url).hash).toBe('');expect(parseGauntletShareInput(url)).toEqual(q);expect(parseGauntletShareInput(code)).toEqual(q);
  expect(compareGauntletShare(undefined,q)).toBe('unplayed');expect(compareGauntletShare(score,q)).toBe('tied');
  expect(compareGauntletShare({...score,ms:34999},q)).toBe('ahead');expect(compareGauntletShare({...score,cleared:4,ms:1},q)).toBe('behind');
 }
 expect(parseGauntletShareInput('javascript:alert(1)')).toBeNull();expect(parseGauntletShareInput('https://example.test/path?titan=bad')).toBeNull();
 for(const code of ['tg1.__proto__.5.1.1','tg1.mage.5.900001.100','tg1.mage.0.1.1','tg1.mage.5.1000.10001','tg1.mage.5.1.10000','tg2.mage.5.1000.1','tg1.mage.5.abc.1'])expect(parseGauntletShare(code)).toBeNull();
});
