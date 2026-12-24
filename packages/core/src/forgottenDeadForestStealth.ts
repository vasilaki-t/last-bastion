import {DEAD_FOREST_MAP as map,type DeadForestGate} from './forgottenDeadForestMap';
import type {FlPoint} from './forgottenLands';
import type {FlDeadForestCombatSnapshot} from './forgottenDeadForestCombat';
import {flDfMissionValid} from './forgottenDeadForestMissions';
const point=(x:number,y:number):FlPoint=>({x,y});
const equal=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
const dist=(a:FlPoint,b:FlPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const DF_STEALTH_KEEPER={...map.objects.find(o=>o.id==='deadforest:keeper')!.p};
export const DF_STEALTH_SHRINE={...map.sites.find(o=>o.id==='deadforest:shrine')!.p};
export const DF_STEALTH_ROUTES=['west','center','east'] as const;
export type DfStealthRoute=typeof DF_STEALTH_ROUTES[number];
export const DF_STEALTH_BRIDGES:Record<DfStealthRoute,{p:FlPoint;columns:readonly number[]}>={west:{p:{...map.sites.find(o=>o.id==='deadforest:westBridge')!.p},columns:[8,9]},center:{p:{...map.sites.find(o=>o.id==='deadforest:centerBridge')!.p},columns:[24,25]},east:{p:{...map.sites.find(o=>o.id==='deadforest:eastBridge')!.p},columns:[38,39]}};
export const DF_STEALTH_LOOPS:readonly (readonly FlPoint[])[]=[[point(8,5),point(9,5),point(9,6),point(8,6)],[point(24,5),point(25,5),point(25,6),point(24,6)],[point(35,9),point(36,9),point(36,10),point(35,10)]];
export type DfStealthAction={kind:'move';dx:number;dy:number}|{kind:'wait'};
export type DfStealthWin={route:DfStealthRoute;turns:number};
export type DfStealthStatus='playing'|'caught'|'won';
type Guard={p:FlPoint;heading:FlPoint;next:FlPoint};
export function dfStealthAvailable(s:FlDeadForestCombatSnapshot){return s.completed&&s.stage===5&&s.kills.ancientEnt===1&&s.mobs.some(m=>m.id==='deadforest:ent'&&m.kind==='ancientEnt'&&m.hp===0)&&flDfMissionValid(s)&&!s.raidActive&&dist(s.hero,DF_STEALTH_KEEPER)<=1;}
export function dfStealthWalkable(gates:ReadonlySet<DeadForestGate>,route:DfStealthRoute,p:FlPoint){return map.walkable(p,gates)&&(map.terrain(p)!=='bridge'||DF_STEALTH_BRIDGES[route].columns.includes(p.x));}
export function dfStealthGuards(turn:number):Guard[]{return DF_STEALTH_LOOPS.map(loop=>{const p=loop[(turn+1)%loop.length],after=loop[(turn+2)%loop.length];return {p:{...loop[turn%loop.length]},next:{...p},heading:{x:after.x-p.x,y:after.y-p.y}};});}
/** The visible next-turn detection cone, not line-of-sight. Forest reduces range. */
export function dfStealthDetected(p:FlPoint,turn:number){return dfStealthGuards(turn).some(g=>{const dx=p.x-g.next.x,dy=p.y-g.next.y,d=Math.abs(dx)+Math.abs(dy);if(d<=1)return true;const forward=dx*g.heading.x+dy*g.heading.y,lateral=Math.abs(dx*g.heading.y-dy*g.heading.x);return d<=(map.terrain(p)==='forest'?2:4)&&forward>=1&&lateral<=forward;});}
export function createDfStealth(s:FlDeadForestCombatSnapshot,route:DfStealthRoute,onWin?:(win:DfStealthWin)=>void){
 if(!dfStealthAvailable(s)||!DF_STEALTH_ROUTES.includes(route))return null;
 const gates=new Set<DeadForestGate>([...(s.claimed.includes('deadforest:cryptGate')?['crypt' as const]:[]),...(s.claimed.includes('deadforest:bossGate')?['ent' as const]:[])]);
 const walkable=(p:FlPoint)=>dfStealthWalkable(gates,route,p);
 if(!walkable(DF_STEALTH_KEEPER)||!walkable(DF_STEALTH_SHRINE)||DF_STEALTH_LOOPS.some(loop=>loop.some(p=>!walkable(p))))return null;
 let hero={...DF_STEALTH_KEEPER},turn=0,marked=false,status:DfStealthStatus='playing';
 const previewTurn=()=>status==='caught'?Math.max(0,turn-1):turn;
 const snapshot=()=>({hero:{...hero},turn,marked,status,route,guards:dfStealthGuards(previewTurn()),goal:{...(marked?DF_STEALTH_KEEPER:DF_STEALTH_SHRINE)}});
 function step(a:DfStealthAction){if(status!=='playing')return false;let p=hero;
  if(a.kind==='move'){if(!Number.isInteger(a.dx)||!Number.isInteger(a.dy)||Math.abs(a.dx)+Math.abs(a.dy)!==1)return false;p={x:hero.x+a.dx,y:hero.y+a.dy};if(!walkable(p))return false;}
  else if(a.kind!=='wait')return false;
  hero=p;const caught=dfStealthDetected(hero,turn);turn++;if(caught){status='caught';return true;}
  if(!marked&&equal(hero,DF_STEALTH_SHRINE))marked=true;else if(marked&&equal(hero,DF_STEALTH_KEEPER)){status='won';try{onWin?.({route,turns:turn});}catch{/* A cosmetic record failure must never invalidate the completed adventure. */}}
  return true;
 }
 return {snapshot,step,walkable,danger:(p:FlPoint)=>walkable(p)&&dfStealthDetected(p,previewTurn())};
}
