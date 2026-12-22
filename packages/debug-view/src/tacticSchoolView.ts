import {TACTIC_PUZZLES,TACTIC_KEY,emptyTactics,readTactics,awardTactic,playTactic,tacticEnemy,mergeTactics,type TacticProgress} from './tacticPuzzles';
import {DUEL_ACTIONS,duelStats,friendlyAllowed,isDuelAction,type Side} from './friendlyDuel';
import {getLocale} from './localization';
import {heroName,actName,skillBrief,actionBrief} from './friendlyDuelView';
import type {ArenaAction} from './arena';
const f=(ru:string,en:string)=>getLocale()==='en'?en:ru;
const esc=(x:unknown)=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const loc=(b:[string,string])=>f(...b);
export function installTacticSchool(root:HTMLElement,button:HTMLButtonElement,menu:HTMLElement,art:Record<string,string>){
 let current=-1,moves:ArenaAction[]=[],progress:TacticProgress=emptyTactics(),persistent=true,malformed=false,hint=false,hydrated=false;
 const load=()=>{if(hydrated&&!persistent)return;hydrated=true;try{const p=readTactics(localStorage.getItem(TACTIC_KEY));malformed=!p;if(p)progress=p;else progress=emptyTactics();persistent=!malformed;}catch{persistent=false;malformed=false;progress=emptyTactics();}};
 const save=(p:TacticProgress)=>{progress=p;if(!persistent||malformed)return;try{const latest=readTactics(localStorage.getItem(TACTIC_KEY));if(!latest){persistent=false;malformed=true;return;}progress=mergeTactics(latest,p);const raw=JSON.stringify(progress);localStorage.setItem(TACTIC_KEY,raw);if(localStorage.getItem(TACTIC_KEY)!==raw)persistent=false;}catch{persistent=false;}};
 const refresh=()=>{if(root.hidden)load();const sub=button.querySelector('small');if(!sub)return;const n=Object.keys(progress.solved).length;sub.textContent=n?f('Решено '+n+'/'+TACTIC_PUZZLES.length+' · '+(n===TACTIC_PUZZLES.length?'повторить задачи':'продолжить'),'Solved '+n+'/'+TACTIC_PUZZLES.length+' · '+(n===TACTIC_PUZZLES.length?'replay puzzles':'continue')):f('11 задач · изучите сильные стороны героев','11 puzzles · explore hero strengths');};
 const portrait=(hero:string)=>art[hero]?'<img src="'+esc(art[hero])+'" alt="">':'';
 function render(){
  const solved=Object.keys(progress.solved).length,header='<div class="fd-card tactic-card"><header><h2 id="tacticTitle">'+f('Школа тактики','Tactical School')+'</h2><button type="button" data-tactic="close" aria-label="'+f('Закрыть','Close')+'">✕</button></header><p class="tactic-progress">'+f('Решено ','Solved ')+solved+'/'+TACTIC_PUZZLES.length+' · '+f('без изменения боевых характеристик','no combat stat changes')+'</p><progress aria-label="'+f('Решено задач','Puzzles solved')+'" value="'+solved+'" max="'+TACTIC_PUZZLES.length+'"></progress>';
  const warning=!persistent?'<p class="tactic-warning" role="status">'+(malformed?f('Старые отметки не распознаны. Играйте без их перезаписи.','Saved marks are unrecognized. Play without overwriting them.'):f('Браузер не сохраняет отметки. Они останутся до закрытия сеанса.','The browser cannot save marks. They remain until this session closes.'))+'</p>':'';
  let html=header+warning;
  if(current<0){
   html+='<p>'+f('11 коротких задач на движке дуэлей. Ход противника известен заранее, а успех зависит от вашего решения. Никаких жизней, монет и таймеров.','11 short puzzles on the duel engine. The opponent’s move is shown in advance; success depends on your decision. No lives, coins or timers.')+'</p><div class="tactic-list">'+TACTIC_PUZZLES.map((d,i)=>'<button type="button" data-tactic="open:'+i+'"><span class="tactic-index">'+(progress.solved[d.id]?'✓':i+1)+'</span>'+portrait(d.kits[0].hero)+'<span><b>'+esc(loc(d.title))+'</b><small>'+esc(heroName(d.kits[0].hero))+' · '+d.script.length+' '+f('ход(а)','turn(s)')+'</small></span></button>').join('')+'</div>';
  }else{
   const d=TACTIC_PUZZLES[current],attempt=playTactic(d,moves)!;const s=attempt.states.at(-1)!,p=s.players[0],e=s.players[1],enemy=tacticEnemy(d,s,moves.length);
   html+='<p class="tactic-goal"><b>'+esc(loc(d.title))+'</b><span>'+esc(loc(d.goal))+'</span></p><div class="fd-fighters tactic-fighters">'+[p,e].map((v,i)=>'<div>'+portrait(v.hero)+'<small>'+f(i?'Соперник':'Вы',i?'Opponent':'You')+'</small><b>'+esc(heroName(v.hero))+'</b><small>HP '+v.hp+'/'+duelStats(v).hp+' · '+f('Силы ','STA ')+v.stamina+'/8</small><progress aria-label="HP" value="'+v.hp+'" max="'+duelStats(v).hp+'"></progress><small>'+esc(skillBrief(v))+'</small></div>').join('')+'</div>';
   html+='<div class="fd-grid" aria-label="'+f('Семь клеток','Seven cells')+'">'+Array.from({length:7},(_,i)=>'<div data-occupied="'+(p.cell===i?'you':e.cell===i?'friend':'')+'"><span class="fd-cellNo">'+(i+1)+'</span>'+(p.cell===i?portrait(p.hero):e.cell===i?portrait(e.hero):'')+(p.dragon?.cell===i||e.dragon?.cell===i?'🐉':'')+'</div>').join('')+'</div>';
   if(s.last)html+='<p class="fd-last">'+f('Прошлый ход: ','Last turn: ')+esc(actName(s.last.actions[0]))+' / '+esc(actName(s.last.actions[1]))+' · '+f('урон ','damage ')+s.last.hits[0]+' / '+s.last.hits[1]+' · '+f('лечение ','heal ')+s.last.heals[0]+'</p>';
   if(attempt.ended){
    html+='<aside class="tactic-end '+(attempt.solved?'solved':'failed')+'" role="status" tabindex="-1"><b>'+f(attempt.solved?'Задача решена!':'Цель не выполнена.',attempt.solved?'Puzzle solved!':'Objective not met.')+'</b><p>'+esc(loc(d.lesson))+'</p></aside><div class="fd-actions"><button data-tactic="retry">'+f('Повторить','Retry')+'</button>'+(current+1<TACTIC_PUZZLES.length?'<button data-tactic="next">'+f('Следующая задача','Next puzzle')+'</button>':'')+'<button data-tactic="list">'+f('Все задачи','All puzzles')+'</button></div>';
   }else{
    html+='<p class="tactic-intent" role="status" tabindex="-1">'+f('Ход ','Turn ')+(moves.length+1)+'/'+d.script.length+' · '+f('Соперник выбрал: ','Opponent will play: ')+esc(enemy?actName(enemy):'')+'</p><div class="fd-actions fd-combat">'+DUEL_ACTIONS.map(a=>'<button data-tactic="move:'+a+'" '+(!friendlyAllowed(s,0,a)?'disabled':'')+'><b>'+esc(actName(a))+'</b><small>'+esc(actionBrief(s,0 as Side,a))+'</small></button>').join('')+'</div><div class="fd-actions"><button data-tactic="hint">'+f('Подсказка','Hint')+'</button><button data-tactic="retry">'+f('Заново','Restart')+'</button><button data-tactic="list">'+f('Все задачи','All puzzles')+'</button></div>'+(hint?'<aside class="fd-coach">'+esc(loc(d.lesson))+'</aside>':'');
   }
  }
  const scroll=root.scrollTop,focused=(document.activeElement as HTMLElement|null)?.dataset.tactic;
  root.innerHTML=html+'</div>';root.scrollTop=scroll;
  if(focused){const next=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-tactic]')).find(x=>x.dataset.tactic===focused&&!x.disabled);if(next)next.focus({preventScroll:true});else root.querySelector<HTMLElement>('.tactic-end,.tactic-intent')?.focus({preventScroll:true});}
 }
 function open(i:number){current=i;moves=[];hint=false;render();root.scrollTop=0;root.querySelector<HTMLButtonElement>('[data-tactic=close]')?.focus({preventScroll:true});}
 function close(){root.hidden=true;menu.inert=false;refresh();button.focus();}
 button.onclick=()=>{load();root.hidden=false;menu.inert=true;open(-1);};
 root.addEventListener('click',ev=>{const a=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-tactic]')?.dataset.tactic;if(!a)return;
  if(a==='close')close();else if(a==='list')open(-1);else if(a==='retry')open(current);else if(a==='next'&&current+1<TACTIC_PUZZLES.length)open(current+1);else if(a==='hint'){hint=!hint;render();}
  else if(a.startsWith('open:')){const n=Number(a.slice(5));if(Number.isInteger(n)&&n>=0&&n<TACTIC_PUZZLES.length)open(n);}
  else if(a.startsWith('move:')&&current>=0){const move=a.slice(5),d=TACTIC_PUZZLES[current];if(!isDuelAction(move))return;const next=playTactic(d,[...moves,move]);if(!next)return;moves.push(move);if(next.solved){const p=awardTactic(progress,d,moves);if(p!==progress)save(p);}render();}
 });
 document.addEventListener('keydown',e=>{if(!root.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}},true);
 return refresh;
}
