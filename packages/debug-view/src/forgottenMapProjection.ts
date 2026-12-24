import type {FlPoint} from '../../core/src/forgottenLands';
type MapSize={width:number;height:number};
export type MapProjection={width:number;height:number;w:number;h:number;sx:number;sy:number;camX:number;camY:number;dx:number;dy:number;mode:'world'|'map'|'mini'};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function regionProjection(map:MapSize,w:number,h:number,mode:MapProjection['mode'],hero:FlPoint,zoom=1):MapProjection{
 if(!Number.isInteger(map.width)||!Number.isInteger(map.height)||map.width<=0||map.height<=0||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw new Error('invalid map projection');
 const safeZoom=Number.isFinite(zoom)?clamp(zoom,.5,3):1;
 const z=mode==='world'?Math.max(14,Math.min(w/12,h/7)*safeZoom):mode==='mini'?Math.max(1,Math.min(w,h)-4)/Math.hypot(map.width,map.height):Math.min(w/map.width,h/map.height);
 const sx=z,sy=mode==='world'?z*.73:z,cols=w/sx,rows=h/sy;
 const camX=mode==='world'?clamp(hero.x+.5-cols/2,0,Math.max(0,map.width-cols)):0,camY=mode==='world'?clamp(hero.y+.5-rows/2,0,Math.max(0,map.height-rows)):0;
 const dx=Math.max(0,(w-map.width*sx)/2),dy=Math.max(0,(h-map.height*sy)/2);
 return {width:map.width,height:map.height,w,h,sx,sy,camX,camY,dx,dy,mode};
}
export const regionTileCenter=(v:MapProjection,p:FlPoint)=>({x:(p.x+.5-v.camX)*v.sx+v.dx,y:(p.y+.5-v.camY)*v.sy+v.dy});
export const regionTileRect=(v:MapProjection,p:FlPoint)=>({x:(p.x-v.camX)*v.sx+v.dx,y:(p.y-v.camY)*v.sy+v.dy,w:v.sx,h:v.sy});
export function regionPixelToTile(v:MapProjection,x:number,y:number):FlPoint|null{
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=v.w||y>=v.h)return null;
 if(v.mode==='mini'&&Math.hypot(x-v.w/2,y-v.h/2)>Math.min(v.w,v.h)/2)return null;
 const p={x:Math.floor(v.camX+(x-v.dx)/v.sx),y:Math.floor(v.camY+(y-v.dy)/v.sy)};return p.x>=0&&p.y>=0&&p.x<v.width&&p.y<v.height?p:null;
}
/** Supply actual CSS content box, without borders. */
export function regionClientTile(v:MapProjection,rect:{left:number;top:number;width:number;height:number},x:number,y:number){
 if(rect.width<=0||rect.height<=0)return null;return regionPixelToTile(v,(x-rect.left)*v.w/rect.width,(y-rect.top)*v.h/rect.height);
}
export function regionVisibleTiles(v:MapProjection,pad=1){return {x0:Math.max(0,Math.floor(v.camX-v.dx/v.sx)-pad),x1:Math.min(v.width,Math.ceil(v.camX+(v.w-v.dx)/v.sx)+pad),y0:Math.max(0,Math.floor(v.camY-v.dy/v.sy)-pad),y1:Math.min(v.height,Math.ceil(v.camY+(v.h-v.dy)/v.sy)+pad)}}
