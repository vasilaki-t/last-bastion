import {adventureWriteText} from './forgottenAdventureAlbum';
import type {AdventureWrite} from '../../core/src/forgottenAdventureLedger';
import {CRYSTAL_DEFENSE_BOUNDS as box,CRYSTAL_DEFENSE_TICK,type CrystalDefenseAction,type CrystalDefenseSnapshot,type createCrystalTacticalDefense} from '../../core/src/forgottenCrystalTacticalDefense';
import {CRYSTAL_MINES_MAP as map,type CrystalMinesSpecies} from '../../core/src/forgottenCrystalMinesMap';
import {CM_MOB_ART} from './forgottenCrystalRenderData';
import {FORGOTTEN_ART} from './forgottenArt';
import {CRYSTAL_MINES_ART} from './forgottenCrystalMinesArt';
import {FL_WEAPONS,type FlPoint} from '../../core/src/forgottenLands';
type Run=NonNullable<ReturnType<typeof createCrystalTacticalDefense>>;
type Fmt=(ru:string,en:string)=>string;
const labels:Record<CrystalMinesSpecies,[string,string]>={crystalCrawler:['Кристальный ползун','Crystal crawler'],stoneBoar:['Каменный кабан','Stone boar'],prismWisp:['Призменный дух','Prism wisp'],oreBandit:['Рудный разбойник','Ore bandit'],geodeBeast:['Геодовый зверь','Geode beast'],shaftWarden:['Страж штольни','Shaft warden'],titanGuardian:['Страж титана','Titan guardian'],stoneTitan:['Каменный титан','Stone titan']};
const equal=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
export function mountCrystalTacticalDefense(body:HTMLElement,run:Run,F:Fmt,exit:()=>void,albumStatus:()=>AdventureWrite|null=()=>null){
 const wrap=document.createElement('section');wrap.className='crystalTactical';wrap.tabIndex=0;
 wrap.innerHTML=`<style>
 .crystalTactical{display:grid;gap:7px;max-width:630px;margin:auto;outline:none}
 .crystalTactical .ctHud{position:sticky;top:0;background:#20303c;z-index:1;display:grid;gap:4px;padding:5px;border:1px solid #93a5cb;border-radius:7px}
 .crystalTactical .ctObj{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px;font-size:12px}
 .crystalTactical .ctBar{height:7px;grid-column:1/-1;background:#171f2a;border:1px solid #8197b2;overflow:hidden;border-radius:4px}
 .crystalTactical .ctBar i{display:block;height:100%;background:#71c6ff;transition:width .15s}
 .crystalTactical [data-ct-objective=relay] .ctBar i{background:#f4bf62}
 .crystalTactical .ctMap{position:relative;inset:auto;z-index:0;width:100%;height:auto;display:block;aspect-ratio:26/10;background:#263347;border:1px solid #91a9c1;border-radius:6px;touch-action:manipulation}
 .crystalTactical .ctHelp,.crystalTactical .ctWarning{font-size:12px;line-height:1.3}
 .crystalTactical .ctWarning{color:#ffd58c;min-height:16px}
 .crystalTactical .ctCommands{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
 .crystalTactical .ctTargets{display:grid;grid-template-columns:1fr 1fr;gap:4px}
 .crystalTactical button{background:#29475d;border:1px solid #8fa8be;color:#f2edda;border-radius:6px;min-height:42px;min-width:0;padding:4px;white-space:normal;font-size:12px}
 .crystalTactical button[aria-pressed=true]{outline:2px solid #ffdf82}
 .crystalTactical button:disabled{opacity:.45}
 .crystalTactical [data-ct-mob] small{display:block;color:#f9d48a;font-size:11px}
 .crystalTactical [data-ct-status]{font-weight:bold;color:#ffda87;min-height:18px}
 </style>
 <div class="ctHud"><b data-ct-phase></b><div class="ctObj" data-ct-objective="bastion"><span></span><b></b><div class="ctBar"><i></i></div></div><div class="ctObj" data-ct-objective="relay"><span></span><b></b><div class="ctBar"><i></i></div></div><small data-ct-hero></small></div>
 <small class="ctHelp" data-ct-help></small><canvas class="ctMap" width="650" height="250" tabindex="0"></canvas><div data-ct-status role="status" aria-live="polite"></div><small class="ctWarning" data-ct-warning></small>
 <div class="ctTargets"><button type="button" data-ct-route="bastion"></button><button type="button" data-ct-route="relay"></button></div>
 <div class="ctCommands"><button type="button" data-ct-dir="0,-1">↑</button><button type="button" data-ct-dir="-1,0">←</button><button type="button" data-ct-dir="0,1">↓</button><button type="button" data-ct-dir="1,0">→</button><button type="button" data-ct-action="hold"></button><button type="button" data-ct-action="dash"></button><button type="button" data-ct-action="potion"></button><button type="button" data-ct-action="ability"></button></div>
 <div class="ctTargets" data-ct-threats></div><button type="button" data-ct-action="exit"></button>`;
 body.replaceChildren(wrap);body.scrollTop=0;
 const $=<T extends HTMLElement=HTMLElement>(q:string)=>wrap.querySelector<T>(q)!;
 const canvas=$<HTMLCanvasElement>('canvas'),ctx=canvas.getContext('2d')!,threats=$('[data-ct-threats]'),tiles=run.snapshot().walkable;
 const key=(p:FlPoint)=>p.x+':'+p.y;
 const walk=new Set(tiles.map(key)),size=25;
 const colors={grass:'#4b5c70',forest:'#384559',road:'#8193a6',water:'#162849',rock:'#34404e',cliff:'#293747',ruin:'#6c6173',bridge:'#92947b'};
 const images=new Map<string,HTMLImageElement>();for(const [k,url] of Object.entries({...FORGOTTEN_ART,...CRYSTAL_MINES_ART})){if(url){const im=new Image();im.src=url;images.set(k,im);}}
 const at=(p:FlPoint)=>({x:(p.x-box.x0+.5)*size,y:(p.y-box.y0+.5)*size});
 const targetName=(id:'bastion'|'relay')=>id==='bastion'?F('Бастион','Bastion'):F('Ретранслятор','Relay');
 function icon(art:string,fallback:string,p:FlPoint,r:number){
  const im=images.get(art)?.naturalWidth?images.get(art):images.get(fallback),a=at(p);
  if(im?.naturalWidth){ctx.drawImage(im,a.x-r/2,a.y-r*.72,r,r);return;}
  ctx.beginPath();ctx.arc(a.x,a.y,r*.3,0,Math.PI*2);ctx.fill();
 }
 function drawMap(s:CrystalDefenseSnapshot){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(let y=box.y0;y<=box.y1;y++)for(let x=box.x0;x<=box.x1;x++){const p={x,y};ctx.fillStyle=walk.has(key(p))?colors[map.terrain(p)]:'#253347';ctx.fillRect((x-box.x0)*size,(y-box.y0)*size,size-1,size-1);}
  ctx.fillStyle='#e7d086';for(const p of s.route){const a=at(p);ctx.beginPath();ctx.arc(a.x,a.y,3,0,Math.PI*2);ctx.fill();}
  for(const o of s.objectives){const a=at(o.p);ctx.fillStyle=o.id==='bastion'?'#7ed4ff':'#ffcf75';ctx.fillRect(a.x-12,a.y-12,24,24);ctx.fillStyle='#12263d';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText(o.id==='bastion'?'B':'R',a.x,a.y+4);}
  for(const q of s.incoming){const a=at(q.p);ctx.strokeStyle=q.target==='bastion'?'#7ed4ff':'#ffce73';ctx.setLineDash([4,2]);ctx.strokeRect(a.x-10,a.y-10,20,20);ctx.setLineDash([]);}
  for(const m of s.mobs){const p=at(m.p);ctx.strokeStyle=m.target==='bastion'?'#7ed4ff':'#ffcf75';ctx.lineWidth=m.id===s.focus?3:1.5;ctx.strokeRect(p.x-10,p.y-10,20,20);ctx.fillStyle='#ef7064';const art=CM_MOB_ART[m.kind];icon(art.art,art.fallback,m.p,25);ctx.fillRect(p.x-10,p.y+8,20*m.hp/m.maxHp,3);}
  const a=at(s.hero);ctx.strokeStyle='#b9ffae';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a.x,a.y,10,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#b9ffae';icon('hero','hero',s.hero,27);
 }
 let qa:CrystalDefenseAction|undefined; // intentionally no world state reference
 let stopped=false,raf=0,anchor:number|null=null,lastDir={dx:1,dy:0};
 const txt=(q:string,value:string)=>{const el=$(q);if(el.textContent!==value)el.textContent=value;};
 function draw(){
  const s=run.snapshot();wrap.dataset.status=s.status;wrap.dataset.tick=String(s.tick);wrap.dataset.heroX=String(s.hero.x);wrap.dataset.heroY=String(s.hero.y);wrap.dataset.focus=s.focus??'';wrap.dataset.route=String(s.route.length);
  txt('[data-ct-phase]',F('Этап ','Phase ')+s.phase+'/3 · '+F('Врагов ','Threats ')+s.mobs.length);
  for(const o of s.objectives){const el=$('[data-ct-objective='+o.id+']');el.dataset.hp=String(o.hp);el.querySelector('span')!.textContent=targetName(o.id);el.querySelector('b')!.textContent=Math.ceil(o.hp)+'/'+o.max;el.querySelector<HTMLElement>('i')!.style.width=o.hp/o.max*100+'%';}
  txt('[data-ct-hero]',F('Герой ','Hero ')+Math.ceil(s.hp)+'/'+s.maxHp+' · '+F('Ур. ','Lv. ')+s.level+' · '+s.slots.map(id=>F(FL_WEAPONS[id].name,FL_WEAPONS[id].en)).join(' / '));
  txt('[data-ct-help]',F('Защити оба объекта. Нажми цель или врага на карте; атаки автоматические. Учебные характеристики ограничены, без питомца, два зелья. Памятная медаль за победу, без бонусов.','Defend both objectives. Tap a tile or enemy to route; attacks are automatic. Capped training stats, no pet, two potions. Commemorative medal for victory, no power bonus.'));
  txt('[data-ct-status]',(s.status==='won'?F('Оба объекта спасены!','Both objectives survived!'):s.status==='lost'?F('Оборона потеряна. Мир не изменён.','Defense failed. World unchanged.'):s.status==='time'?F('Время вышло.','Time expired.'):F('Синяя цель B · золотая цель R','Blue target B · gold target R'))+(s.status==='won'?' · '+adventureWriteText(albumStatus(),F,'trial'):''));
  const incoming=s.incoming.slice().sort((a,b)=>a.inTicks-b.inTicks);txt('[data-ct-warning]',incoming.length?incoming.slice(0,3).map(q=>targetName(q.target)+' '+Math.ceil(q.inTicks*CRYSTAL_DEFENSE_TICK/1000)+F('с','s')).join(' · '):F('Новых врагов в этапе нет','No more enemies this phase'));
  const running=s.status==='playing';for(const id of ['bastion','relay'] as const){const b=$<HTMLButtonElement>('[data-ct-route='+id+']');b.textContent=F('К цели: ','Route: ')+targetName(id);b.disabled=!running;}
  for(const b of Array.from(wrap.querySelectorAll<HTMLButtonElement>('[data-ct-dir]'))){b.disabled=!running;b.setAttribute('aria-label',F(...({'0,-1':['Вверх','Up'],'0,1':['Вниз','Down'],'-1,0':['Влево','Left'],'1,0':['Вправо','Right']} as Record<string,[string,string]>)[b.dataset.ctDir!]!));}
  for(const [k,label,disabled] of [['hold',F('Стоять','Hold'),!running],['dash',F('Уворот','Dodge'),!running||s.dodgeCd>0],['potion',F('Зелье ','Potion ')+s.pots,!running||!s.pots||s.hp>=s.maxHp],['ability',F('Умение','Ability'),!running||!s.abilityUnlocked||s.abilityCd>0],['exit',F('Выйти без изменений','Exit without changes'),false]] as const){const b=$<HTMLButtonElement>('[data-ct-action='+k+']');b.textContent=label;b.disabled=disabled;}
  const existing=new Map(Array.from(threats.querySelectorAll<HTMLButtonElement>('button')).map(b=>[b.dataset.ctMob??b.dataset.ctIncoming,b]));
  for(const m of s.mobs){let b=existing.get(m.id);if(!b){b=document.createElement('button');b.type='button';b.dataset.ctMob=m.id;threats.append(b);}existing.delete(m.id);delete b.dataset.ctIncoming;delete b.dataset.inTicks;b.dataset.ctMob=m.id;b.dataset.x=String(m.p.x);b.dataset.y=String(m.p.y);b.dataset.target=m.target;b.textContent=F(...labels[m.kind])+' '+Math.ceil(m.hp);b.append(Object.assign(document.createElement('small'),{textContent:targetName(m.target)}));b.setAttribute('aria-pressed',String(m.id===s.focus));b.disabled=!running;}
  for(const m of incoming.slice(0,2)){let b=existing.get(m.id);if(!b){b=document.createElement('button');b.type='button';b.dataset.ctIncoming=m.id;threats.append(b);}existing.delete(m.id);b.dataset.x=String(m.p.x);b.dataset.y=String(m.p.y);b.dataset.target=m.target;b.dataset.inTicks=String(m.inTicks);b.textContent=F('Перехват: ','Intercept: ')+targetName(m.target)+' '+Math.ceil(m.inTicks*CRYSTAL_DEFENSE_TICK/1000)+'s';b.disabled=!running;}
  existing.forEach(b=>b.remove());drawMap(s);
 }
 wrap.onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;if(b.dataset.ctRoute)qa={kind:'route',target:b.dataset.ctRoute as 'bastion'|'relay'};else if(b.dataset.ctMob)qa={kind:'focus',id:b.dataset.ctMob};else if(b.dataset.ctIncoming)qa={kind:'tile',p:{x:Number(b.dataset.x),y:Number(b.dataset.y)}};else if(b.dataset.ctDir){const [dx,dy]=b.dataset.ctDir.split(',').map(Number);lastDir={dx,dy};qa={kind:'move',dx,dy};}else{const k=b.dataset.ctAction;if(k==='exit'){exit();return;}if(k==='dash')qa={kind:'dash',...lastDir};else if(k==='potion'||k==='ability'||k==='hold')qa={kind:k};}};
 canvas.onclick=e=>{const s=run.snapshot(),r=canvas.getBoundingClientRect(),p={x:box.x0+Math.floor((e.clientX-r.left)*canvas.width/r.width/size),y:box.y0+Math.floor((e.clientY-r.top)*canvas.height/r.height/size)};if(s.status!=='playing')return;const m=s.mobs.find(m=>equal(m.p,p)),o=s.objectives.find(o=>equal(o.p,p));qa=m?{kind:'focus',id:m.id}:o?{kind:'route',target:o.id}:walk.has(key(p))?{kind:'tile',p}:undefined;};
 canvas.setAttribute('aria-label',F('Тактическая карта двух целей','Two-objective tactical map'));
 wrap.onkeydown=e=>{if(e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' '))return;const d=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]} as Record<string,number[]>)[e.key];if(d){e.preventDefault();lastDir={dx:d[0],dy:d[1]};qa={kind:'move',...lastDir};}else if(e.code==='Space'){e.preventDefault();qa={kind:'dash',...lastDir};}};
 function frame(now:number){
  if(stopped)return;
  if(document.hidden){anchor=null;qa=undefined;}else{if(anchor===null)anchor=now;const elapsed=Math.floor((now-anchor)/CRYSTAL_DEFENSE_TICK),n=Math.min(3,elapsed);if(n>0){anchor+=elapsed*CRYSTAL_DEFENSE_TICK;for(let i=0;i<n&&run.snapshot().status==='playing';i++){let a=qa;if(a?.kind==='move'&&!run.snapshot().moveReady)a=undefined;else qa=undefined;run.step(a);}draw();}}
  if(run.snapshot().status==='playing')raf=requestAnimationFrame(frame);
 }
 draw();wrap.focus({preventScroll:true});body.scrollTop=0;raf=requestAnimationFrame(frame);
 return {dispose(){stopped=true;cancelAnimationFrame(raf);qa=undefined;wrap.remove();},refresh:draw};
}
