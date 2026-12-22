/** Orthographic camera-aligned cutaway: preserve the solid base and reveal
 * the vertical silhouette of the viewed unit only on foreground scenery. */
export interface SightPoint {x:number;y:number;z:number}
export interface SightCapsule extends SightPoint {radius:number;height:number}
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** CPU counterpart for geometric tests (the renderer uses the GLSL below). */
export function sightFade(p:SightPoint,localHeight:number,actor:SightCapsule,view:SightPoint){
 if(actor.radius<=0||localHeight<=.55)return 0;
 const dx=p.x-actor.x,dy=p.y-actor.y,dz=p.z-actor.z;
 if(Math.abs(dx)>24||Math.abs(dz)>24)return 0;
 const n=Math.hypot(view.x,view.y,view.z)||1,v={x:view.x/n,y:view.y/n,z:view.z/n};
 const vdot=dx*v.x+dy*v.y+dz*v.z;
 const along=Math.max(0,Math.min(actor.height,(dy-vdot*v.y)/Math.max(.01,1-v.y*v.y)));
 const yy=dy-along,depth=dx*v.x+yy*v.y+dz*v.z;
 if(depth<=.2)return 0;
 const side=Math.hypot(dx-depth*v.x,yy-depth*v.y,dz-depth*v.z);
 return (1-smooth(actor.radius*.65,actor.radius*1.28,side))*smooth(.55,.9,localHeight)*smooth(.2,.8,depth);
}
export interface SightStructure {x:number;z:number;radius:number;height:number}
/** A ray from the actor's lower body toward the camera intersects a standing
 * structure's bounding cylinder. A soft, whole-structure fade distinguishes
 * a character behind the roof from a character standing on the roof. */
export function sightObstructed(actor:SightCapsule,view:SightPoint,o:SightStructure){
 if(actor.radius<=0)return false;
 const dx=actor.x-o.x,dz=actor.z-o.z,rr=o.radius+actor.radius*.30;
 const a=view.x*view.x+view.z*view.z;
 if(a<1e-6||Math.abs(dx)>24||Math.abs(dz)>24)return false;
 const b=dx*view.x+dz*view.z,c=dx*dx+dz*dz-rr*rr,disc=b*b-a*c;
 if(disc<=0)return false;
 const enter=Math.max(.2,(-b-Math.sqrt(disc))/a),exit=(-b+Math.sqrt(disc))/a;
 return exit>enter&&actor.y+view.y*enter<o.height&&actor.y+view.y*exit>.55;
}
export const SCENERY_SIGHT_GLSL=`
uniform vec4 uHeroSight;
uniform vec4 uEnemySight;
uniform vec2 uSightHeight;
uniform vec3 uSightView;
uniform float uStructureFade;
varying float vLocalHeight;
float sightFade(vec3 p, vec4 actor, float height) {
  if (actor.w <= 0.0 || vLocalHeight <= 0.55) return 0.0;
  vec3 d = p - actor.xyz;
  if (abs(d.x) > 24.0 || abs(d.z) > 24.0) return 0.0;
  float vdot = dot(d, uSightView);
  float along = clamp((d.y - vdot * uSightView.y) / max(0.01, 1.0-uSightView.y*uSightView.y), 0.0, height);
  d.y -= along;
  float depth = dot(d, uSightView);
  if (depth <= 0.2) return 0.0;
  float side = length(d - depth*uSightView);
  return (1.0-smoothstep(actor.w*0.65,actor.w*1.28,side))*smoothstep(0.55,0.9,vLocalHeight)*smoothstep(0.2,0.8,depth);
}
float sightBayer2(vec2 p){ return mod(2.0*p.x+3.0*p.y,4.0); }
float sightDither(vec2 p){
  p=floor(p);
  return (4.0*sightBayer2(mod(p,2.0))+sightBayer2(mod(floor(p/2.0),2.0))+0.5)/16.0;
}
`;
export const SCENERY_SIGHT_DISCARD=`
float reveal=max(max(sightFade(vDW,uHeroSight,uSightHeight.x),sightFade(vDW,uEnemySight,uSightHeight.y)),uStructureFade*smoothstep(0.55,1.15,vLocalHeight));
if (sightDither(gl_FragCoord.xy) < reveal*0.875) discard;
`;
