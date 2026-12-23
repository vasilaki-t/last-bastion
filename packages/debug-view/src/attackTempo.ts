/** A new overlapping warning gets a reaction window, never a free dodge or damage change. */
export type Telegraph={x:number;y:number;r:number;k:number};
export function overlappingWarning(marks:readonly Telegraph[],x:number,y:number,r:number,ready=false){
 return marks.some(m=>Math.hypot(m.x-x,m.y-y)<=m.r+r&&(ready||m.k<1));
}
type Sample={enabled:boolean;playing:boolean;solo:boolean;alive:boolean;danger:boolean;tick:number;dt:number;speed:number};
export class AttackTempo{
 private game:object|null=null;
 private latched=false;
 private marked=false;
 private clearSince:number|null=null;
 reset(){this.game=null;this.latched=false;this.marked=false;this.clearSince=null;}
 dismiss(){this.marked=false;}
 get active(){return this.marked;}
 sample(game:object,s:Sample):boolean{
  if(this.game!==game){this.reset();this.game=game;}
  if(!s.enabled||!s.playing||!s.solo||!s.alive){this.reset();return false;}
  if(!s.danger){
   this.clearSince??=s.tick;
   if((s.tick-this.clearSince)*s.dt>=.5){this.latched=false;this.marked=false;}
   return false;
  }
  this.clearSince=null;if(this.latched)return false;
  this.latched=true;if(s.speed<=1)return false;
  this.marked=true;return true;
 }
}
