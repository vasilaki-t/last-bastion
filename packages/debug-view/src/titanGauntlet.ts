import {HUNT_BOSS_IDS,content,type HuntBossId} from '@lb/content';
import {ACADEMY_LIMIT} from './academy';
import {titanTrialId,type TitanRecords} from './titanAcademy';

export const TITAN_GAUNTLET_KEY='lb_titan_gauntlet_v1';
export const TITAN_GAUNTLET_ACTIVE_KEY='lb_titan_gauntlet_active_v1';
export const GAUNTLET_ORDER:readonly HuntBossId[]=['rime_hunter','iron_colossus','venom_broodmother','ember_judge','void_oracle'];
export const GAUNTLET_HP_REST=4000,GAUNTLET_MANA_REST=5500,GAUNTLET_FULL=10000;
export type GauntletRest='heal'|'mana';
export type GauntletRun={hero:string;cleared:number;hp:number;mana:number;ms:number;phase:'ready'|'rest'};
export type GauntletScore={cleared:number;hp:number;ms:number};
export type GauntletRecords=Record<string,GauntletScore>;
const validHero=(h:unknown):h is string=>typeof h==='string'&&Object.hasOwn(content.heroes,h);
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const fraction=(n:number,min=0)=>Math.max(min,Math.min(GAUNTLET_FULL,Math.round(n*GAUNTLET_FULL)));
const validScore=(r:unknown):r is GauntletScore=>{
 if(!r||typeof r!=='object')return false;
 const s=r as Partial<GauntletScore>;
 return integer(s.cleared,1,GAUNTLET_ORDER.length)&&integer(s.hp,1,GAUNTLET_FULL)&&integer(s.ms,s.cleared,ACADEMY_LIMIT*1000*s.cleared);
};
export function gauntletRecords(raw:string|null):GauntletRecords{
 try{const p=JSON.parse(raw??'null');if(p?.version!==1||!p.best||typeof p.best!=='object')return {};const out:GauntletRecords={};for(const h of Object.keys(content.heroes)){const r=p.best[h];if(validScore(r))out[h]={cleared:r.cleared,hp:r.hp,ms:r.ms};}return out;}catch{return {};}
}
export const betterGauntlet=(a:GauntletScore,b?:GauntletScore)=>!b||a.cleared>b.cleared||a.cleared===b.cleared&&(a.ms<b.ms||a.ms===b.ms&&a.hp>b.hp);
export function mergeGauntletRecords(a:GauntletRecords,b:GauntletRecords):GauntletRecords{
 const out={...a};for(const [h,r] of Object.entries(b))if(validHero(h)&&validScore(r)&&betterGauntlet(r,out[h]))out[h]={...r};return out;
}
export function readGauntlet(raw:string|null):GauntletRun|null {
 try{const p=JSON.parse(raw??'null');if(p?.version!==1||!validHero(p.hero)||!integer(p.cleared,0,GAUNTLET_ORDER.length-1)||!integer(p.hp,1,GAUNTLET_FULL)||!integer(p.mana,0,GAUNTLET_FULL)||!integer(p.ms,p.cleared,ACADEMY_LIMIT*1000*p.cleared)||(p.phase!=='ready'&&p.phase!=='rest')||p.cleared===0&&(p.phase!=='ready'||p.hp!==GAUNTLET_FULL||p.mana!==GAUNTLET_FULL))return null;return {hero:p.hero,cleared:p.cleared,hp:p.hp,mana:p.mana,ms:p.ms,phase:p.phase};}catch{return null;}
}
export function gauntletUnlocked(hero:string,records:TitanRecords):boolean{
 return validHero(hero)&&HUNT_BOSS_IDS.filter(b=>integer(records[titanTrialId(hero,b)],1,ACADEMY_LIMIT*1000)).length>=3;
}
/** An explicit shared result permits the matching hero to try the same fixed challenge
 * immediately. It creates no training victories or permanent combat bonus. */
export function startGauntlet(hero:string,records:TitanRecords,invitedHero?:string):GauntletRun|null{
 return (gauntletUnlocked(hero,records)||validHero(hero)&&invitedHero===hero)?{hero,cleared:0,hp:GAUNTLET_FULL,mana:GAUNTLET_FULL,ms:0,phase:'ready'}:null;
}
export function nextGauntletBoss(run:GauntletRun):HuntBossId|undefined{return GAUNTLET_ORDER[run.cleared];}
export function restGauntlet(run:GauntletRun,choice:GauntletRest):GauntletRun|null{
 if(run.phase!=='rest'||(choice!=='heal'&&choice!=='mana'))return null;
 return {...run,phase:'ready',hp:Math.min(GAUNTLET_FULL,run.hp+(choice==='heal'?GAUNTLET_HP_REST:0)),mana:Math.min(GAUNTLET_FULL,run.mana+(choice==='mana'?GAUNTLET_MANA_REST:0))};
}
/** Advance only from a completed, real fight; the caller provides the matching hero/stage. */
export function advanceGauntlet(run:GauntletRun,boss:HuntBossId,hpRatio:number,manaRatio:number,ms:number):{next:GauntletRun|null;score:GauntletScore}|null{
 if(run.phase!=='ready'||boss!==nextGauntletBoss(run)||!Number.isFinite(hpRatio)||hpRatio<=0||hpRatio>1||!Number.isFinite(manaRatio)||manaRatio<0||manaRatio>1||!integer(ms,1,ACADEMY_LIMIT*1000))return null;
 const cleared=run.cleared+1,hp=fraction(hpRatio,1),score={cleared,hp,ms:run.ms+ms};
 return {score,next:cleared===GAUNTLET_ORDER.length?null:{...run,...score,mana:fraction(manaRatio),phase:'rest'}};
}
