/** Region-only ambience: game geometry and all collision/interaction coordinates stay in the map.
 * The source art is unchanged; only this region's renderer colors shared fallback rocks. */
const glows=new Map<'azure'|'amber',HTMLCanvasElement>();
const tintedRocks=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
function glow(kind:'azure'|'amber'){
 let cv=glows.get(kind);if(cv)return cv;
 cv=document.createElement('canvas');cv.width=cv.height=64;
 const c=cv.getContext('2d')!;
 const g=c.createRadialGradient(32,32,2,32,32,31);
 if(kind==='azure'){
  g.addColorStop(0,'rgba(114,205,255,.39)');
  g.addColorStop(.38,'rgba(94,143,242,.23)');
  g.addColorStop(.72,'rgba(161,113,238,.11)');
 }else{
  g.addColorStop(0,'rgba(255,203,105,.26)');
  g.addColorStop(.4,'rgba(255,165,62,.13)');
  g.addColorStop(.73,'rgba(245,126,48,.06)');
 }
 g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,64,64);
 glows.set(kind,cv);return cv;
}
/** Cached once; glow stays close to the object's true tile rather than suggesting a new obstacle. */
export function paintCrystalGroundGlow(c:CanvasRenderingContext2D,x:number,y:number,z:number,zh:number,kind:'azure'|'amber'='azure',size=1){
 const r=z*.69*size,ry=zh*.52*size;
 c.drawImage(glow(kind),x-r,y-ry,r*2,ry*2);
}
/** Existing Green Lands rock fallback has bright moss. Neutralize only green pixels per asset,
 * preserving alpha, highlights, stone detail and original file. */
export function crystalRockView(img:HTMLImageElement):CanvasImageSource{
 let cv=tintedRocks.get(img);if(cv)return cv;
 if(!img.naturalWidth||!img.naturalHeight)return img;
 cv=document.createElement('canvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;
 const c=cv.getContext('2d');if(!c)return img;
 c.drawImage(img,0,0);
 try{
  const pixels=c.getImageData(0,0,cv.width,cv.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]===0)continue;
   const r=d[i],g=d[i+1],b=d[i+2],green=Math.max(0,Math.min(1,(g-Math.min(r,b)-8)/42));
   if(green===0)continue;
   const y=r*.25+g*.63+b*.12,amount=.84*green;
   d[i]=r*(1-amount)+y*.80*amount;
   d[i+1]=g*(1-amount)+y*.85*amount;
   d[i+2]=b*(1-amount)+y*1.08*amount;
  }
  c.putImageData(pixels,0,0);
 }catch{return img;}
 tintedRocks.set(img,cv);return cv;
}
export function paintCrystalGoalBadge(c:CanvasRenderingContext2D,x:number,top:number,z:number,w:number,h:number,selected=false,mark='!'){
 const r=Math.max(8,Math.min(13,z*.26));
 if(x<r||x>w-r||top>h+r)return;
 const y=Math.max(r+2,top-r-2);
 c.save();c.fillStyle='#181722e8';c.strokeStyle=selected?'#91eaff':'#ffe1a0';c.lineWidth=2;
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();c.font='900 '+Math.round(r*1.45)+'px system-ui';
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=selected?'#a5f7ff':'#ffe5a1';c.fillText(mark,x,y+.4);c.restore();
}
/** Never smaller than a readable mobile HP chip. Does not alter world HP. */
export function paintCrystalMobHp(c:CanvasRenderingContext2D,x:number,top:number,z:number,size:number,fraction:number,boss:boolean){
 const width=Math.max(boss?34:21,z*(boss?.88:.72)),height=boss?5:4,barY=top-height-3;
 const ratio=Number.isFinite(fraction)?Math.max(0,Math.min(1,fraction)):0;
 c.save();c.fillStyle='#181019';c.fillRect(x-width/2-1,barY-1,width+2,height+2);
 c.fillStyle='#461e29';c.fillRect(x-width/2,barY,width,height);
 c.fillStyle=boss?'#f4a579':'#f17870';c.fillRect(x-width/2,barY,width*ratio,height);c.restore();
}
