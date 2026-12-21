import type {Ability,EffectDef} from '@lb/content';
export type AimPoint={x:number;y:number};
export function storyClusterRadius(a:Ability):number|null{
  if(a.target!=='cluster')return null;
  const radii=(effects:readonly EffectDef[]):number[]=>effects.flatMap(f=>{
    if(f.type==='delayed')return radii(f.effects??[]);
    if(f.type!=='zone'&&f.type!=='damage_area'&&f.type!=='stun_area'&&f.type!=='slow_area')return [];
    return typeof f.radius==='number'&&Number.isFinite(f.radius)&&f.radius>0?[f.radius]:[];
  });
  const found=radii(a.effects??[]);
  return found.length?Math.max(...found):null;
}
