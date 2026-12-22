import {ARENA_HEROES,expandedStyle,type ArenaHero,type ArenaAction} from './arena';
export const FRIENDLY_RULES=1,FRIENDLY_ROUNDS=30,FRIENDLY_CELLS=7;
export type Side=0|1;
export type DuelKit={hero:ArenaHero;alt:boolean};
export type DuelPlayer=DuelKit&{cell:number;hp:number;stamina:number;cooldown:number;guardStreak:number;dragon?:{cell:number;turns:number}};
export type DuelLog={actions:[ArenaAction,ArenaAction];hits:[number,number];heals:[number,number];cells:[number,number];miss:[boolean,boolean]};
export type FriendlyDuel={round:number;players:[DuelPlayer,DuelPlayer];winner:Side|'draw'|null;last?:DuelLog};
type Skill={bonus:number;reach?:number;advance?:number;retreat?:number;push?:number;pull?:boolean;defend?:boolean;pierce?:boolean;heal?:number;drain?:number;restore?:number;root?:boolean;interrupt?:boolean;lowBonus?:number;guardBonus?:number;attackBonus?:number;summon?:boolean;fixed?:number};
const SIDES=[0,1] as const;
export const DUEL_ACTIONS=['advance','retreat','quick','heavy','guard','skill'] as const;
export const isDuelAction=(input:unknown):input is ArenaAction=>typeof input==='string'&&(DUEL_ACTIONS as readonly string[]).includes(input);
export function readDuelKit(value:unknown):DuelKit|undefined{
 if(!value||typeof value!=='object')return;
 const {hero,alt}=value as Partial<DuelKit>;
 if(typeof hero==='string'&&Object.hasOwn(ARENA_HEROES,hero)&&typeof alt==='boolean')return {hero,alt};
}
export function duelSkill(k:DuelKit):Skill{
 const spec=expandedStyle(k.hero,k.alt)?.effect;
 if(spec)return spec;
 switch(k.hero){
  case 'warrior':return k.alt?{bonus:3,defend:true}:{bonus:8,pierce:true};
  case 'ravna':return k.alt?{bonus:2,defend:true,attackBonus:6}:{bonus:6,defend:true};
  case 'mirra':return k.alt?{bonus:9,pierce:true}:{bonus:5,reach:1};
  case 'archer':return k.alt?{bonus:11,reach:1}:{bonus:4,retreat:1};
  case 'lera':return k.alt?{bonus:0,fixed:22,reach:1}:{bonus:0,summon:true,reach:1};
  default:return {bonus:5};
 }
}
export const duelStats=(kit:DuelKit)=>{const h=ARENA_HEROES[kit.hero];const hp=({warrior:120,berserk:118,roma:114,lera:114,vera:114,engineer:114,ravna:113,stoneguard:114,archer:102,huntress:102,necromancer:106,frostwitch:106} as Partial<Record<ArenaHero,number>>)[kit.hero]??110;const damage=({warrior:15,berserk:15,archer:13,huntress:13} as Partial<Record<ArenaHero,number>>)[kit.hero]??14;return {hp,damage,range:h.range,stamina:8};};
export function beginFriendly(kits:[DuelKit,DuelKit]):FriendlyDuel{
 const players=kits.map((k,i)=>({...k,cell:i===0?1:5,hp:duelStats(k).hp,stamina:duelStats(k).stamina,cooldown:0,guardStreak:0})) as [DuelPlayer,DuelPlayer];
 return {round:1,players,winner:null};
}
export const friendlyCost=(act:ArenaAction)=>act==='quick'?1:act==='heavy'||act==='skill'?3:0;
export function friendlyAllowed(s:FriendlyDuel,side:Side,act:ArenaAction){
 if(s.winner!==null||!isDuelAction(act))return false;
 const p=s.players[side],e=s.players[1-side],gap=Math.abs(p.cell-e.cell),h=duelStats(p),skill=duelSkill(p);
 if(act==='advance')return gap>1;
 if(act==='retreat')return side===0?p.cell>0:p.cell<FRIENDLY_CELLS-1;
 if(act==='guard')return p.guardStreak<3;
 if(act==='skill')return p.cooldown===0&&p.stamina>=3&&(!skill.summon||!p.dragon)&&gap<=h.range+(skill.reach??0);
 return p.stamina>=friendlyCost(act)&&gap<=h.range;
}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
/** Keep each combatant on their side of the opponent. If both claim the last
 * free cell, alternate initiative each round, rather than giving host priority. */
