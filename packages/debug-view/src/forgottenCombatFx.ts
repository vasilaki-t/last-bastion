import type {MotionPoint} from './forgottenMotion';
export const COMBAT_FX_MS=900,IMPACT_MS=240,COMBAT_FX_LIMIT=40;
export type CombatHit={x:number;y:number;amount:number;hero:boolean;at:number;lane:number};
/** Ephemeral feedback only. Never part of save data or simulation. */
export class ForgottenCombatFx {
 readonly hits:CombatHit[]=[];
 private serial=0;
 add(p:MotionPoint,amount:number,hero:boolean,now:number){
  if(!Number.isFinite(amount)||amount<=0)return;
  const lane=(this.serial++%3-1)*.24;
  if(this.hits.length>=COMBAT_FX_LIMIT)this.hits.shift();
  this.hits.push({x:p.x,y:p.y,amount:Math.ceil(amount),hero,at:now,lane});
 }
 prune(now:number){
  let n=0;
  while(n<this.hits.length&&now-this.hits[n].at>=COMBAT_FX_MS)n++;
  if(n)this.hits.splice(0,n);
 }
 clear(){this.hits.length=0;this.serial=0;}
}
export type HitMotion={rise:number;drift:number;alpha:number;impact:number};
export function sampleCombatHit(hit:CombatHit,now:number,reduced:boolean,out:HitMotion){
 const age=Math.max(0,now-hit.at),t=Math.min(1,age/COMBAT_FX_MS);
 // Smooth short upward rise, hold readable contrast for the first 55%.
 out.rise=reduced?0:(1-(1-t)*(1-t))*.9;
 out.drift=hit.lane*(reduced?1:t*.35+1);
 out.alpha=reduced?(t<1?1:0):Math.min(1,(1-t)/.45);
 out.impact=reduced?0:Math.max(0,1-age/IMPACT_MS);
}
