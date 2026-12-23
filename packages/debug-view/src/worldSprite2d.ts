import {FORGOTTEN_ART,type ForgottenSprite} from './forgottenArt';

/** Shared original RPG art; only a visual layer. Geometry/targets remain unchanged. */
const art=new Map<ForgottenSprite,HTMLImageElement>();
export function worldSprite(c:CanvasRenderingContext2D,id:ForgottenSprite,x:number,y:number,width:number,alpha=1):boolean{
 if(typeof Image==='undefined')return false;
 let img=art.get(id);
 if(!img){const src=FORGOTTEN_ART[id];if(!src)return false;img=new Image();img.src=src;art.set(id,img);}
 if(!img.complete||!img.naturalWidth)return false;
 const h=width*img.naturalHeight/img.naturalWidth;
 c.save();c.globalAlpha*=alpha;c.drawImage(img,x-width/2,y-h,width,h);c.restore();return true;
}
