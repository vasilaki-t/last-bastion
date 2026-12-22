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
