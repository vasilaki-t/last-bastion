import {FL_WIDTH,FL_HEIGHT,FL_OBJECTS,flTerrain} from '../../core/src/forgottenLands';
type Meadow={x:number;y:number;u:number;v:number;rx:number;ry:number;flowers:number;shade:number};
function hash(x:number,y:number){let v=Math.imul(x+317,374761393)+Math.imul(y+97,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;}
/** Seeded low meadow patches confined to real unobstructed grass tiles. No sprite/interaction/collision. */
export function greenMeadowPlan():Meadow[]{
 const objects=new Set(FL_OBJECTS.map(o=>o.p.x+','+o.p.y)),out:Meadow[]=[];
 for(let y=0;y<FL_HEIGHT;y++)for(let x=0;x<FL_WIDTH;x++){
  if(flTerrain({x,y})!=='grass'||objects.has(x+','+y))continue;
  // Open grass has clusters rather than uniform confetti; trails and banks stay legible.
  const density=hash(Math.floor(x/3),Math.floor(y/3));if(density<.20||hash(x,y)<.28)continue;
  const count=hash(x*3,y*5)>.65?2:1;
  for(let k=0;k<count;k++){
   const rx=.21+hash(x*19+k,y*7)*.095,ry=.17+hash(x*13,y*11+k)*.075;
   const u=.32+hash(x*41+k,y*2)*.36,v=.27+hash(x*11,y*31+k)*.46;
   out.push({x,y,u,v,rx,ry,flowers:hash(x*53+k,y*5)>.45?3+Math.floor(hash(x,y+k)*4):0,shade:hash(x*7+k,y*13)});
  }
 }
 return out;
}
/** Painted once into the existing cached terrain atlas, zero new frame draws. */
export function paintGreenMeadow(c:CanvasRenderingContext2D,n:number){
 for(const p of greenMeadowPlan()){
  const x=(p.x+p.u)*n,y=(p.y+p.v)*n,rx=p.rx*n,ry=p.ry*n;
  c.fillStyle=p.shade>.5?'#345d3180':'#9fb45d80';c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  c.strokeStyle=p.shade>.5?'#365b27cc':'#d0d58bcc';c.lineWidth=Math.max(.7,n*.026);c.beginPath();
  for(let i=0;i<7;i++){
   const bx=x+(i-3)*rx*.24,by=y+ry*.22+Math.abs(i-3)*ry*.10;
   c.moveTo(bx,by);c.quadraticCurveTo(bx-rx*.12,by-ry*.55,bx+(i%2?-1:1)*rx*.12,by-ry*.85);
  }
  c.stroke();
  if(!p.flowers)continue;
  c.fillStyle=p.shade>.65?'#f4d076df':p.shade>.28?'#e5eab5d4':'#e4b5b0d4';
  c.beginPath();
  for(let i=0;i<p.flowers;i++){
   const angle=i*2.399963,rr=.15+(i%3)*.20,fx=x+Math.cos(angle)*rx*rr,fy=y+Math.sin(angle)*ry*rr-ry*.15;
   c.moveTo(fx+n*.058,fy);c.arc(fx,fy,n*.058,0,Math.PI*2);
  }
  c.fill();
 }
}
