import {FL_WIDTH,FL_HEIGHT,flTerrain,type FlPoint} from '../../core/src/forgottenLands';
const hash=(x:number,y:number)=>{let h=Math.imul(x+73,374761393)^Math.imul(y+127,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
const wet=(p:FlPoint)=>{const t=flTerrain(p);return t==='water'||t==='bridge';};
type Surface={p:FlPoint;left:number;right:number;top:number;bottom:number;phase:number;band:0|1};
/** Static descriptors only on true water; extra inset keeps glints off the shoreline's actual wet-stone shelf. */
export const GREEN_WATER_SURFACES:readonly Surface[]=Object.freeze(Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat().filter(p=>flTerrain(p)==='water'&&hash(p.x,p.y)>.24).map(p=>Object.freeze({
 p:Object.freeze(p),left:wet({x:p.x-1,y:p.y})?.13:.36,right:wet({x:p.x+1,y:p.y})?.87:.64,
 top:wet({x:p.x,y:p.y-1})?.13:.36,bottom:wet({x:p.x,y:p.y+1})?.87:.64,
 phase:hash(p.x*7,p.y*13)*Math.PI*2,band:(hash(p.x*31,p.y*11)>.58?1:0) as 0|1
})));
/** Presentation time only; frozen while paused, hidden, modal or reduced motion. Never saved. */
export class GreenWaterClock{
 private elapsed=0;private last:number|null=null;private frozen=true;
 reset(){this.elapsed=0;this.last=null;this.frozen=true;}
 sample(now:number,freeze:boolean){
  if(!Number.isFinite(now))return this.elapsed;
  if(!freeze&&!this.frozen&&this.last!==null)this.elapsed=(this.elapsed+Math.max(0,Math.min(200,now-this.last)))%12000;
  this.last=now;this.frozen=freeze;return this.elapsed;
 }
}
export type GreenWaterGlint={a:FlPoint;b:FlPoint;c:FlPoint};
/** Short low-contrast glints slowly drift entirely within each polygonal water tile. */
export function greenWaterGlint(s:Surface,elapsed:number):GreenWaterGlint{
 const phase=elapsed/12000*Math.PI*2+s.phase,spanX=s.right-s.left,spanY=s.bottom-s.top;
 const length=spanX*(.48+.07*Math.sin(phase*2+s.phase)),cx=s.left+spanX*(.5+.10*Math.sin(phase)),cy=s.top+spanY*(.5+.18*Math.cos(phase*2+s.phase));
 return {a:{x:s.p.x+cx-length/2,y:s.p.y+cy},b:{x:s.p.x+cx,y:s.p.y+cy-spanY*.065},c:{x:s.p.x+cx+length/2,y:s.p.y+cy+spanY*.018}};
}
type View={x:number;y:number;scale:number;scaleY:number;w:number;h:number};
type GlintPaint=Pick<CanvasRenderingContext2D,'save'|'restore'|'beginPath'|'moveTo'|'quadraticCurveTo'|'stroke'|'strokeStyle'|'lineWidth'|'lineCap'>;
export type GreenWaterPaintStats={visited:number;glints:number;strokes:number};
/** At most two batched strokes on the existing world render, no separate RAF, texture, or full-map animation. */
export function paintGreenWaterSurface(c:GlintPaint,v:View,elapsed:number,reduced:boolean):GreenWaterPaintStats{
 const stats={visited:0,glints:0,strokes:0};
 if(reduced||!Number.isFinite(elapsed)||v.scale<12||v.scaleY<8||v.w<=0||v.h<=0)return stats;
 const right=v.x+v.w/v.scale,bottom=v.y+v.h/v.scaleY,sets:[Surface[],Surface[]]=[[],[]];
 for(const s of GREEN_WATER_SURFACES){stats.visited++;if(s.p.x+1<=v.x||s.p.x>=right||s.p.y+1<=v.y||s.p.y>=bottom)continue;sets[s.band].push(s);}
 if(!sets[0].length&&!sets[1].length)return stats;
 c.save();c.lineWidth=Math.max(.55,v.scale*.018);c.lineCap='round';
 for(let band=0;band<2;band++){const list=sets[band];if(!list.length)continue;
  c.strokeStyle=band?'#d0f1e850':'#9edbdc38';c.beginPath();
  for(const s of list){const {a,b,c:point}=greenWaterGlint(s,elapsed);c.moveTo((a.x-v.x)*v.scale,(a.y-v.y)*v.scaleY);c.quadraticCurveTo((b.x-v.x)*v.scale,(b.y-v.y)*v.scaleY,(point.x-v.x)*v.scale,(point.y-v.y)*v.scaleY);stats.glints++;}
  c.stroke();stats.strokes++;
 }
 c.restore();return stats;
}
