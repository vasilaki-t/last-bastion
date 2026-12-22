/** Presentation-only safety. Does not alter damage, gold, commands, or the
 * deterministic game clock. A player can accelerate manually again. */
export type TempoSample={enabled:boolean;playing:boolean;solo:boolean;health:number;maxHealth:number;damage:number;speed:number};
export class BastionTempo{
 private game:object|null=null;
 private latched=false;
 private marked=false;
 reset(){this.game=null;this.latched=false;this.marked=false;}
 dismiss(){this.marked=false;}
 get active(){return this.marked;}
 get watching(){return this.latched;}
 sample(game:object,s:TempoSample):boolean{
  if(this.game!==game){this.game=game;this.latched=false;this.marked=false;}
  if(!s.enabled||!s.playing||!s.solo||!Number.isFinite(s.maxHealth)||s.maxHealth<=0||!Number.isFinite(s.health)||s.health<=0){this.latched=false;this.marked=false;return false;}
  const hp=Math.min(1,s.health/s.maxHealth),damage=Math.max(0,Number.isFinite(s.damage)?s.damage/s.maxHealth:0);
  if(hp>=.55&&damage<.08){this.latched=false;this.marked=false;}
  const danger=damage>0&&(hp<=.25||hp<=.5&&damage>=.2);
  if(!danger||this.latched)return false;
  // If the player is already at normal speed, changing it later is deliberate.
  this.latched=true;if(s.speed<=1)return false;
  this.marked=true;return true;
 }
}
