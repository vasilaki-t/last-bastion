/** Optional presentation-only resume after a safety slowdown; never changes engine rules. */
export class SafeTempoResume {
 private game:object|null=null;
 private prior=0;
 private clearSince:number|null=null;
 reset(){this.game=null;this.prior=0;this.clearSince=null;}
 dismiss(){this.prior=0;this.clearSince=null;}
 slow(game:object,enabled:boolean,speed:number){
  if(this.game!==game){this.reset();this.game=game;}
  if(!enabled){this.dismiss();return;}
  if(speed===2||speed===4)this.prior=speed;
  this.clearSince=null;
 }
 sample(game:object,s:{enabled:boolean;playing:boolean;solo:boolean;alive:boolean;safe:boolean;speed:number;tick:number;dt:number}):number|null{
  if(this.game!==game){this.reset();this.game=game;}
  if(!s.enabled||!s.playing||!s.solo||!s.alive||s.speed!==1){this.dismiss();return null;}
  if(!this.prior)return null;
  if(!s.safe){this.clearSince=null;return null;}
  this.clearSince??=s.tick;
  if((s.tick-this.clearSince)*s.dt<3)return null;
  const speed=this.prior;this.dismiss();return speed;
 }
}
