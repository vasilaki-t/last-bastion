/** Shared physical input for the six regional world views. All actions retain
 * their existing click handlers and actual combat/state validation. */
type Direction={x:number;y:number};
type Controls={
 pad:HTMLElement;stick:HTMLButtonElement;actions:HTMLElement;
 active:()=>boolean;fieldMoving:()=>boolean;
 axis:(dx:number,dy:number)=>Direction;
 setManual:(d:Direction)=>void;move:(d:Direction)=>void;render:()=>void;
};
export function installRegionalTouchControls(c:Controls){
 const {pad,stick,actions}=c;
 let drag:{id:number;x:number;y:number;initial:Direction}|null=null,mouseStick:number|null=null,mouseArrow:number|null=null;
 const secondary=new Map<number,HTMLButtonElement>();
 const recent=new WeakMap<HTMLButtonElement,{id:number;until:number}>();
 const zero=()=>({x:0,y:0});
 const set=(dir:Direction,dx:number,dy:number)=>{c.setManual(dir);stick.style.transform='translate('+Math.max(-16,Math.min(16,dx))+'px,'+Math.max(-14,Math.min(14,dy))+'px)';};
 const reset=()=>{drag=null;mouseStick=null;mouseArrow=null;secondary.clear();c.setManual(zero());stick.style.transform='';};
 const endDrag=(e:PointerEvent)=>{if(drag?.id===e.pointerId){drag=null;c.setManual(zero());stick.style.transform='';}};
 pad.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(b=>{
  const [x,y]=b.dataset.dir!.split(',').map(Number),d={x,y};
  b.onpointerdown=e=>{if(e.pointerType==='touch'||!c.active()||drag||mouseArrow!==null||mouseStick!==null)return;e.preventDefault();mouseArrow=e.pointerId;b.setPointerCapture(e.pointerId);c.setManual(d);c.move(d);c.render();};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(mouseArrow===e.pointerId){mouseArrow=null;c.setManual(zero());}};
  b.onclick=e=>{if(!e.detail&&c.active()){c.move(d);c.render();}};
 });
 const steerMouse=(e:PointerEvent)=>{const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;set(c.axis(dx,dy),dx,dy);};
 stick.onpointerdown=e=>{if(e.pointerType==='touch'||!c.active()||drag||mouseArrow!==null||mouseStick!==null)return;e.preventDefault();mouseStick=e.pointerId;stick.setPointerCapture(e.pointerId);steerMouse(e);};
 stick.onpointermove=e=>{if(mouseStick===e.pointerId)steerMouse(e);};
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(mouseStick===e.pointerId){mouseStick=null;c.setManual(zero());stick.style.transform='';}};
 pad.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!c.active()||drag||mouseStick!==null||mouseArrow!==null)return;
  e.preventDefault();const r=pad.getBoundingClientRect(),arrow=(e.target as HTMLElement).closest<HTMLElement>('[data-dir]'),xy=arrow?.dataset.dir?.split(',').map(Number);
  const initial=xy?{x:xy[0],y:xy[1]}:e.target===stick?zero():c.axis(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial};pad.setPointerCapture(e.pointerId);set(initial,initial.x*16,initial.y*14);c.move(initial);c.render();
 });
 pad.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id||!c.active())return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,far=Math.hypot(dx,dy)>=9,dir=far?c.axis(dx,dy):drag.initial;
  set(dir,far?dx:dir.x*16,far?dy:dir.y*14);c.move(dir);c.render();
 });
 pad.addEventListener('pointerup',endDrag);pad.addEventListener('pointercancel',endDrag);pad.addEventListener('lostpointercapture',endDrag);
 // A second touch has pointer events but no native click in mobile Chromium.
 // Preserve native primary/keyboard behavior and route only a valid released
 // second-finger tap through the existing action, suppressing a duplicate.
 actions.querySelectorAll<HTMLButtonElement>('button').forEach(b=>{
  b.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||e.isPrimary||!c.active()||b.disabled||!(drag||c.fieldMoving()))return;e.preventDefault();secondary.set(e.pointerId,b);b.setPointerCapture(e.pointerId);});
  b.addEventListener('pointerup',e=>{
   if(secondary.get(e.pointerId)!==b)return;secondary.delete(e.pointerId);e.preventDefault();const r=b.getBoundingClientRect();
   if(!c.active()||b.disabled||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
   recent.set(b,{id:e.pointerId,until:performance.now()+500});b.click();
  });
  const cancel=(e:PointerEvent)=>secondary.delete(e.pointerId);
  b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);
  b.addEventListener('click',e=>{const v=recent.get(b);if(e.isTrusted&&v&&performance.now()<=v.until&&e instanceof PointerEvent&&e.pointerId===v.id){e.stopImmediatePropagation();e.preventDefault();recent.delete(b);}},true);
 });
 return {reset};
}
