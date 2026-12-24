import {FL_WIDTH,FL_HEIGHT,FL_OBJECTS,flTerrain,type FlPoint} from '../../core/src/forgottenLands';
const HUB=FL_OBJECTS.find(o=>o.id==='bastion')!.p;
const key=(p:FlPoint)=>p.y*FL_WIDTH+p.x;
const dist=(p:FlPoint)=>Math.abs(p.x-HUB.x)+Math.abs(p.y-HUB.y);
const hash=(x:number,y:number)=>{let n=Math.imul(x+119,374761393)^Math.imul(y+57,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
/** Paved courtyard is strictly the existing road footprint near the actual bastion. */
function hubRoadComponent():readonly FlPoint[]{
 const candidates=Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat().filter(p=>dist(p)<=7&&flTerrain(p)==='road'),available=new Set(candidates.map(key));
 const seen=new Set<number>([key(HUB)]),q=[HUB];for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,y:q[i].y+dy},k=key(p);if(p.x>=0&&p.x<FL_WIDTH&&p.y>=0&&p.y<FL_HEIGHT&&available.has(k)&&!seen.has(k)){seen.add(k);q.push(p);}}
 return Object.freeze(candidates.filter(p=>seen.has(key(p))).map(p=>Object.freeze(p)));
}
export const GREEN_HUB_PAVING=hubRoadComponent();
const mask=new Set(GREEN_HUB_PAVING.map(key));
const has=(x:number,y:number)=>x>=0&&x<FL_WIDTH&&y>=0&&y<FL_HEIGHT&&mask.has(y*FL_WIDTH+x);
export function greenPavingOutline(p:FlPoint):readonly FlPoint[]{
 if(!has(p.x,p.y))return [];
 const edge=.12,l=has(p.x-1,p.y)?0:edge,r=has(p.x+1,p.y)?1:1-edge,t=has(p.x,p.y-1)?0:edge,b=has(p.x,p.y+1)?1:1-edge;
 const cut=.075,tl=l>0&&t>0?cut:0,tr=r<1&&t>0?cut:0,br=r<1&&b<1?cut:0,bl=l>0&&b<1?cut:0;
 return [{x:l+tl,y:t},{x:r-tr,y:t},{x:r,y:t+tr},{x:r,y:b-br},{x:r-br,y:b},{x:l+bl,y:b},{x:l,y:b-bl},{x:l,y:t+tl}];
}
type PavingCanvas=Pick<CanvasRenderingContext2D,'save'|'restore'|'beginPath'|'moveTo'|'lineTo'|'closePath'|'clip'|'fill'|'ellipse'|'fillStyle'|'fillRect'|'globalAlpha'>;
const stones=['#ada28c','#9d9684','#b9b09a','#a59b88','#b0a58e','#948d80'];
/** Cached artwork only: staggered weathered stones, tapered edges and dirt fade, clipped to the exact per-tile road mask. */
export function paintGreenHubPaving(g:PavingCanvas,n:number){
 if(!Number.isFinite(n)||n<=0)return;
 const strideX=n*.38,strideY=n*.23;
 for(const p of GREEN_HUB_PAVING){
  const poly=greenPavingOutline(p);g.save();g.beginPath();poly.forEach((v,i)=>{const x=(p.x+v.x)*n,y=(p.y+v.y)*n;if(i===0)g.moveTo(x,y);else g.lineTo(x,y);});g.closePath();g.clip();
  const d=dist(p);g.globalAlpha=d<=4?.97:d===5?.82:d===6?.58:.34;
  g.fillStyle='#746d5f';g.fillRect(p.x*n,p.y*n,n,n);
  const y0=Math.floor(p.y*n/strideY),y1=Math.ceil((p.y+1)*n/strideY);
  for(let row=y0;row<y1;row++){
   const off=row%2?strideX*.5:0,x0=Math.floor((p.x*n-off)/strideX),x1=Math.ceil(((p.x+1)*n-off)/strideX);
   for(let col=x0;col<x1;col++){
    const rx=col*strideX+off,ry=row*strideY,w=strideX-Math.max(.8,n*.025),h=strideY-Math.max(.7,n*.025),bevel=Math.min(w,h)*.13;
    g.fillStyle=stones[Math.floor(hash(col,row)*stones.length)%stones.length];
    g.fillRect(rx+bevel,ry,w-bevel*2,h);g.fillRect(rx,ry+bevel,w,h-bevel*2);
    // The thin shaded bottom edge and warm bevel read as individual flags at gameplay zoom.
    g.fillStyle='#736b5b';g.fillRect(rx+bevel,ry+h-Math.max(.6,n*.018),w-bevel*2,Math.max(.6,n*.018));
    g.fillStyle='#c8bda5';g.fillRect(rx+bevel,ry+Math.max(.35,n*.01),w-bevel*2,Math.max(.45,n*.012));
   }
  }
  g.restore();
 }
}

/** Low ground-cover only on true grass bordering paving; no new trees/obstacles or fake paths. */
const dirs=[[1,0],[-1,0],[0,1],[0,-1]] as const;
export const GREEN_HUB_VERGES=Object.freeze(Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat().filter(p=>dist(p)<=7&&flTerrain(p)==='grass'&&dirs.some(([dx,dy])=>has(p.x+dx,p.y+dy))).map(p=>Object.freeze(p)));
export function paintGreenHubVerge(g:PavingCanvas,n:number){
 if(!Number.isFinite(n)||n<=0)return;
 for(const p of GREEN_HUB_VERGES){
  g.save();g.beginPath();g.moveTo(p.x*n,p.y*n);g.lineTo((p.x+1)*n,p.y*n);g.lineTo((p.x+1)*n,(p.y+1)*n);g.lineTo(p.x*n,(p.y+1)*n);g.closePath();g.clip();
  for(const [dx,dy] of dirs){if(!has(p.x+dx,p.y+dy))continue;
   for(let k=0;k<6;k++){const along=.13+k*.145+(hash(p.x*13+k,p.y*17)-.5)*.08,inset=.12+hash(p.x*17,p.y*31+k)*.16;
    const x=(p.x+(dx===1?1-inset:dx===-1?inset:along))*n,y=(p.y+(dy===1?1-inset:dy===-1?inset:along))*n;
    g.globalAlpha=.52;g.fillStyle=k%2?'#41662e':'#537c38';g.beginPath();g.ellipse(x,y,n*.095,n*.052,hash(k,p.x+p.y)*2,0,Math.PI*2);g.fill();
    // Tiny warm blossoms sit in the verge, never as collision-bearing scene sprites.
    if(hash(p.x+k*5,p.y+k*7)>.57){g.globalAlpha=.83;g.fillStyle=k%3===0?'#fff0b5':k%3===1?'#eadd91':'#dca8ca';g.fillRect(x+n*.025,y-n*.035,n*.045,n*.045);}
   }
  }
  g.restore();
 }
}
