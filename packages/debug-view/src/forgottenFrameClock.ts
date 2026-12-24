/** Fixed logical period independent of render FPS, bounded catch-up without pause backlog. */
export class ForgottenFrameClock {
 private anchor:number|null=null;
 private frozen=false;
 constructor(private readonly period=135,private readonly burst=3){}
 reset(now:number,frozen=false){this.anchor=now;this.frozen=frozen;}
 steps(now:number,frozen=false){
  if(this.anchor===null||now<this.anchor||frozen!==this.frozen){this.reset(now,frozen);return 0;}
  const n=Math.floor((now-this.anchor)/this.period);
  if(n<=0)return 0;
  this.anchor+=n*this.period;
  return frozen?1:Math.min(n,this.burst);
 }
}
