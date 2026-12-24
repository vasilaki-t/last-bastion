import {FROST_MOUNTAINS_MAP,type FrostMountainsGate} from './forgottenFrostMountainsMap';
import {flGridCombatReach,type FlCombatGrid,type FlGridPoint} from './forgottenRegionalCombat';
type Pattern='iceShard'|'breathN'|'breathE'|'breathS'|'breathW'|'tailSweep'|'diveRow'|'diveColumn';
type Move='iceShard'|'breath'|'tailSweep'|'diveRow'|'diveColumn';
type Rule={anchor:'hero'|'boss';shape:'diamond'|'row'|'column'|'cone';radius:number;windup:number;recovery:number;scale:number;maxTriggerRange:number;ru:string;en:string;dir?:FlGridPoint};
export const FROST_MOUNTAINS_DRAGON={spawn:'frost:frostDragon',species:'frostDragon',hp:2400,atk:43,range:3,respawn:0} as const;
export const DRAGON_PHASES:readonly {minHpPct:number;cycle:readonly Move[]}[]=[{minHpPct:70,cycle:['iceShard','breath','tailSweep']},{minHpPct:35,cycle:['breath','diveRow','tailSweep','iceShard']},{minHpPct:0,cycle:['diveColumn','breath','diveRow','tailSweep','iceShard']}];
const breath=(x:number,y:number):Rule=>({anchor:'boss',shape:'cone',radius:3,windup:8,recovery:3,scale:1.45,maxTriggerRange:3,ru:'Ледяное дыхание',en:'Ice breath',dir:{x,y}});
export const DRAGON_PATTERNS:Record<Pattern,Rule>={
 iceShard:{anchor:'hero',shape:'diamond',radius:0,windup:5,recovery:2,scale:1.1,maxTriggerRange:3,ru:'Ледяной осколок',en:'Ice shard'},
 breathN:breath(0,-1),breathE:breath(1,0),breathS:breath(0,1),breathW:breath(-1,0),
 tailSweep:{anchor:'boss',shape:'diamond',radius:1,windup:5,recovery:2,scale:1.35,maxTriggerRange:1,ru:'Удар хвостом',en:'Tail sweep'},
 diveRow:{anchor:'hero',shape:'row',radius:4,windup:8,recovery:3,scale:1.5,maxTriggerRange:3,ru:'Пикирование с запада',en:'Westward dive'},
 diveColumn:{anchor:'hero',shape:'column',radius:4,windup:8,recovery:3,scale:1.5,maxTriggerRange:3,ru:'Пикирование с севера',en:'Northward dive'},
};
export type DragonPending={id:Pattern;anchor:FlGridPoint;cells:FlGridPoint[];left:number};
type DragonSnapshot={hp:number;p:FlGridPoint;cycle:number;pending:DragonPending|null;cd:number};
const same=(a:FlGridPoint,b:FlGridPoint)=>a.x===b.x&&a.y===b.y;
const key=(p:FlGridPoint)=>p.y*FROST_MOUNTAINS_MAP.width+p.x;
const directions=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
export const dragonArena=(p:FlGridPoint)=>p.x>=37&&p.x<=46&&p.y>=2&&p.y<=6||p.x===41&&p.y===7;
const open=(gates:ReadonlySet<FrostMountainsGate>)=>gates.has('lowerPermit')&&gates.has('highPermit')&&gates.has('boss');
const grid=(gates:ReadonlySet<FrostMountainsGate>):FlCombatGrid=>({width:FROST_MOUNTAINS_MAP.width,height:FROST_MOUNTAINS_MAP.height,walkable:p=>dragonArena(p)&&FROST_MOUNTAINS_MAP.walkable(p,gates)});
function footprint(g:FlCombatGrid,anchor:FlGridPoint,r:Rule){
 const cells:FlGridPoint[]=[];
 for(let dx=-r.radius;dx<=r.radius;dx++)for(let dy=-r.radius;dy<=r.radius;dy++){
  if(r.shape==='diamond'&&Math.abs(dx)+Math.abs(dy)>r.radius||r.shape==='row'&&dy!==0||r.shape==='column'&&dx!==0)continue;
  if(r.shape==='cone'){const f=dx*r.dir!.x+dy*r.dir!.y,l=Math.abs(dx*r.dir!.y-dy*r.dir!.x);if(f<0||l>f)continue;}
  const p={x:anchor.x+dx,y:anchor.y+dy};
  if(flGridCombatReach(g,anchor,p,r.radius))cells.push(p);
 }
 return cells;
}
export function dragonEscapeExists(g:FlCombatGrid,hero:FlGridPoint,cells:readonly FlGridPoint[],steps:number){
 const danger=new Set(cells.map(key)),seen=new Set([key(hero)]),q=[{p:hero,n:0}];
 for(let i=0;i<q.length;i++){const{p,n}=q[i];if(!danger.has(key(p)))return true;if(n>=steps)continue;
  for(const d of directions){const p2={x:p.x+d.x,y:p.y+d.y},k=key(p2);if(g.walkable(p2)&&!seen.has(k)){seen.add(k);q.push({p:p2,n:n+1});}}
 }return false;
}
function oriented(move:Move,from:FlGridPoint,to:FlGridPoint):Pattern{
 if(move!=='breath')return move;
 const dx=to.x-from.x,dy=to.y-from.y;
 return Math.abs(dx)>=Math.abs(dy)?dx>=0?'breathE':'breathW':dy>=0?'breathS':'breathN';
}
export function planFrostDragonStrike(s:DragonSnapshot,hero:FlGridPoint,gates:ReadonlySet<FrostMountainsGate>):DragonPending|null{
 const g=grid(gates),def=FROST_MOUNTAINS_DRAGON;
 if(!open(gates)||!Number.isFinite(s.hp)||s.hp<=0||s.hp>def.hp||s.pending||s.cd!==0||!Number.isInteger(s.cycle)||s.cycle<0||s.cycle>=1e9||!flGridCombatReach(g,s.p,hero,def.range))return null;
 const phase=DRAGON_PHASES.find(p=>s.hp*100>=def.hp*p.minHpPct)!;
 const first=oriented(phase.cycle[s.cycle%phase.cycle.length],s.p,hero);
 for(const id of first==='iceShard'?[first]:[first,'iceShard' as const]){
  const r=DRAGON_PATTERNS[id];if(!flGridCombatReach(g,s.p,hero,r.maxTriggerRange))continue;
  const anchor={...(r.anchor==='boss'?s.p:hero)},cells=footprint(g,anchor,r);
  if(cells.some(p=>same(p,hero))&&dragonEscapeExists(g,hero,cells,Math.floor((r.windup-1)/3)))return{id,anchor,cells,left:r.windup};
 }return null;
}
export function validateFrostDragonPending(raw:unknown,gates:ReadonlySet<FrostMountainsGate>,cycle:number):raw is DragonPending{
 if(!open(gates)||!Number.isInteger(cycle)||cycle<1||cycle>1e9||!raw||typeof raw!=='object'||Object.keys(raw).length!==4)return false;
 const p=raw as DragonPending;if(typeof p.id!=='string'||!Object.hasOwn(DRAGON_PATTERNS,p.id))return false;
 const r=DRAGON_PATTERNS[p.id],g=grid(gates);
 if(!p.anchor||Object.keys(p.anchor).length!==2||!g.walkable(p.anchor)||!Number.isInteger(p.left)||p.left<1||p.left>r.windup||!Array.isArray(p.cells)||!p.cells.length)return false;
 const actual=footprint(g,p.anchor,r);
 return p.cells.length===actual.length&&p.cells.every((q,i)=>!!q&&typeof q==='object'&&Object.keys(q).length===2&&same(q,actual[i]));
}
export function tickFrostDragonStrike(p:DragonPending,hero:FlGridPoint,armor:number,stunned:boolean,cycle:number){
 const r=DRAGON_PATTERNS[p.id];if(stunned&&cycle%2===1)return{pending:null,cd:3,damage:0};
 if(p.left>1)return{pending:{...p,left:p.left-1},cd:0,damage:0};
 return{pending:null,cd:r.recovery,damage:p.cells.some(c=>same(c,hero))?Math.max(1,FROST_MOUNTAINS_DRAGON.atk*r.scale/(1+armor/12)):0};
}
