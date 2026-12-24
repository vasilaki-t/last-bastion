import type {FlPoint,FlTerrain} from '../../core/src/forgottenLands';
type TileMap<G>={terrain:(p:FlPoint)=>FlTerrain;walkable:(p:FlPoint,g:ReadonlySet<G>)=>boolean;trunk:(p:FlPoint)=>boolean;bridgeAxis:'x'|'y'};
export type RegionTileDecor={terrain:FlTerrain;blocked:boolean;trunk:boolean;locked:boolean;bridge?:{axis:'x'|'y';railA:boolean;railB:boolean}};
export function regionTileDecor<G>(m:TileMap<G>,p:FlPoint,gates:ReadonlySet<G>,allGates:ReadonlySet<G>):RegionTileDecor{
 const terrain=m.terrain(p),trunk=m.trunk(p),blocked=!m.walkable(p,gates),locked=blocked&&m.walkable(p,allGates);
 if(terrain!=='bridge')return {terrain,blocked,trunk,locked};
 const axis=m.bridgeAxis,a=axis==='y'?{x:p.x-1,y:p.y}:{x:p.x,y:p.y-1},b=axis==='y'?{x:p.x+1,y:p.y}:{x:p.x,y:p.y+1};
 return {terrain,blocked,trunk,locked,bridge:{axis,railA:m.terrain(a)!=='bridge',railB:m.terrain(b)!=='bridge'}};
}
type Rect={x:number;y:number;w:number;h:number};
type DeckPaint=Pick<CanvasRenderingContext2D,'fillStyle'|'fillRect'>;
export function paintRegionDeck(c:DeckPaint,r:Rect,b:NonNullable<RegionTileDecor['bridge']>,mini=false){
 const {x,y,w,h}=r;c.fillStyle=mini?'#ad8b56':'#54402e';c.fillRect(x,y,w,h);if(mini||Math.min(w,h)<5)return;
 c.fillStyle='#9d7946';for(let i=0;i<5;i++){const a=i*.2+.02;if(b.axis==='y')c.fillRect(x,y+h*a,w,h*.16);else c.fillRect(x+w*a,y,w*.16,h)}
 c.fillStyle='#c5aa77';if(b.axis==='y'){if(b.railA)c.fillRect(x,y,w*.07,h);if(b.railB)c.fillRect(x+w*.93,y,w*.07,h)}else{if(b.railA)c.fillRect(x,y,w,h*.07);if(b.railB)c.fillRect(x,y+h*.93,w,h*.07)}
}
export type RegionMapLabel={id:string;p:FlPoint;text:string;priority:number};
export function regionMapLabels(labels:readonly RegionMapLabel[],project:(p:FlPoint)=>FlPoint,measure:(s:string)=>number,w:number,h:number,font:number,maxLabels=12){
 const placed:{id:string;text:string;x:number;y:number;left:number;right:number;top:number;bottom:number}[]=[];
 for(const l of [...labels].sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id))){if(placed.length>=maxLabels)break;const at=project(l.p),tw=measure(l.text)+6,th=font+4;if(tw>w||th>h)continue;
  const x=Math.max(tw/2,Math.min(w-tw/2,at.x));for(const dy of [-font-4,6,-2*(font+4),font+8]){const y=at.y+dy,left=x-tw/2,right=x+tw/2,top=y-th,bottom=y;if(top<0||bottom>h||placed.some(p=>left<p.right&&right>p.left&&top<p.bottom&&bottom>p.top))continue;placed.push({id:l.id,text:l.text,x,y,left,right,top,bottom});break;}}
 return placed;
}
