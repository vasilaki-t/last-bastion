import type { ChapterDef, MapDef } from '@lb/content';
import { lanterns, trees } from '@lb/core';

type Theme=ChapterDef['theme'];
const palette:Record<Theme, readonly [string,string,string,string,string,string,string,string]>={
  meadow:['#29422e','#354c34','#4d442e','#87704c','#6f5c44','#ab9069','#315a40','#6e9361'],
  winter:['#4d656d','#63818b','#374c55','#9aabac','#627b80','#b4c8cc','#35555e','#acced0'],
  ash:['#433438','#60433b','#422d2e','#82624b','#6d5148','#ad8774','#5e4a4b','#92716a'],
  swamp:['#30413a','#41554a','#34423c','#6f7461','#536254','#a3a587','#43604d','#758967'],
  desert:['#66503a','#806648','#54402d','#af885b','#8d7052','#ccb38a','#6c583e','#ab9774'],
};
const patterns=new WeakMap<CanvasRenderingContext2D,Map<Theme,CanvasPattern>>();
function groundPattern(c:CanvasRenderingContext2D,theme:Theme){
  let cache=patterns.get(c);if(!cache){cache=new Map();patterns.set(c,cache);}
  const existing=cache.get(theme);if(existing)return existing;
  const tile=document.createElement('canvas');tile.width=128;tile.height=128;
  const g=tile.getContext('2d');if(!g||typeof DOMMatrix==='undefined')return null;
  const [base,light]=palette[theme];g.fillStyle=base;g.fillRect(0,0,128,128);
  let seed=127;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<125;i++){
    const x=rand()*128,y=rand()*128;g.globalAlpha=.10+rand()*.26;
    g.fillStyle=i%4?light:'#182822';
    g.fillRect(x|0,y|0,1+Math.floor(rand()*4),1+Math.floor(rand()*3));
  }
  const p=c.createPattern(tile,'repeat');if(p&&typeof p.setTransform==='function'){p.setTransform(new DOMMatrix().scale(10/128));cache.set(theme,p);return p;}return null;
}
export function drawStoryGround(c:CanvasRenderingContext2D,m:MapDef,theme:Theme){
  const [base,,edge,trail,stone,paving]=palette[theme],half=m.size/2;
  if(!m.islands){
    c.fillStyle=groundPattern(c,theme)??base;c.fillRect(-half,-half,m.size,m.size);
    c.lineCap=c.lineJoin='round';
    for(const gt of m.gates){
      c.beginPath();gt.road.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      c.lineWidth=4.5;c.strokeStyle=edge;c.stroke();c.lineWidth=3.8;c.strokeStyle=trail;c.stroke();
    }
  }
  c.fillStyle=stone;c.strokeStyle=paving;c.lineWidth=.18;
  c.beginPath();c.arc(0,0,m.plazaRadius,0,Math.PI*2);c.fill();c.stroke();
  c.beginPath();c.arc(0,0,m.plazaRadius-.55,0,Math.PI*2);c.stroke();
}
export function drawStoryObstacles(c:CanvasRenderingContext2D,m:MapDef,theme:Theme,hx:number,hy:number,wx:number,wy:number){
  const [,,,,,,deep,light]=palette[theme];
  for(const tree of trees(m)){
    const {x,y,s,round}=tree;
    if(Math.abs(x-hx)>wx+2||Math.abs(y-hy)>wy+2)continue;
    const r=(round?1:.85)*s;
    c.save();c.translate(x,y);c.lineWidth=.10;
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
