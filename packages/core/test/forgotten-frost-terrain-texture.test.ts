import {it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {FROST_MOUNTAINS_MAP as map} from '../src/forgottenFrostMountainsMap';
import {renderFrostTerrainTexture} from '../../debug-view/src/forgottenFrostTerrainTexture';
const hash=(x:number,y:number)=>{let v=Math.imul(x+77,374761393)+Math.imul(y+312,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
const smooth=(v:number)=>v*v*(3-2*v),noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;};
const tile=(x:number,y:number)=>map.terrain({x:Math.max(0,Math.min(map.width-1,x)),y:Math.max(0,Math.min(map.height-1,y))});
const wet=(x:number,y:number)=>['water','bridge'].includes(tile(x,y));
it('preserves all actual water/bridge pixels from the prior texture, with deterministic opaque dry terrain',()=>{
 const n=26,w=map.width*n,h=map.height*n,data=renderFrostTerrainTexture(n),same=renderFrostTerrainTexture(n);
 const digest=(a:Uint8ClampedArray)=>createHash('sha256').update(a).digest('hex');
 expect(digest(data)).toBe(digest(same));expect(data.length).toBe(w*h*4);
 let checked=0,opaque=true;const expected=new Uint8ClampedArray(4);
 for(let py=0;py<h;py++)for(let px=0;px<w;px++){
  const x=px/n,y=py/n,tx=Math.floor(x),ty=Math.floor(y),t=tile(tx,ty),a=(px+py*w)*4;opaque=opaque&&data[a+3]===255;
  if(!wet(tx,ty))continue;
  let edge=1;if(!wet(tx-1,ty))edge=Math.min(edge,x-tx);if(!wet(tx+1,ty))edge=Math.min(edge,tx+1-x);if(!wet(tx,ty-1))edge=Math.min(edge,y-ty);if(!wet(tx,ty+1))edge=Math.min(edge,ty+1-y);
  const bank=Math.max(0,1-edge/.24+noise(x*8,y*8)*.24-.12),glint=edge>.08&&edge<.15;
  const v=(noise(x*1.1,y*1.1)-.5)*24+(noise(x*5.5,y*5.5)-.5)*16+(hash(px,py)-.5)*13+(t==='water'?Math.sin(y*19+Math.sin(x*2.6)*1.3)*4:0);
  expected[0]=41+bank*26+(glint?13:0)+v;expected[1]=79+bank*24+(glint?22:0)+v;expected[2]=121+bank*16+(glint?32:0)+v;expected[3]=255;
  if(data[a]!==expected[0]||data[a+1]!==expected[1]||data[a+2]!==expected[2]||data[a+3]!==expected[3])throw Error('Changed wet pixel '+px+','+py);
  checked++;
 }
 expect(checked).toBeGreaterThan(20000);expect(opaque).toBe(true);
 const mean=(sample:string)=>{let sum=0,count=0;for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++)if(tile(x,y)===sample){const i=((y*n+13)*w+x*n+13)*4;sum+=(data[i]+data[i+1]+data[i+2])/3;count++;}return sum/count;};
 // Visible separation should be real, not washed into neighboring materials.
 expect(mean('grass')-mean('cliff')).toBeGreaterThan(70);
 expect(mean('grass')-mean('road')).toBeGreaterThan(35);
 expect(mean('grass')-mean('forest')).toBeGreaterThan(25);
});
