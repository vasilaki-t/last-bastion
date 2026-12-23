export type BossSample={id:number;gen:number;seconds:number;hp:number;maxHp:number;healReserve?:number};
export type BossProgress={seconds:number;net:number;percent:number;supportHeal:number};
const WINDOW=10,MIN_INTERVAL=1,MAX_GAP=2.5;
/** Real simulation time and observed HP change, never an estimate of future DPS.
 * Samples are bounded and scoped to a single live, engaged spawn generation. */
export class BossProgressTracker{
 private samples:BossSample[]=[];
 clear(){this.samples=[];}
 update(s:BossSample|null):BossProgress|null{
  if(!s||!Number.isFinite(s.seconds+s.hp+s.maxHp)||s.maxHp<=0||s.hp<0){this.clear();return null;}
  const last=this.samples.at(-1);
  if(last&&(last.id!==s.id||last.gen!==s.gen||last.maxHp!==s.maxHp||s.seconds<last.seconds||s.seconds-last.seconds>MAX_GAP))this.clear();
  const prev=this.samples.at(-1);
  if(!prev||s.seconds-prev.seconds>=MIN_INTERVAL-1e-6)this.samples.push({...s});
  while(this.samples.length>1&&this.samples[1].seconds<=s.seconds-WINDOW)this.samples.shift();
  const start=this.samples[0],elapsed=s.seconds-start.seconds;
  if(elapsed<WINDOW-.01)return null;
  const net=start.hp-s.hp,heal=start.healReserve!==undefined&&s.healReserve!==undefined?Math.max(0,start.healReserve-s.healReserve):0;
  return {seconds:Math.round(elapsed),net:Math.round(net),percent:Math.round(1000*net/s.maxHp)/10,supportHeal:Math.round(heal)};
 }
}
