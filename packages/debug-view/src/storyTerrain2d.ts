import type { ChapterDef, MapDef } from '@lb/content';
import { lanterns, trees } from '@lb/core';
import {worldSprite} from './worldSprite2d';

type Theme=ChapterDef['theme'];
type VisualTheme=Theme|'crystal';
const palette:Record<VisualTheme, readonly [string,string,string,string,string,string,string,string]>={
  meadow:['#5d8740','#82a04c','#6e7141','#9f8459','#777365','#b5aa93','#335d38','#8eb163'],
  winter:['#4d656d','#63818b','#374c55','#9aabac','#627b80','#b4c8cc','#35555e','#acced0'],
  crystal:['#263a56','#3b5574','#1c2c48','#84a8c3','#384c6c','#94c2da','#356e9f','#b0ebff'],
  ash:['#433438','#60433b','#422d2e','#82624b','#6d5148','#ad8774','#5e4a4b','#92716a'],
  swamp:['#30413a','#41554a','#34423c','#6f7461','#536254','#a3a587','#43604d','#758967'],
  desert:['#66503a','#806648','#54402d','#af885b','#8d7052','#ccb38a','#6c583e','#ab9774'],
};
type TileKind='ground'|'road'|'paving'|'water';
const patterns=new WeakMap<CanvasRenderingContext2D,Map<string,CanvasPattern|null>>();
function terrainPattern(c:CanvasRenderingContext2D,theme:VisualTheme,kind:TileKind){
  let cache=patterns.get(c);if(!cache){cache=new Map();patterns.set(c,cache);}
  const key=theme+':'+kind;if(cache.has(key))return cache.get(key)??null;
  if(typeof document==='undefined'||typeof DOMMatrix==='undefined'){cache.set(key,null);return null;}
  const tile=document.createElement('canvas');tile.width=128;tile.height=128;
  const g=tile.getContext('2d');if(!g){cache.set(key,null);return null;}
  const [base,light,edge,trail,stone,paving]=palette[theme];
  let seed=127+kind.length*101;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  g.fillStyle=kind==='ground'?base:kind==='road'?trail:kind==='water'?'#244b60':edge;g.fillRect(0,0,128,128);
  if(kind==='water'){
    g.lineWidth=1;for(let i=0;i<34;i++){const x=rand()*128,y=rand()*128,len=6+rand()*16;g.globalAlpha=.10+rand()*.15;g.strokeStyle=i%3?'#6b9cb2':'#162f40';g.beginPath();g.moveTo(x-len/2,y);g.quadraticCurveTo(x,y-2.2,x+len/2,y);g.stroke();}
  }else if(kind==='paving'){
    // Staggered flagstones stay inside the *existing* circular plaza; no new blockers.
    for(let row=-1;row<4;row++)for(let col=-1;col<5;col++){
      const x=col*32+(row&1?16:0),y=row*32;
      g.globalAlpha=1;g.fillStyle=stone;g.fillRect(x+.5,y+.5,31,31);
      g.globalAlpha=.07+rand()*.17;g.fillStyle=rand()>.5?paving:'#1c2424';g.fillRect(x+2,y+2,28,28);
      g.globalAlpha=.13;g.fillStyle=paving;g.fillRect(x+2,y+2,27,2);g.fillRect(x+2,y+4,2,24);
      g.globalAlpha=.14;g.fillStyle=edge;g.fillRect(x+3,y+28,27,2);g.fillRect(x+28,y+4,2,24);
      for(let n=0;n<5;n++){g.globalAlpha=.08;g.fillStyle=paving;g.fillRect(x+5+(rand()*20|0),y+5+(rand()*20|0),2,1);}
    }
  }else for(let i=0;i<(kind==='road'?240:185);i++){
    const x=rand()*128,y=rand()*128;g.globalAlpha=kind==='road'?.09+rand()*.22:.12+rand()*.26;
    g.fillStyle=i%4?(kind==='ground'?light:paving):edge;
    if(kind==='ground'){g.beginPath();g.ellipse(x,y,1+rand()*3,1+rand()*1.3,rand()*Math.PI,0,Math.PI*2);g.fill();}else g.fillRect(x|0,y|0,1+Math.floor(rand()*4),1+Math.floor(rand()*3));
  }
  g.globalAlpha=1;
  const pattern=c.createPattern(tile,'repeat');if(pattern&&typeof pattern.setTransform==='function'){
    pattern.setTransform(new DOMMatrix().scale((kind==='paving'?8:kind==='water'?12:10)/128));cache.set(key,pattern);return pattern;
  }cache.set(key,null);return null;
}
export function drawStoryGround(c:CanvasRenderingContext2D,m:MapDef,theme:Theme){
  const visual=m.crystals?'crystal':theme;const [base,,edge,trail,stone,paving]=palette[visual],half=m.size/2;
  if(!m.islands){
    c.fillStyle=terrainPattern(c,visual,'ground')??base;c.fillRect(-half,-half,m.size,m.size);
    c.lineCap=c.lineJoin='round';
    for(const gt of m.gates){
      c.beginPath();gt.road.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      c.lineWidth=4.5;c.strokeStyle=edge;c.stroke();c.lineWidth=3.8;c.strokeStyle=terrainPattern(c,visual,'road')??trail;c.stroke();
    }
  }
  c.fillStyle=terrainPattern(c,visual,'paving')??stone;c.strokeStyle=paving;c.lineWidth=.18;
  c.beginPath();c.arc(0,0,m.plazaRadius,0,Math.PI*2);c.fill();c.stroke();
  c.beginPath();c.arc(0,0,Math.max(.1,m.plazaRadius-.55),0,Math.PI*2);c.stroke();
}
/** The full pale ring is the healing zone; stone fountain art is confined to its centre. */
export function drawFountain2d(c:CanvasRenderingContext2D,m:MapDef){
 const {x,y,radius:r}=m.fountain;c.save();c.translate(x,y);
 c.fillStyle='rgba(90,170,255,.16)';c.strokeStyle='#7fc8e8aa';c.lineWidth=.13;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();
 const basin=Math.min(r*.72,2.6);if(worldSprite(c,'fountain',0,basin*.64,basin*1.85)){c.restore();return;}c.fillStyle='#16282a99';c.beginPath();c.ellipse(.16,.22,basin*1.07,basin*.97,0,0,Math.PI*2);c.fill();
 c.fillStyle='#878d84';c.strokeStyle='#364b50';c.lineWidth=.18;c.beginPath();c.arc(0,0,basin,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle='#35677e';c.strokeStyle='#a0d6dc';c.lineWidth=.12;c.beginPath();c.arc(0,0,basin*.79,0,Math.PI*2);c.fill();c.stroke();
 c.strokeStyle='#7bb9cd';c.lineWidth=.10;for(const k of [.43,.62]){c.beginPath();c.arc(0,0,basin*k,-.15,Math.PI*1.6);c.stroke();}
 c.fillStyle='#b9c3ba';c.strokeStyle='#4b6368';c.beginPath();c.arc(0,0,basin*.29,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle='#d9f4f6';c.beginPath();c.ellipse(-.08,-.13,basin*.13,basin*.08,0,0,Math.PI*2);c.fill();c.restore();
}
export function drawStoryObstacles(c:CanvasRenderingContext2D,m:MapDef,theme:Theme,hx:number,hy:number,wx:number,wy:number){
  const [,,,,,,deep,light]=palette[m.crystals?'crystal':theme];
  for(const {x,y,r} of m.crystals??[]){
    if(Math.abs(x-hx)>wx+r||Math.abs(y-hy)>wy+r)continue;
    c.save();c.translate(x,y);
    if(worldSprite(c,'ore',0,r*.7,2*r)){c.restore();continue;}
    c.fillStyle='#172a4895';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
    c.strokeStyle='#94dbea77';c.lineWidth=.10;c.stroke();
    const pts=[[-.8,-.12],[-.48,-.77],[.28,-.9],[.88,-.05],[.58,.72],[-.46,.68]];
    c.fillStyle='#4c86be';c.strokeStyle='#9ed9f2';c.lineWidth=.14;c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a*r,b*r):c.moveTo(a*r,b*r));c.closePath();c.fill();c.stroke();
    c.fillStyle='#b3efff';c.beginPath();c.moveTo(-.48*r,-.77*r);c.lineTo(.28*r,-.9*r);c.lineTo(.12*r,.10*r);c.lineTo(-.8*r,-.12*r);c.closePath();c.fill();
    c.fillStyle='#39639d';c.beginPath();c.moveTo(.12*r,.1*r);c.lineTo(.88*r,-.05*r);c.lineTo(.58*r,.72*r);c.closePath();c.fill();c.restore();
  }

  for(const tree of trees(m)){
    const {x,y,s,round}=tree;
    if(Math.abs(x-hx)>wx+2||Math.abs(y-hy)>wy+2)continue;
    const r=(round?1:.85)*s;
    c.save();c.translate(x,y);c.lineWidth=.10;
    if(theme==='meadow'&&!m.crystals){const alpha=Math.abs(hx-x)<r*1.25&&hy<y+r*.7&&hy>y-r*2.5?.55:1;const id=round?'oak':'pine';if(worldSprite(c,id,0,r*.65,r*2.15,alpha)){c.restore();continue;}}
    c.fillStyle='#17202192';c.beginPath();c.ellipse(.11,.14,r*1.13,r*.91,0,0,Math.PI*2);c.fill();
    c.fillStyle=deep;c.strokeStyle='#22292a';c.beginPath();
    if(theme==='ash'||theme==='desert'){
      c.moveTo(-r,-.15*r);c.lineTo(-.62*r,-.77*r);c.lineTo(.45*r,-.91*r);c.lineTo(r,.08*r);c.lineTo(.55*r,.78*r);c.lineTo(-.65*r,.65*r);c.closePath();
    }else c.arc(0,0,r,0,Math.PI*2);
    c.fill();c.stroke();
    c.fillStyle=light;c.globalAlpha=.78;
    c.beginPath();c.ellipse(-r*.17,-r*.23,r*.55,r*.36,-.4,0,Math.PI*2);c.fill();
    c.restore();
  }
  for(const p of lanterns(m)){
    if(Math.abs(p.x-hx)>wx+1||Math.abs(p.y-hy)>wy+1)continue;
    c.fillStyle='#3d3033';c.beginPath();c.arc(p.x,p.y,.35,0,Math.PI*2);c.fill();
    c.fillStyle='#f7cc85';c.beginPath();c.arc(p.x,p.y-.1,.19,0,Math.PI*2);c.fill();
  }
}

