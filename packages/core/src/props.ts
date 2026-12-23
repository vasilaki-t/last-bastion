// Static map props that block movement: the Bastion's walls, the fountain, shop houses, lanterns and trees.
// Tree positions come from here (seeded), so every page and the renderer agree on them.
import type { MapDef } from '@lb/content';
import { makeRng } from './world';

export interface Tree { x: number; y: number; s: number; round: boolean }
export interface Obstacle { x: number; y: number; r: number; heroOnly?: boolean }

export function roadDist(m: MapDef, x: number, y: number) {
  let best = 1e9;
  for (const g of m.gates) for (let i = 0; i < g.road.length - 1; i++) {
    const [ax, ay] = g.road[i], [bx, by] = g.road[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}
/** Water is only blocking on maps that opt into authored islands/bridges. */
export function landAt(m:MapDef,x:number,y:number):boolean {
  if(!m.islands)return true;
  if(m.islands.some(i=>((x-i.x)/i.rx)**2+((y-i.y)/i.ry)**2<=1))return true;
  return (m.bridges??[]).some(b=>{
    const [ax,ay]=b.from,[bx,by]=b.to,dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
    if(!len)return false;
    const t=((x-ax)*dx+(y-ay)*dy)/len;
    return t>=0&&t<=1&&Math.hypot(x-ax-t*dx,y-ay-t*dy)<=b.width/2;
  });
}
export function landCrossing(m:MapDef,x:number,y:number,tx:number,ty:number):boolean {
  const n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/0.5));
  for(let i=1;i<=n;i++)if(!landAt(m,x+(tx-x)*i/n,y+(ty-y)*i/n))return false;
  return true;
}
/** Short dry path for tap-to-move. Joystick still gives direct steering. */
export function islandRoute(m:MapDef,x:number,y:number,tx:number,ty:number):{x:number;y:number}[]{
  if(!m.islands||!landAt(m,tx,ty))return [];
  if(landCrossing(m,x,y,tx,ty))return [{x:tx,y:ty}];
  const n=[[x,y],[tx,ty],...(m.bridges??[]).flatMap(b=>[b.from,b.to]),...m.islands.map(i=>[i.x,i.y])];
  const distance=n.map(()=>Infinity),prev=n.map(()=>-1),visited=new Set<number>();distance[0]=0;
  for(let k=0;k<n.length;k++){
    let a=-1;
    for(let i=0;i<n.length;i++)if(!visited.has(i)&&distance[i]<(a<0?Infinity:distance[a]))a=i;
    if(a<0)break;if(a===1)break;visited.add(a);
    for(let i=1;i<n.length;i++){
      if(i===a||visited.has(i))continue;
      const [ax,ay]=n[a],[bx,by]=n[i],d=distance[a]+Math.hypot(ax-bx,ay-by);
      if(d<distance[i]&&landCrossing(m,ax,ay,bx,by)){distance[i]=d;prev[i]=a;}
    }
  }
  if(prev[1]<0)return [];
  const path:{x:number;y:number}[]=[];
  for(let a=1;a>0;a=prev[a])path.unshift({x:n[a][0],y:n[a][1]});
  return path;
}
/** Shop houses stand a little behind their trading spot, facing the plaza. */
export const housePos = (s: { x: number; y: number }) => ({ x: s.x * 1.25, y: s.y * 1.25 });
export const lanterns = (m: MapDef) => (m.trainingArena?[]:[0, 1, 2, 3]).map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return { x: Math.cos(a) * (m.plazaRadius - 0.8), y: Math.sin(a) * (m.plazaRadius - 0.8) }; });

const cache = new WeakMap<MapDef, Tree[]>();
/** Conifers and round trees around the battlefield, clear of the plaza, roads and shops. */
export function trees(m: MapDef): Tree[] {
  if(m.islands||m.trainingArena||m.crystals)return []; // Hand-authored coastal ruins; never place random collision props on bridge approaches.
  let t = cache.get(m); if (t) return t;
  t = []; const r = makeRng(7), half = m.size / 2; let nc = 0, nr = 0;
  for (let i = 0; i < 6000 && (nc < 420 || nr < 140); i++) {
    const x = (r() - 0.5) * (m.size + 70), y = (r() - 0.5) * (m.size + 70), roll = r(), s = 0.7 + r() * 0.7;
    const camp = (m as { camp?: { x: number; y: number; radius: number } }).camp;
    if (camp && Math.hypot(x - camp.x, y - camp.y) < camp.radius + 4) continue; // the neutral camp's clearing
    if (Math.hypot(x, y) < m.plazaRadius + 4 || roadDist(m, x, y) < 6 || Math.hypot(x - m.fountain.x, y - m.fountain.y) < m.fountain.radius + 4 || m.shops.some(sh => { const p = housePos(sh); return Math.hypot(x - p.x, y - p.y) < 6.5; })) continue;
    const edge = Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - half + 6);
    if (roll < 0.75 && nc < 420) { t.push({ x, y, s, round: false }); nc++; }
    else if (roll >= 0.75 && nr < 140 && edge < 14) { t.push({ x, y, s, round: true }); nr++; }
  }
  cache.set(m, t); return t;
}
export function obstacles(m: MapDef): Obstacle[] {
  if(m.trainingArena)return [];
  const o: Obstacle[] = [{ x: m.bastion.x, y: m.bastion.y, r: m.bastion.radius + 1.2, heroOnly: true }, { x: m.fountain.x, y: m.fountain.y, r: m.fountain.radius }];
  for (const s of m.shops) { const p = housePos(s); o.push({ x: p.x, y: p.y, r: 2.5 }); }
  for (const l of lanterns(m)) o.push({ x: l.x, y: l.y, r: 0.35 });
  for(const c of m.crystals??[])o.push({x:c.x,y:c.y,r:c.r});
  for (const t of trees(m)) o.push({ x: t.x, y: t.y, r: (t.round ? 1.0 : 0.85) * t.s });
  return o;
}
