import {adventureWriteText} from './forgottenAdventureAlbum';
import type {AdventureWrite} from '../../core/src/forgottenAdventureLedger';
import {FROST_PRACTICE_LIMIT,FROST_PRACTICE_TICK,type FrostPracticeAction,type createFrostPractice} from '../../core/src/forgottenFrostPractice';
import {FORGOTTEN_ART} from './forgottenArt';
import {FROST_MOUNTAINS_ART} from './forgottenFrostMountainsArt';
import {FL_WEAPONS,type FlPoint} from '../../core/src/forgottenLands';
type Run=NonNullable<ReturnType<typeof createFrostPractice>>;
type Localize=(ru:string,en:string)=>string;
const equal=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
export function mountFrostPractice(body:HTMLElement,run:Run,F:Localize,exit:()=>void,albumStatus:()=>AdventureWrite|null=()=>null){
 const wrap=document.createElement('section');wrap.className='frostPractice';wrap.tabIndex=0;
 wrap.innerHTML=`<style>
 .frostPractice{display:grid;gap:6px;max-width:550px;margin:auto;outline:none}
 .frostPractice header{display:flex;gap:6px;justify-content:space-between;flex-wrap:wrap}
 .frostPractice .fpBoard{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;background:#24374a;border:1px solid #adc1d6;padding:4px;border-radius:8px}
 .frostPractice .fpTile{aspect-ratio:1;position:relative;background:#58798f;border-radius:2px;min-width:0}
 .frostPractice .fpTile[data-wall=true]{background:#253a4b}
 .frostPractice .fpTile[data-warning=true]{background:#ad503a;outline:2px solid #ffdc86;outline-offset:-2px}
 .frostPractice .fpTile img{position:absolute;inset:-15% -5% 0;width:110%;height:115%;object-fit:contain;pointer-events:none}
 .frostPractice .fpTile img[hidden]{display:none}
 .frostPractice .fpControls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
 .frostPractice button{min-height:43px;min-width:0;white-space:normal;padding:4px;color:#f5e8c5;background:#314f66;border:1px solid #a9c2d7;border-radius:6px}
 .frostPractice button:disabled{opacity:.45}
 .frostPractice .fpLabel{font-size:12px;line-height:1.3}
 .frostPractice .fpStatus{color:#ffdb91;font-weight:700;min-height:20px}
 </style><small class="fpLabel" data-fp-help></small><div class="fpLabel" data-fp-build></div><header><b data-fp-hp></b><b data-fp-boss></b></header><div class="fpBoard" aria-label="Arena"></div><div class="fpStatus" role="status" aria-live="polite" data-fp-status></div><small class="fpLabel" data-fp-time></small><div class="fpControls">
 <button type="button" data-fp-dir="0,-1">↑</button><button type="button" data-fp-dir="-1,0">←</button><button type="button" data-fp-dir="0,1">↓</button><button type="button" data-fp-dir="1,0">→</button>
 <button type="button" data-fp-action="dash"></button><button type="button" data-fp-action="potion"></button><button type="button" data-fp-action="ability"></button><button type="button" data-fp-action="exit"></button></div>`;
 body.replaceChildren(wrap);body.scrollTop=0;
 const $=<T extends HTMLElement=HTMLElement>(sel:string)=>wrap.querySelector<T>(sel)!;
 const board=$('.fpBoard'),tiles:{p:FlPoint;el:HTMLElement;hero:HTMLImageElement;boss:HTMLImageElement}[]=[];
 const initial=run.snapshot();
 for(let y=2;y<=6;y++)for(let x=37;x<=46;x++){
  const p={x,y},el=document.createElement('div');el.className='fpTile';el.dataset.x=String(x);el.dataset.y=String(y);el.dataset.wall=String(!initial.walkable.some(q=>equal(q,p)));
  const hero=document.createElement('img'),boss=document.createElement('img');hero.src=FORGOTTEN_ART.hero??'';boss.src=FROST_MOUNTAINS_ART.frostDragon??FORGOTTEN_ART.rootMonster??'';hero.alt='';boss.alt='';hero.hidden=boss.hidden=true;el.append(hero,boss);board.append(el);tiles.push({p,el,hero,boss});
 }
 let lastDir={dx:1,dy:0},queued:FrostPracticeAction|undefined,stopped=false,raf=0,anchor:number|null=null;
 const note=(sel:string,v:string)=>{const el=$(sel);if(el.textContent!==v)el.textContent=v;};
 function draw(){
  const s=run.snapshot();wrap.dataset.status=s.status;wrap.dataset.tick=String(s.tick);
  note('[data-fp-help]',F('Отдельный бой: уровень до 8, оружие до 2, статы ограничены, без питомца. Два учебных зелья. Автоатаки рядом с боссом; уходи с опасных клеток. Памятная медаль за победу, без бонусов.','Practice only: level up to 8, weapons up to 2, capped stats, no pet. Two training potions. Automatic attacks nearby; escape highlighted danger tiles. Commemorative medal for victory, no power bonus.'));
  note('[data-fp-build]',F('Ур. ','Lv. ')+s.level+' · '+s.slots.map(id=>F(FL_WEAPONS[id].name,FL_WEAPONS[id].en)).join(' · '));
  note('[data-fp-hp]',F('Герой ','Hero ')+Math.ceil(s.hp)+'/'+s.maxHp);
  note('[data-fp-boss]',F('Дракон ','Dragon ')+Math.ceil(s.bossHp)+'/'+s.bossMax);
  note('[data-fp-status]',(s.status==='won'?F('Победа! Прогресс мира не изменён.','Victory! World progress unchanged.'):s.status==='lost'?F('Поражение. Прогресс мира не изменён.','Defeat. World progress unchanged.'):s.status==='time'?F('Время вышло.','Time expired.'):s.pending?F(s.pending.ru,s.pending.en)+' · '+(s.pending.interruptible?F('можно прервать','interruptible'):F('под защитой','armored')):F('Следи за клетками предупреждения','Watch the warning tiles'))+(s.status==='won'?' · '+adventureWriteText(albumStatus(),F,'trial'):''));
  note('[data-fp-time]',F('Осталось: ','Remaining: ')+Math.ceil((FROST_PRACTICE_LIMIT-s.tick)*FROST_PRACTICE_TICK/1000)+'s');
  for(const t of tiles){t.el.dataset.warning=String(!!s.pending?.cells.some(p=>equal(p,t.p)));t.hero.hidden=!equal(t.p,s.hero);t.boss.hidden=!equal(t.p,s.boss);t.el.dataset.hero=String(!t.hero.hidden);t.el.dataset.boss=String(!t.boss.hidden);}
  board.setAttribute('aria-label',F('Арена Ледяного дракона','Ice Dragon arena'));
  const running=s.status==='playing';
  for(const b of Array.from(wrap.querySelectorAll<HTMLButtonElement>('[data-fp-dir]'))){b.disabled=!running;b.setAttribute('aria-label',F(...({'0,-1':['Вверх','Up'],'0,1':['Вниз','Down'],'-1,0':['Влево','Left'],'1,0':['Вправо','Right']} as Record<string,[string,string]>)[b.dataset.fpDir!]!));}
  for(const [key,txt,disabled] of [['dash',F('Уворот','Dodge')+(s.dodgeCd?' '+Math.ceil(s.dodgeCd*FROST_PRACTICE_TICK/1000)+'s':''),!running||s.dodgeCd>0],['potion',F('Зелье','Potion')+' '+s.pots,!running||!s.pots||s.hp>=s.maxHp],['ability',F('Умение','Ability'),!running||!s.abilityUnlocked||s.abilityCd>0],['exit',F('Выйти','Exit'),false]] as const){const b=$<HTMLButtonElement>('[data-fp-action='+key+']');b.textContent=txt;b.disabled=disabled;}
 }
 function move(dx:number,dy:number){lastDir={dx,dy};queued={kind:'move',dx,dy};}
 wrap.onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;if(b.dataset.fpDir){const [dx,dy]=b.dataset.fpDir.split(',').map(Number);move(dx,dy);}else{const kind=b.dataset.fpAction;if(kind==='exit'){exit();return;}if(kind==='dash')queued={kind,...lastDir};else if(kind==='potion'||kind==='ability')queued={kind};}};
 wrap.onkeydown=e=>{if(e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' '))return;const a=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]} as Record<string,number[]>)[e.key];if(a){e.preventDefault();move(a[0],a[1]);}else if(e.code==='Space'){e.preventDefault();queued={kind:'dash',...lastDir};}};
 function frame(now:number){
  if(stopped)return;if(document.hidden){anchor=null;queued=undefined;}else{
   if(anchor===null)anchor=now;
   const elapsed=Math.floor((now-anchor)/FROST_PRACTICE_TICK),n=Math.min(3,elapsed);
   if(n>0){anchor+=elapsed*FROST_PRACTICE_TICK;for(let i=0;i<n&&run.snapshot().status==='playing';i++){let a=queued;if(a?.kind==='move'&&!run.snapshot().moveReady)a=undefined;else queued=undefined;run.step(a);}draw();}
  }if(run.snapshot().status==='playing')raf=requestAnimationFrame(frame);
 }
 draw();wrap.focus();raf=requestAnimationFrame(frame);
 return {dispose(){stopped=true;cancelAnimationFrame(raf);queued=undefined;wrap.remove();},refresh:draw};
}
