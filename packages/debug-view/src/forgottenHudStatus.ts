export type HealthTone='healthy'|'warning'|'critical';
/** Pure display projection. Never mutates or rounds combat state. */
export function healthHudModel(hp:number,maxHp:number){
 const max=Number.isFinite(maxHp)&&maxHp>0?maxHp:1;
 const value=Number.isFinite(hp)&&Number.isFinite(maxHp)&&maxHp>0?Math.max(0,Math.min(max,hp)):0;
 const ratio=value/max;
 const tone:HealthTone=ratio>.6?'healthy':ratio>.3?'warning':'critical';
 return {value,max,ratio,tone};
}
const setAttr=(e:HTMLElement,key:string,value:string)=>{if(e.getAttribute(key)!==value)e.setAttribute(key,value);};
const setText=(e:HTMLElement,value:string)=>{if(e.textContent!==value)e.textContent=value;};
/** CSS shape uses the actual pause state; no missing-font glyphs. */
export function renderPauseButton(button:HTMLElement,paused:boolean,label:string){
 setAttr(button,'data-pause-icon','');setAttr(button,'data-no-translate','');setAttr(button,'aria-pressed',String(paused));setAttr(button,'aria-label',label);
 if(button.title!==label)button.title=label;if(button.textContent)button.textContent='';
}
/** Stable accessible HP nodes, a true clamped fill ratio, and a textual fallback. */
export function renderHealthHud(root:HTMLElement,hp:number,maxHp:number,label:string,fortText=''){
 const model=healthHudModel(hp,maxHp);let text=root.querySelector<HTMLElement>('[data-health-text]'),track=root.querySelector<HTMLElement>('[data-health-track]'),fill=root.querySelector<HTMLElement>('[data-health-fill]');
 if(!text||!track||!fill){
  text=document.createElement('b');text.dataset.healthText='';track=document.createElement('div');track.dataset.healthTrack='';fill=document.createElement('div');fill.dataset.healthFill='';track.append(fill);root.replaceChildren(text,track);
 }
 setText(text,'♥ '+Math.ceil(model.value)+' / '+Math.ceil(model.max)+(fortText?' · '+fortText:''));
 setAttr(track,'role','progressbar');setAttr(track,'aria-label',label);setAttr(track,'aria-valuemin','0');setAttr(track,'aria-valuemax',String(model.max));setAttr(track,'aria-valuenow',String(model.value));setAttr(track,'aria-valuetext',Math.ceil(model.value)+' / '+Math.ceil(model.max));
 setAttr(fill,'data-health-tone',model.tone);const width=(model.ratio*100)+'%';if(fill.style.width!==width)fill.style.width=width;
}
