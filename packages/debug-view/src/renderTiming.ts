/** Wall-clock render timings, independent of the clamped simulation dt.
 *  Hidden tabs and genuine gaps are discarded rather than counted as slow frames. */
export class RenderTiming {
 private sec=0;private frames=0;private qualitySec=0;private qualityFrames=0;
 fps=0;
 reset(){this.sec=this.frames=this.qualitySec=this.qualityFrames=this.fps=0;}
 sample(seconds:number):number|undefined{
  if(!Number.isFinite(seconds)||seconds<=0||seconds>1){this.sec=this.frames=this.qualitySec=this.qualityFrames=0;return;}
  this.sec+=seconds;this.frames++;
  if(this.sec>=1){this.fps=Math.round(this.frames/this.sec);this.sec=this.frames=0;}
  this.qualitySec+=seconds;this.qualityFrames++;
  if(this.qualitySec<1.5)return;
  const avg=this.qualitySec/this.qualityFrames;this.qualitySec=this.qualityFrames=0;return avg;
 }
}
