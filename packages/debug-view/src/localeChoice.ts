export type Locale = 'ru'|'en';
export type LocaleChoice = Locale|'auto';
export const LOCALE_KEY = 'lb_language_v1';
export function resolveLocale(choice:unknown, device:readonly string[]):Locale {
  if(choice==='ru'||choice==='en')return choice;
  for(const entry of device) {
    const lang=entry.toLowerCase().split(/[-_]/,1)[0];
    if(lang==='ru'||lang==='en')return lang;
  }
  return 'en';
}
