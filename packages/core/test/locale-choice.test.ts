import {describe,expect,it} from 'vitest';
import {resolveLocale} from '../../debug-view/src/localeChoice';
describe('Bastion locale preference',()=>{
 it('uses the first supported device language and matches regional variants',()=>{
   expect(resolveLocale('auto',['ru-RU','en-US'])).toBe('ru');
   expect(resolveLocale('auto',['en-GB','ru-RU'])).toBe('en');
   expect(resolveLocale('auto',['de-DE','RU_ru'])).toBe('ru');
 });
 it('lets manual choice override the browser and has an English fallback',()=>{
   expect(resolveLocale('ru',['en-US'])).toBe('ru');
   expect(resolveLocale('en',['ru-RU'])).toBe('en');
   expect(resolveLocale('obsolete',['ja-JP'])).toBe('en');
   expect(resolveLocale(undefined,[])).toBe('en');
 });
});
