/** Shared farm art plan: every crop and furrow is inside the existing radius, with a clear combat aisle. */
export type ClassicFarmBed={y:number;halfWidth:number;depth:number};
export type ClassicFarmCrop={x:number;y:number;height:number};
export type ClassicFarmArt={radius:number;beds:ClassicFarmBed[];crops:ClassicFarmCrop[]};
export function classicFarmArt(radius:number):ClassicFarmArt{
 const beds:ClassicFarmBed[]=[],crops:ClassicFarmCrop[]=[];
 if(!Number.isFinite(radius)||radius<=1)return {radius,beds,crops};
 const edge=radius*.10,depth=radius*.10,plantSpacing=radius*.13,safe=radius-edge;
 for(const side of [-1,1])for(let row=0;row<3;row++){
  const y=side*radius*(.40+.15*row),halfWidth=Math.sqrt(Math.max(0,safe*safe-(Math.abs(y)+depth/2)**2));if(halfWidth<plantSpacing)continue;
  beds.push({y,halfWidth,depth});
  const n=Math.floor((halfWidth-radius*.055)/plantSpacing);
  for(let i=-n;i<=n;i++){const x=i*plantSpacing+(row%2?plantSpacing*.18:0),height=.78+((i+31+row*7+(side>0?3:0))%5)*.075;if(Math.hypot(x,y)+radius*.055<=safe)crops.push({x,y,height});}
 }
 return {radius,beds,crops};
}
const textures=new Map<number,HTMLCanvasElement>();
/** A single cached transparent field texture; labels/ring are still drawn by the existing renderer. */
function farmTexture(radius:number){
 const old=textures.get(radius);if(old)return old;if(typeof document==='undefined')return null;
 const art=classicFarmArt(radius),cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');if(!g)return null;
 const scale=cv.width/(radius*2);g.setTransform(scale,0,0,scale,cv.width/2,cv.height/2);g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.clip();
 for(const [i,b] of art.beds.entries()){
  // A low, autumnal soil furrow beneath the wheat, not a barrier/fence.
  g.fillStyle=i%2?'#7a5b36':'#80613a';g.beginPath();g.roundRect(-b.halfWidth,b.y-b.depth/2,2*b.halfWidth,b.depth,b.depth*.48);g.fill();
  g.strokeStyle='#ad88527a';g.lineWidth=radius*.024;g.beginPath();g.moveTo(-b.halfWidth+b.depth*.45,b.y-b.depth*.30);g.lineTo(b.halfWidth-b.depth*.45,b.y-b.depth*.30);g.stroke();
 }
 for(const [i,p] of art.crops.entries()){
  const s=radius*.05,h=p.height*radius*.105;g.strokeStyle='#895f30';g.lineWidth=radius*.024;g.beginPath();g.moveTo(p.x,p.y+s*.38);g.lineTo(p.x-s*.12,p.y-h);g.stroke();
  // Three small warm kernels and a tip: golden wheat, not a new interaction target.
  g.fillStyle=i%3===0?'#f4ce68':i%3===1?'#eac053':'#e2b044';
  for(let k=0;k<3;k++){const yy=p.y-h+k*s*.36;g.beginPath();g.ellipse(p.x+(k%2?1:-1)*s*.17,yy,s*.38,s*.17,k%2?.6:-.6,0,Math.PI*2);g.fill();}
  g.fillStyle='#fbe0a0';g.beginPath();g.ellipse(p.x,p.y-h-s*.05,s*.12,s*.23,0,0,Math.PI*2);g.fill();
 }
 textures.set(radius,cv);return cv;
}
export function drawClassicFarm2d(c:CanvasRenderingContext2D,x:number,y:number,radius:number,locked:boolean){
 if(!Number.isFinite(radius)||radius<=1||!Number.isFinite(x)||!Number.isFinite(y))return;
 const image=farmTexture(radius);if(!image)return;c.save();c.globalAlpha=locked?.42:1;c.drawImage(image,x-radius,y-radius,2*radius,2*radius);c.restore();
}

/** Keep the lightweight map caption readable when the narrow portrait farm HUD covers its usual top edge. */
export function classicFarmCaption(radius:number,scale:number,viewportWidth:number,viewportHeight:number,panelVisible:boolean){
 const below=panelVisible&&viewportWidth<=360&&viewportHeight>500;
 return {offset:below?radius+1.65:-radius-1,font:Math.max(1.2,12/scale),stroke:Math.max(.15,1.8/scale)};
}
