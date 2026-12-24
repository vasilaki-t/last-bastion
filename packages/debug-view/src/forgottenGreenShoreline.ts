import {FL_WIDTH,FL_HEIGHT,flTerrain,type FlPoint} from '../../core/src/forgottenLands';
export type GreenShoreDirection='n'|'s'|'w'|'e';
export type GreenShoreEdge={p:FlPoint;direction:GreenShoreDirection};
const DIRS=[['n',0,-1],['s',0,1],['w',-1,0],['e',1,0]] as const;
const wet=(p:FlPoint)=>{const t=flTerrain(p);return t==='water'||t==='bridge';};
/** Only true water-to-dry cardinal boundaries. Bridge cells and their water neighbours are never trimmed. */
export const GREEN_SHORE_EDGES:readonly GreenShoreEdge[]=Object.freeze(Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat().filter(p=>flTerrain(p)==='water').flatMap(p=>DIRS.filter(([,dx,dy])=>p.x+dx>=0&&p.x+dx<FL_WIDTH&&p.y+dy>=0&&p.y+dy<FL_HEIGHT&&!wet({x:p.x+dx,y:p.y+dy})).map(([direction])=>Object.freeze({p:Object.freeze(p),direction}))));
const hash=(x:number,y:number)=>{let h=Math.imul(x+61,374761393)^Math.imul(y+97,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
/** Tangent coordinate t, inward water depth d; never a new traversable tile. */
export function greenShoreLocal(direction:GreenShoreDirection,t:number,d:number):FlPoint{
 return direction==='n'?{x:t,y:d}:direction==='s'?{x:t,y:1-d}:direction==='w'?{x:d,y:t}:{x:1-d,y:t};
}
/** Continuous along a straight bank; two scales of winding shallow water, not a tiled stripe. */
export function greenShoreDepth(e:GreenShoreEdge,t:number){
 const horiz=e.direction==='n'||e.direction==='s',u=(horiz?e.p.x:e.p.y)+t,axis=horiz?e.p.y+(e.direction==='s'?1:0):e.p.x+(e.direction==='e'?1:0);
 return .19+.045*Math.sin(u*4.6+axis*.71)+.025*Math.sin(u*10.3-axis*1.19);
}
type ShoreCanvas=Pick<CanvasRenderingContext2D,'save'|'restore'|'beginPath'|'moveTo'|'lineTo'|'closePath'|'clip'|'fill'|'stroke'|'strokeStyle'|'fillStyle'|'lineWidth'|'globalAlpha'>;
const stoneColors=['#4a6258','#65796c','#718477','#536e65','#5e7469'];
/** Cached terrain detail: irregular submerged shelf, clustered wet stones, broken foam. All paint clipped into real water. */
export function paintGreenShoreline(g:ShoreCanvas,n:number){
 if(!Number.isFinite(n)||n<1)return;
 for(const e of GREEN_SHORE_EDGES){
  const point=(t:number,d:number)=>{const v=greenShoreLocal(e.direction,t,d);return{x:(e.p.x+v.x)*n,y:(e.p.y+v.y)*n};};
  const vertex=(t:number,d:number,first=false)=>{const p=point(t,d);if(first)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);};
  g.save();g.beginPath();g.moveTo(e.p.x*n,e.p.y*n);g.lineTo((e.p.x+1)*n,e.p.y*n);g.lineTo((e.p.x+1)*n,(e.p.y+1)*n);g.lineTo(e.p.x*n,(e.p.y+1)*n);g.closePath();g.clip();
  const shelf=(offset:number)=>{g.beginPath();vertex(0,0,true);vertex(1,0);for(let i=12;i>=0;i--){const t=i/12;vertex(t,greenShoreDepth(e,t)+offset);}g.closePath();g.fill();};
  // A faint turquoise submerged edge fades to a darker shallow shelf at the shore.
  g.globalAlpha=.48;g.fillStyle='#65b5b1';shelf(.075);
  g.globalAlpha=.88;g.fillStyle='#315a55';shelf(0);
  g.globalAlpha=.55;g.fillStyle='#455d4e';shelf(-.075);
  // Angular tiny wet stones stay in the shelf; no isolated stepping stones in the river.
  const dcode=e.direction==='n'?11:e.direction==='s'?23:e.direction==='w'?37:53;
  const seed=e.p.x*131+e.p.y*71+dcode;
  const count=2+Math.floor(hash(seed,83)*3);
  for(let k=0;k<count;k++){
   const t=(k+.5+(hash(seed,k)-.5)*.76)/count,d=.04+hash(k,seed)*.072,rx=.07+hash(seed+k,7)*.065,ry=.038+hash(seed+k,19)*.035,rotation=hash(seed+k,17)*.65-.325;
   if(hash(seed-k,31)<.18)continue;
   const poly=(scale:number,shift:number)=>{g.beginPath();for(let i=0;i<7;i++){const a=i*Math.PI*2/7+rotation,r=.78+hash(seed+k*13,i)*.40;vertex(t+Math.cos(a)*rx*scale*r,d+Math.sin(a)*ry*scale*r+shift,i===0);}g.closePath();g.fill();};
   g.globalAlpha=.91;g.fillStyle='#213d3c';poly(1.12,.025);
   g.fillStyle=stoneColors[Math.floor(hash(seed,k+100)*stoneColors.length)%stoneColors.length];poly(1,0);
   // Angular light face, varied by stone instead of a bright circular dot.
   g.globalAlpha=.56;g.fillStyle='#94a99a';g.beginPath();vertex(t-rx*.68,d-ry*.12,true);vertex(t-rx*.2,d-ry*.67);vertex(t+rx*.44,d-ry*.46);vertex(t+rx*.20,d+ry*.02);g.closePath();g.fill();
  }
  // Broken foam arcs follow the curved shelf, not a solid rectangle or bridge line.
  for(let k=0;k<3;k++){
   const start=.055+k*.32+hash(seed,k+37)*.09,len=.09+hash(k+53,seed)*.14;
   g.globalAlpha=.34+hash(seed+k,67)*.19;g.strokeStyle='#b9e8df';g.lineWidth=Math.max(.7,n*.019);g.beginPath();
   for(let i=0;i<=5;i++){const t=Math.min(.98,start+len*i/5);vertex(t,greenShoreDepth(e,t)+.038+Math.sin(i*Math.PI/5)*.018,i===0);}g.stroke();
  }
  g.restore();
 }
}
