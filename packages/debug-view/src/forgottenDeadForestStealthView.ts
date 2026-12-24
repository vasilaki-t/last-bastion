import type {AdventureRead,AdventureWrite} from '../../core/src/forgottenAdventureLedger';
import {adventureAlbumHtml,adventureWriteText} from './forgottenAdventureAlbum';
import {createDfStealth,DF_STEALTH_ROUTES,DF_STEALTH_BRIDGES,DF_STEALTH_KEEPER,DF_STEALTH_SHRINE,type DfStealthRoute,type DfStealthAction} from '../../core/src/forgottenDeadForestStealth';
import {DEAD_FOREST_MAP as map} from '../../core/src/forgottenDeadForestMap';
import type {FlPoint} from '../../core/src/forgottenLands';
import {FORGOTTEN_ART} from './forgottenArt';
import {DEAD_FOREST_ART} from './forgottenDeadForestArt';
type Run=NonNullable<ReturnType<typeof createDfStealth>>;
type F=(ru:string,en:string)=>string;
const W=15,H=11,routeNames={west:['Западный мост','West bridge'],center:['Средний мост','Central bridge'],east:['Восточный мост','East bridge']} as const;
const palette={grass:'#54765a',forest:'#385143',road:'#b6a17d',water:'#315867',rock:'#545c5a',cliff:'#4a514f',ruin:'#817d68',bridge:'#b18753'};
export function mountDfStealth(body:HTMLElement,create:(route:DfStealthRoute)=>Run|null,F:F,exit:()=>void,album?:()=>AdventureRead,albumStatus?:()=>AdventureWrite|null){
 const root=document.createElement('section');root.className='dfStealth';root.tabIndex=0;
 root.innerHTML=`<style>
 .dfStealth{display:grid;gap:7px;max-width:720px;margin:auto;outline:none}.dfStealth canvas{display:block;position:relative;inset:auto;touch-action:none;border:1px solid #949c79;border-radius:7px;width:100%;height:auto;background:#293b36;image-rendering:auto}.dfStealth [data-dfs-map]{aspect-ratio:15/11}.dfStealth [data-dfs-overview]{width:min(100%,250px);aspect-ratio:48/34;justify-self:center}.dfStealth button{min-height:42px;min-width:0;white-space:normal;padding:5px;color:#f1e9d4;background:#3a5146;border:1px solid #b0ae84;border-radius:6px}.dfStealth button:disabled{opacity:.42}.dfStealth button[hidden],.dfStealth [hidden]{display:none!important}.dfStealth .dfsRoutes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.dfStealth .dfsControls{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.dfStealth .dfsActions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.dfStealth .dfsInfo{font-size:12px;line-height:1.3}.dfStealth [data-dfs-status]{font-weight:700;color:#ffe2a4}.dfStealth [data-dfs-legend]{display:flex;gap:8px;flex-wrap:wrap}.dfStealth [data-dfs-legend] i{display:inline-block;width:10px;height:10px;margin-right:4px;border:1px solid #e8dcb3}
 </style><small class="dfsInfo" data-dfs-help></small><div class="dfsRoutes" data-dfs-routes><button data-dfs-route="west"></button><button data-dfs-route="center"></button><button data-dfs-route="east"></button></div><b data-dfs-status role="status" aria-live="polite"></b><small class="dfsInfo" data-dfs-detail></small><small class="dfsInfo" data-dfs-album-feedback role="status"></small><canvas data-dfs-map width="600" height="440"></canvas><div class="dfsInfo" data-dfs-legend></div><div class="dfsControls" data-dfs-controls><button data-dfs-dir="0,-1">↑</button><button data-dfs-dir="-1,0">←</button><button data-dfs-dir="0,1">↓</button><button data-dfs-dir="1,0">→</button><button data-dfs-action="wait"></button></div><canvas data-dfs-overview width="480" height="340"></canvas><div class="dfsActions"><button data-dfs-action="retry" hidden></button><button data-dfs-action="choose" hidden></button><button data-dfs-action="exit"></button></div><div data-dfs-album></div>`;
 body.replaceChildren(root);body.scrollTop=0;
 const $=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const cv=$<HTMLCanvasElement>('[data-dfs-map]'),overview=$<HTMLCanvasElement>('[data-dfs-overview]'),g=cv.getContext('2d')!,og=overview.getContext('2d')!;
 cv.setAttribute('aria-label',F('Тактическая карта. Красное — опасность следующего хода.','Tactical map. Red cells are next-turn danger.'));overview.setAttribute('aria-label',F('Обзор Мёртвого леса','Dead Forest overview'));
 let run:Run|null=null,cx=0,cy=0,disposed=false;
 const ims=new Map<string,HTMLImageElement>();for(const [k,src] of [['hero',FORGOTTEN_ART.hero],['guard',DEAD_FOREST_ART.rootBandit??FORGOTTEN_ART.goblin]] as const)if(src){const im=new Image();im.src=src;im.onload=()=>{if(!disposed)paint();};ims.set(k,im);}
 const set=(s:string,v:string)=>{$(s).textContent=v;};
 const btn=(k:string)=> $<HTMLButtonElement>('[data-dfs-action='+k+']');
 const same=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
 function draw(c:CanvasRenderingContext2D,width:number,height:number,x0:number,y0:number,cols:number,rows:number,mini:boolean){
  const s=run?.snapshot(),tw=width/cols,th=height/rows,r=(p:FlPoint)=>({x:(p.x-x0)*tw,y:(p.y-y0)*th}),visible=(p:FlPoint)=>p.x>=x0&&p.x<x0+cols&&p.y>=y0&&p.y<y0+rows;
  for(let y=y0;y<y0+rows;y++)for(let x=x0;x<x0+cols;x++){const p={x,y},v=r(p),t=map.terrain(p);c.fillStyle=palette[t];c.fillRect(v.x,v.y,tw,th);
   if(map.trunk(p)){c.fillStyle='#1d3328';c.beginPath();c.moveTo(v.x+tw*.5,v.y+th*.15);c.lineTo(v.x+tw*.84,v.y+th*.8);c.lineTo(v.x+tw*.16,v.y+th*.8);c.closePath();c.fill();}
   if(s&&!run!.walkable(p)&&t==='bridge'){c.fillStyle='#17262ad9';c.fillRect(v.x,v.y,tw,th);c.strokeStyle='#c39e84';c.lineWidth=mini?1:2;c.beginPath();c.moveTo(v.x+tw*.2,v.y+th*.2);c.lineTo(v.x+tw*.8,v.y+th*.8);c.moveTo(v.x+tw*.8,v.y+th*.2);c.lineTo(v.x+tw*.2,v.y+th*.8);c.stroke();}
   if(s&&run!.danger(p)){c.fillStyle='#ad382bbb';c.fillRect(v.x,v.y,tw,th);if(!mini){c.strokeStyle='#f2a276';c.lineWidth=1;c.strokeRect(v.x+1,v.y+1,tw-2,th-2);}}
   if(!mini){c.strokeStyle='#18282032';c.lineWidth=1;c.strokeRect(v.x,v.y,tw,th);}
  }
  const mark=(p:FlPoint,color:string,shape:'circle'|'square'='circle')=>{if(!visible(p))return;const v=r(p);c.strokeStyle='#171c1a';c.lineWidth=mini?1:2;c.fillStyle=color;if(shape==='square'){c.fillRect(v.x+tw*.22,v.y+th*.22,tw*.56,th*.56);c.strokeRect(v.x+tw*.22,v.y+th*.22,tw*.56,th*.56);}else{c.beginPath();c.arc(v.x+tw*.5,v.y+th*.5,Math.min(tw,th)*.29,0,Math.PI*2);c.fill();c.stroke();}};
  mark(DF_STEALTH_KEEPER,'#b8e4d0','square');mark(DF_STEALTH_SHRINE,s?.marked?'#a8bd7a':'#f1cf61','square');
  for(const route of DF_STEALTH_ROUTES)if(!s||route===s.route)mark(DF_STEALTH_BRIDGES[route].p,'#f7d38b');
  if(!s)return;
  for(const guard of s.guards){mark(guard.next,'#ffb255','square');mark(guard.p,'#9e7fc6');if(!mini&&visible(guard.next)){const v=r(guard.next),x=v.x+tw*.5,y=v.y+th*.5;c.strokeStyle='#fff1c9';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+guard.heading.x*tw*.36,y+guard.heading.y*th*.36);c.stroke();}}
  for(const guard of s.guards){const im=ims.get('guard');if(!mini&&visible(guard.p)&&im?.complete&&im.naturalWidth){const v=r(guard.p);c.drawImage(im,v.x+tw*.15,v.y+th*.03,tw*.7,th*.78);}}
  mark(s.hero,s.status==='caught'?'#ff7c67':'#77e2f0');const im=ims.get('hero');if(!mini&&im?.complete&&im.naturalWidth&&visible(s.hero)){const v=r(s.hero);c.drawImage(im,v.x+tw*.12,v.y+th*.02,tw*.76,th*.76);}
 }
 function paint(){if(disposed)return;const s=run?.snapshot(),playing=s?.status==='playing';root.dataset.dfsStatus=s?.status??'choose';root.dataset.dfsTurn=String(s?.turn??0);root.dataset.dfsHero=s?JSON.stringify(s.hero):'';root.dataset.dfsRoute=s?.route??'';root.dataset.dfsMarked=String(!!s?.marked);
  set('[data-dfs-help]',F('Отдельный дозор, мир на паузе. Каждый шаг или ожидание — один ход. Нет наград, урона и таймера.','Private patrol, world paused. One move or wait = one turn. No rewards, damage or timer.'));
  set('[data-dfs-status]',!s?F('Выбери переправу','Choose a crossing'):s.status==='caught'?F('Дозор заметил тебя. Можно повторить.','Patrol spotted you. Retry.'):s.status==='won'?F('Святилище осмотрено. Дозор завершён.','Shrine surveyed. Patrol complete.'):s.marked?F('Вернись к Хранителю','Return to the Keeper'):F('Доберись до Пепельного святилища','Reach Ash shrine'));
  const a=album?.();$('[data-dfs-album]').innerHTML=a?adventureAlbumHtml(a,F):'';
  set('[data-dfs-album-feedback]',s?.status==='won'?adventureWriteText(albumStatus?.()??null,F):'');
  const count=a?.ok?DF_STEALTH_ROUTES.filter(r=>a.ledger.stealth[r]!==undefined).length:null,best=s&&a?.ok?a.ledger.stealth[s.route]:undefined;
  set('[data-dfs-detail]',(s?F(routeNames[s.route][0],routeNames[s.route][1])+' · '+F('Ход ','Turn ')+s.turn:F('Выбранный мост доступен, два остальных закрыты только в этом задании.','Selected bridge is open; the other two are closed only for this scenario.'))+(count!==null?' · '+F('Медали ','Medals ')+count+'/3':'')+(best===undefined?'':' · '+F('Лучший ','Best ')+best));
  $('[data-dfs-routes]').hidden=!!s;cv.hidden=!s;$('[data-dfs-controls]').hidden=!s;$('[data-dfs-legend]').hidden=!s;
  $('[data-dfs-legend]').innerHTML='<span><i style="background:#ad382b"></i>'+(s?.status==='caught'?F('Опасность на этом ходу','Danger on caught turn'):F('Опасность следующего хода','Next-turn danger'))+'</span><span><i style="background:#ffb255"></i>'+F('Следующий дозор','Next guard')+'</span><span><i style="background:#77e2f0"></i>'+F('Герой','Hero')+'</span>';
  for(const route of DF_STEALTH_ROUTES)set('[data-dfs-route='+route+']',F(routeNames[route][0],routeNames[route][1]));
  btn('wait').textContent=F('Ждать','Wait');btn('wait').disabled=!playing;btn('retry').textContent=F('Повторить','Retry');btn('retry').hidden=!s||playing;btn('choose').textContent=F('Другой мост','Other bridge');btn('choose').hidden=!s;btn('exit').textContent=F('Выйти','Exit');
  for(const b of Array.from(root.querySelectorAll<HTMLButtonElement>('[data-dfs-dir]'))){const [dx,dy]=b.dataset.dfsDir!.split(',').map(Number);b.disabled=!playing||!run!.walkable({x:s!.hero.x+dx,y:s!.hero.y+dy});b.setAttribute('aria-label',F(dx<0?'Влево':dx>0?'Вправо':dy<0?'Вверх':'Вниз',dx<0?'Left':dx>0?'Right':dy<0?'Up':'Down'));}
  if(s){cx=Math.max(0,Math.min(map.width-W,s.hero.x-Math.floor(W/2)));cy=Math.max(0,Math.min(map.height-H,s.hero.y-Math.floor(H/2)));draw(g,cv.width,cv.height,cx,cy,W,H,false);}
  draw(og,overview.width,overview.height,0,0,map.width,map.height,true);
 }
 function step(a:DfStealthAction){if(run?.step(a))paint();}
 root.onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;if(b.dataset.dfsRoute){run=create(b.dataset.dfsRoute as DfStealthRoute);paint();return;}if(b.dataset.dfsDir){const [dx,dy]=b.dataset.dfsDir.split(',').map(Number);step({kind:'move',dx,dy});return;}switch(b.dataset.dfsAction){case'wait':step({kind:'wait'});break;case'retry':if(run)run=create(run.snapshot().route);paint();break;case'choose':run=null;paint();break;case'exit':exit();break;}};
 cv.onclick=e=>{if(!run)return;const rect=cv.getBoundingClientRect(),s=run.snapshot(),p={x:cx+Math.floor((e.clientX-rect.left)/rect.width*W),y:cy+Math.floor((e.clientY-rect.top)/rect.height*H)};step({kind:'move',dx:p.x-s.hero.x,dy:p.y-s.hero.y});};
 root.onkeydown=e=>{if(e.repeat||e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' '))return;const d=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]} as Record<string,number[]>)[e.key];if(d){e.preventDefault();step({kind:'move',dx:d[0],dy:d[1]});}else if(e.key===' '){e.preventDefault();step({kind:'wait'});}};
 paint();root.focus();return {refresh:paint,dispose(){disposed=true;root.remove();}};
}
