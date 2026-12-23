type Sample={enabled:boolean;playing:boolean;solo:boolean;alive:boolean;opening:boolean;danger:boolean;speed:number};
export type OpeningTempoAction={speed:number;kind:'slow'|'resume'};
/** Presentation-only reaction window: restore the prior speed only if this
 * controller owns the temporary slowdown, no danger appeared, and no manual override. */
export class OpeningTempo{
 private game:object|null=null;
 private latched=false;
 private prior:number|null=null;
 get active(){return this.prior!==null;}
 reset(){this.game=null;this.latched=false;this.prior=null;}
 dismiss(){this.prior=null;this.latched=true;}
 sample(game:object,s:Sample):OpeningTempoAction|null{
  if(this.game!==game){this.reset();this.game=game;}
  if(!s.playing||!s.solo||!s.alive){this.reset();return null;}
  if(s.danger){this.prior=null;this.latched=s.opening;return null;}
  if(!s.enabled||!s.opening){
   const speed=this.prior;this.prior=null;this.latched=false;
   return speed!==null&&s.speed===1?{speed,kind:'resume'}:null;
  }
  if(this.latched)return null;
  this.latched=true;if(s.speed<=1)return null;
  this.prior=s.speed;return {speed:1,kind:'slow'};
 }
}
