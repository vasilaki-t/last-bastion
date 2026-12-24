import {FIRE_LANDS_MAP,type FireLandsGate} from './forgottenFireLandsMap';
import {flGridCombatReach,type FlCombatGrid,type FlGridPoint} from './forgottenRegionalCombat';
type Pattern='emberMark'|'magmaPool'|'eruptionRing'|'runeBurst';
type Rule={anchor:'hero'|'boss';shape:'diamond'|'square'|'ring'|'checker';radius:number;windup:number;recovery:number;scale:number;maxTriggerRange:number;ru:string;en:string};
export const FIRE_LANDS_DEMON={spawn:'fire:demonLord',species:'demonLord',hp:3500,atk:52,range:3,respawn:0} as const;
export const DEMON_PHASES:readonly {minHpPct:number;cycle:readonly Pattern[]}[]=[
 {minHpPct:70,cycle:['emberMark','magmaPool','eruptionRing']},
 {minHpPct:35,cycle:['magmaPool','runeBurst','eruptionRing','emberMark']},
 {minHpPct:0,cycle:['eruptionRing','runeBurst','magmaPool','runeBurst','emberMark']},
];
export const DEMON_PATTERNS:Record<Pattern,Rule>={
 emberMark:{anchor:'hero',shape:'diamond',radius:0,windup:5,recovery:2,scale:1.1,maxTriggerRange:3,ru:'Огненная метка',en:'Ember mark'},
 magmaPool:{anchor:'hero',shape:'square',radius:1,windup:8,recovery:3,scale:1.35,maxTriggerRange:3,ru:'Котёл магмы',en:'Magma pool'},
 eruptionRing:{anchor:'boss',shape:'ring',radius:3,windup:8,recovery:3,scale:1.5,maxTriggerRange:3,ru:'Кольцо извержения',en:'Eruption ring'},
 runeBurst:{anchor:'hero',shape:'checker',radius:3,windup:5,recovery:3,scale:1.25,maxTriggerRange:3,ru:'Вспыхивающие руны',en:'Igniting runes'},
};
export type DemonPending={id:Pattern;anchor:FlGridPoint;cells:FlGridPoint[];left:number};
type DemonSnapshot={hp:number;p:FlGridPoint;cycle:number;pending:DemonPending|null;cd:number};
const same=(a:FlGridPoint,b:FlGridPoint)=>a.x===b.x&&a.y===b.y;
const key=(p:FlGridPoint)=>p.y*FIRE_LANDS_MAP.width+p.x;
const directions=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
export const demonArena=(p:FlGridPoint)=>p.x>=41&&p.x<=48&&p.y>=3&&p.y<=10||p.x===44&&p.y===11;
const grid=(gates:ReadonlySet<FireLandsGate>):FlCombatGrid=>({width:FIRE_LANDS_MAP.width,height:FIRE_LANDS_MAP.height,walkable:p=>demonArena(p)&&FIRE_LANDS_MAP.walkable(p,gates)});
function footprint(g:FlCombatGrid,anchor:FlGridPoint,r:Rule){
 const cells:FlGridPoint[]=[];
 for(let dx=-r.radius;dx<=r.radius;dx++)for(let dy=-r.radius;dy<=r.radius;dy++){
  const d=Math.abs(dx)+Math.abs(dy);
  if(r.shape==='diamond'&&d>r.radius||r.shape==='ring'&&(d<2||d>r.radius)||r.shape==='checker'&&(d>r.radius||d%2!==0))continue;
  const p={x:anchor.x+dx,y:anchor.y+dy},range=r.shape==='square'?r.radius*2:r.radius;
  if(flGridCombatReach(g,anchor,p,range))cells.push(p);
 }return cells;
}
export function demonEscapeExists(g:FlCombatGrid,hero:FlGridPoint,cells:readonly FlGridPoint[],steps:number){
 const danger=new Set(cells.map(key)),seen=new Set([key(hero)]),q=[{p:hero,n:0}];
 for(let i=0;i<q.length;i++){const{p,n}=q[i];if(!danger.has(key(p)))return true;if(n>=steps)continue;
  for(const d of directions){const p2={x:p.x+d.x,y:p.y+d.y},k=key(p2);if(g.walkable(p2)&&!seen.has(k)){seen.add(k);q.push({p:p2,n:n+1});}}
 }return false;
}
export function planFireDemonStrike(s:DemonSnapshot,hero:FlGridPoint,gates:ReadonlySet<FireLandsGate>):DemonPending|null{
 const g=grid(gates),def=FIRE_LANDS_DEMON;
 if(!gates.has('demon')||!Number.isFinite(s.hp)||s.hp<=0||s.hp>def.hp||s.pending||s.cd!==0||!Number.isInteger(s.cycle)||s.cycle<0||s.cycle>=1e9||!flGridCombatReach(g,s.p,hero,def.range))return null;
 const phase=DEMON_PHASES.find(p=>s.hp*100>=def.hp*p.minHpPct)!;
 let first=phase.cycle[s.cycle%phase.cycle.length];
 // A close hero is already inside the ring; show the pool with a real dodge instead.
 if(first==='eruptionRing'&&Math.abs(hero.x-s.p.x)+Math.abs(hero.y-s.p.y)<2)first='magmaPool';
 for(const id of first==='emberMark'?[first]:[first,'emberMark' as const]){
  const r=DEMON_PATTERNS[id];if(!flGridCombatReach(g,s.p,hero,r.maxTriggerRange))continue;
  const anchor={...(r.anchor==='boss'?s.p:hero)},cells=footprint(g,anchor,r);
  if(cells.some(p=>same(p,hero))&&demonEscapeExists(g,hero,cells,Math.floor((r.windup-1)/3)))return{id,anchor,cells,left:r.windup};
 }return null;
}
export function validateFireDemonPending(raw:unknown,gates:ReadonlySet<FireLandsGate>,cycle:number):raw is DemonPending{
 if(!gates.has('demon')||!Number.isInteger(cycle)||cycle<1||cycle>1e9||!raw||typeof raw!=='object'||Object.keys(raw).length!==4)return false;
 const p=raw as DemonPending;if(typeof p.id!=='string'||!Object.hasOwn(DEMON_PATTERNS,p.id))return false;
 const r=DEMON_PATTERNS[p.id],g=grid(gates);
 if(!p.anchor||Object.keys(p.anchor).length!==2||!g.walkable(p.anchor)||!Number.isInteger(p.left)||p.left<1||p.left>r.windup||!Array.isArray(p.cells)||!p.cells.length)return false;
 const actual=footprint(g,p.anchor,r);
 return p.cells.length===actual.length&&p.cells.every((q,i)=>!!q&&typeof q==='object'&&Object.keys(q).length===2&&same(q,actual[i]));
}
export function tickFireDemonStrike(p:DemonPending,hero:FlGridPoint,armor:number,stunned:boolean,cycle:number){
 const r=DEMON_PATTERNS[p.id];if(stunned&&cycle%2===1)return{pending:null,cd:3,damage:0};
 if(p.left>1)return{pending:{...p,left:p.left-1},cd:0,damage:0};
 return{pending:null,cd:r.recovery,damage:p.cells.some(c=>same(c,hero))?Math.max(1,FIRE_LANDS_DEMON.atk*r.scale/(1+armor/12)):0};
}
