import {HUNT_BOSS_NAMES,CRYSTAL_WARDEN_NAMES} from '@lb/content';
import { EN_CONTENT } from './enContent';
import { enStatic } from './enStatic';
import { enUi, enFragments, uiPatterns } from './enUi';
import { LOCALE_KEY, resolveLocale, type Locale, type LocaleChoice } from './localeChoice';

const russian=/[А-Яа-яЁё]/;
const clean=(s:string)=>s.replace(/\s+/gu,' ').trim();
const exact=new Map<string,string>([...[...Object.values(HUNT_BOSS_NAMES),...Object.values(CRYSTAL_WARDEN_NAMES)].map(n=>[n.ru,n.en] as [string,string]),...Object.entries(EN_CONTENT),...Object.entries(enStatic),...Object.entries(enUi)].map(([ru,en])=>[clean(ru),en]));
// Content labels are safe inside headlines/tooltips too. Longer phrases take precedence.
const fragments=new Map<string,string>([...[...Object.values(HUNT_BOSS_NAMES),...Object.values(CRYSTAL_WARDEN_NAMES)].map(n=>[n.ru,n.en] as [string,string]),...Object.entries(EN_CONTENT),...Object.entries(enFragments)].map(([ru,en])=>[clean(ru),en]));
fragments.delete('');
const literal=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const fragmentsRe=new RegExp('(?<![\\p{L}])(?:'+[...fragments.keys()].sort((a,b)=>b.length-a.length).map(literal).join('|')+')(?![\\p{L}])','gu');
let choice:LocaleChoice='auto', active:Locale='en';
try { const saved=localStorage.getItem(LOCALE_KEY);if(saved==='ru'||saved==='en')choice=saved; } catch { /* private storage may be unavailable */ }
const deviceLanguages=()=>typeof navigator==='undefined'?[]:(navigator.languages?.length?navigator.languages:[navigator.language].filter(Boolean));
active=resolveLocale(choice,deviceLanguages());
export const getLocale=()=>active;
export const displayLocale=()=>active==='ru'?'ru-RU':'en-US';
export function t(raw:string):string {
  if(active==='ru' || !russian.test(raw))return raw;
  const core=clean(raw);
  const hit=exact.get(core);
  if(hit!==undefined)return raw.match(/^\s*/u)![0]+hit+raw.match(/\s*$/u)![0];
  for(const [pattern,replacement] of uiPatterns) if(pattern.test(core)) {
    const rendered=core.replace(pattern,replacement).replace(fragmentsRe,x=>fragments.get(x)??x);
    return (raw.match(/^\s*/u)?.[0]??'')+rendered+(raw.match(/\s*$/u)?.[0]??'');
  }
  return raw.replace(fragmentsRe,x=>fragments.get(x)??x);
}

type Seen={source:string,last:string};
const originals=new WeakMap<Text,Seen>(),attrs=new WeakMap<Element,Map<string,Seen>>();
const attrNames=['title','aria-label','alt','placeholder'] as const;
const excluded='script,style,noscript,[data-no-translate],textarea,[contenteditable]';
function localized(source:Seen|undefined,value:string):Seen {
  const raw=source?.last===value?source.source:value;
  return {source:raw,last:t(raw)};
}
function visitText(n:Text, skipParent=false) {
  if ((!russian.test(n.data)&&!originals.has(n)) || (!skipParent && n.parentElement?.closest(excluded))) return;
  const next=localized(originals.get(n),n.data);
  originals.set(n,next);if(next.last!==n.data)n.data=next.last;
}
function visitAttributes(e:Element) {
  for(const name of attrNames){
    const old=e.getAttribute(name),seen=attrs.get(e);
    if(old===null){seen?.delete(name);continue;}
    if(!russian.test(old)&&!seen?.has(name))continue;
    const next=localized(seen?.get(name),old);
    const saved=seen??new Map<string,Seen>();attrs.set(e,saved);saved.set(name,next);
    if(old!==next.last)e.setAttribute(name,next.last);
  }
}
function visit(node:Node) {
  if(node.nodeType===Node.TEXT_NODE){visitText(node as Text);return;}
  if(node.nodeType!==Node.ELEMENT_NODE || (node as Element).closest(excluded))return;
  visitAttributes(node as Element);
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeType===Node.ELEMENT_NODE&&(n as Element).matches(excluded)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  let n:Node|null;
  while((n=walker.nextNode()))if(n.nodeType===Node.TEXT_NODE)visitText(n as Text,true);else visitAttributes(n as Element);
}
export function installLocalization() {
  const controls=Array.from(document.querySelectorAll<HTMLSelectElement>('[data-locale]'));
  const sync=()=>{
    active=resolveLocale(choice,deviceLanguages());
    document.documentElement.lang=active;
    const manifest=document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const target=active==='en'?'./manifest.en.webmanifest':'./manifest.webmanifest';
    if(manifest?.getAttribute('href')!==target)manifest?.setAttribute('href',target);
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content',active==='en'?'Bastion':'Бастион');
    for(const c of controls)c.value=choice;
    visit(document.head.querySelector('title')??document.head);visit(document.body);
    dispatchEvent(new Event('lb-language-change'));
  };
  sync();
  for(const c of controls)c.addEventListener('change',()=>{
    choice=c.value==='ru'||c.value==='en'?c.value:'auto';
    try {localStorage.setItem(LOCALE_KEY,choice);}catch{/* change still applies for this page */}
    sync();
  });
  addEventListener('languagechange',()=>{if(choice==='auto')sync();});
  const observer=new MutationObserver(records=>{
    for(const r of records){
      if(r.type==='characterData')visitText(r.target as Text);
      else if(r.type==='attributes'){const e=r.target as Element;if(!e.closest(excluded))visitAttributes(e);}
      else for(const n of Array.from(r.addedNodes))if(n.isConnected)visit(n);
    }
  });
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...attrNames]});
}
