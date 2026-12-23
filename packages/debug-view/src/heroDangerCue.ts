import {type Game,FLAG} from '@lb/core';
export type HeroDangerCue={type:'stomp'|'fire_ring'|'marked_strike';seconds:number;enemy:string};
/** Exact countdown only for real raid marks overlapping the local hero.
 * Legacy telegraphs without a deterministic impact time keep a generic warning. */
export function heroDangerCue(g:Game):HeroDangerCue|null{
 const w=g.w,h=g.heroId;if(!g.raidTactics||!w.alive[h])return null;
 let best:HeroDangerCue|null=null;
 for(let id=0;id<w.n;id++){
  if(!w.alive[id]||!(w.flags[id]&FLAG.boss))continue;
  for(const mark of g.raidBossStatus(id)?.warnings??[]){
   if(Math.hypot(w.x[h]-mark.x,w.y[h]-mark.y)>mark.r+w.r[h])continue;
   if(!best||mark.seconds<best.seconds)best={type:mark.type,seconds:mark.seconds,enemy:g.enemyTypes[w.type[id]]};
  }
 }
 return best;
}
