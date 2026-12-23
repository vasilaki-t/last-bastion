/** Presentation only: one cardinal simulation step, never a game-state change. */
export type MotionPoint={x:number;y:number};
export class ForgottenStepMotion {
 readonly point:MotionPoint={x:0,y:0};
 private fromX=0;private fromY=0;private toX=0;private toY=0;private start=0;
 private initialized=false;private moving=false;
 constructor(private readonly duration=110){}
 reset(p:MotionPoint){this.initialized=true;this.moving=false;this.fromX=this.toX=this.point.x=p.x;this.fromY=this.toY=this.point.y=p.y;}
 /** Restart from the previous logical tile, not a partially animated diagonal. */
 sync(p:MotionPoint,now:number,snap=false){
  if(!this.initialized||snap){this.reset(p);return;}
  if(p.x!==this.toX||p.y!==this.toY){
   if(Math.abs(p.x-this.toX)+Math.abs(p.y-this.toY)!==1){this.reset(p);return;}
   this.fromX=this.toX;this.fromY=this.toY;this.toX=p.x;this.toY=p.y;this.start=now;this.moving=true;
  }
  this.sample(now);
 }
 sample(now:number){
  if(!this.moving)return;
  const t=Math.min(1,Math.max(0,(now-this.start)/this.duration));
  // Mild easing, no overshoot; endpoint remains the exact real tile.
  const k=t*t*(3-2*t);this.point.x=this.fromX+(this.toX-this.fromX)*k;this.point.y=this.fromY+(this.toY-this.fromY)*k;
  if(t===1){this.point.x=this.toX;this.point.y=this.toY;this.moving=false;}
 }
 get needsFrame(){return this.moving;}
}
