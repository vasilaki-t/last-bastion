import {ARENA_HEROES,expandedStyle,type ArenaHero,type ArenaAction} from './arena';
import {FriendlyDuelNet,readFriendlyStart,type FriendlyStart} from './friendlyDuelNet';
import {DUEL_ACTIONS,FRIENDLY_RULES,FRIENDLY_ROUNDS,duelStats,duelSkill,friendlyAllowed,friendlyCost,readDuelKit,beginFriendly,resolveFriendly,type DuelKit,type DuelPlayer,type FriendlyDuel,type Side} from './friendlyDuel';
import {p2pTransport,type NetPeer,type Transport} from './net';
import {relayTransport,readRelayUrl} from './relayTransport';
import {getLocale,t} from './localization';
import {choosePracticeAction,type PracticeLevel} from './friendlyPractice';
import {readDuelReplay,roundAlternatives,outcome,type DuelReplay,type ReplayTrace,type ReplayRound} from './friendlyReplay';
const f=(ru:string,en:string)=>getLocale()==='en'?en:ru;
const esc=(x:unknown)=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const heroName=(id:ArenaHero)=>{const h=ARENA_HEROES[id];return getLocale()==='en'&&'nameEn'in h?h.nameEn:t(h.name);};
const skillName=(k:DuelKit)=>getLocale()==='en'?(expandedStyle(k.hero,k.alt)?.nameEn??t(k.alt?ARENA_HEROES[k.hero].alt:ARENA_HEROES[k.hero].skill)):(k.alt?ARENA_HEROES[k.hero].alt:ARENA_HEROES[k.hero].skill);
const actName=(a:ArenaAction)=>({advance:f('Вперёд','Advance'),retreat:f('Назад','Retreat'),quick:f('Быстрый удар','Quick strike'),heavy:f('Тяжёлый удар','Heavy strike'),guard:f('Стойка','Guard'),skill:f('Умение','Skill')})[a];
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
const HERO_IDS=Object.keys(ARENA_HEROES) as ArenaHero[];
type Lobby={mode:'friendly';rules:number;ready:boolean;kit:DuelKit};
const readLobby=(raw:unknown):Lobby|undefined=>{if(!raw||typeof raw!=='object')return;const v=raw as Partial<Lobby>,kit=readDuelKit(v.kit);return v.mode==='friendly'&&v.rules===FRIENDLY_RULES&&typeof v.ready==='boolean'&&kit?{mode:'friendly',rules:FRIENDLY_RULES,ready:v.ready,kit}:undefined;};
const HISTORY='lb_friendly_duel_v1',PRACTICE_HISTORY='lb_practice_duel_v1';
type Entry={gid:string;hero:ArenaHero;opponent:ArenaHero;result:'win'|'loss'|'draw';rounds:number;at:number;replay?:DuelReplay;level?:PracticeLevel};
function history(key=HISTORY):Entry[]{try{const raw=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(raw)?raw.filter((x:Entry)=>x&&typeof x.gid==='string'&&HERO_IDS.includes(x.hero)&&HERO_IDS.includes(x.opponent)&&['win','loss','draw'].includes(x.result)&&Number.isInteger(x.rounds)&&Number.isFinite(x.at)).slice(0,50):[];}catch{return [];}}
function validRecordReplay(row:Entry):ReplayTrace|undefined{
 const trace=readDuelReplay(row.replay);if(!trace)return;
 const side=trace.replay.side,end=trace.states.at(-1)!;
 if(end.players[side].hero!==row.hero||end.players[1-side].hero!==row.opponent||outcome(end,side)!==row.result||end.round!==row.rounds)return;
 return trace;
}
function skillBrief(k:DuelKit){
 const h=duelStats(k),s=duelSkill(k);
 const parts=[f('Дальность ','Reach ')+(h.range+(s.reach??0))];
 if(s.summon)parts.push(f('Дракон: 12 урона в радиусе 1 клетки, 2 хода','Dragon: 12 damage within 1 cell for 2 rounds'));
 else parts.push(f('Урон ','Damage ')+(s.fixed??h.damage+s.bonus));
 if(s.advance)parts.push(f('выпад +','lunge +')+s.advance);
 if(s.retreat)parts.push(f('отскок','step back'));
 if(s.push)parts.push(f('отбрасывает','pushes'));
 if(s.pull)parts.push(f('притягивает','pulls'));
 if(s.pierce)parts.push(f('пробивает стойку','pierces guard'));
 if(s.defend)parts.push(f('защита −25% урона','25% damage protection'));
 if(s.heal)parts.push(f('лечит до ','heals up to ')+Math.min(s.defend?5:10,s.heal));
 if(s.drain)parts.push(f('силы врага −','enemy stamina −')+Math.min(2,s.drain));
 if(s.restore)parts.push(f('свои силы +','own stamina +')+s.restore);
 if(s.root)parts.push(f('останавливает шаг','stops movement'));
 if(s.interrupt)parts.push(f('прерывает тяжёлый удар','interrupts heavy strike'));
 if(s.lowBonus)parts.push(f('при ≤50% ОЗ +','at ≤50% HP +')+s.lowBonus);
 if(s.guardBonus)parts.push(f('против стойки +','against guard +')+s.guardBonus);
 if(s.attackBonus)parts.push(f('против атаки +','against attack +')+s.attackBonus);
 return parts.join(' · ');
}
function actionBrief(s:FriendlyDuel,me:Side,a:ArenaAction){
 const p=s.players[me],h=duelStats(p),gap=s.players[1].cell-s.players[0].cell;
 const detail=({advance:f('Клеток: ','Cells: ')+(h.range===1&&gap>=3?2:1),retreat:f('1 клетка','1 cell'),quick:f('Урон ','DMG ')+h.damage+' · '+f('силы ','STA ')+friendlyCost(a),heavy:f('Урон ','DMG ')+(h.damage+9)+' · '+f('силы ','STA ')+friendlyCost(a),guard:p.guardStreak>=3?f('Нужен другой ход','Change action'):f('Защита ','Guard ')+Math.round((.5-.15*Math.min(2,p.guardStreak))*100)+'% · +'+(p.guardStreak>=2?1:3),skill:skillName(p)+' · '+f('силы 3','STA 3')})[a];
 return detail;
}
export function installFriendlyDuel(root:HTMLElement,button:HTMLButtonElement,menu:HTMLElement,art:Record<string,string>){
 let transport:Transport|null=null,net:FriendlyDuelNet|null=null,code='',relay='',ready=false,kit:DuelKit={hero:'warrior',alt:false},attempt=0,busy=false,message='',timer=0,recorded='',lastGid='',markup='',copyFallback=false,historyOpen=false,historySaved=true;
 let practice:FriendlyDuel|null=null,opponent:DuelKit={hero:'mage',alt:false},practiceLevel:PracticeLevel='novice',botChoice:ArenaAction|undefined,practiceMoves:ReplayRound[]=[],practiceGid='',review:ReplayTrace|null=null,reviewIndex=0;
 const peers=()=>transport?.peers()??[],host=()=>transport?.lead??peers().map(p=>p.id).sort()[0];
 const publish=()=>transport?.set({lobby:{mode:'friendly',rules:FRIENDLY_RULES,ready,kit}});
 const invite=()=>{const url=new URL(location.href);url.search='';url.hash='duel-'+code+(relay?'&relay='+encodeURIComponent(relay):'');return url.href;};
 const closeRoom=()=>{practice=null;botChoice=undefined;practiceMoves=[];review=null;attempt++;busy=false;const prev=transport;net?.leave();net=null;transport=null;ready=false;message='';code='';relay='';copyFallback=false;lastGid='';if(prev){prev.set({lobby:null});setTimeout(()=>prev.close?.(),250);}clearInterval(timer);};
 function onPeers(){
  if(!transport)return;
  if(!net){
   const start=readFriendlyStart(peers().find(p=>p.id===host())?.state.start);
   if(start&&start.gid!==lastGid&&start.players[0]===host()&&start.players.includes(transport.me)&&start.players.every((id,i)=>{const l=readLobby(peers().find(p=>p.id===id)?.state.lobby);return !!l?.ready&&l.kit.hero===start.kits[i].hero&&l.kit.alt===start.kits[i].alt;})){
    net=new FriendlyDuelNet(transport,start,render);recorded='';historySaved=true;lastGid=start.gid;
   }
  }render();
 }
 function start(){
  if(!transport||!transport.connected()||transport.me!==host()||net)return;
  const list=peers();if(list.length!==2||list.some(p=>!readLobby(p.state.lobby)?.ready))return;
  const ordered=[list.find(p=>p.id===host())!,list.find(p=>p.id!==host())!] as [NetPeer,NetPeer];
  const st:FriendlyStart={mode:'friendly',rules:FRIENDLY_RULES,gid:crypto.randomUUID(),players:ordered.map(p=>p.id) as [string,string],kits:ordered.map(p=>readLobby(p.state.lobby)!.kit) as [DuelKit,DuelKit]};
  lastGid=st.gid;transport.set({start:st});net=new FriendlyDuelNet(transport,st,render);recorded='';historySaved=true;render();
 }
 function rematch(){
  if(!net||net.state.winner===null||!transport)return;
  lastGid=net.start.gid;net.leave();net=null;ready=false;
  // Let the old controller stop; its final presence is no longer relevant.
  transport.set({net:null,...(transport.me===host()?{start:null}:{})});publish();render();
 }
 async function connect(raw:string,isCreate:boolean,rawRelay:string){
  if(busy||transport)return;
  const c=raw.trim().toUpperCase(),r=readRelayUrl(rawRelay);code=c;relay=rawRelay;
  if(!/^[A-Z0-9]{6}$/.test(c)||rawRelay.trim()&&!r){message=f('Проверьте код из 6 символов и адрес WSS.','Check the six-character code and WSS address.');render();return;}
  relay=r??'';busy=true;const n=++attempt;message=f('Подключаюсь…','Connecting…');render();
  try{const next=r?await relayTransport(r,c,isCreate):await p2pTransport(c,isCreate);if(n!==attempt){next.close?.();return;}transport=next;ready=false;publish();transport.onPeers(onPeers);timer=window.setInterval(render,700);message='';}
  catch(e){if(n===attempt){const why=String((e as {type?:string}).type??(e as Error).message??e);message=why==='room-not-found'||why==='peer-unavailable'?f('Комната не найдена. Проверьте код.','Room not found. Check the code.'):why==='room-full'||why==='match-in-progress'?f('Комната занята. Создайте новую.','Room occupied. Create another.'):f('Связь не установилась. Попробуйте другую сеть или свой WSS-сервер.','Connection failed. Try another network or your own WSS relay.');}}
  finally{if(n===attempt){busy=false;render();}}
 }
 function startPractice(){if(transport||busy)return;practice=beginFriendly([kit,opponent]);practiceMoves=[];practiceGid=crypto.randomUUID();historySaved=true;botChoice=choosePracticeAction(practice,practiceLevel);render();root.scrollTop=0;root.querySelector<HTMLElement>('.fd-round')?.focus({preventScroll:true});}
 function practiceMove(action:ArenaAction){if(!practice||!botChoice||!friendlyAllowed(practice,0,action))return;const pair:ReplayRound=[action,botChoice],next=resolveFriendly(practice,pair);if(next===practice)return;practiceMoves.push(pair);practice=next;if(next.winner!==null){const row:Entry={gid:practiceGid,hero:kit.hero,opponent:opponent.hero,result:outcome(next,0)!,rounds:next.round,at:Date.now(),level:practiceLevel,replay:{rules:FRIENDLY_RULES,kits:[{...kit},{...opponent}],moves:practiceMoves.map(m=>[...m]),side:0}};try{localStorage.setItem(PRACTICE_HISTORY,JSON.stringify([row,...history(PRACTICE_HISTORY)].slice(0,50)));}catch{historySaved=false;}}botChoice=choosePracticeAction(practice,practiceLevel);render();}
 function render(){
  if(root.hidden)return;
  const portrait=(id:ArenaHero)=>art[id]?'<img src="'+esc(art[id])+'" alt="">':'';
  let body='';
  if(review){
   const tr=review,side=tr.replay.side,other=(1-side) as Side,before=tr.states[reviewIndex],after=tr.states[reviewIndex+1],pair=tr.replay.moves[reviewIndex];
   const fmt=(x:number)=>Math.round(x*100)+' '+f('п.п.','pp');
   body='<section class="fd-review"><h3>'+f('Разбор завершённого боя','Completed duel review')+'</h3><p>'+f('Ход','Round')+' '+(reviewIndex+1)+'/'+tr.replay.moves.length+' · '+f('Дистанция ','Distance ')+(before.players[1].cell-before.players[0].cell)+' → '+(after.players[1].cell-after.players[0].cell)+'</p><div class="fd-fighters">'+[side,other].map(i=>{const b=before.players[i],a=after.players[i];return '<div>'+portrait(b.hero)+'<small>'+(i===side?f('Вы','You'):f('Соперник','Opponent'))+'</small><b>'+esc(heroName(b.hero))+'</b><small>'+esc(actName(pair[i]))+'</small><small>HP '+b.hp+' → '+a.hp+'</small><small>'+f('Силы ','Stamina ')+b.stamina+' → '+a.stamina+'</small><small>'+f('Урон ','Damage ')+after.last!.hits[i]+' · '+f('Лечение ','Healing ')+after.last!.heals[i]+(after.last!.miss[i]?f(' · Промах',' · Miss'):'')+'</small></div>';}).join('')+'</div><div class="fd-grid">'+Array.from({length:7},(_,i)=>{const x=side===0?i:6-i,p=after.players[side],e=after.players[other];return '<div data-cell="'+x+'" data-occupied="'+(p.cell===x?'you':e.cell===x?'friend':'')+'"><span class="fd-cellNo">'+(i+1)+'</span>'+(p.cell===x?portrait(p.hero):e.cell===x?portrait(e.hero):'')+(p.dragon?.cell===x||e.dragon?.cell===x?'🐉':'')+'</div>';}).join('')+'</div><div class="fd-actions"><button data-action="reviewPrev" '+(reviewIndex===0?'disabled':'')+'>'+f('Назад','Previous')+'</button><button data-action="reviewNext" '+(reviewIndex===tr.replay.moves.length-1?'disabled':'')+'>'+f('Дальше','Next')+'</button></div><aside class="fd-coach"><b>'+f('Что, если выбрать другой ход?','What if you chose a different move?')+'</b><p>'+f('Соперник делает тот же уже известный ход. Это сравнение, а не прогноз.','The opponent makes the same already revealed move. Comparison, not a prediction.')+'</p>'+roundAlternatives(tr,reviewIndex).map(x=>'<p>'+esc(actName(x.action))+' · '+f('Ваше HP ','Your HP ')+x.result.players[side].hp+' / '+f('соперник ','opponent ')+x.result.players[other].hp+' · '+(x.delta>=0?'+':'')+fmt(x.delta)+' '+f('к перевесу здоровья','health margin')+'</p>').join('')+'</aside><button data-action="reviewBack">'+f('Закрыть разбор','Close review')+'</button></section>';
  }else if(net||practice){
   const s=net?.state??practice!,me=net?.side??0,other=(1-me) as Side,p=s.players[me],e=s.players[other],h=duelStats(p),g=duelStats(e),online=!!net;
   if(net&&s.winner!==null&&recorded!==net.start.gid){recorded=net.start.gid;ready=false;publish();const rows=history();if(!rows.some(x=>x.gid===recorded))try{localStorage.setItem(HISTORY,JSON.stringify([{gid:recorded,hero:p.hero,opponent:e.hero,result:s.winner==='draw'?'draw':s.winner===me?'win':'loss',rounds:s.round,at:Date.now(),replay:net.completedReplay()},...rows].slice(0,50)));historySaved=true;}catch{historySaved=false;}}
   const result=s.winner===null?'':s.winner==='draw'?f('Ничья','Draw'):s.winner===me?f('Победа','Victory'):f('Поражение','Defeat');
   const conn=transport?.connectionInfo?.(),lost=conn?.phase==='failed'||transport?.kind==='p2p'&&!net?.peerPresent;
   const status=result||(!net?f('Выбери ход. Соперник уже принял решение.','Choose a move. The opponent has already decided.'):net.error?f('Ошибка проверки хода. Бой остановлен.','Turn verification failed. Duel stopped.'):net.peerLeft||lost?f('Связь завершена. Результат не засчитан.','Connection ended. No result recorded.'):!transport?.connected()||!net.peerPresent?f('Ждём восстановления связи.','Waiting for reconnect.')+(conn?.waiting?.length?' '+Math.max(...conn.waiting.map(x=>x.seconds))+' '+f('сек.','sec.'):conn?.seconds?' '+conn.seconds+' '+f('сек.','sec.'):''):net.waiting?f('Ход зафиксирован. Ждём друга…','Move locked. Waiting for friend…'):f('Выбери ход. Друг не видит твой выбор.','Choose a move. Your friend cannot see it.'));
   body='<div class="fd-fighters">'+[p,e].map((x,i)=>'<div>'+portrait(x.hero)+'<small>'+(i?(online?f('Друг','Friend'):f('Соперник','Opponent')):f('Вы','You'))+'</small><b>'+heroName(x.hero)+'</b><small>'+x.hp+'/'+(i?g.hp:h.hp)+' HP · '+x.stamina+'/8 '+f('сил','stamina')+'</small><progress aria-label="'+f('Здоровье','Health')+'" value="'+x.hp+'" max="'+(i?g.hp:h.hp)+'"></progress><progress class="fd-stamina" aria-label="'+f('Выносливость','Stamina')+'" value="'+x.stamina+'" max="8"></progress><small>'+esc(skillName(x))+(x.cooldown?' · '+f('перезарядка','cooldown'):'')+'</small></div>').join('')+'</div><p class="fd-round" tabindex="-1" role="status" aria-live="polite">'+f('Ход','Round')+' '+s.round+'/'+FRIENDLY_ROUNDS+' · '+esc(status)+'</p><small>'+f('Дистанция: ','Distance: ')+(s.players[1].cell-s.players[0].cell)+(net?.peerCommitted&&!net.waiting&&s.winner===null?f(' · Друг выбрал ход',' · Friend chose a move'):'')+'</small><div class="fd-grid" aria-label="'+f('Поле из семи клеток','Seven-cell field')+'">'+Array.from({length:7},(_,i)=>{const x=me===0?i:6-i;return '<div data-cell="'+x+'" data-occupied="'+(p.cell===x?'you':e.cell===x?'friend':'')+'"><span class="fd-cellNo">'+(i+1)+'</span>'+(p.cell===x?portrait(p.hero):e.cell===x?portrait(e.hero):'')+(p.dragon?.cell===x||e.dragon?.cell===x?'🐉':'')+'</div>';}).join('')+'</div>'+(!online&&s.winner!==null?'<div class="fd-actions"><button data-action="practiceStart">'+f('Повторить','Try again')+'</button><button data-action="practiceBack">'+f('Выбрать соперника','Choose opponent')+'</button></div>':'<div class="fd-actions fd-combat">'+DUEL_ACTIONS.map(a=>'<button type="button" data-action="move:'+a+'" '+((net?!net.canChoose:!botChoice)||!friendlyAllowed(s,me,a)?'disabled':'')+'><b>'+actName(a)+'</b><small>'+esc(actionBrief(s,me,a))+'</small></button>').join('')+'</div>');
   body+='<details data-fd-details="skill"><summary>'+f('Умение: ','Skill: ')+esc(skillName(p))+'</summary><p>'+esc(skillBrief(p))+' · '+f('3 силы, перезарядка 1 ход.','3 stamina, 1-round cooldown.')+'</p><p>'+f('Сначала оба перемещаются, затем бьют. Если соперник отошёл, удар может промахнуться. Стойка слабеет, после трёх подряд нужен другой ход.','Movement resolves first, attacks second. A retreat may cause a miss. Repeated guard weakens; after three, choose another action.')+'</p></details>';
   if(s.winner!==null&&s.players.every(x=>x.hp===0))body+='<p>'+f('Оба героя пали одновременно.','Both heroes fell simultaneously.')+'</p>';
   else if(s.winner!==null&&s.round===FRIENDLY_ROUNDS&&s.players.every(x=>x.hp>0))body+='<p>'+f('Лимит ходов: сравнили долю оставшегося здоровья.','Round limit: compared remaining health percentages.')+'</p>';
   if(s.last)body+='<p class="fd-last">'+f('Прошлый ход: ','Last round: ')+actName(s.last.actions[me])+' / '+actName(s.last.actions[other])+' · '+f('урон ','damage ')+s.last.hits[me]+' / '+s.last.hits[other]+(s.last.miss[me]?f(' · Ваш удар не попал',' · Your strike missed'):'')+'</p>';
   if(s.winner!==null&&!historySaved)body+='<p role="status">'+f('Браузер не сохранил результат.','This browser could not save the result.')+'</p>';
   if(s.winner!==null)body+='<button data-action="reviewCurrent">'+f('Разобрать бой','Review duel')+'</button>';
   if(net&&s.winner!==null&&!net.peerLeft&&!lost&&net.peerPresent)body+='<button data-action="rematch">'+f('Реванш / другой герой','Rematch / change hero')+'</button>';
   if(net&&(net.peerLeft||lost||net.error||s.winner!==null&&!net.peerPresent))body+='<button data-action="leaveRoom">'+f('Новая комната','New room')+'</button>';
   if(!online&&s.last){
    const last=s.last,otherSkill=duelSkill(e);
    const advice=last.miss[0]?(last.actions[0]==='heavy'&&last.actions[1]==='skill'&&otherSkill.interrupt?f('Тяжёлый удар мог быть прерван умением соперника. Чередуй быстрый удар и тяжёлый.','The enemy skill may have interrupted your heavy strike. Mix quick and heavy strikes.'):f('Удар не достиг цели. Учитывай движение соперника: приблизиться или использовать более дальнее умение.','The strike did not reach. Account for movement: advance or use a longer-reaching skill.')):p.guardStreak>=2?f('Стойка уже ослабла. Смените действие, чтобы восстановить защиту.','Guard has weakened. Change actions to recover its strength.'):p.stamina<3?f('Для тяжёлого удара и умения нужно 3 силы. Стойка восстанавливает силы, а перемещение помогает выбрать дистанцию.','Heavy strikes and skills need 3 stamina. Guard restores stamina; movement can improve distance.'):last.actions[1]==='guard'&&last.hits[0]>0?f('Соперник защищался. Умение с пробитием стойки или смена дистанции может помочь.','The opponent guarded. A guard-piercing skill or a change in distance may help.'):last.hits[0]>last.hits[1]?f('Вы нанесли больше урона в этом ходу. Следите за оставшимися силами.','You dealt more damage this round. Watch your remaining stamina.'):f('Сравни дистанцию, запас сил и умения обоих героев перед следующим ходом.','Compare distance, stamina and both heroes’ skills before the next move.');
    body+='<aside class="fd-coach"><b>'+f('Разбор хода','Round review')+'</b><p>'+esc(advice)+'</p></aside>';
   }
   if(!online&&s.winner===null)body+='<div class="fd-actions"><button data-action="practiceBack">'+f('Выбрать соперника','Choose opponent')+'</button></div>';
  }else{
   const h=duelStats(kit);
   body='<label>'+f('Герой','Hero')+' <select id="fdHero" '+(busy?'disabled':'')+'>'+HERO_IDS.map(id=>'<option value="'+id+'" '+(kit.hero===id?'selected':'')+'>'+heroName(id)+'</option>').join('')+'</select></label><div class="fd-hero-choice">'+portrait(kit.hero)+'<div><b>'+heroName(kit.hero)+'</b><label><input type="checkbox" id="fdAlt" '+(kit.alt?'checked':'')+' '+(busy?'disabled':'')+'> '+f('Второй стиль','Second style')+'</label><small>'+h.hp+' HP · '+h.damage+' '+f('урон','damage')+' · '+h.range+' '+f('дальность','reach')+'</small><p><b>'+esc(skillName(kit))+'</b><br>'+esc(skillBrief(kit))+'</p></div></div>';
   if(!transport)body+='<section class="fd-practice"><h3>'+f('Тренировка без сети','Offline practice')+'</h3><small>'+f('Попробуйте любого героя и стиль. Новичок атакует прямолинейно, Тактик учитывает дистанцию и возможные ответы.','Try any hero and style. Novice attacks directly; Tactician considers distance and possible responses.')+'</small><label>'+f('Соперник','Opponent')+'<select id="fdOpponent">'+HERO_IDS.map(id=>'<option value="'+id+'" '+(opponent.hero===id?'selected':'')+'>'+heroName(id)+'</option>').join('')+'</select></label><label><input id="fdOpponentAlt" type="checkbox" '+(opponent.alt?'checked':'')+'> '+f('Второй стиль соперника','Opponent second style')+'</label><div class="fd-opponent">'+portrait(opponent.hero)+'<div><b>'+esc(skillName(opponent))+'</b><small>'+esc(skillBrief(opponent))+'</small></div></div><label>'+f('Сложность','Difficulty')+'<select id="fdLevel"><option value="novice" '+(practiceLevel==='novice'?'selected':'')+'>'+f('Новичок','Novice')+'</option><option value="tactician" '+(practiceLevel==='tactician'?'selected':'')+'>'+f('Тактик','Tactician')+'</option></select></label><button data-action="practiceStart" '+(busy?'disabled':'')+'>'+f('Начать тренировку','Start practice')+'</button></section>';
   if(!transport)body+='<p>'+f('Прямое соединение или ваш WSS-сервер. Не обновляйте вкладку во время боя: сеть может переподключиться, но новый вход в текущий матч не поддерживается.','Direct connection or your own WSS relay. Keep the tab open: network reconnect works, but reloading cannot resume an active match.')+'</p><label>'+f('Адрес WSS (необязательно)','WSS address (optional)')+'<input id="fdRelay" value="'+esc(relay)+'" placeholder="wss://…" '+(busy?'disabled':'')+'></label><label>'+f('Код комнаты','Room code')+'<input id="fdCode" value="'+esc(code)+'" maxlength="6" '+(busy?'disabled':'')+'></label><div class="fd-actions"><button data-action="create" '+(busy?'disabled':'')+'>'+f('Создать комнату','Create room')+'</button><button data-action="join" '+(busy?'disabled':'')+'>'+f('Войти','Join')+'</button></div><p role="status">'+esc(message)+'</p>';
   else{const list=peers(),mixed=list.some(p=>p.state.lobby!==undefined&&!readLobby(p.state.lobby)),tooMany=list.length>2,connected=transport.connected(),hint=tooMany?f('В дуэли только два игрока. Лишний участник должен выйти.','Only two players. Extra participants must leave.'):mixed?f('У друга другая версия или режим. Откройте одну и ту же ссылку.','Friend has a different version or mode. Open the same invite.'):!connected?f('Ожидаем соединения.','Waiting for connection.'):list.length===1?f('Отправьте ссылку другу.','Share the invite with a friend.'):f('Выберите героев и подтвердите готовность.','Choose heroes and confirm readiness.');
    body+='<p>'+f('Комната ','Room ')+esc(code)+'</p><p role="status">'+esc(hint)+'</p><div class="fd-actions"><button data-action="copy">'+f('Скопировать ссылку','Copy invite')+'</button><button data-action="ready" aria-pressed="'+ready+'" '+(!connected||mixed||tooMany?'disabled':'')+'>'+(ready?f('Не готов','Not ready'):f('Готов','Ready'))+'</button><button data-action="start" '+(!connected||transport.me!==host()||list.length!==2||list.some(p=>!readLobby(p.state.lobby)?.ready)?'disabled':'')+'>'+f('Начать бой','Start duel')+'</button></div><input id="fdInvite" '+(copyFallback?'':'hidden')+' readonly value="'+esc(invite())+'"><p>'+list.map(p=>{const l=readLobby(p.state.lobby);return esc(l?heroName(l.kit.hero)+(l.ready?' ✓':' …'):f('Ожидание','Waiting'));}).join(' · ')+'</p><p>'+esc(message)+'</p><button data-action="leaveRoom">'+f('Выйти из комнаты','Leave room')+'</button>';}
  }
  const rows=history(),practiceRows=history(PRACTICE_HISTORY).filter(x=>x.hero===kit.hero),forHero=rows.filter(x=>x.hero===kit.hero),wins=forHero.filter(x=>x.result==='win').length,loss=forHero.filter(x=>x.result==='loss').length,draws=forHero.length-wins-loss;
  const html='<div class="fd-card"><header><h2 id="fdTitle">'+(review?f('Повтор боя','Duel replay'):practice?f('Тренировка','Practice'):f('Дуэль с другом','Friendly duel'))+'</h2><button data-action="close" aria-label="'+f('Закрыть','Close')+'">✕</button></header><small>'+(practice?f('Офлайн · '+(practiceLevel==='novice'?'Новичок':'Тактик')+' · Без изменения профиля.','Offline · '+(practiceLevel==='novice'?'Novice':'Tactician')+' · Profile unchanged.'):f('Равные условия, два стиля открыты. Без жетонов, мастерства и рейтинга.','Fair start, both styles unlocked. No tokens, mastery or rating.'))+'</small>'+body+(practice||review||transport?'':'<details data-fd-details="history" '+(historyOpen?'open':'')+'><summary>'+f('История дуэлей с друзьями','Friendly duel history')+' · '+wins+'/'+forHero.length+'</summary><p>'+esc(heroName(kit.hero))+' · '+f('Побед ','Wins ')+wins+' / '+f('поражений ','losses ')+loss+' / '+f('ничьих ','draws ')+draws+'</p>'+forHero.slice(0,10).map(x=>'<p>'+esc(heroName(x.hero)+' / '+heroName(x.opponent))+' · '+(x.result==='win'?f('Победа','Win'):x.result==='loss'?f('Поражение','Loss'):f('Ничья','Draw'))+' · '+x.rounds+' '+f('ходов','rounds')+(x.replay?'<button class="fd-history-review" data-action="reviewFriend:'+esc(x.gid)+'">'+f('Разбор','Review')+'</button>':'')+'</p>').join('')+'</details><details data-fd-details="practiceHistory"><summary>'+f('История тренировок','Practice history')+' · '+practiceRows.length+'</summary>'+practiceRows.slice(0,10).map(x=>'<p>'+esc(heroName(x.opponent))+' · '+(x.level==='tactician'?f('Тактик','Tactician'):f('Новичок','Novice'))+' · '+(x.result==='win'?f('Победа','Win'):x.result==='loss'?f('Поражение','Loss'):f('Ничья','Draw'))+(x.replay?'<button class="fd-history-review" data-action="reviewPractice:'+esc(x.gid)+'">'+f('Разбор','Review')+'</button>':'')+'</p>').join('')+'</details>')+'</div>';
  if(html===markup)return;
  const focus=document.activeElement as HTMLElement|null,action=focus?.dataset.action,inputId=focus?.id,scroll=root.scrollTop,skillOpen=!!root.querySelector<HTMLDetailsElement>('[data-fd-details=skill]')?.open;
  markup=html;root.innerHTML=html;root.scrollTop=scroll;
  const skillDetail=root.querySelector<HTMLDetailsElement>('[data-fd-details=skill]');if(skillDetail)skillDetail.open=skillOpen;
  const next=action?Array.from(root.querySelectorAll<HTMLElement>('[data-action]')).find(x=>x.dataset.action===action):inputId?root.querySelector<HTMLElement>('#'+CSS.escape(inputId)):null;
  if(next&&!(next as HTMLButtonElement).disabled)next.focus({preventScroll:true});
  else if((net||practice)&&focus&&root!==focus&&(action||inputId))root.querySelector<HTMLElement>('.fd-round')?.focus({preventScroll:true});
 }
 root.addEventListener('input',e=>{const el=e.target as HTMLInputElement;if(el.id==='fdRelay')relay=el.value;else if(el.id==='fdCode')code=el.value;});
 root.addEventListener('toggle',e=>{const el=e.target as HTMLDetailsElement;if(el.dataset.fdDetails==='history')historyOpen=el.open;},true);
 root.addEventListener('change',e=>{const el=e.target as HTMLInputElement;if(el.id==='fdHero'&&HERO_IDS.includes(el.value as ArenaHero))kit={...kit,hero:el.value as ArenaHero};else if(el.id==='fdAlt')kit={...kit,alt:el.checked};else if(el.id==='fdOpponent'&&HERO_IDS.includes(el.value as ArenaHero))opponent={...opponent,hero:el.value as ArenaHero};else if(el.id==='fdOpponentAlt')opponent={...opponent,alt:el.checked};else if(el.id==='fdLevel'&&(el.value==='novice'||el.value==='tactician'))practiceLevel=el.value;else return;ready=false;publish();render();});
 root.addEventListener('click',e=>{const a=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action;if(!a)return;
  if(a==='close'){closeRoom();root.hidden=true;menu.inert=false;button.focus();}
  else if(a==='leaveRoom'){closeRoom();markup='';render();}
  else if(a==='create'||a==='join'){const raw=(root.querySelector('#fdRelay') as HTMLInputElement).value,c=a==='create'?roomCode():(root.querySelector('#fdCode') as HTMLInputElement).value;void connect(c,a==='create',raw);}
  else if(a==='ready'){ready=!ready;publish();render();}
  else if(a==='start')start();
  else if(a==='rematch')rematch();
  else if(a==='copy'){const fallback=()=>{copyFallback=true;render();const input=root.querySelector<HTMLInputElement>('#fdInvite');if(input){input.focus();input.select();}};if(navigator.clipboard?.writeText)void navigator.clipboard.writeText(invite()).then(()=>{message=f('Ссылка скопирована','Invite copied');render();},fallback);else fallback();}
  else if(a==='reviewCurrent'){
    const raw=net?.completedReplay()??(practice&&practice.winner!==null?{rules:FRIENDLY_RULES,kits:[kit,opponent],moves:practiceMoves,side:0}:undefined);review=readDuelReplay(raw)??null;reviewIndex=0;render();root.scrollTop=0;
  }else if(a==='reviewPrev'||a==='reviewNext'){if(review){reviewIndex=Math.max(0,Math.min(review.replay.moves.length-1,reviewIndex+(a==='reviewNext'?1:-1)));render();}}
  else if(a==='reviewBack'){review=null;render();root.scrollTop=0;root.querySelector<HTMLElement>('[data-action=reviewCurrent]')?.focus({preventScroll:true});}
  else if(a.startsWith('reviewFriend:')||a.startsWith('reviewPractice:')){const id=a.slice(a.indexOf(':')+1),row=history(a.startsWith('reviewFriend:')?HISTORY:PRACTICE_HISTORY).find(x=>x.gid===id);if(row&&!transport){review=validRecordReplay(row)??null;reviewIndex=0;if(!review)message=f('Повтор повреждён или записан другой версией игры.','Replay is damaged or uses another rules version.');render();root.scrollTop=0;}}
  else if(a==='practiceStart')startPractice();else if(a==='practiceBack'){practice=null;botChoice=undefined;practiceMoves=[];render();root.scrollTop=0;root.querySelector<HTMLElement>('#fdOpponent')?.focus({preventScroll:true});}
  else if(a.startsWith('move:')){const act=a.slice(5) as ArenaAction;if(net)void net.choose(act);else practiceMove(act);}
 });
 function open(){root.hidden=false;menu.inert=true;markup='';const m=/^#duel-([A-Z0-9]{6})(?:&|$)/i.exec(location.hash);if(m){code=m[1].toUpperCase();relay=readRelayUrl(new URLSearchParams(location.hash.split('&').slice(1).join('&')).get('relay')??'')??'';}render();root.querySelector<HTMLElement>('[data-action=close]')?.focus({preventScroll:true});}
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();(root.querySelector('[data-action=close]') as HTMLButtonElement|null)?.click();}});
 button.onclick=open;if(/^#duel-[A-Z0-9]{6}/i.test(location.hash))setTimeout(open,0);
}
