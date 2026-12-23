import type {ArenaTurn} from './arena';
export const ARENA_BADGES=['guard','evade','finisher','reserve'] as const;
export type ArenaBadge=typeof ARENA_BADGES[number];
export type ArenaBadgeTier=1|2|3;
export type ArenaBadges=Partial<Record<ArenaBadge,ArenaBadgeTier>>;
export const ARENA_BADGE_INFO:Record<ArenaBadge,{ru:string;en:string;hintRu:string;hintEn:string;icon:string}>={
 guard:{ru:'Стойкость',en:'Steadfast',hintRu:'Победи после стойки против тяжёлого удара с потерей ОЗ.',hintEn:'Win after guarding a heavy hit that dealt damage.',icon:'🛡'},
 evade:{ru:'Ловкий шаг',en:'Light Step',hintRu:'Победи после отступления от тяжёлого удара без потери ОЗ.',hintEn:'Win after retreating from a heavy attack without losing HP.',icon:'✦'},
 finisher:{ru:'Последний удар',en:'Finisher',hintRu:'Заверши победу ходом с применением способности.',hintEn:'Finish a victory on a skill turn.',icon:'⚔'},
 reserve:{ru:'Холодный расчёт',en:'Composure',hintRu:'Победи с 60% ОЗ и минимум 4 выносливости.',hintEn:'Win with 60% HP and at least 4 stamina.',icon:'◆'},
};
export function readArenaBadges(raw:unknown,wins:number):ArenaBadges{
 const out:ArenaBadges={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 const max=Math.min(3,Math.ceil(wins/4));
 for(const k of ARENA_BADGES){const n=(raw as Record<string,unknown>)[k];if((n===1||n===2||n===3)&&n<=max)out[k]=n;}
 return out;
}
export function mergeArenaBadges(a:ArenaBadges|undefined,b:ArenaBadges|undefined,wins:number):ArenaBadges{
 const out:ArenaBadges={};for(const k of ARENA_BADGES){const value=Math.max(a?.[k]??0,b?.[k]??0);if(value)out[k]=value as ArenaBadgeTier;}return readArenaBadges(out,wins);
}
/** Only a won regular ladder/practice duel qualifies; no free currency/rewards.
 * Use retained observed turns, never infer an unrecorded action. */
export function earnedArenaBadges(turns:readonly ArenaTurn[],opponent:number,hp:number,maxHp:number,stamina:number):ArenaBadges{
 if(!turns.length||opponent<0||opponent>11||hp<=0||maxHp<=0||turns.at(-1)?.after.enemyHp!==0)return {};
 const tier=(Math.floor(opponent/4)+1) as ArenaBadgeTier,out:ArenaBadges={};
 if(turns.some(t=>t.action==='guard'&&t.intent==='heavy'&&t.after.hp<t.before.hp))out.guard=tier;
 if(turns.some(t=>t.action==='retreat'&&t.intent==='heavy'&&t.after.hp===t.before.hp&&t.after.gap>t.before.gap))out.evade=tier;
 if(turns.at(-1)?.action==='skill')out.finisher=tier;
 if(hp>=maxHp*.6&&stamina>=4)out.reserve=tier;
 return out;
}
