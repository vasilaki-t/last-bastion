type Point={x:number;y:number};
type Box={left:number;top:number;width:number;height:number};
export function storyMapPoint<T extends Point>(cx:number,cy:number,box:Box,size:number,markers:readonly T[]){
 if(!(size>0&&box.width>0&&box.height>0&&Number.isFinite(cx)&&Number.isFinite(cy)))return null;
 const sx=Math.max(0,Math.min(box.width,cx-box.left)),sy=Math.max(0,Math.min(box.height,cy-box.top));
 const half=size/2,x=sx/box.width*size-half,y=sy/box.height*size-half;
 const radius=Math.min(12,Math.max(8,Math.min(box.width,box.height)*.11));
 let snapped:T|null=null,best=radius+1e-8;
 for(const marker of markers){
   const gap=Math.hypot((marker.x+half)/size*box.width-sx,(marker.y+half)/size*box.height-sy);
   if(gap<best){snapped=marker;best=gap;}
 }
 return {x:snapped?.x??x,y:snapped?.y??y,marker:snapped};
}

// Make small shop symbols a little larger on small screens, but never make
// unpainted ground clickable as a shop. Use the same geometry for draw and hit.
export function minimapShopHalf(canvasSize:number,mapSize:number,displaySize:number){
 return Math.max(3,2.5*canvasSize/mapSize,2.5*canvasSize/Math.max(1,displaySize));
}
export function minimapShopPick<T extends Point>(x:number,y:number,markers:readonly T[],half:number){
 let best:T|undefined,d=Infinity;
 for(const marker of markers){
  const dx=Math.abs(x-marker.x),dy=Math.abs(y-marker.y);
  if(dx>half+.5||dy>half+.5)continue; // include the visible 1px outline
  const gap=Math.hypot(dx,dy);if(gap<d){best=marker;d=gap;}
 }
 return best;
}
