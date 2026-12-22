import type { EnemyPriority } from './enemyPriority';
/** A cross for a healer, a diamond for siege; distinct silhouettes even without color. */
export function drawEnemyPriority(c:CanvasRenderingContext2D,kind:EnemyPriority,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.lineWidth=r*.23;c.lineJoin='round';
  c.fillStyle=kind==='healer'?'#173a29':'#4f270e';c.strokeStyle=kind==='healer'?'#aaffb6':'#ffd291';
  c.beginPath();
  if(kind==='healer')c.arc(0,0,r,0,Math.PI*2);
  else{c.moveTo(0,-r);c.lineTo(r,0);c.lineTo(0,r);c.lineTo(-r,0);c.closePath();}
  c.fill();c.stroke();
  c.lineWidth=r*.32;c.lineCap='round';c.beginPath();
  if(kind==='healer'){c.moveTo(-r*.52,0);c.lineTo(r*.52,0);c.moveTo(0,-r*.52);c.lineTo(0,r*.52);}
  else{c.moveTo(0,-r*.42);c.lineTo(0,r*.05);c.moveTo(0,r*.45);c.lineTo(0,r*.48);}
  c.stroke();c.restore();
}
