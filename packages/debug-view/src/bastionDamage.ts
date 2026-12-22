/** Rolling damage receipt in engine time, independent of playback speed or repair. */
export class BastionDamageWindow {
 private game:object|null=null;
 private hits:{tick:number;amount:number}[]=[];
 private check(game:object,tick:number,dt:number){
  if(game!==this.game){this.game=game;this.hits=[];}
  const start=tick-5/dt;
  this.hits=this.hits.filter(h=>h.tick>start&&h.tick<=tick);
 }
 add(game:object,tick:number,dt:number,amount:number){
  this.check(game,tick,dt);
  if(!Number.isFinite(amount)||amount<=0)return;
  const last=this.hits.at(-1);
  if(last?.tick===tick)last.amount+=amount;else this.hits.push({tick,amount});
 }
 total(game:object,tick:number,dt:number){
  this.check(game,tick,dt);
  return this.hits.reduce((sum,h)=>sum+h.amount,0);
 }
}
