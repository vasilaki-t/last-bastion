/** Presentation-only reaction window. Tracks real falling HP; never changes simulation. */
export type HeroTempoSample={enabled:boolean;playing:boolean;solo:boolean;alive:boolean;health:number;maxHealth:number;speed:number};
export class HeroTempo{
 private game:object|null=null;
 private previous:number|null=null;
 private latched=false;
 private marked=false;
 reset(){this.game=null;this.previous=null;this.latched=false;this.marked=false;}
 dismiss(){this.marked=false;}
 get active(){return this.marked;}
 sample(game:object,s:HeroTempoSample):boolean{
  if(this.game!==game){this.reset();this.game=game;}
  if(!s.enabled||!s.playing||!s.solo||!s.alive||!Number.isFinite(s.health)||!Number.isFinite(s.maxHealth)||s.health<=0||s.maxHealth<=0){this.reset();return false;}
  const hp=Math.min(1,s.health/s.maxHealth),falling=this.previous!==null&&s.health<this.previous-.001;this.previous=s.health;
  if(hp>=.65){this.latched=false;this.marked=false;}
  if(hp>.4||!falling||this.latched)return false;
  this.latched=true;if(s.speed<=1)return false;
  this.marked=true;return true;
 }
}
