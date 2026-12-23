import type {Ability,EffectDef} from '@lb/content';
export type AimPoint={x:number;y:number};
export function storyClusterRadius(a:Ability,level=1):number|null{
  if(a.target!=='cluster')return null;
  const radii=(effects:readonly EffectDef[]):number[]=>effects.flatMap(f=>{
    if(f.type==='delayed')return radii(f.effects??[]);
    if(f.type!=='zone'&&f.type!=='damage_area'&&f.type!=='stun_area'&&f.type!=='slow_area')return [];
    const r=Array.isArray(f.radius)?f.radius[Math.max(0,level-1)]:f.radius;
    return typeof r==='number'&&Number.isFinite(r)&&r>0?[r]:[];
  });
  const found=radii(a.effects??[]);
  return found.length?Math.max(...found):null;
}

export type AimDirection={range:number;halfAngle:number;halfWidth:number};
export function storyDirection(a:Ability,level:number):AimDirection|null{
  if(a.target!=='direction'||!Number.isInteger(level)||level<1)return null;
  const read=(v:unknown,otherwise=0)=>{
    const n=Array.isArray(v)?v[level-1]:v;
    return typeof n==='number'&&Number.isFinite(n)&&n>0?n:otherwise;
  };
  for(const e of a.effects??[]){
    if(e.type==='projectiles'){
      const range=read(e.range);if(!range)continue;
      const halfAngle=read(e.count,1)>1?read(e.spread)*Math.PI/360:0;
      return {range,halfAngle,halfWidth:read(e.hitRadius,.5)};
    }
    if(e.type==='dash'||e.type==='blink'||e.type==='hook'){
      const range=read(e.distance);if(range)return {range,halfAngle:0,halfWidth:read(e.width,e.type==='hook'?.8:e.type==='dash'?1:.32)};
    }
  }
  return null;
}

/** Ground-plane boundary of the real attack, projected by the 3D camera without inventing a screen-space circle. */
export function aimOutline(hero:AimPoint,target:AimPoint,radius:number,direction?:AimDirection):AimPoint[]{
  if(!direction)return Array.from({length:48},(_,i)=>{
    const a=i*Math.PI/24;return {x:target.x+Math.cos(a)*radius,y:target.y+Math.sin(a)*radius};
  });
  const {range,halfAngle,halfWidth}=direction,theta=Math.atan2(target.y-hero.y,target.x-hero.x);
  const dx=Math.cos(theta),dy=Math.sin(theta);
  if(halfAngle>0)return [hero,...Array.from({length:25},(_,i)=>{
    const a=theta-halfAngle+2*halfAngle*i/24;return {x:hero.x+Math.cos(a)*range,y:hero.y+Math.sin(a)*range};
  })];
  return [{x:hero.x-dy*halfWidth,y:hero.y+dx*halfWidth},
    {x:hero.x+dx*range-dy*halfWidth,y:hero.y+dy*range+dx*halfWidth},
    {x:hero.x+dx*range+dy*halfWidth,y:hero.y+dy*range-dx*halfWidth},
    {x:hero.x+dy*halfWidth,y:hero.y-dx*halfWidth}];
}

/** Resolve the same aim point as the engine from the current hero position, not the position when the drag started. */
export function aimTarget(hero:AimPoint,target:AimPoint,range:number,half?:number):AimPoint{
 const dx=target.x-hero.x,dy=target.y-hero.y,d=Math.hypot(dx,dy),k=d>range?range/d:1;
 const x=hero.x+dx*k,y=hero.y+dy*k;
 return half===undefined?{x,y}:{x:Math.max(-half,Math.min(half,x)),y:Math.max(-half,Math.min(half,y))};
}

/** The leap/charge has an additional area effect; modern expeditions place it
 * at the landing point, legacy modes place it at the cast origin. The actual
 * aimed dash travels its full range and clamps at the same map boundary. */
export function directionalImpact(a:Ability,level:number,raidAim:boolean,hero:AimPoint,target:AimPoint,half:number):{x:number;y:number;r:number}|null{
 if(a.id!=='berserk_leap'&&a.id!=='vera_wake')return null;
 const d=storyDirection(a,level);if(!d)return null;
 const effects=a.id==='berserk_leap'?a.effects?.find(e=>e.type==='delayed')?.effects:a.effects;
 const radii=(effects??[]).filter(e=>['damage_area','slow_area','stun_area'].includes(e.type)).map(e=>Array.isArray(e.radius)?e.radius[level-1]:e.radius??0);
 const r=Math.max(0,...radii);if(!r)return null;
 if(!raidAim)return {...hero,r};
 const theta=Math.atan2(target.y-hero.y,target.x-hero.x),clamp=(n:number)=>Math.max(-half,Math.min(half,n));
 return {x:clamp(hero.x+Math.cos(theta)*d.range),y:clamp(hero.y+Math.sin(theta)*d.range),r};
}
