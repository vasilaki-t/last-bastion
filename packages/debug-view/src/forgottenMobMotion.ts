import {ForgottenStepMotion,type MotionPoint} from './forgottenMotion';
/** Render-only tracking. Future large regions fall back to exact tiles beyond this bound. */
export const FL_MOB_MOTION_LIMIT=64;
type MobAnchor={readonly id:string;readonly p:MotionPoint};
type Entry={owner:MobAnchor;motion:ForgottenStepMotion;seen:number};
export class ForgottenMobMotion {
 private readonly entries=new Map<string,Entry>();
 private generation=0;
 get size(){return this.entries.size;}
 sync(mobs:readonly MobAnchor[],now:number,snap=false){
  const seen=++this.generation;
  for(const mob of mobs){
   let e=this.entries.get(mob.id);
   if(e&&e.owner!==mob){this.entries.delete(mob.id);e=undefined;}
   if(!e){
    if(this.entries.size>=FL_MOB_MOTION_LIMIT)continue;
    const motion=new ForgottenStepMotion();motion.reset(mob.p);
    e={owner:mob,motion,seen};this.entries.set(mob.id,e);
   }else{e.seen=seen;e.motion.sync(mob.p,now,snap);}
  }
  // The caller passes only currently alive, unlocked mobs. Never tween a respawn from a corpse.
  for(const [id,e] of this.entries)if(e.seen!==seen)this.entries.delete(id);
 }
 sample(now:number){for(const e of this.entries.values())e.motion.sample(now);}
 pointFor(mob:MobAnchor):MotionPoint{
  const e=this.entries.get(mob.id);return e?.owner===mob?e.motion.point:mob.p;
 }
 needsFrame(x:number,y:number,w:number,h:number){
  // Off-screen raid movement must not keep an otherwise still scene rendering at 30 FPS.
  for(const e of this.entries.values()){
   if(!e.motion.needsFrame)continue;
   const p=e.motion.point;
   if(p.x>=x-3&&p.x<=x+w+3&&p.y>=y-3&&p.y<=y+h+3)return true;
  }
  return false;
 }
 clear(){this.entries.clear();this.generation=0;}
}
