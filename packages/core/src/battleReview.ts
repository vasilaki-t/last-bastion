export type HeroFallReview={wave:number;player:number;enemy:string|null};
export type BattleReviewSnapshot={
 wallDamage:number;worstWave:number|null;worstWaveDamage:number;topEnemy:{id:string;damage:number}|null;
 repairCount:number;autoRepairs:number;repairGold:number;repairHp:number;falls:number;lastFall?:HeroFallReview;
};
/** Observational, deterministic report; never influences simulation or the lockstep hash.
 * Replayed commands rebuild the same totals, including paid repairs and damage before a reload.
 * Only the current and worst wave are retained, so endless mode does not grow unbounded. */
export class BattleReview {
 private wall=0;private wave:number|null=null;private waveDamage=0;private worst:number|null=null;private worstDamage=0;
 private enemies=new Map<string,number>();private paid=0;private automatic=0;private gold=0;private healed=0;private deaths=0;private lastFall:HeroFallReview|undefined;
 damage(wave:number,id:string|null,lost:number){
  if(!Number.isFinite(lost)||lost<=0)return;
  this.wall+=lost;
  if(this.wave!==wave){this.wave=wave;this.waveDamage=0;}
  this.waveDamage+=lost;if(this.waveDamage>this.worstDamage){this.worstDamage=this.waveDamage;this.worst=wave;}
  if(id)this.enemies.set(id,(this.enemies.get(id)??0)+lost);
 }
 repair(cost:number,hp:number,auto:boolean){if(cost<0||hp<=0||!Number.isFinite(cost+hp))return;this.paid++;this.gold+=cost;this.healed+=hp;if(auto)this.automatic++;}
 fall(wave?:number,player?:number,enemy:string|null=null){this.deaths++;if(wave!==undefined&&player!==undefined)this.lastFall={wave,player,enemy};}
 snapshot():BattleReviewSnapshot{
  let topEnemy:BattleReviewSnapshot['topEnemy']=null;
  for(const [id,damage] of this.enemies)if(!topEnemy||damage>topEnemy.damage)topEnemy={id,damage};
  return {wallDamage:this.wall,worstWave:this.worst,worstWaveDamage:this.worstDamage,topEnemy,repairCount:this.paid,autoRepairs:this.automatic,repairGold:this.gold,repairHp:this.healed,falls:this.deaths,...(this.lastFall?{lastFall:{...this.lastFall}}:{})};
 }
}
