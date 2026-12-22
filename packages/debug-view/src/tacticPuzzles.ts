import {beginFriendly,duelStats,DUEL_ACTIONS,friendlyAllowed,isDuelAction,resolveFriendly,type DuelKit,type FriendlyDuel} from './friendlyDuel';
import type {ArenaAction} from './arena';
type Bi=[string,string];
type Def={id:string;title:Bi;goal:Bi;lesson:Bi;kits:[DuelKit,DuelKit];cells:[number,number];hp?:[number,number];stamina?:[number,number];script:ArenaAction[];check:(states:FriendlyDuel[])=>boolean};
const kit=(hero:DuelKit['hero'],alt=false):DuelKit=>({hero,alt});
const last=(s:FriendlyDuel[])=>s[s.length-1];
const hit=(s:FriendlyDuel[])=>last(s).last?.hits[0]??0;
const intact=(s:FriendlyDuel[])=>last(s).players[0].hp>=s[0].players[0].hp;
export const TACTIC_PUZZLES:Def[]=[
 {id:'step-away',title:['Шаг из-под удара','Step out of danger'],goal:['Избегите тяжёлого удара и увеличьте дистанцию до двух клеток.','Avoid the heavy strike and make the gap at least two cells.'],lesson:['Перемещение происходит раньше атаки. Отступив, вы выйдете за пределы ближнего боя.','Movement resolves before attacks. A retreat leaves melee reach.'],kits:[kit('archer'),kit('warrior')],cells:[2,3],script:['heavy'],check:s=>intact(s)&&last(s).players[1].cell-last(s).players[0].cell>=2},
 {id:'break-guard',title:['Пробейте стойку','Break the guard'],goal:['Нанесите не менее 20 урона через защиту.','Deal at least 20 damage through guard.'],lesson:['Бранд в первом стиле пробивает стойку умением; обычные атаки наносят меньше урона.','Brand’s first-style skill pierces guard; normal strikes are reduced.'],kits:[kit('warrior'),kit('ravna')],cells:[2,3],script:['guard'],check:s=>hit(s)>=20},
 {id:'interrupt',title:['Сорванный удар','Interrupted strike'],goal:['Прервите тяжёлую атаку, нанесите не менее 20 урона и сохраните здоровье.','Interrupt the heavy strike, deal at least 20 damage and stay unharmed.'],lesson:['Первый стиль Хрониста прерывает тяжёлый удар, если умение попадает.','The Chronist’s first style interrupts a heavy strike if the skill connects.'],kits:[kit('chronist'),kit('warrior')],cells:[2,3],script:['heavy'],check:s=>hit(s)>=20&&intact(s)&&last(s).last?.miss[1]===true},
 {id:'recover',title:['Передышка','Catch your breath'],goal:['Поднимите запас сил с 1 до 4 без потери здоровья.','Raise stamina from 1 to 4 without losing health.'],lesson:['Стойка восстанавливает больше сил, чем перемещение или быстрый удар.','Guard replenishes more stamina than movement or quick strikes.'],kits:[kit('warrior'),kit('warrior')],cells:[2,3],stamina:[1,8],script:['guard'],check:s=>last(s).players[0].stamina>=4&&intact(s)},
 {id:'two-turn',title:['Два решающих хода','Two decisive moves'],goal:['За два хода победите соперника, потеряв не более 15 здоровья. Силы в начале: 0.','Win in two turns while losing no more than 15 HP. You begin at 0 stamina.'],lesson:['Сначала накопите силы стойкой, затем нанесите решающий удар.','First recover stamina with guard; then deliver a decisive strike.'],kits:[kit('warrior'),kit('warrior')],cells:[2,3],hp:[120,22],stamina:[0,8],script:['guard','quick'],check:s=>last(s).winner===0&&last(s).players[0].hp>=105},
 {id:'dragon',title:['Дракон и быстрый удар','Dragon and quick strike'],goal:['За два хода призовите дракона, нанесите суммарно не менее 20 урона и сохраните 5 сил.','In two turns, summon the dragon, deal at least 20 total damage and retain 5 stamina.'],lesson:['Дракон атакует дважды. После призыва быстрый удар экономит силы, пока помощник продолжает бой.','The dragon strikes twice. A quick strike conserves stamina while the helper attacks.'],kits:[kit('lera'),kit('warrior')],cells:[2,4],script:['guard','guard'],check:s=>s.length===3&&!!s[1].players[0].dragon&&!last(s).players[0].dragon&&s.slice(1).reduce((n,x)=>n+(x.last?.hits[0]??0),0)>=20&&last(s).players[0].stamina>=5},
 {id:'root',title:['Не дать уйти','Stop the escape'],goal:['Не дайте противнику отступить и нанесите не менее 20 урона.','Prevent the opponent from retreating and deal at least 20 damage.'],lesson:['Сеть Охотницы останавливает перемещение до фазы атаки.','The Huntress’s net prevents movement before the attack phase.'],kits:[kit('huntress'),kit('archer')],cells:[2,4],script:['retreat'],check:s=>last(s).players[1].cell===s[0].players[1].cell&&hit(s)>=20},
 {id:'heal',title:['Вернуть здоровье','Recover health'],goal:['Восстановите не менее 10 здоровья за один ход.','Recover at least 10 HP in one turn.'],lesson:['Первый стиль Паладина одновременно атакует и лечит.','The Paladin’s first style strikes and heals together.'],kits:[kit('paladin'),kit('ravna')],cells:[2,3],hp:[45,113],script:['guard'],check:s=>last(s).players[0].hp>=s[0].players[0].hp+10},
 {id:'drain',title:['Лишить сил','Drain their stamina'],goal:['Нанесите не менее 12 урона и не дайте сопернику накопить больше 4 сил.','Deal at least 12 damage and keep the opponent at no more than 4 stamina.'],lesson:['Второй стиль Варны отнимает силы противника, даже если тот защищается.','Varna’s second style drains enemy stamina even when the opponent guards.'],kits:[kit('mage',true),kit('warrior')],cells:[2,4],stamina:[8,3],script:['guard'],check:s=>hit(s)>=12&&last(s).players[1].stamina<=4},
 {id:'long-shot',title:['Дальний выстрел','Long shot'],goal:['На дистанции четырёх клеток нанесите не менее 10 урона.','From four cells away, deal at least 10 damage.'],lesson:['Второй стиль лучника увеличивает дальность умения на одну клетку.','The archer’s second style extends skill reach by one cell.'],kits:[kit('archer',true),kit('warrior')],cells:[2,6],script:['guard'],check:s=>hit(s)>=10},
 {id:'spacing',title:['Дистанция и темп','Spacing and tempo'],goal:['За два хода нанесите не менее 17 урона, не получив урона, и останьтесь минимум в двух клетках от врага.','In two turns deal at least 17 damage, take none and finish at least two cells away.'],lesson:['Тяжёлый удар при сближении противника и последующее отступление сохраняют дистанцию. Быстрый удар, затем выстрел с отскоком тоже работают.','A heavy strike as the enemy advances, then retreat, preserves distance. A quick strike followed by the backstep shot also works.'],kits:[kit('archer'),kit('warrior')],cells:[1,4],script:['advance','advance'],check:s=>s.length===3&&intact(s)&&last(s).players[1].cell-last(s).players[0].cell>=2&&s.slice(1).reduce((n,x)=>n+(x.last?.hits[0]??0),0)>=17}
];
export type TacticId=typeof TACTIC_PUZZLES[number]['id'];
export function tacticStart(def:Def):FriendlyDuel{
 const s=beginFriendly(def.kits);for(const i of [0,1] as const){s.players[i].cell=def.cells[i];if(def.hp)s.players[i].hp=def.hp[i];if(def.stamina)s.players[i].stamina=def.stamina[i];}return s;
}
export function tacticEnemy(def:Def,s:FriendlyDuel,index:number):ArenaAction|undefined{
 const action=def.script[index];if(action&&friendlyAllowed(s,1,action))return action;
 return (['guard','advance','quick','skill','retreat','heavy'] as const).find(a=>friendlyAllowed(s,1,a));
}
export type TacticAttempt={states:FriendlyDuel[];ended:boolean;solved:boolean};
export function playTactic(def:Def,moves:ArenaAction[]):TacticAttempt|undefined{
 if(moves.length>def.script.length)return;
 const states=[tacticStart(def)];for(const [i,a] of moves.entries()){
  const s=last(states),enemy=tacticEnemy(def,s,i);if(s.winner!==null||!isDuelAction(a)||!enemy||!friendlyAllowed(s,0,a))return;
  states.push(resolveFriendly(s,[a,enemy]));
 }
 const ended=moves.length===def.script.length||last(states).winner!==null;
 return {states,ended,solved:ended&&def.check(states)};
}
export const TACTIC_KEY='lb_tactical_school_v1';
export type TacticProgress={version:1;solved:Record<string,true>};
export const emptyTactics=():TacticProgress=>({version:1,solved:{}});
export function readTactics(raw:string|null):TacticProgress|null{
 if(raw===null)return emptyTactics();if(raw.length>10000)return null;
 try{const x=JSON.parse(raw);if(x?.version!==1||!x.solved||typeof x.solved!=='object'||Array.isArray(x.solved))return null;
  const p=emptyTactics();for(const [id,v] of Object.entries(x.solved))if(TACTIC_PUZZLES.some(d=>d.id===id)){if(v!==true)return null;p.solved[id]=true;}return p;}catch{return null;}
}
export function awardTactic(p:TacticProgress,def:Def,moves:ArenaAction[]):TacticProgress{
 const known=TACTIC_PUZZLES.find(x=>x.id===def.id);if(!known||!playTactic(known,moves)?.solved||p.solved[def.id])return p;
 return {...p,solved:{...p.solved,[def.id]:true}};
}
export function mergeTactics(a:TacticProgress,b:TacticProgress):TacticProgress{return {version:1,solved:{...a.solved,...b.solved}};}
