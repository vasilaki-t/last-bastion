import {CHAOS_LANDS_MAP,type ChaosLandsGate} from './forgottenChaosLandsMap';
import {flGridCombatReach,type FlCombatGrid,type FlGridPoint} from './forgottenRegionalCombat';
type Pattern='voidSeed'|'riftQuadrants'|'riftBands'|'collapse';
type Rule={anchor:'hero'|'boss';shape:'diamond'|'quadrants'|'bands'|'collapse';radius:number;windup:number;recovery:number;scale:number;maxTriggerRange:number;ru:string;en:string};
export const CHAOS_LANDS_GOD={spawn:'chaos:chaosGod',species:'chaosGod',hp:5000,atk:65,range:3,respawn:0} as const;
export const GOD_PHASES:readonly {minHpPct:number;cycle:readonly Pattern[]}[]=[
 {minHpPct:70,cycle:['voidSeed','riftQuadrants','riftBands']},
 {minHpPct:35,cycle:['riftQuadrants','collapse','riftBands','voidSeed']},
 {minHpPct:0,cycle:['riftBands','collapse','riftQuadrants','collapse','voidSeed']},
];
export const GOD_PATTERNS:Record<Pattern,Rule>={
 voidSeed:{anchor:'hero',shape:'diamond',radius:0,windup:5,recovery:2,scale:1.1,maxTriggerRange:3,ru:'Семя пустоты',en:'Void seed'},
 riftQuadrants:{anchor:'hero',shape:'quadrants',radius:3,windup:8,recovery:3,scale:1.4,maxTriggerRange:3,ru:'Раскол пространства',en:'Space fracture'},
 riftBands:{anchor:'hero',shape:'bands',radius:3,windup:8,recovery:3,scale:1.5,maxTriggerRange:3,ru:'Полосы хаоса',en:'Chaos bands'},
 collapse:{anchor:'hero',shape:'collapse',radius:2,windup:8,recovery:4,scale:1.65,maxTriggerRange:3,ru:'Схлопывание мира',en:'World collapse'},
};
export type GodPending={id:Pattern;anchor:FlGridPoint;cells:FlGridPoint[];left:number};
type GodSnapshot={hp:number;p:FlGridPoint;cycle:number;pending:GodPending|null;cd:number};
const same=(a:FlGridPoint,b:FlGridPoint)=>a.x===b.x&&a.y===b.y;
const key=(p:FlGridPoint)=>p.y*CHAOS_LANDS_MAP.width+p.x;
const directions=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
export const godArena=(p:FlGridPoint)=>p.x>=41&&p.x<=52&&p.y>=4&&p.y<=12||p.x===45&&p.y===13;
const grid=(gates:ReadonlySet<ChaosLandsGate>):FlCombatGrid=>({width:CHAOS_LANDS_MAP.width,height:CHAOS_LANDS_MAP.height,walkable:p=>godArena(p)&&CHAOS_LANDS_MAP.walkable(p,gates)});
function footprint(g:FlCombatGrid,anchor:FlGridPoint,r:Rule){
 const cells:FlGridPoint[]=[];
 for(let dx=-r.radius;dx<=r.radius;dx++)for(let dy=-r.radius;dy<=r.radius;dy++){
  const d=Math.abs(dx)+Math.abs(dy);
  if(d>r.radius)continue;
  if(r.shape==='quadrants'&&dx*dy<0||r.shape==='bands'&&dy%2!==0||r.shape==='collapse'&&Math.abs(dx)===2&&dy===0)continue;
  const p={x:anchor.x+dx,y:anchor.y+dy};
  if(flGridCombatReach(g,anchor,p,r.radius))cells.push(p);
 }return cells;
}
export function godEscapeExists(g:FlCombatGrid,hero:FlGridPoint,cells:readonly FlGridPoint[],steps:number){
 const danger=new Set(cells.map(key)),seen=new Set([key(hero)]),q=[{p:hero,n:0}];
 for(let i=0;i<q.length;i++){const{p,n}=q[i];if(!danger.has(key(p)))return true;if(n>=steps)continue;
  for(const d of directions){const p2={x:p.x+d.x,y:p.y+d.y},k=key(p2);if(g.walkable(p2)&&!seen.has(k)){seen.add(k);q.push({p:p2,n:n+1});}}
 }return false;
}
export function planChaosGodStrike(s:GodSnapshot,hero:FlGridPoint,gates:ReadonlySet<ChaosLandsGate>):GodPending|null{
 const g=grid(gates),def=CHAOS_LANDS_GOD;
 if(!gates.has('god')||!Number.isFinite(s.hp)||s.hp<=0||s.hp>def.hp||s.pending||s.cd!==0||!Number.isInteger(s.cycle)||s.cycle<0||s.cycle>=1e9||!flGridCombatReach(g,s.p,hero,def.range))return null;
 const phase=GOD_PHASES.find(p=>s.hp*100>=def.hp*p.minHpPct)!;
 const first=phase.cycle[s.cycle%phase.cycle.length];
 for(const id of first==='voidSeed'?[first]:[first,'voidSeed' as const]){
  const r=GOD_PATTERNS[id];if(!flGridCombatReach(g,s.p,hero,r.maxTriggerRange))continue;
  const anchor={...(r.anchor==='boss'?s.p:hero)},cells=footprint(g,anchor,r);
  if(cells.some(p=>same(p,hero))&&godEscapeExists(g,hero,cells,Math.floor((r.windup-1)/3)))return{id,anchor,cells,left:r.windup};
 }return null;
}
export function validateChaosGodPending(raw:unknown,gates:ReadonlySet<ChaosLandsGate>,cycle:number):raw is GodPending{
 if(!gates.has('god')||!Number.isInteger(cycle)||cycle<1||cycle>1e9||!raw||typeof raw!=='object'||Object.keys(raw).length!==4)return false;
 const p=raw as GodPending;if(typeof p.id!=='string'||!Object.hasOwn(GOD_PATTERNS,p.id))return false;
 const r=GOD_PATTERNS[p.id],g=grid(gates);
 if(!p.anchor||Object.keys(p.anchor).length!==2||!g.walkable(p.anchor)||!Number.isInteger(p.left)||p.left<1||p.left>r.windup||!Array.isArray(p.cells)||!p.cells.length)return false;
 const actual=footprint(g,p.anchor,r);
 return p.cells.length===actual.length&&p.cells.every((q,i)=>!!q&&typeof q==='object'&&Object.keys(q).length===2&&same(q,actual[i]));
}
export function tickChaosGodStrike(p:GodPending,hero:FlGridPoint,armor:number,stunned:boolean,cycle:number){
 const r=GOD_PATTERNS[p.id];if(stunned&&cycle%2===1)return{pending:null,cd:3,damage:0};
 if(p.left>1)return{pending:{...p,left:p.left-1},cd:0,damage:0};
 return{pending:null,cd:r.recovery,damage:p.cells.some(c=>same(c,hero))?Math.max(1,CHAOS_LANDS_GOD.atk*r.scale/(1+armor/12)):0};
}