/** Detailed battlefield only; minimap retains its clear geometry silhouette. Every
 * island and footbridge follows the same ellipse, endpoints and width as collision. */
export function drawIslandArt2d(c:CanvasRenderingContext2D,m:MapDef){
 if(!m.islands)return;const h=m.size/2;c.save();
 c.fillStyle=terrainPattern(c,'swamp','water')??'#244b60';c.fillRect(-h,-h,m.size,m.size);
 for(const i of m.islands){
  c.fillStyle=terrainPattern(c,'swamp','ground')??'#506d49';c.strokeStyle='#a59973';c.lineWidth=1.1;
  c.beginPath();c.ellipse(i.x,i.y,i.rx,i.ry,0,0,Math.PI*2);c.fill();c.stroke();
  c.strokeStyle='#c1b88c80';c.lineWidth=.18;c.beginPath();c.ellipse(i.x,i.y,Math.max(.1,i.rx-.65),Math.max(.1,i.ry-.65),0,0,Math.PI*2);c.stroke();
 }
 for(const b of m.bridges??[]){
  const dx=b.to[0]-b.from[0],dy=b.to[1]-b.from[1],length=Math.hypot(dx,dy),half=b.width/2;
  if(length<=0||half<=0)continue;c.save();c.translate(b.from[0],b.from[1]);c.rotate(Math.atan2(dy,dx));
  c.fillStyle='#4d3d31';c.fillRect(0,-half-.35,length,b.width+.7);
  c.fillStyle='#bc955e';c.fillRect(0,-half,length,b.width);
  c.save();c.beginPath();c.rect(0,-half,length,b.width);c.clip();
  for(let x=0,i=0;x<length;x+=.9,i++){
   c.fillStyle=['#c39b66','#af8956','#c9a271','#b8905b'][i%4];c.fillRect(x,-half,.9,b.width);
   c.strokeStyle='#6d5038';c.lineWidth=.10;c.beginPath();c.moveTo(x,-half);c.lineTo(x,half);c.stroke();
   c.strokeStyle='#e1be8a80';c.lineWidth=.09;c.beginPath();c.moveTo(x+.13,-half+.13);c.lineTo(x+.13,half-.13);c.stroke();
  }
  c.fillStyle='#70543c';c.fillRect(0,-half,length,.18);c.fillRect(0,half-.18,length,.18);
  c.restore();c.restore();
 }
 c.restore();
}
