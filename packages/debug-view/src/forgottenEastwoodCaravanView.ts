import {FL_CARAVAN_MEDALS,caravanMedals,type AdventureRead,type AdventureWrite} from '../../core/src/forgottenAdventureLedger';
import {adventureAlbumHtml,adventureWriteText} from './forgottenAdventureAlbum';
import {EASTWOOD_TICK,type EastwoodAction,type createEastwoodCaravan} from '../../core/src/forgottenEastwoodCaravan';
import {FL_WIDTH,FL_HEIGHT,FL_MOBS,flTerrain,flDistance,FL_OBJECTS,type FlPoint} from '../../core/src/forgottenLands';
import {FORGOTTEN_ART,type ForgottenSprite} from './forgottenArt';
type Run=NonNullable<ReturnType<typeof createEastwoodCaravan>>;
type Localize=(ru:string,en:string)=>string;
const PALETTE={grass:'#779c4c',forest:'#466d3c',road:'#c0a26a',water:'#337fa6',rock:'#718173',cliff:'#697064',ruin:'#837765',bridge:'#a87946'};
const W=17,H=11;
const labels={
 spring:['Путь к роднику','Escort to the spring'],choice:['Выберите дорогу','Choose your route'],oreBridge:['Северный мост','North bridge'],oreWinch:['Лебёдка сломана. Перейдите пешком к рудному посту и отбейте засаду.','Winch broken. Cross on foot to the ore post and repel the ambush.'],ore:['Лебёдка починена: проведите повозку по мосту','Winch repaired: guide the cart across the bridge'],refuge:['Южная тропа к лесному убежищу','South trail to refuge'],wood:['Лесной пост: защитите путников','Wood post: protect the travellers'],cache:['Тайник дозора: расчистите подход','Watch cache: clear the approach'],lever:['Защитите рычаг: последняя засада','Defend the lever: final ambush'],finalChoice:['Куда доставить повозку?','Where should the cart go?'],return:['Верните повозку разведчику','Return the cart to Scout'],aid:['Доставьте припасы в убежище','Deliver aid to the refuge'],won:['Караван доставлен','Caravan delivered'],lost:['Караван не спасён','Caravan lost'],abandoned:['Поход прерван','Expedition abandoned']
} as const;
export function mountEastwoodCaravan(body:HTMLElement,run:Run,F:Localize,exit:()=>void,retry:()=>void,album?:()=>AdventureRead,albumStatus?:()=>AdventureWrite|null){
 const wrap=document.createElement('section');wrap.className='eastCaravan';wrap.tabIndex=0;
 wrap.innerHTML=`<style>
 .eastCaravan{display:grid;gap:6px;max-width:780px;margin:auto;outline:none}.eastCaravan header{display:flex;gap:6px;justify-content:space-between;flex-wrap:wrap}
 .eastCaravan canvas{display:block;position:relative;inset:auto;width:100%;height:auto;aspect-ratio:17/11;background:#384a30;border:1px solid #a8b97a;border-radius:8px;touch-action:none;cursor:pointer}
 .eastCaravan .ecControls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.eastCaravan .ecWide{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
 .eastCaravan button{min-height:44px;min-width:0;white-space:normal;padding:4px;color:#f5e8c5;background:#3a5137;border:1px solid #aeac79;border-radius:6px}
 .eastCaravan button:disabled{opacity:.45}.eastCaravan button[hidden]{display:none}.eastCaravan button[aria-pressed=true]{border-color:#f5cf69;background:#59714a}
 .eastCaravan .ecLabel{font-size:12px;line-height:1.3}.eastCaravan .ecStatus{color:#ffdb91;font-weight:700;min-height:20px}.eastCaravan [data-ec-map]{max-height:420px}
 </style><small class="ecLabel" data-ec-help></small><header><b data-ec-hp></b><b data-ec-cart></b></header><canvas data-ec-map width="680" height="440" aria-label="Map"></canvas><div class="ecStatus" data-ec-status role="status" aria-live="polite"></div><small class="ecLabel" data-ec-guide></small><small class="ecLabel" data-ec-album-status role="status"></small>
 <div class="ecWide"><button type="button" data-ec-action="ore" hidden></button><button type="button" data-ec-action="refuge" hidden></button><button type="button" data-ec-action="interact" hidden></button><button type="button" data-ec-action="return" hidden></button><button type="button" data-ec-action="aid" hidden></button><button type="button" data-ec-action="follow"></button><button type="button" data-ec-action="intercept"></button></div>
 <div class="ecControls"><button type="button" data-ec-dir="0,-1" aria-label="Up">↑</button><button type="button" data-ec-dir="-1,0" aria-label="Left">←</button><button type="button" data-ec-dir="0,1" aria-label="Down">↓</button><button type="button" data-ec-dir="1,0" aria-label="Right">→</button><button type="button" data-ec-action="dash"></button><button type="button" data-ec-action="potion"></button><button type="button" data-ec-action="ability"></button><button type="button" data-ec-action="exit"></button><button type="button" data-ec-action="retry" hidden></button></div><div data-ec-album></div>`;
 body.replaceChildren(wrap);body.scrollTop=0;
 const $=<T extends HTMLElement=HTMLElement>(s:string)=>wrap.querySelector<T>(s)!;
 const cv=$<HTMLCanvasElement>('[data-ec-map]'),g=cv.getContext('2d')!;
 const images=new Map<string,HTMLImageElement>();for(const k of ['hero','boar','wolf','spirit','goblin','brute','scout','fountain','chest','pine','rock','hut','merchant'] as ForgottenSprite[]){const src=FORGOTTEN_ART[k];if(src){const im=new Image();im.src=src;images.set(k,im);}}
 let albumSnapshot=album?.(),albumRendered=false,albumWon=false;
 let cx=0,cy=0,last={dx:1,dy:0},intent:'follow'|'intercept'|FlPoint|null='follow',queued:EastwoodAction|undefined,stopped=false,raf=0,anchor:number|null=null;
 const note=(s:string,v:string)=>{if($(s).textContent!==v)$(s).textContent=v;};
 const btn=(k:string)=> $<HTMLButtonElement>('[data-ec-action='+k+']');
 const show=(k:string,v:string,disabled=false,hidden=false)=>{const b=btn(k);b.textContent=v;b.disabled=disabled;b.hidden=hidden;};
 function paint(){
  const s=run.snapshot();const tw=cv.width/W,th=cv.height/H;cx=Math.max(0,Math.min(FL_WIDTH-W,s.hero.x-Math.floor(W/2)));cy=Math.max(0,Math.min(FL_HEIGHT-H,s.hero.y-Math.floor(H/2)));
  const cell=(p:FlPoint)=>({x:(p.x-cx)*tw,y:(p.y-cy)*th});const visible=(p:FlPoint)=>p.x>=cx&&p.x<cx+W&&p.y>=cy&&p.y<cy+H;
  const sprite=(key:string,p:FlPoint,offset=0)=>{if(!visible(p))return;const {x,y}=cell(p),im=images.get(key);if(im?.complete&&im.naturalWidth)g.drawImage(im,x+offset*tw,y-th*.22,tw,th*1.22);else{g.fillStyle='#e8c57c';g.beginPath();g.arc(x+tw/2,y+th/2,tw*.2,0,Math.PI*2);g.fill();}};
  for(let y=cy;y<cy+H;y++)for(let x=cx;x<cx+W;x++){const p={x,y},v=cell(p),t=flTerrain(p);g.fillStyle=PALETTE[t];g.fillRect(v.x,v.y,tw,th);const n=(x*19+y*31)%13;g.fillStyle=n%2?'#e0eeb214':'#142f2014';g.fillRect(v.x,v.y,tw,th);if(t==='water'){g.fillStyle='#aee4f328';g.fillRect(v.x+tw*.1,v.y+th*(.2+n*.04),tw*.65,2);}else if(t==='bridge'){g.strokeStyle='#593c2548';for(let i=0;i<4;i++){g.beginPath();g.moveTo(v.x+i*tw/4,v.y);g.lineTo(v.x+i*tw/4,v.y+th);g.stroke();}}else if(t==='grass'||t==='forest'){g.fillStyle='#b5d28b33';g.beginPath();g.ellipse(v.x+tw*(.2+n*.04),v.y+th*.6,tw*.1,th*.04,0,0,Math.PI*2);g.fill();}}
  for(let y=cy;y<cy+H;y++)for(let x=cx;x<cx+W;x++){const p={x,y},t=flTerrain(p),n=(x*7+y*3)%5;if(t==='forest'&&n<2)sprite('pine',p);else if((t==='rock'||t==='cliff')&&n===0)sprite('rock',p);}
  for(const o of FL_OBJECTS)if(['scout','eastSpring','eastOre','eastWood','eastCache'].includes(o.id))sprite(({scout:'scout',eastSpring:'fountain',eastOre:'rock',eastWood:'hut',eastCache:'chest'} as Record<string,string>)[o.id],o.p);
  const beam=(p:FlPoint,color:string)=>{if(!visible(p))return;const {x,y}=cell(p);g.strokeStyle=color;g.lineWidth=3;g.strokeRect(x+2,y+2,tw-4,th-4);};beam(s.goal,'#f5cc67');
  const target=intent==='follow'?(s.phase==='oreWinch'?s.goal:s.cart):intent==='intercept'?s.actors.slice().sort((a,b)=>flDistance(a.p,s.cart)-flDistance(b.p,s.cart))[0]?.p??(s.phase==='oreWinch'?s.goal:s.cart):intent;
  if(target){const path=run.path(target,intent==='follow'||intent==='intercept'?1:0);for(const p of path.slice(0,15)){if(visible(p)){const {x,y}=cell(p);g.fillStyle='#fff3bc88';g.beginPath();g.arc(x+tw/2,y+th/2,3,0,Math.PI*2);g.fill();}}}
  if(visible(s.cart)){const {x,y}=cell(s.cart);g.fillStyle='#263b2b88';g.beginPath();g.ellipse(x+tw*.52,y+th*.75,tw*.46,th*.18,0,0,Math.PI*2);g.fill();g.fillStyle='#694a2c';g.fillRect(x+tw*.12,y+th*.38,tw*.76,th*.36);g.fillStyle='#d4a75c';g.fillRect(x+tw*.17,y+th*.26,tw*.66,th*.36);g.strokeStyle='#f7db99';g.strokeRect(x+tw*.17,y+th*.26,tw*.66,th*.36);g.fillStyle='#c6d7a3';g.fillRect(x+tw*.22,y+th*.14,tw*.56,th*.27);for(const i of [.26,.74]){g.fillStyle='#352c24';g.beginPath();g.arc(x+tw*i,y+th*.77,tw*.13,0,Math.PI*2);g.fill();g.strokeStyle='#b49364';g.stroke();}beam(s.cart,'#ffd77a');}
  for(const m of s.actors){sprite(m.kind==='sprite'?'spirit':m.kind==='raider'?'goblin':m.kind,m.p);if(visible(m.p)){const {x,y}=cell(m.p);g.fillStyle='#622d27';g.fillRect(x+4,y+2,tw-8,4);g.fillStyle='#ed805f';g.fillRect(x+4,y+2,(tw-8)*m.hp/m.maxHp,4);}}
  sprite('hero',s.hero,flDistance(s.hero,s.cart)===0?.18:0);beam(s.hero,'#8de7ff');
  wrap.dataset.status=s.status;wrap.dataset.phase=s.phase;wrap.dataset.tick=String(s.tick);
  wrap.dataset.cart=JSON.stringify(s.cart);wrap.dataset.hero=JSON.stringify(s.hero);wrap.dataset.actors=String(s.actors.length);
  if(s.status==='won'&&!albumWon){albumSnapshot=album?.();albumWon=true;albumRendered=false;}const a=albumSnapshot;if(!albumRendered){$('[data-ec-album]').innerHTML=a?adventureAlbumHtml(a,F):'';albumRendered=true;}const count=a?.ok?FL_CARAVAN_MEDALS.filter(id=>caravanMedals(a.ledger)[id]).length:null;
  note('[data-ec-album-status]',(count===null?'':F('Медали каравана ','Caravan medals ')+count+'/4')+(s.status==='won'?' · '+adventureWriteText(albumStatus?.()??null,F,'caravan'):''));
  note('[data-ec-help]',F('Памятные медали · мир на паузе. Ур.≤8, оружие≤2, два зелья, без питомца.','Cosmetic medals · world paused. Lv≤8, weapon Lv≤2, two potions, no pet.'));
  note('[data-ec-hp]',F('Герой ','Hero ')+Math.ceil(s.hp)+'/'+s.maxHp);note('[data-ec-cart]',F('Повозка ','Cart ')+Math.ceil(s.cartHp)+'/'+s.cartMax);
  note('[data-ec-status]',F(labels[s.phase][0],labels[s.phase][1]));note('[data-ec-guide]',s.status==='won'?s.ending==='aid'?F('Обоз доставлен в убежище. Основной мир не изменён.','Cart reached the refuge. Main world unchanged.'):F('Обоз доставлен разведчику. Основной мир не изменён.','Cart reached Scout. Main world unchanged.'):s.status!=='playing'?F('Основной мир не изменён.','Main world unchanged.'):s.phase==='choice'?F('На севере сломана лебёдка; на юге путники ждут у лесного поста.','The north winch is broken; travellers wait at the southern wood post.'):s.phase==='finalChoice'?F('Разведчик ждёт обоз, но убежищу тоже нужны припасы.','Scout awaits the cart, but the refuge also needs supplies.'):s.actors.length?F('Враги идут к повозке. Встаньте рядом с ними, чтобы отвлечь удары.','Enemies attack the cart. Approach them to intercept their attacks.'):s.phase==='oreWinch'?F('Повозка ждёт починки. К рудному посту можно пройти пешком.','The cart waits for repairs. Reach the ore post on foot.'):!s.nearCart?F('Повозка ждёт вас.','The cart is waiting for you.'):F('Повозка идёт рядом. Нажмите на карту или «Следовать».','The cart travels nearby. Tap the map or Follow.'));
  const playing=s.status==='playing',choose=s.phase==='choice',finish=s.phase==='finalChoice',interact=['oreWinch','wood','cache','lever'].includes(s.phase)&&s.clearance;
  show('ore',F('Север · руда','North · ore'),!s.ready,!choose);show('refuge',F('Юг · убежище','South · refuge'),!s.ready,!choose);
  show('return',F('К разведчику','To Scout'),!s.ready,!finish);show('aid',F('В убежище','To refuge'),!s.ready,!finish);
  show('interact',s.phase==='oreWinch'?F('Починить лебёдку','Repair the winch'):s.phase==='wood'?F('Помочь путникам','Help travellers'):s.phase==='cache'?F('Поднять рычаг','Raise the lever'):F('Закрепить ворота','Secure the gate'),!s.ready,!interact);
  show('follow',F('Следовать','Follow'),!playing);show('intercept',F('Перехватить','Intercept'),!playing);btn('follow').setAttribute('aria-pressed',String(intent==='follow'));btn('intercept').setAttribute('aria-pressed',String(intent==='intercept'));
  show('dash',F('Уворот','Dodge'),!playing||s.dodgeCd>0);show('potion',F('Зелье','Potion')+' '+s.pots,!playing||!s.pots||s.hp>=s.maxHp);show('ability',F('Умение','Ability'),!playing||!s.abilityUnlocked||!!s.abilityCd);show('exit',playing?F('Прервать','Abandon'):F('Выйти','Exit'));show('retry',F('Повторить','Retry'),playing,playing);
  for(const b of Array.from(wrap.querySelectorAll<HTMLButtonElement>('[data-ec-dir]')))b.disabled=!playing;
 }
 const direct=(dx:number,dy:number)=>{intent=null;last={dx,dy};queued={kind:'move',dx,dy};};
 function action(k:string){
  if(k==='exit'){run.step({kind:'abandon'});exit();return;}if(k==='retry'){retry();return;}
  if(k==='follow'||k==='intercept'){intent=k;queued=undefined;paint();return;}
  if(k==='ore'||k==='refuge'){queued={kind:'branch',branch:k};intent='follow';}
  else if(k==='return'||k==='aid'){queued={kind:'finish',ending:k};intent='follow';}
  else if(k==='interact'){queued={kind:'interact'};intent='follow';}
  else if(k==='dash'){queued={kind:'dash',...last};intent=null;}
  else if(k==='potion'||k==='ability')queued={kind:k};
 }
 wrap.onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;if(b.dataset.ecDir){const [dx,dy]=b.dataset.ecDir.split(',').map(Number);direct(dx,dy);}else action(b.dataset.ecAction!);};
 cv.onclick=e=>{const r=cv.getBoundingClientRect(),p={x:cx+Math.floor((e.clientX-r.left)/r.width*W),y:cy+Math.floor((e.clientY-r.top)/r.height*H)};if(run.walkable(p)){queued=undefined;intent=p;}paint();};
 wrap.onkeydown=e=>{if(e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' '))return;const d=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]} as Record<string,number[]>)[e.key];if(d){e.preventDefault();direct(d[0],d[1]);}};
 function frame(now:number){
  if(stopped)return;if(document.hidden){anchor=null;queued=undefined;}else{if(anchor===null)anchor=now;const elapsed=Math.floor((now-anchor)/EASTWOOD_TICK),n=Math.min(3,elapsed);if(n>0){anchor+=elapsed*EASTWOOD_TICK;for(let i=0;i<n;i++){
   const s=run.snapshot();if(s.status!=='playing')break;let a=queued;
   if(a?.kind==='move'&&!s.moveReady)a=undefined;else if(a)queued=undefined;
   if(!a&&!queued&&s.moveReady&&intent){const target=intent==='follow'?(s.phase==='oreWinch'?s.goal:s.cart):intent==='intercept'?s.actors.slice().sort((a,b)=>flDistance(a.p,s.cart)-flDistance(b.p,s.cart))[0]?.p??(s.phase==='oreWinch'?s.goal:s.cart):intent;const p=run.path(target,intent==='follow'||intent==='intercept'?1:0)[0];if(p){last={dx:p.x-s.hero.x,dy:p.y-s.hero.y};a={kind:'move',...last};}}
   run.step(a);
  }paint();}}
  if(run.snapshot().status==='playing')raf=requestAnimationFrame(frame);
 }
 paint();wrap.focus();raf=requestAnimationFrame(frame);
 return {refresh:paint,dispose(){stopped=true;cancelAnimationFrame(raf);wrap.remove();}};
}
