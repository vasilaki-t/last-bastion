type Point={x:number;y:number};
type Box={left:number;top:number;width:number;height:number};
type MarkerGeometry={canvasSize:number;displaySize:number;numberedSite?:boolean};
export function storyMarkerRadius(geometry:MarkerGeometry,numbered:boolean){
 return Math.max(numbered?7.5:5,(numbered?4.2:3.4)*geometry.canvasSize/Math.max(1,geometry.displaySize));
}
export function storyMapPoint<T extends Point&{label?:string}>(cx:number,cy:number,box:Box,size:number,markers:readonly T[],geometry:MarkerGeometry={canvasSize:160,displaySize:Math.min(box.width,box.height)}){
 if(!(size>0&&box.width>0&&box.height>0&&Number.isFinite(cx)&&Number.isFinite(cy)))return null;
 const sx=Math.max(0,Math.min(box.width,cx-box.left)),sy=Math.max(0,Math.min(box.height,cy-box.top));
 const half=size/2,x=sx/box.width*size-half,y=sy/box.height*size-half;
 let snapped:T|null=null,best=Infinity;
 for(const marker of markers){
   const dx=Math.abs((marker.x-x)*geometry.canvasSize/size),dy=Math.abs((marker.y-y)*geometry.canvasSize/size);
   const numbered=!!geometry.numberedSite&&marker.label==='site',radius=storyMarkerRadius(geometry,numbered);
   const gap=Math.hypot(dx,dy);
   // Diamond's 2px mitered outline reaches sqrt(2) beyond its axis.
   if((numbered?gap<=radius+1:dx+dy<=radius+Math.SQRT2)&&gap<best){snapped=marker;best=gap;}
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
