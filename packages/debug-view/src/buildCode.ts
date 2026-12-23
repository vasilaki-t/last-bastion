import {content} from '@lb/content';
import {EXPEDITION_CAP,EXPEDITION_STAT_CAP,STAT_KEYS,readEquipmentStyle,type EquipmentStyle,type ExpeditionBonus} from '@lb/core';
import {heroBuild,points,type ExpeditionProfile} from './expeditionProfile';
export type BuildCode={hero:string;style:EquipmentStyle;bonus:ExpeditionBonus};
/** A build code carries only a hero, purchase style and desired stat allocation.
 * It never exports or grants items, XP, gold, medals, history or credentials. */
export function parseBuildCode(raw:unknown):BuildCode|undefined{
 if(typeof raw!=='string'||raw.length>80)return;
 const m=/^b1\.([a-z]+)\.(balanced|assault|guardian)\.([0-6])\.([0-6])\.([0-6])$/.exec(raw.trim());
 if(!m||!Object.hasOwn(content.heroes,m[1]))return;
 const style=readEquipmentStyle(m[2]);if(!style)return;
 const bonus={str:Number(m[3]),agi:Number(m[4]),int:Number(m[5])};
 if(STAT_KEYS.some(k=>bonus[k]>EXPEDITION_STAT_CAP)||STAT_KEYS.reduce((n,k)=>n+bonus[k],0)>EXPEDITION_CAP)return;
 return {hero:m[1],style,bonus};
}
export function encodeBuildCode(build:BuildCode):string{
 const code='b1.'+build.hero+'.'+build.style+'.'+STAT_KEYS.map(k=>build.bonus[k]).join('.');
 return parseBuildCode(code)?code:'';
}
export function buildCodeBudget(p:ExpeditionProfile,code:BuildCode){
 const required=STAT_KEYS.reduce((n,k)=>n+code.bonus[k],0),available=points(heroBuild(p,code.hero).xp);
 return {required,available,missing:Math.max(0,required-available)};
}
export function applyBuildCode(p:ExpeditionProfile,code:BuildCode):ExpeditionProfile{
 const spec=parseBuildCode(encodeBuildCode(code));if(!spec||buildCodeBudget(p,spec).missing)return p;
 const h=heroBuild(p,spec.hero);return {...p,heroes:{...p.heroes,[spec.hero]:{...h,bonus:{...spec.bonus},style:spec.style}}};
}