function movePair(c:[number,number],d:[number,number],round:number):[number,number]{
 let a=clamp(c[0]+d[0],0,6),b=clamp(c[1]+d[1],0,6);
 if(a<b)return [a,b];
 if(d[0]>0&&d[1]<0){
  const free=c[1]-c[0]-1,lo=Math.min(d[0],Math.floor(free/2)),hi=Math.min(-d[1],Math.floor(free/2));
  let x=lo,y=hi,left=free-x-y;
  const preferred=round%2===1?0:1;
  while(left>0&&(x<d[0]||y<-d[1])){
   if((preferred===0&&x<d[0])||y>=-d[1])x++;else y++;left--;
  }
  return [c[0]+x,c[1]-y];
 }
 if(d[0]>0)a=b-1;else b=a+1;
 return [clamp(a,0,5),clamp(b,1,6)];
}
export function resolveFriendly(s:FriendlyDuel,actions:[ArenaAction,ArenaAction]):FriendlyDuel{
 if(!SIDES.every(i=>friendlyAllowed(s,i,actions[i])))return s;
 const old=s.players,stats=old.map(duelStats),skills=old.map(duelSkill),gap=old[1].cell-old[0].cell;
 const guards=SIDES.map(i=>actions[i]==='guard'||(actions[i]==='skill'&&!!skills[i].defend));
 const root=SIDES.map(i=>actions[i]==='skill'&&!!skills[i].root);
 const movement=SIDES.map(i=>{
  if(root[1-i])return 0;
  const a=actions[i],direction=i===0?1:-1;
  const step=a==='advance'?(stats[i].range===1&&gap>=3?2:1):a==='retreat'?-1:a==='skill'?(skills[i].advance??0):0;
  return step*direction;
 }) as [number,number];
 const cells=movePair([old[0].cell,old[1].cell],movement,s.round),range=cells[1]-cells[0];
 const hits:[number,number]=[0,0],heals:[number,number]=[0,0],drains:[number,number]=[0,0],restores:[number,number]=[0,0],miss:[boolean,boolean]=[false,false];
 const hitSkill=SIDES.map(i=>actions[i]==='skill'&&!skills[i].summon&&range<=stats[i].range+(skills[i].reach??0));
 const next=SIDES.map(i=>{
  const p=old[i],a=actions[i],h=stats[i];
  return {...p,cell:cells[i],stamina:clamp(p.stamina-friendlyCost(a)+(a==='guard'?(p.guardStreak>=2?1:3):1),0,h.stamina),guardStreak:a==='guard'?Math.min(3,p.guardStreak+1):0,cooldown:a==='skill'?1:Math.max(0,p.cooldown-1),...(p.dragon?{dragon:{...p.dragon}}:{})};
 }) as [DuelPlayer,DuelPlayer];
 for(const i of SIDES){
  const a=actions[i],spec=skills[i],h=stats[i],other=1-i as Side;
  const attacking=a==='quick'||a==='heavy'||a==='skill';
  if(!attacking)continue;
  if(a==='heavy'&&hitSkill[other]&&skills[other].interrupt){miss[i]=true;continue;}
  if(a==='skill'&&spec.summon){
   // Put the helper on the nearest cell beside the rival; it lasts two rounds.
   const desired=range>1?cells[other]+(i===0?-1:1):cells[i];
   const cell=clamp(desired,Math.max(0,cells[i]-3),Math.min(6,cells[i]+3));
   next[i].dragon={cell,turns:2};continue;
  }
  if(a==='skill'?!hitSkill[i]:range>h.range){miss[i]=true;continue;}
  let amount=a==='skill'?(spec.fixed??(h.damage+spec.bonus+(spec.lowBonus&&old[i].hp*2<=h.hp?spec.lowBonus:0)+(spec.guardBonus&&guards[other]?spec.guardBonus:0)+(spec.attackBonus&&['quick','heavy','skill'].includes(actions[other])?spec.attackBonus:0))):h.damage+(a==='heavy'?9:0);
  if(guards[other]&&!(a==='skill'&&spec.pierce))amount=Math.ceil(amount*(actions[other]==='guard'?.5+.15*Math.min(2,old[other].guardStreak):.75));
  hits[i]+=amount;
  if(a==='skill'){
   if(spec.heal)heals[i]=Math.min(spec.defend?5:10,spec.heal,h.hp-old[i].hp);
   if(spec.drain)drains[other]+=Math.min(2,spec.drain);
   if(spec.restore)restores[i]+=spec.restore;
  }
 }
 for(const i of SIDES){const d=next[i].dragon;if(d){if(Math.abs(d.cell-cells[1-i])<=1)hits[i]+=actions[1-i]==='guard'?Math.ceil(12*(.5+.15*Math.min(2,old[1-i].guardStreak))):guards[1-i]?9:12;if(--d.turns===0)delete next[i].dragon;}}
 const after=SIDES.map(i=>{
  const o=1-i as Side,dir=i===0?1:-1;
  let step=actions[i]==='skill'&&hitSkill[i]?-(skills[i].retreat??0)*dir:0;
  if(hitSkill[o]){if(skills[o].push)step-=skills[o].push!*dir;if(skills[o].pull)step=(cells[o]+dir*-1)-cells[i];}
  return step;
 }) as [number,number];
 const finalCells=movePair(cells,after,s.round);
 for(const i of SIDES){next[i].hp=clamp(old[i].hp+heals[i]-hits[1-i],0,stats[i].hp);next[i].stamina=clamp(next[i].stamina+restores[i]-drains[i],0,stats[i].stamina);next[i].cell=finalCells[i];}
 let winner:FriendlyDuel['winner']=null;
 if(next[0].hp===0||next[1].hp===0||s.round>=FRIENDLY_ROUNDS){
  const a=next[0].hp*stats[1].hp,b=next[1].hp*stats[0].hp;
  winner=a===b?'draw':a>b?0:1;
 }
 return {round:winner===null?s.round+1:s.round,players:next,winner,last:{actions:[...actions],hits,heals,cells:finalCells,miss}};
}
