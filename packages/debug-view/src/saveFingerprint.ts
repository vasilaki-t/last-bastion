import {content,farm,expeditionDifficulty,expeditionHeroes,type Content,type HeroDef} from '@lb/content';
/** Preserve the existing roster order and all unrelated gameplay data in the compatibility fingerprint.
 * An added hero alone may not invalidate an in-flight fight with one of these heroes.
 * Any other content change still needs an explicit replay migration. */
export const ROSTER_22_IDS=['warrior','archer','mage','assassin','paladin','necromancer','berserk','shaman','engineer','druid','huntress','chronist','lancer','frostwitch','stoneguard','roma','lera','ravna','mirra','vera','sokol','niva'] as const;
export const ROSTER_23_IDS=[...ROSTER_22_IDS,'alchemist'] as const;
export function saveFingerprint(c:Content=content,exp:Record<string,HeroDef>=expeditionHeroes,roster?:readonly string[]):number{
 const filter=(heroes:Record<string,HeroDef>)=>roster?Object.fromEntries(Object.entries(heroes).filter(([id])=>roster.includes(id))):heroes;
 const value=roster?{...c,heroes:filter(c.heroes)}:c;
 const s='chapters-10'+JSON.stringify(value)+JSON.stringify(farm)+JSON.stringify(expeditionDifficulty)+JSON.stringify(filter(exp));
 let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;
}
export const CURRENT_BUILD=saveFingerprint(),ROSTER_22_BUILD=saveFingerprint(content,expeditionHeroes,ROSTER_22_IDS),ROSTER_23_BUILD=saveFingerprint(content,expeditionHeroes,ROSTER_23_IDS);
export const isCurrentRosterBuild=(build:number,hero:string)=>build===CURRENT_BUILD||build===ROSTER_22_BUILD&&ROSTER_22_IDS.some(id=>id===hero)||build===ROSTER_23_BUILD&&ROSTER_23_IDS.some(id=>id===hero);
