/** Presentational ground contact; sprite anchors, hitboxes and game map are unchanged. */
export type GreenShadowProfile='building'|'actor'|'plant'|'rock'|'prop'|'floating'|'none';
const buildings=new Set(['bastion','hut','stall','mine','tent','arch','watchtower']);
const actors=new Set(['hero','elder','smith','scout','merchant','miner','wolf','boar','goblin','brute','guardian','king','rootMonster']);
const plants=new Set(['pine','oak','firCluster','broadleaf','shrub']);
const rocks=new Set(['mossCliff','rock']);
export function greenShadowProfile(name:string):GreenShadowProfile{
 if(name==='bridge'||name==='waterfall'||name==='flowers')return 'none';
 if(name==='spirit')return 'floating';
 if(buildings.has(name))return 'building';if(actors.has(name))return 'actor';if(plants.has(name))return 'plant';if(rocks.has(name))return 'rock';return 'prop';
}
const profiles:Record<Exclude<GreenShadowProfile,'none'>,[number,number,number,number,number]>={
 building:[.82,.48,.12,.29,.94],actor:[.66,.30,.055,.28,.90],plant:[.76,.40,.12,.27,.78],rock:[.75,.36,.08,.27,.84],prop:[.70,.31,.055,.27,.79],floating:[.51,.20,.045,.28,.34]
};
export type GreenContactShadow={x:number;y:number;w:number;h:number;alpha:number;footX:number;footY:number};
/** Position from projected sprite anchor and existing sprite width. The art baseline is anchor + .25 tile; the contact lobe lands at that baseline. Cull offscreen shadows before queueing. */
export function greenContactShadowPlan(name:string,x:number,y:number,z:number,spriteWidth:number,viewportW:number,viewportH:number,fade=1):GreenContactShadow|null{
 const profile=greenShadowProfile(name);if(profile==='none'||![x,y,z,spriteWidth,viewportW,viewportH,fade].every(Number.isFinite)||z<=0||spriteWidth<=0||viewportW<=0||viewportH<=0||fade<=0)return null;
 const [width,height,dx,dy,opacity]=profiles[profile],w=spriteWidth*width,h=z*height,sx=x+z*dx-w/2,sy=y+z*dy-h/2;
 if(sx+w<=0||sy+h<=0||sx>=viewportW||sy>=viewportH)return null;
 return {x:sx,y:sy,w,h,alpha:opacity*Math.min(1,fade),footX:x,footY:y};
}
/** Small shared cached stamp: directional ambient lobe plus darker local contact, not an opaque disk. */
export function makeGreenContactShadowStamp():HTMLCanvasElement{
 const cv=document.createElement('canvas');cv.width=96;cv.height=64;const c=cv.getContext('2d')!;
 const lobe=(cx:number,cy:number,rx:number,ry:number,stops:readonly [number,string][])=>{
  c.save();c.translate(cx,cy);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);for(const [n,color] of stops)g.addColorStop(n,color);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 };
 lobe(49,33,47,30,[[0,'rgba(12,23,19,.40)'],[.48,'rgba(16,28,22,.29)'],[.78,'rgba(18,33,24,.10)'],[1,'rgba(18,33,24,0)']]);
 lobe(40,27,25,16,[[0,'rgba(8,17,14,.64)'],[.44,'rgba(10,20,16,.39)'],[.82,'rgba(11,23,17,.09)'],[1,'rgba(11,23,17,0)']]);
 return cv;
}
type ShadowPaint={save():void;restore():void;drawImage(image:CanvasImageSource,x:number,y:number,w:number,h:number):void;globalAlpha:number};
/** One batched ground pass before any scene sprite or text, one cached stamp draw per visible sprite. */
export function paintGreenContactShadows(c:ShadowPaint,stamp:CanvasImageSource,shadows:readonly GreenContactShadow[]){
 if(!shadows.length)return 0;c.save();for(const s of shadows){c.globalAlpha=s.alpha;c.drawImage(stamp,s.x,s.y,s.w,s.h);}c.restore();return shadows.length;
}
