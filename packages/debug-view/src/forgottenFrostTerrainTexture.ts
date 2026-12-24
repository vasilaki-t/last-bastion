import {FROST_MOUNTAINS_MAP as map} from '../../core/src/forgottenFrostMountainsMap';
import type {FlTerrain} from '../../core/src/forgottenLands';
type RGB=readonly [number,number,number];
const colors:Record<FlTerrain,RGB>={grass:[211,225,231],forest:[151,177,195],road:[161,155,140],water:[41,79,121],rock:[88,108,127],ruin:[132,147,157],bridge:[142,120,100],cliff:[83,104,125]};
const hard=(t:FlTerrain)=>t==='rock'||t==='cliff';
const wet=(t:FlTerrain)=>t==='water'||t==='bridge';
const hash=(x:number,y:number)=>{let v=Math.imul(x+77,374761393)+Math.imul(y+312,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
const smooth=(v:number)=>v*v*(3-2*v),noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;};
/** Static texture only: each pixel belongs to its actual map tile. No geometry or hitboxes. */
export function renderFrostTerrainTexture(n=26):Uint8ClampedArray{
 const width=map.width*n,height=map.height*n,data=new Uint8ClampedArray(width*height*4);
 const tiles=Array.from({length:map.height},(_,y)=>Array.from({length:map.width},(_,x)=>map.terrain({x,y})));
 const tile=(x:number,y:number)=>tiles[Math.max(0,Math.min(map.height-1,y))][Math.max(0,Math.min(map.width-1,x))];
 const exposed=(x:number,y:number)=>!hard(tile(x,y));
 for(let py=0;py<height;py++)for(let px=0;px<width;px++){
  const x=px/n,y=py/n,tx=Math.floor(x),ty=Math.floor(y),t=tile(tx,ty),a=(px+py*width)*4,fx=x-tx,fy=y-ty;
  const fine=noise(x*5.5,y*5.5),grain=hash(px,py),broad=noise(x*1.1,y*1.1);
  let rr=0,gg=0,bb=0,weight=0;
  // Keep the prior water and bridge branch exactly, including bank and glint.
  if(wet(t)){
   const cc=colors.water;rr=cc[0];gg=cc[1];bb=cc[2];weight=1;let edge=1;
   if(!wet(tile(tx-1,ty)))edge=Math.min(edge,x-tx);if(!wet(tile(tx+1,ty)))edge=Math.min(edge,tx+1-x);if(!wet(tile(tx,ty-1)))edge=Math.min(edge,y-ty);if(!wet(tile(tx,ty+1)))edge=Math.min(edge,ty+1-y);
   const bank=Math.max(0,1-edge/.24+noise(x*8,y*8)*.24-.12);rr+=bank*26;gg+=bank*24;bb+=bank*16;if(edge>.08&&edge<.15){rr+=13;gg+=22;bb+=32;}
   const v=(broad-.5)*24+(fine-.5)*16+(grain-.5)*13+(t==='water'?Math.sin(y*19+Math.sin(x*2.6)*1.3)*4:0);
   data[a]=rr+v;data[a+1]=gg+v;data[a+2]=bb+v;data[a+3]=255;continue;
  }
  const warpX=x+(noise(x*1.8,y*1.8)-.5)*.3,warpY=y+(noise(x*1.8+11,y*1.8)-.5)*.3;
  // Keep hard cliff boundaries distinct; never blend them into snow or roads.
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const tt=tile(tx+dx,ty+dy);if(hard(tt)!==hard(t)||wet(tt)||(tt==='road')!==(t==='road'))continue;
   const d=Math.hypot(warpX-(tx+dx+.5),warpY-(ty+dy+.5));if(d>1.15)continue;const w=(1.15-d)**2,cc=colors[tt];rr+=cc[0]*w;gg+=cc[1]*w;bb+=cc[2]*w;weight+=w;
  }
  if(!weight){const cc=colors[t];rr=cc[0];gg=cc[1];bb=cc[2];weight=1;}
  let v=(broad-.5)*(hard(t)?9:15)+(fine-.5)*(hard(t)?12:9)+(grain-.5)*(hard(t)?8:5);
  if(hard(t)){
   // Broad angular strata use world coordinates, not repeated per-cell triangles.
   // Quantized, warped noise creates coherent rock slabs across adjoining hard tiles.
   const nx=x+(noise(x*.7,y*.9)-.5)*.65,ny=y+(noise(x*.9+12,y*.7)-.5)*.5;
   const strata= noise(nx*1.3+ny*.52,ny*.75),fracture=noise(nx*3.1,ny*1.7);
   v+=(Math.floor(strata*6)-2.5)*8+(fracture-.5)*12;
   if(Math.abs(strata*6-Math.round(strata*6))<.10)v-=7;
   if(exposed(tx,ty-1))v+=Math.max(0,1-fy/.29)*36;
   if(exposed(tx-1,ty))v+=Math.max(0,1-fx/.19)*17;
   if(exposed(tx,ty+1))v-=Math.max(0,1-(1-fy)/.36)*31;
   if(exposed(tx+1,ty))v-=Math.max(0,1-(1-fx)/.22)*15;
   if(t==='cliff'&&exposed(tx,ty-1)&&fy<.075+noise(x*6,y*4)*.055)v+=42;
  }else if(t==='road'){
   let edge=1;
   if(tile(tx-1,ty)!=='road')edge=Math.min(edge,fx);if(tile(tx+1,ty)!=='road')edge=Math.min(edge,1-fx);
   if(tile(tx,ty-1)!=='road')edge=Math.min(edge,fy);if(tile(tx,ty+1)!=='road')edge=Math.min(edge,1-fy);
   // Blend only the interior lip of actual road cells with adjoining snow, leaving
   // a recognisable warm path and avoiding square, checkerboard-like edge seams.
   const lip=Math.max(0,1-edge/(.16+noise(x*4,y*4)*.08))*.52;
   if(lip>0){rr=rr*(1-lip)+colors.grass[0]*weight*lip;gg=gg*(1-lip)+colors.grass[1]*weight*lip;bb=bb*(1-lip)+colors.grass[2]*weight*lip;}
   if(edge>=.08&&edge<.18)v-=5;
   v+=(noise(x*9,y*9)-.5)*9;
  }else{
   // Shadows remain wholly inside receiving tiles; not new obstructions.
   if(hard(tile(tx,ty-1)))v-=Math.max(0,1-fy/.28)*26;
   if(hard(tile(tx-1,ty)))v-=Math.max(0,1-fx/.16)*13;
   if(t==='grass'&&grain>.992&&fine>.57)v+=9;
  }
  data[a]=rr/weight+v;data[a+1]=gg/weight+v;data[a+2]=bb/weight+v;data[a+3]=255;
 }
 return data;
}
