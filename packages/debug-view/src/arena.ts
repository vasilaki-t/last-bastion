import {earnedArenaBadges,mergeArenaBadges,readArenaBadges,type ArenaBadges} from './arenaBadges';
// The Arena has no dependency on the campaign simulation or save file.
export const ARENA_KEY = 'lb_arena_v1', MASTERY_UNLOCK = 100;
export const ARENA_HEROES = {
  warrior: { name: 'Бранд', role: 'Ломает стойку', hp: 112, damage: 15, range: 1, skill: 'Пробой', alt: 'Ответный удар' },
  archer: { name: 'Иллея', role: 'Держит дистанцию', hp: 94, damage: 11, range: 3, skill: 'Выстрел с отскоком', alt: 'Прицельный выстрел' },
  ravna: { name: 'Равна', role: 'Атакует из стойки', hp: 110, damage: 13, range: 1, skill: 'Щитовой выпад', alt: 'Стойка с ответом' },
  mirra: { name: 'Мирра', role: 'Бьёт разрядом издали', hp: 98, damage: 12, range: 2, skill: 'Дальняя искра', alt: 'Пробойный разряд' },
  lera: { name: 'Лера', role: 'Контролирует клетки', hp: 100, damage: 12, range: 2, skill: 'Дракончик', alt: 'Огненная искра' },
  mage: {"name":"Варна","nameEn":"Varna","role":"Руны и заклинания","roleEn":"Runes and spells","hp":98,"damage":13,"range":2,"group":"magic","skill":"Рунный взрыв","alt":"Печать огня"},
  assassin: {"name":"Тень","nameEn":"Shadow","role":"Быстрые выпады","roleEn":"Swift strikes","hp":98,"damage":15,"range":1,"group":"agile","skill":"Теневой шаг","alt":"Удар в спину"},
  paladin: {"name":"Аурелия","nameEn":"Aurelia","role":"Защита и лечение","roleEn":"Protection and healing","hp":115,"damage":13,"range":1,"group":"front","skill":"Светлый клинок","alt":"Священный щит"},
  necromancer: {"name":"Мортис","nameEn":"Mortis","role":"Похищение жизни","roleEn":"Life theft","hp":100,"damage":12,"range":2,"group":"magic","skill":"Похищение жизни","alt":"Костяная клетка"},
  berserk: {"name":"Гримхольд","nameEn":"Grimhold","role":"Ярость при ранениях","roleEn":"Rage when wounded","hp":120,"damage":15,"range":1,"group":"front","skill":"Кровавая ярость","alt":"Дикий натиск"},
  shaman: {"name":"Сайра","nameEn":"Saira","role":"Духи и истощение","roleEn":"Spirits and exhaustion","hp":104,"damage":12,"range":2,"group":"magic","skill":"Гром духов","alt":"Оберег предков"},
  engineer: {"name":"Брок","nameEn":"Brock","role":"Гаджеты и точность","roleEn":"Gadgets and precision","hp":102,"damage":12,"range":2,"group":"magic","skill":"Удар капкана","alt":"Бронебойный болт"},
  druid: {"name":"Эльвин","nameEn":"Elvin","role":"Корни и восстановление","roleEn":"Roots and recovery","hp":104,"damage":12,"range":2,"group":"magic","skill":"Цепкие корни","alt":"Восстановление рощи"},
  huntress: {"name":"Кайра","nameEn":"Kyra","role":"Дальний бой и ловушки","roleEn":"Ranged traps","hp":96,"damage":12,"range":3,"group":"agile","skill":"Стрела-капкан","alt":"Залп охотницы"},
  chronist: {"name":"Эон","nameEn":"Aeon","role":"Управление темпом","roleEn":"Tempo control","hp":100,"damage":12,"range":2,"group":"magic","skill":"Разрыв времени","alt":"Возврат времени"},
  lancer: {"name":"Корвин","nameEn":"Corvin","role":"Дальние выпады","roleEn":"Long lunges","hp":104,"damage":12,"range":2,"group":"agile","skill":"Выпад копьём","alt":"Отталкивающий удар"},
  frostwitch: {"name":"Ильва","nameEn":"Ylva","role":"Лёд и замедление","roleEn":"Ice and control","hp":98,"damage":12,"range":3,"group":"magic","skill":"Морозная цепь","alt":"Ледяной осколок"},
  stoneguard: {"name":"Горм","nameEn":"Gorm","role":"Тяжёлая защита","roleEn":"Heavy defense","hp":125,"damage":13,"range":1,"group":"front","skill":"Каменный кулак","alt":"Горный обвал"},
  roma: {"name":"Рома","nameEn":"Roma","role":"Крюк и натиск","roleEn":"Hook and brawl","hp":118,"damage":14,"range":1,"group":"front","skill":"Якорный крюк","alt":"Удар якорем"},
  vera: {"name":"Вера","nameEn":"Vera","role":"Натиск и щит","roleEn":"Charge and shield","hp":115,"damage":14,"range":1,"group":"front","skill":"Таран","alt":"Разворот щита"},
  sokol: {"name":"Сокол","nameEn":"Sokol","role":"Точные дальние удары","roleEn":"Precise ranged strikes","hp":96,"damage":11,"range":3,"group":"agile","skill":"Перекрёстный залп","alt":"Отскок сокола"},
  niva: {"name":"Нива","nameEn":"Niva","role":"Роща и поддержка","roleEn":"Grove and support","hp":103,"damage":12,"range":2,"group":"magic","skill":"Сила рощи","alt":"Живые лозы"},
  alchemist: {name:'Кайрен',nameEn:'Kairen',role:'Ослабляет и защищается',roleEn:'Weakens foes and guards',hp:104,damage:12,range:2,group:'magic',skill:'Катализатор',alt:'Эликсир стойкости'},
  saira: {name:'Сайра',nameEn:'Saira',role:'Парирование и лёгкие выпады',roleEn:'Parries and agile lunges',hp:102,damage:13,range:1,group:'agile',skill:'Лунное парирование',alt:'Лунный выпад'},
} as const;
export type ArenaHero = keyof typeof ARENA_HEROES;
type ArenaSkill = {bonus:number;reach?:number;advance?:number;retreat?:number;push?:number;pull?:boolean;defend?:boolean;pierce?:boolean;heal?:number;drain?:number;restore?:number;root?:boolean;interrupt?:boolean;lowBonus?:number;guardBonus?:number};
type ArenaSkillEntry = {nameEn:string;hint:string;hintEn:string;effect:ArenaSkill};
const EXPANDED_STYLES:Partial<Record<ArenaHero,readonly [ArenaSkillEntry,ArenaSkillEntry]>> = {
  saira:[{nameEn:'Moon Parry',hint:'Ответный удар под защитой отменяет тяжёлый удар.',hintEn:'Guarded counterstrike interrupts a heavy attack.',effect:{bonus:5,defend:true,interrupt:true}},{nameEn:'Moon Lunge',hint:'Выпад на две клетки с пробитием стойки и шагом назад.',hintEn:'Two-cell piercing lunge followed by a retreat.',effect:{bonus:7,reach:1,pierce:true,retreat:1}}],
  alchemist:[{nameEn:'Catalyst',hint:'Разряд на три клетки: пробивает стойку и отнимает 2 силы.',hintEn:'Piercing three-cell blast drains 2 stamina.',effect:{bonus:6,reach:1,pierce:true,drain:2}},{nameEn:'Guarding Elixir',hint:'Ответный удар под защитой, восстанавливает 9 ОЗ.',hintEn:'Guarded counterstrike restores 9 HP.',effect:{bonus:4,defend:true,heal:9}}],
  mage: [{"nameEn":"Rune Blast","hint":"Разряд на три клетки, пробивает защиту.","hintEn":"Piercing blast with three-cell reach.","effect":{"bonus":7,"reach":1,"pierce":true}},{"nameEn":"Fire Seal","hint":"Сильный удар на две клетки, лишает врага сил.","hintEn":"Powerful two-cell strike drains enemy stamina.","effect":{"bonus":11,"drain":3}}],
  assassin: [{"nameEn":"Shadow Step","hint":"Выпад на две клетки и удар, враг теряет силы.","hintEn":"Dash from two cells and drain enemy stamina.","effect":{"bonus":9,"reach":1,"advance":1,"drain":2}},{"nameEn":"Backstab","hint":"Пробивает стойку, особенно силён против защищающегося врага.","hintEn":"Pierces guard; extra damage against guarding foes.","effect":{"bonus":7,"pierce":true,"guardBonus":7}}],
  paladin: [{"nameEn":"Radiant Blade","hint":"Удар с восстановлением 10 ОЗ.","hintEn":"Strike that restores 10 HP.","effect":{"bonus":6,"heal":10}},{"nameEn":"Sacred Shield","hint":"Удар под защитой и восстановление 6 ОЗ.","hintEn":"Guarded strike that restores 6 HP.","effect":{"bonus":3,"defend":true,"heal":6}}],
  necromancer: [{"nameEn":"Life Drain","hint":"Удар и восстановление до 14 ОЗ.","hintEn":"Strike that restores up to 14 HP.","effect":{"bonus":5,"heal":14}},{"nameEn":"Bone Cage","hint":"Пробивающий удар, останавливает шаг врага и отнимает силы.","hintEn":"Piercing strike blocks enemy movement and drains stamina.","effect":{"bonus":6,"pierce":true,"root":true,"drain":2}}],
  berserk: [{"nameEn":"Blood Rage","hint":"Удар сильнее на 12 при половине здоровья или меньше.","hintEn":"Strike gains 12 damage at half HP or less.","effect":{"bonus":8,"lowBonus":12}},{"nameEn":"Wild Rush","hint":"Выпад с двух клеток, отбрасывает соперника.","hintEn":"Lunge from two cells and push enemy back.","effect":{"bonus":8,"reach":1,"advance":1,"push":1}}],
  shaman: [{"nameEn":"Spirit Thunder","hint":"Удар на три клетки, отнимает 3 выносливости врага.","hintEn":"Strike from three cells, drains 3 enemy stamina.","effect":{"bonus":8,"reach":1,"drain":3}},{"nameEn":"Ancestors Ward","hint":"Удар под защитой, возвращает 1 выносливость.","hintEn":"Guarded strike restores 1 stamina.","effect":{"bonus":3,"defend":true,"restore":1}}],
  engineer: [{"nameEn":"Trap Strike","hint":"Механизм бьёт на три клетки и останавливает шаг врага.","hintEn":"Mechanism hits from three cells and stops enemy movement.","effect":{"bonus":7,"reach":1,"root":true}},{"nameEn":"Armor-piercing Bolt","hint":"Разряд пробивает стойку и отбрасывает врага.","hintEn":"Piercing bolt pushes enemy back.","effect":{"bonus":6,"pierce":true,"push":1}}],
  druid: [{"nameEn":"Grasping Roots","hint":"Удар на три клетки, останавливает шаг врага.","hintEn":"Three-cell strike stops enemy movement.","effect":{"bonus":8,"reach":1,"root":true}},{"nameEn":"Grove Renewal","hint":"Удар с лечением до 15 ОЗ.","hintEn":"Strike restores up to 15 HP.","effect":{"bonus":5,"heal":15}}],
  huntress: [{"nameEn":"Snare Arrow","hint":"Стрела останавливает движение врага.","hintEn":"Arrow stops enemy movement.","effect":{"bonus":9,"root":true}},{"nameEn":"Huntress Volley","hint":"Сильный дальний удар, слабее против стойки.","hintEn":"Powerful ranged strike, weaker into guard.","effect":{"bonus":14}}],
  chronist: [{"nameEn":"Time Break","hint":"Удар на три клетки отменяет тяжёлый удар врага.","hintEn":"Three-cell strike interrupts an incoming heavy attack.","effect":{"bonus":7,"reach":1,"interrupt":true}},{"nameEn":"Time Rewind","hint":"Удар восстанавливает 1 силу и 5 ОЗ.","hintEn":"Strike restores 1 stamina and 5 HP.","effect":{"bonus":5,"restore":1,"heal":5}}],
  lancer: [{"nameEn":"Spear Lunge","hint":"С трёх клеток делает шаг вперёд и пробивает стойку.","hintEn":"Advance from three cells and pierce guard.","effect":{"bonus":6,"reach":1,"advance":1,"pierce":true}},{"nameEn":"Repelling Strike","hint":"Удар на две клетки с отбрасыванием врага.","hintEn":"Two-cell strike pushes enemy back.","effect":{"bonus":8,"push":1}}],
  frostwitch: [{"nameEn":"Frost Chain","hint":"Замораживает шаг врага и отнимает 2 силы.","hintEn":"Freezes enemy movement and drains 2 stamina.","effect":{"bonus":7,"root":true,"drain":2}},{"nameEn":"Ice Shard","hint":"Пробивающий удар на три клетки.","hintEn":"Piercing strike from three cells.","effect":{"bonus":9,"pierce":true}}],
  stoneguard: [{"nameEn":"Stone Fist","hint":"Удар пробивает стойку и прикрывает героя.","hintEn":"Piercing strike guards the hero.","effect":{"bonus":5,"pierce":true,"defend":true}},{"nameEn":"Mountain Fall","hint":"Удар отбрасывает врага и отнимает силы.","hintEn":"Strike pushes enemy back and drains stamina.","effect":{"bonus":9,"push":1,"drain":3}}],
  roma: [{"nameEn":"Anchor Hook","hint":"Притягивает врага с трёх клеток, останавливает его шаг.","hintEn":"Pulls an enemy from three cells and stops its movement.","effect":{"bonus":8,"reach":2,"pull":true,"root":true}},{"nameEn":"Anchor Smash","hint":"Удар якорем пробивает стойку и отнимает 2 силы.","hintEn":"Anchor strike pierces guard and drains 2 stamina.","effect":{"bonus":8,"pierce":true,"drain":2}}],
  vera: [{"nameEn":"Battering Charge","hint":"Выпад с двух клеток и удар под защитой.","hintEn":"Two-cell lunge with a guarded strike.","effect":{"bonus":7,"reach":1,"advance":1,"defend":true}},{"nameEn":"Shield Sweep","hint":"Удар отбрасывает врага и защищает героя.","hintEn":"Strike pushes enemy back and guards the hero.","effect":{"bonus":5,"push":1,"defend":true}}],
  sokol: [{"nameEn":"Crossfire","hint":"Точный залп с пробоем стойки.","hintEn":"Precise volley pierces guard.","effect":{"bonus":8,"pierce":true}},{"nameEn":"Falcon Step","hint":"Стрела и шаг назад с восстановлением 1 силы.","hintEn":"Arrow, step back and recover 1 stamina.","effect":{"bonus":6,"retreat":1,"restore":1}}],
  niva: [{"nameEn":"Grove Power","hint":"Удар лечит до 10 ОЗ и прикрывает от ответа.","hintEn":"Strike heals up to 10 HP and guards.","effect":{"bonus":3,"heal":10,"defend":true}},{"nameEn":"Living Vines","hint":"Удар на три клетки мешает шагу и истощает врага.","hintEn":"Three-cell strike blocks movement and drains stamina.","effect":{"bonus":7,"reach":1,"root":true,"drain":2}}],
};
export const expandedStyle = (id:ArenaHero,alt:boolean)=>EXPANDED_STYLES[id]?.[alt?1:0];
export type ArenaGroup='front'|'agile'|'magic';
export function arenaGroup(id:ArenaHero):ArenaGroup {
  const h=ARENA_HEROES[id];return 'group' in h?h.group:id==='warrior'||id==='ravna'?'front':id==='archer'?'agile':'magic';
}
type ArenaPattern='sentinel'|'lancer'|'alchemist'|'captain'|'shadow'|'rune'|'iron'|'legend';
type ArenaEnemy={name:string;plan:string;hp:number;damage:number;range:number;coins:number;xp:number;nameEn?:string;planEn?:string;art?:string;pattern?:ArenaPattern};
export const ARENA_ENEMIES:readonly ArenaEnemy[] = [
  { name: 'Каменный страж', plan: 'Сближается, чередует тяжёлые удары и защиту.', hp: 69, damage: 11, range: 1, coins: 100, xp: 45 },
  { name: 'Болотный стрелок', plan: 'Отступает от тех, кто подходит вплотную.', hp: 78, damage: 11, range: 3, coins: 120, xp: 45 },
  { name: 'Рунный дозорный', plan: 'Бьёт на две клетки и прикрывается стойкой.', hp: 96, damage: 13, range: 2, coins: 150, xp: 45 },
  { name: 'Чемпион рубежа', plan: 'На половине здоровья усиливает удары и бьёт дальше.', hp: 125, damage: 16, range: 1, coins: 220, xp: 120 },
  {name:'Страж арсенала',nameEn:'Armory Sentinel',plan:'Каждый третий ход встречает удар контратакой. Пробой стойки отменяет ответ.',planEn:'Counters attacks every third turn. Piercing the stance cancels the counter.',hp:140,damage:17,range:1,coins:260,xp:65,art:'ravna',pattern:'sentinel'},
  {name:'Копейщик перевала',nameEn:'Pass Lancer',plan:'Держит две клетки, отступает при сближении. Лови момент для выпада.',planEn:'Attacks from two cells and retreats up close. Time your advance.',hp:150,damage:18,range:2,coins:290,xp:70,art:'lancer',pattern:'lancer'},
  {name:'Болотный алхимик',nameEn:'Marsh Alchemist',plan:'Тяжёлый разряд на три клетки отнимает выносливость, только если попадёт.',planEn:'A heavy bolt from three cells drains stamina only on a hit.',hp:155,damage:19,range:3,coins:320,xp:75,art:'shaman',pattern:'alchemist'},
  {name:'Капитан дозора',nameEn:'Watch Captain',plan:'После половины здоровья дальность удваивается, чаще бьёт тяжело.',planEn:'At half health its reach doubles and heavy attacks become more frequent.',hp:180,damage:21,range:1,coins:450,xp:160,art:'paladin',pattern:'captain'},
  {name:'Мастер теней',nameEn:'Shadow Master',plan:'Приближается на две клетки за ход. Не рассчитывай на старую дистанцию.',planEn:'Closes two cells per turn. Do not rely on the previous distance.',hp:170,damage:22,range:1,coins:470,xp:90,art:'assassin',pattern:'shadow'},
  {name:'Рунный маг',nameEn:'Rune Mage',plan:'Чередует защиту и дальний удар, высасывающий выносливость.',planEn:'Alternates guarding with a ranged stamina-draining strike.',hp:185,damage:21,range:3,coins:500,xp:95,art:'mage',pattern:'rune'},
  {name:'Железный рыцарь',nameEn:'Iron Knight',plan:'В защитной стойке отвечает на атаку. Пережди или пробей защиту.',planEn:'Counters attacks while guarding. Wait or pierce its defense.',hp:210,damage:22,range:1,coins:560,xp:110,art:'stoneguard',pattern:'iron'},
  {name:'Первый чемпион',nameEn:'First Champion',plan:'На половине ОЗ меняет ритм, достаёт на две клетки, отнимает силы. Следи за намерениями.',planEn:'At half HP it changes rhythm, reaches two cells and drains stamina. Read its intent.',hp:235,damage:25,range:1,coins:800,xp:240,art:'berserk',pattern:'legend'},
];
export const ARENA_DIVISIONS=[{ru:'Рубеж',en:'Frontier'},{ru:'Ветеран',en:'Veteran'},{ru:'Легенда',en:'Legend'}] as const;
export const arenaDivision=(index:number)=>ARENA_DIVISIONS[Math.max(0,Math.min(2,Math.floor(index/4)))];
const MAX_COINS=150+ARENA_ENEMIES.reduce((n,e)=>n+e.coins,0);
type Slot = 'weapon' | 'armor' | 'charm';
export const ARENA_GEAR = [
  { id:'blade', slot:'weapon', name:'Клинок караула', price:110, hp:0, damage:4, stamina:0 },
  { id:'axe', slot:'weapon', name:'Секира героя', price:240, hp:0, damage:8, stamina:0 },
  { id:'vest', slot:'armor', name:'Стёганка', price:100, hp:16, damage:0, stamina:0 },
  { id:'plate', slot:'armor', name:'Панцирь чемпиона', price:240, hp:30, damage:0, stamina:0 },
  { id:'ring', slot:'charm', name:'Печать равновесия', price:120, hp:0, damage:0, stamina:1 },
  { id:'amulet', slot:'charm', name:'Медальон рубежа', price:250, hp:12, damage:2, stamina:2 },
  {id:'fang',slot:'weapon',name:'Клык ветерана',nameEn:'Veteran Fang',price:350,hp:0,damage:12,stamina:1,wins:4},
  {id:'swift',slot:'weapon',name:'Быстрые клинки',nameEn:'Swift Blades',price:330,hp:0,damage:8,stamina:3,wins:4},
  {id:'wall',slot:'armor',name:'Стена ветерана',nameEn:'Veteran Bulwark',price:340,hp:44,damage:0,stamina:1,wins:4},
  {id:'light',slot:'armor',name:'Лёгкая броня',nameEn:'Light Armor',price:330,hp:30,damage:0,stamina:4,wins:4},
  {id:'sigil',slot:'charm',name:'Печать ветерана',nameEn:'Veteran Sigil',price:330,hp:16,damage:4,stamina:3,wins:4},
  {id:'focus',slot:'charm',name:'Талисман натиска',nameEn:'Assault Talisman',price:350,hp:0,damage:7,stamina:3,wins:4},
  {id:'legend_blade',slot:'weapon',name:'Меч легенды',nameEn:'Legend Blade',price:550,hp:0,damage:17,stamina:1,wins:8},
  {id:'legend_plate',slot:'armor',name:'Доспех легенды',nameEn:'Legend Plate',price:550,hp:62,damage:0,stamina:1,wins:8},
  {id:'legend_charm',slot:'charm',name:'Знак легенды',nameEn:'Legend Charm',price:520,hp:22,damage:6,stamina:4,wins:8},
] as const;
export const gearUnlock=(g:typeof ARENA_GEAR[number])=>'wins' in g?g.wins:0;
export type GearId = typeof ARENA_GEAR[number]['id'];
/** Optional permanent skill cups. Fixed equipment isolates them from the ladder economy. */
export const ARENA_CUPS=[
  {id:'discipline',unlock:4,opponent:3,ru:'Стальная дисциплина',en:'Steel discipline',hint:'Тяжёлый удар недоступен. Победи за счёт стойки, быстрых ударов и умения.',hintEn:'Heavy attacks are disabled. Win using guard, quick attacks and your skill.',gear:['blade','vest','ring'],hpMult:1,damageAdd:0,startHp:1,limit:50,xp:30},
  {id:'tempo',unlock:8,opponent:6,ru:'Кубок темпа',en:'Cup of tempo',hint:'Соперник сильнее. Обычное восстановление отключено: стойка +2 выносливости, эффекты умений работают.',hintEn:'Stronger opponent. No passive stamina recovery: guard restores +2; skill effects still work.',gear:['fang','wall','sigil'],hpMult:1.15,damageAdd:2,startHp:1,limit:50,xp:40},
  {id:'stand',unlock:4,opponent:3,ru:'Ни шагу назад',en:'Stand your ground',hint:'Отступление недоступно. Переживи натиск чемпиона; защищайся и выбирай момент для ответа. Умения сохраняют свои эффекты.',hintEn:'Retreat action is disabled. Weather the champion’s assault; guard and time your strikes. Skills retain their effects.',gear:['axe','plate','amulet'],hpMult:1.1,damageAdd:1,startHp:1,limit:40,xp:35},
  {id:'precision',unlock:8,opponent:7,ru:'Точный расчёт',en:'Precision trial',hint:'Быстрый удар недоступен. Начни с 65% ОЗ, расходуй силы на тяжёлые удары и умения.',hintEn:'Quick attacks are disabled. Start at 65% HP and manage stamina for heavy attacks and skills.',gear:['fang','wall','sigil'],hpMult:1,damageAdd:0,startHp:.65,limit:40,xp:45},
  {id:'legend',unlock:12,opponent:11,ru:'Последний чемпион',en:'Final champion',hint:'Начни с 75% ОЗ. Соперник сильнее; выиграй за 35 ходов.',hintEn:'Start at 75% HP. The enemy is stronger; win within 35 turns.',gear:['legend_blade','legend_plate','legend_charm'],hpMult:1.08,damageAdd:2,startHp:.75,limit:35,xp:60},
] as const;
export type ArenaCupId=typeof ARENA_CUPS[number]['id'];
export const arenaCup=(id:unknown)=>ARENA_CUPS.find(c=>c.id===id);
export const arenaCupXp=(p:ArenaProgress)=>ARENA_CUPS.reduce((n,c)=>n+(p.cups?.[c.id]?c.xp:0),0);
export const ARENA_GAUNTLET={unlock:4,opponents:[2,4,7],gear:['fang','wall','sigil'],heal:.45,restHeal:.15,mastery:60} as const;
type GauntletStage={stage:0|1|2;turns:number};
export type ArenaRest='heal'|'rest';
export type ArenaAction = 'advance' | 'retreat' | 'quick' | 'heavy' | 'guard' | 'skill';
type BattleStatus = 'active' | 'won' | 'lost' | 'draw';
export const ARENA_TURN_LIMIT=12;
export type ArenaTurnState={hp:number;enemyHp:number;stamina:number;enemyStamina:number;gap:number};
export type ArenaTurn={round:number;action:ArenaAction;intent:Exclude<ArenaAction,'skill'>;before:ArenaTurnState;after:ArenaTurnState;cell?:number;log:string};
export type Fight = {
  round: number; p: number; e: number; hp: number; enemyHp: number; stamina: number; enemyStamina: number;
  dragon: { cell: number; turns: number } | null; cooldown?:number; status: BattleStatus; log: string; replay?: number; cup?:ArenaCupId; cupFirst?:true; gauntlet?:GauntletStage; turns?:ArenaTurn[];
};
export type DuelRecord={rounds:number;hp:number};
export const ARENA_ARCHIVE_LIMIT=3;
export type ArenaArchivedDuel={opponent:number;mode:'ladder'|'practice'|'cup'|'gauntlet';cup?:ArenaCupId;stage?:number;rounds:number;status:Exclude<BattleStatus,'active'>;final:ArenaTurnState;turns:ArenaTurn[]};
export type ArenaProgress = { wins: number; coins: number; xp: number; alt: boolean; gear: Partial<Record<Slot,GearId>>; fight: Fight | null; owned?:GearId[]; records?:Partial<Record<number,DuelRecord>>; cups?:Partial<Record<ArenaCupId,DuelRecord>>; gauntletBest?:DuelRecord; archive?:ArenaArchivedDuel[];badges?:ArenaBadges };
export const arenaEnduranceXp=(p:ArenaProgress)=>p.gauntletBest?ARENA_GAUNTLET.mastery:0;
export const arenaTotalXp=(p:ArenaProgress)=>p.xp+arenaCupXp(p)+arenaEnduranceXp(p);
export type ArenaSave = { version: 1; hero: ArenaHero; heroes: Record<ArenaHero,ArenaProgress> };
export type Intent = { type: Exclude<ArenaAction,'skill'>; range: number; damage: number; cost: number; counter?:number; drain?:number; steps?:number };
const actions = ['advance','retreat','quick','heavy','guard','skill'] as const;
const heroIds = Object.keys(ARENA_HEROES) as ArenaHero[];
const fresh = (): ArenaProgress => ({ wins:0, coins:150, xp:0, alt:false, gear:{}, fight:null });
export const freshArena = (): ArenaSave => ({ version:1,hero:'warrior',heroes:Object.fromEntries(heroIds.map(id=>[id,fresh()])) as ArenaSave['heroes'] });
const hasHero = (v: unknown): v is ArenaHero => typeof v === 'string' && heroIds.includes(v as ArenaHero);
const integer = (v:unknown, min:number, max:number):v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const turnState=(f:Fight):ArenaTurnState=>({hp:f.hp,enemyHp:f.enemyHp,stamina:f.stamina,enemyStamina:f.enemyStamina,gap:f.e-f.p});
const sameTurnState=(a:ArenaTurnState,b:ArenaTurnState)=>a.hp===b.hp&&a.enemyHp===b.enemyHp&&a.stamina===b.stamina&&a.enemyStamina===b.enemyStamina&&a.gap===b.gap;
function readTurnState(v:unknown):ArenaTurnState|null{
 if(!v||typeof v!=='object')return null;
 const r=v as Partial<ArenaTurnState>;
 return integer(r.hp,0,1000)&&integer(r.enemyHp,0,1000)&&integer(r.stamina,0,64)&&integer(r.enemyStamina,0,8)&&integer(r.gap,1,6)?{hp:r.hp,enemyHp:r.enemyHp,stamina:r.stamina,enemyStamina:r.enemyStamina,gap:r.gap}:null;
}
/** A descriptive, bounded turn history. Invalid optional history never invalidates a valid fight. */
export function readArenaTurns(raw:unknown,f:Fight):ArenaTurn[]|undefined{
 return readTurnHistory(raw,f.round,f.status,turnState(f));
}
function readTurnHistory(raw:unknown,round:number,status:BattleStatus,final:ArenaTurnState):ArenaTurn[]|undefined{
 if(!Array.isArray(raw)||!raw.length||raw.length>ARENA_TURN_LIMIT)return;
 const rows:ArenaTurn[]=[];
 for(const r of raw){
  if(!r||!integer(r.round,1,60)||!actions.includes(r.action)||!actions.includes(r.intent)||r.intent==='skill'||typeof r.log!=='string'||r.cell!==undefined&&(!integer(r.cell,0,6)||r.action!=='skill'))return;
  const before=readTurnState(r.before),after=readTurnState(r.after),prev=rows.at(-1);
  if(!before||!after||prev&&(r.round!==prev.round+1||!sameTurnState(prev.after,before)))return;
  rows.push({round:r.round,action:r.action,intent:r.intent,before,after,...(r.cell!==undefined?{cell:r.cell}:{}),log:r.log.slice(0,240)});
 }
 const last=rows.at(-1)!;
 if(last.round!==(status==='active'?round-1:round)||!sameTurnState(last.after,final))return;
 return rows;
}
function readArenaArchive(raw:unknown):ArenaArchivedDuel[]|undefined{
 if(!Array.isArray(raw))return;
 const out:ArenaArchivedDuel[]=[];
 for(const r of raw.slice(-ARENA_ARCHIVE_LIMIT)){
  if(!r||!integer(r.opponent,0,ARENA_ENEMIES.length-1)||!['ladder','practice','cup','gauntlet'].includes(r.mode)||!['won','lost','draw'].includes(r.status)||!integer(r.rounds,1,60))continue;
  const cup=arenaCup(r.cup),final=readTurnState(r.final);
  if(!final||(r.mode==='cup'?(!cup||cup.opponent!==r.opponent||r.rounds>cup.limit):r.cup!==undefined)||(r.mode==='gauntlet'?(!integer(r.stage,0,2)||ARENA_GAUNTLET.opponents[r.stage as 0|1|2]!==r.opponent):r.stage!==undefined))continue;
  if(final.enemyHp>Math.round(ARENA_ENEMIES[r.opponent].hp*(cup?.hpMult??1))||
    (r.status==='won'?final.enemyHp!==0||final.hp===0:r.status==='lost'?final.hp!==0||final.enemyHp===0:!final.hp||!final.enemyHp||r.rounds!==(cup?.limit??60)))continue;
  const turns=readTurnHistory(r.turns,r.rounds,r.status,final);if(!turns)continue;
  out.push({opponent:r.opponent,mode:r.mode,status:r.status,rounds:r.rounds,final,turns,...(cup?{cup:cup.id}:{}),...(r.mode==='gauntlet'?{stage:r.stage}:{})});
 }
 return out.length?out:undefined;
}
/** Save the real finished fight only when it is about to be replaced. No reward or score is awarded here. */
function archivePrevious(p:ArenaProgress):ArenaProgress{
 const f=p.fight;if(!f||f.status==='active'||!f.turns?.length)return p;
 const row:ArenaArchivedDuel={opponent:opponentIndex(p),mode:f.gauntlet?'gauntlet':f.cup?'cup':f.replay!==undefined?'practice':'ladder',status:f.status,rounds:f.round,final:turnState(f),turns:f.turns,...(f.cup?{cup:f.cup}:{}),...(f.gauntlet?{stage:f.gauntlet.stage}:{})};
 const verified=readArenaArchive([...(p.archive??[]),row]);return verified?{...p,archive:verified}:p;
}
export function readArena(raw: string | null, campaignXp: (hero: ArenaHero) => number = () => 0): ArenaSave {
  const save = freshArena();
  try {
    const v = JSON.parse(raw ?? 'null');
    if (v?.version !== 1 || !v.heroes || !hasHero(v.hero)) return save;
    save.hero = v.hero;
    for (const id of heroIds) {
      const p = v.heroes[id], n = save.heroes[id];
      if (!p || !integer(p.wins,0,ARENA_ENEMIES.length) || !integer(p.coins,0,MAX_COINS)) continue;
      n.wins = p.wins; n.coins = p.coins;
      const badges=readArenaBadges(p.badges,n.wins);if(Object.keys(badges).length)n.badges=badges;
      const archive=readArenaArchive(p.archive);if(archive)n.archive=archive;
      n.xp = ARENA_ENEMIES.slice(0,n.wins).reduce((a,e)=>a+e.xp,0);
      if(p.cups&&typeof p.cups==='object'){
        const cups:NonNullable<ArenaProgress['cups']>={};
        for(const c of ARENA_CUPS){const r=p.cups[c.id];if(n.wins>=c.unlock&&r&&integer(r.rounds,1,c.limit)&&integer(r.hp,1,100))cups[c.id]={rounds:r.rounds,hp:r.hp};}
        if(Object.keys(cups).length)n.cups=cups;
      }
      n.alt = p.alt === true && n.xp + arenaCupXp(n) + campaignXp(id) >= MASTERY_UNLOCK;
      for (const g of ARENA_GEAR) if (p.gear?.[g.slot] === g.id&&gearUnlock(g)<=n.wins) n.gear[g.slot] = g.id;
      if(Array.isArray(p.owned)){
        n.owned=ARENA_GEAR.filter(g=>gearUnlock(g)<=n.wins&&p.owned.includes(g.id)).map(g=>g.id);
        for(const id of Object.values(n.gear))if(id&&!n.owned.includes(id))n.owned.push(id);
      }
      if(p.records&&typeof p.records==='object'){
        const records:NonNullable<ArenaProgress['records']>={};
        for(let i=0;i<n.wins;i++){const r=p.records[i];if(r&&integer(r.rounds,1,60)&&integer(r.hp,0,100))records[i]={rounds:r.rounds,hp:r.hp};}
        if(Object.keys(records).length)n.records=records;
      }
      if(n.wins>=ARENA_GAUNTLET.unlock&&p.gauntletBest&&integer(p.gauntletBest.rounds,3,180)&&integer(p.gauntletBest.hp,1,100))n.gauntletBest={rounds:p.gauntletBest.rounds,hp:p.gauntletBest.hp};
      const f=p.fight,cup=arenaCup(f?.cup),gauntlet:GauntletStage|undefined=f?.gauntlet&&n.wins>=ARENA_GAUNTLET.unlock&&integer(f.gauntlet.stage,0,2)&&integer(f.gauntlet.turns,f.gauntlet.stage,f.gauntlet.stage*60)&&f.replay===ARENA_GAUNTLET.opponents[f.gauntlet.stage]&&f.cup===undefined?{stage:f.gauntlet.stage,turns:f.gauntlet.turns}:undefined,b=combatStats(id,n,cup?.id,!!gauntlet);
      if (f && (f.gauntlet===undefined||gauntlet) && (f.cup===undefined||cup&&n.wins>=cup.unlock&&f.replay===cup.opponent) && integer(f.round,1,cup?.limit??60) && integer(f.p,0,6) && integer(f.e,f.p+1,6) && integer(f.hp,0,b.maxHp) &&
          integer(f.enemyHp,0,Math.max(...ARENA_ENEMIES.map(e=>e.hp))*1.1) && integer(f.stamina,0,b.maxStamina) && integer(f.enemyStamina,0,8) &&
          (f.status === 'active' || f.status === 'lost' || f.status === 'won' || f.status === 'draw')) {
        const replay = gauntlet?ARENA_GAUNTLET.opponents[gauntlet.stage]:integer(f.replay,0,n.wins-1) ? f.replay : undefined;
        if (f.replay !== undefined && replay === undefined) continue;
        if (f.status === 'active' && (!f.hp || !f.enemyHp || (n.wins === ARENA_ENEMIES.length && replay === undefined))) continue;
        const opponent=ARENA_ENEMIES[replay??Math.min(ARENA_ENEMIES.length-1,f.status==='won'?Math.max(0,n.wins-1):n.wins)];
        if(!opponent||f.enemyHp>Math.round(opponent.hp*(cup?.hpMult??1)))continue;
        n.fight = { round:f.round,p:f.p,e:f.e,hp:f.hp,enemyHp:f.enemyHp,stamina:f.stamina,enemyStamina:f.enemyStamina,
          dragon: f.dragon && integer(f.dragon.cell,0,6) && integer(f.dragon.turns,1,2) ? { cell:f.dragon.cell,turns:f.dragon.turns } : null,
          status:f.status,...(gauntlet?{gauntlet}:{}),...(integer(f.cooldown,1,1)?{cooldown:1}:{}),...(replay === undefined ? {} : {replay}),...(cup?{cup:cup.id,...(f.cupFirst===true&&f.status==='won'&&n.cups?.[cup.id]?{cupFirst:true as const}:{})}:{}),log:typeof f.log === 'string' ? f.log.slice(0,240) : '' };
        const turns=readArenaTurns(f.turns,n.fight);if(turns)n.fight.turns=turns;
      }
    }
  } catch { /* Local storage is optional; start a separate Arena profile. */ }
  return save;
}
export function combatStats(id:ArenaHero,p:ArenaProgress,cupId:ArenaCupId|undefined=p.fight?.status==='active'?p.fight.cup:undefined,gauntlet=p.fight?.status==='active'&&!!p.fight.gauntlet) {
  const h=ARENA_HEROES[id],cup=arenaCup(cupId),gear=ARENA_GEAR.filter(g=>gauntlet?(ARENA_GAUNTLET.gear as readonly string[]).includes(g.id):cup?(cup.gear as readonly string[]).includes(g.id):p.gear[g.slot]===g.id);
  return { maxHp:h.hp+gear.reduce((s,g)=>s+g.hp,0), damage:h.damage+gear.reduce((s,g)=>s+g.damage,0),
    maxStamina:8+gear.reduce((s,g)=>s+g.stamina,0), range:h.range };
}
export const arenaOwns=(p:ArenaProgress,id:GearId)=>p.owned?.includes(id)===true||Object.values(p.gear).includes(id);
export function purchaseGear(p:ArenaProgress,id:GearId):ArenaProgress {
  const g=ARENA_GEAR.find(x=>x.id===id);if(!g||p.fight?.status==='active'||gauntletPending(p)||gearUnlock(g)>p.wins||p.gear[g.slot]===id)return p;
  const cost=arenaOwns(p,id)?0:g.price;if(p.coins<cost)return p;
  const owned=ARENA_GEAR.filter(item=>arenaOwns(p,item.id)||item.id===id).map(item=>item.id);
  return {...p,coins:p.coins-cost,gear:{...p.gear,[g.slot]:id},owned};
}
export type ArenaGearOffer={id:GearId;cost:number;damage:number;hp:number;stamina:number;replaces?:GearId};
/** One affordable, non-downgrading purchase for the hero's role.
 * Existing gear is retained in the collection. Trade-offs remain manual. */
export function arenaGearOffer(id:ArenaHero,p:ArenaProgress):ArenaGearOffer|null{
 return rankArenaGear(id,p,false);
}
/** Only after every strictly non-downgrading improvement is unaffordable or exhausted. */
export function arenaGearAlternative(id:ArenaHero,p:ArenaProgress):ArenaGearOffer|null{
 return arenaGearOffer(id,p)?null:rankArenaGear(id,p,true);
}
function rankArenaGear(id:ArenaHero,p:ArenaProgress,tradeoff:boolean):ArenaGearOffer|null{
 if(p.fight?.status==='active'||gauntletPending(p))return null;
 const now=combatStats(id,p),base=ARENA_HEROES[id],group=arenaGroup(id);
 const weights=group==='front'?{hp:1.9,damage:1,stamina:1}:group==='agile'?{hp:.85,damage:1.4,stamina:1.1}:{hp:1.05,damage:1.1,stamina:1.7};
 let best:ArenaGearOffer|null=null,bestScore=-1;
 for(const gear of ARENA_GEAR){
  const candidate=purchaseGear(p,gear.id);if(candidate===p)continue;
  const stats=combatStats(id,candidate),damage=stats.damage-now.damage,hp=stats.maxHp-now.maxHp,stamina=stats.maxStamina-now.maxStamina,cost=p.coins-candidate.coins;
  const loses=damage<0||hp<0||stamina<0;
  if(loses!==tradeoff||!damage&&!hp&&!stamina)continue;
  const score=(weights.damage*damage/base.damage+weights.hp*hp/base.hp+weights.stamina*stamina/8)/(1+cost/250);
  if(score>0&&score>bestScore){bestScore=score;const replaces=p.gear[gear.slot];best={id:gear.id,cost,damage,hp,stamina,...(replaces?{replaces}:{})};}
 }
 return best;
}
export function opponentIndex(p:ArenaProgress):number {
  return p.fight?.replay ?? Math.min(ARENA_ENEMIES.length-1,p.fight?.status==='won'?Math.max(0,p.wins-1):p.wins);
}
export function beginDuel(id:ArenaHero,p:ArenaProgress,replay?:number):ArenaProgress {
  if (replay!==undefined && !integer(replay,0,p.wins-1)) return p;
  const enemy=ARENA_ENEMIES[replay ?? p.wins], stats=combatStats(id,p);
  if (!enemy || p.fight?.status==='active'||gauntletPending(p)) return p;
  return {...archivePrevious(p),fight:{round:1,p:1,e:5,hp:stats.maxHp,enemyHp:enemy.hp,stamina:6,enemyStamina:6,dragon:null,status:'active',...(replay === undefined ? {} : {replay}),log:'Дуэль началась. Читай намерение соперника перед ходом.'}};
}
export function beginCup(id:ArenaHero,p:ArenaProgress,cupId:unknown):ArenaProgress{
  const c=arenaCup(cupId);if(!c||p.wins<c.unlock||p.fight?.status==='active'||gauntletPending(p))return p;
  const base=beginDuel(id,p,c.opponent),stats=combatStats(id,p,c.id);
  if(!base.fight||base===p)return p;
  return {...base,fight:{...base.fight,cup:c.id,hp:Math.floor(stats.maxHp*c.startHp),enemyHp:Math.round(ARENA_ENEMIES[c.opponent].hp*c.hpMult),log:'Испытание началось. Условия кубка действуют с первого хода.'}};
}
function gauntletFight(id:ArenaHero,p:ArenaProgress,stage:0|1|2,turns:number,hp?:number,stamina?:number):Fight{
 const stats=combatStats(id,p,undefined,true),replay=ARENA_GAUNTLET.opponents[stage];
 return {round:1,p:1,e:5,hp:hp??stats.maxHp,enemyHp:ARENA_ENEMIES[replay].hp,stamina:stamina??stats.maxStamina,enemyStamina:6,dragon:null,status:'active',replay,gauntlet:{stage,turns},log:'Испытание на выносливость. Здоровье переносится между боями.'};
}
export const gauntletPending=(p:ArenaProgress)=>!!p.fight?.gauntlet&&p.fight.status==='won'&&p.fight.gauntlet.stage<2;
export function abandonGauntlet(p:ArenaProgress):ArenaProgress{return gauntletPending(p)?{...archivePrevious(p),fight:null}:p;}
export function beginGauntlet(id:ArenaHero,p:ArenaProgress):ArenaProgress{
 if(p.wins<ARENA_GAUNTLET.unlock||p.fight?.status==='active'||gauntletPending(p))return p;
 return {...archivePrevious(p),fight:gauntletFight(id,p,0,0)};
}
export function advanceGauntlet(id:ArenaHero,p:ArenaProgress,rest:ArenaRest):ArenaProgress{
 const f=p.fight,stage=f?.gauntlet?.stage;if(!f||f.status!=='won'||stage===undefined||stage>=2||!['heal','rest'].includes(rest))return p;
 const stats=combatStats(id,p,undefined,true),hp=Math.min(stats.maxHp,f.hp+Math.floor(stats.maxHp*(rest==='heal'?ARENA_GAUNTLET.heal:ARENA_GAUNTLET.restHeal))),stamina=rest==='rest'?stats.maxStamina:f.stamina;
 return {...archivePrevious(p),fight:gauntletFight(id,p,(stage+1) as 1|2,f.gauntlet!.turns+f.round,hp,stamina)};
}
export function incoming(p:ArenaProgress):Intent {
  const f=p.fight!,cup=arenaCup(f.cup),slot=opponentIndex(p),enemy=ARENA_ENEMIES[slot],gap=f.e-f.p,enraged=(slot===3||enemy.pattern==='captain'||enemy.pattern==='legend') && f.enemyHp<=Math.round(enemy.hp*(cup?.hpMult??1))/2;
  const range=enraged?2:enemy.range,damage=enemy.damage+(cup?.damageAdd??0)+(enraged?slot===3?3:4:0);
  if(enemy.pattern){
    const pat=enemy.pattern;
    if(gap>range)return {type:'advance',range,damage:0,cost:0,...(pat==='shadow'?{steps:2}:{})};
    if((pat==='lancer'||pat==='shadow')&&gap===1&&f.e<6&&f.round%2!==0)return {type:'retreat',range,damage:0,cost:0};
    if((pat==='sentinel'||pat==='iron'||pat==='legend')&&f.round%3===0)return {type:'guard',range,damage:0,cost:0,counter:pat==='sentinel'?18:pat==='iron'?24:28};
    if(pat==='rune'&&f.round%2!==0)return {type:'guard',range,damage:0,cost:0};
    const heavy=pat==='rune'?f.round%2===0:enraged?f.round%2===0:pat==='iron'?f.round%4===0:f.round%3===0;
    if(f.enemyStamina>=3&&heavy)return {type:'heavy',range,damage:damage+(pat==='legend'?20:slot>=8?16:12),cost:3,...(pat==='alchemist'||pat==='rune'||pat==='legend'&&enraged?{drain:pat==='legend'?2:3}:{})};
    if(f.enemyStamina<1)return {type:'guard',range,damage:0,cost:0};
    return {type:'quick',range,damage,cost:1};
  }
  if (gap>range) return {type:'advance',range,damage:0,cost:0};
  if (slot===1 && gap===1 && f.e<6 && f.round%2!==0) return {type:'retreat',range,damage:0,cost:0};
  if (f.enemyStamina>=3 && (enraged ? f.round%2===0 : f.round%3===0)) return {type:'heavy',range,damage:damage+8,cost:3};
  if (f.enemyStamina<1 || ((slot===0 || slot===2) && f.round%4===0)) return {type:'guard',range,damage:0,cost:0};
  return {type:'quick',range,damage,cost:1};
}
export function allowed(id:ArenaHero,p:ArenaProgress,action:ArenaAction) {
  const f=p.fight;
  if (!f || f.status!=='active' || !actions.includes(action)) return false;
  const range=ARENA_HEROES[id].range, gap=f.e-f.p;
  if(action==='advance') return gap>1;
  if(action==='retreat') return f.cup!=='stand'&&f.p>0;
  if(action==='quick') return f.cup!=='precision'&&gap<=range && f.stamina>=1;
  if(action==='heavy') return f.cup!=='discipline'&&gap<=range&&f.stamina>=3;
  if(action==='skill') return !f.cooldown && f.stamina>=3 && (id==='lera' ? !f.dragon : gap<=range+(expandedStyle(id,p.alt)?.effect.reach??((id==='archer'&&p.alt)||(id==='mirra'&&!p.alt)?1:0)));
  return action==='guard';
}
export function canAim(p:ArenaProgress,cell:number) {
  if(!p.fight || p.fight.status!=='active' || !integer(cell,0,6) || Math.abs(cell-p.fight.p)>3) return false;
  return p.alt ? Math.abs(cell-p.fight.e)<=1 : cell!==p.fight.p && cell!==p.fight.e;
}
export function duelTurn(id:ArenaHero,p:ArenaProgress,action:ArenaAction,cell?:number):ArenaProgress {
  if (!allowed(id,p,action) || action==='skill' && id==='lera' && (cell===undefined || !canAim(p,cell))) return p;
  const old=p.fight!, stats=combatStats(id,p), opponent=ARENA_ENEMIES[opponentIndex(p)], intent=incoming(p);
  const f:Fight={...old,dragon:old.dragon?{...old.dragon}:null}, log:string[]=[];
  let defense=false, damage=0, ignore=false, root=false, interrupt=false;
  if (action==='advance') f.p++;
  if (action==='retreat') f.p--;
  if (action==='guard') { defense=true; f.stamina++; log.push('Стойка: меньше урона, больше сил.'); }
  if (action==='quick' || action==='heavy') { const heavy=action==='heavy'; damage=stats.damage+(heavy?9:0); f.stamina-=heavy?3:1; }
  if (action==='skill') {
    f.stamina-=3; f.cooldown=2;
    const style=expandedStyle(id,p.alt)?.effect;
    if(style){
      damage=stats.damage+style.bonus+(style.lowBonus&&old.hp<=stats.maxHp/2?style.lowBonus:0)+(style.guardBonus&&intent.type==='guard'?style.guardBonus:0);
      defense=!!style.defend;ignore=!!style.pierce;root=!!style.root;interrupt=!!style.interrupt;
      if(style.advance)f.p=Math.min(f.e-1,f.p+style.advance);
      if(style.retreat)f.p=Math.max(0,f.p-style.retreat);
      if(style.pull)f.e=f.p+1;
      if(style.push)f.e=Math.min(6,f.e+style.push);
      if(style.heal){const healed=Math.min(style.heal,stats.maxHp-f.hp);f.hp+=healed;if(healed)log.push(`Лечение: +${healed} ОЗ.`);}
      if(style.drain){const drained=Math.min(style.drain,f.enemyStamina);f.enemyStamina-=drained;if(drained)log.push(`Враг теряет силы: −${drained}.`);}
      if(style.restore)f.stamina=Math.min(stats.maxStamina,f.stamina+style.restore);
      if(root&&(intent.type==='advance'||intent.type==='retreat'))log.push('Движение врага остановлено.');
      if(interrupt&&intent.type==='heavy')log.push('Тяжёлый удар прерван.');
    }
    if(id==='warrior') { damage=stats.damage+(p.alt?3:8); defense=p.alt; ignore=!p.alt; }
    if(id==='ravna') { damage=stats.damage+(p.alt?2:6); defense=true; if(p.alt&&(intent.type==='quick'||intent.type==='heavy')) damage+=6; }
    if(id==='mirra') { damage=stats.damage+(p.alt?9:5); ignore=p.alt; }
    if(id==='archer') { damage=stats.damage+(p.alt?11:4); if(!p.alt && f.p>0) f.p--; }
    if(id==='lera' && cell!==undefined) {
      if(p.alt) { damage=19; log.push('Искра взорвалась.'); }
      else { f.dragon={cell,turns:2}; log.push('Дракончик занял клетку.'); }
    }
  }
  const wound=(amount:number,piercing=false) => {
    const hit=intent.type==='guard'&&!piercing ? Math.ceil(amount/2) : amount;
    f.enemyHp=Math.max(0,f.enemyHp-hit); log.push(`Ты: −${hit} ОЗ врагу.`);
  };
  if(damage) wound(damage,ignore);
  if(f.enemyHp>0) {
    if(!root && intent.type==='advance' && f.e-f.p>1) f.e-=Math.min(intent.steps??1,f.e-f.p-1);
    if(!root && intent.type==='retreat' && f.e<6) f.e++;
    if(intent.type==='quick' || intent.type==='heavy') {
      f.enemyStamina=Math.max(0,f.enemyStamina-intent.cost);
      if(interrupt&&intent.type==='heavy') { /* The telegraphed attack is interrupted. */ }
      else if(f.e-f.p<=intent.range) {
        const hit=defense?Math.ceil(intent.damage/2):intent.damage;
        f.hp=Math.max(0,f.hp-hit); log.push(`Враг: −${hit} ОЗ тебе.`);
        if(intent.drain){const drained=defense?Math.ceil(intent.drain/2):intent.drain;f.stamina=Math.max(0,f.stamina-drained);log.push(`Потеря сил: −${drained} выносливости.`);}
      } else log.push('Враг не достал.');
    }
    if(intent.type==='guard'){
      f.enemyStamina++;
      if(intent.counter&&damage&&!ignore&&f.e-f.p<=intent.range){
        const hit=defense?Math.ceil(intent.counter/2):intent.counter;f.hp=Math.max(0,f.hp-hit);log.push(`Контратака: −${hit} ОЗ тебе.`);
      }
    }
  }
  if(f.hp>0 && f.enemyHp>0 && f.dragon) {
    if(Math.abs(f.dragon.cell-f.e)<=1) { wound(10); log.push('Удар дракончика.'); }
    f.dragon.turns--; if(!f.dragon.turns) f.dragon=null;
  }
  if(f.cooldown){f.cooldown--;if(!f.cooldown)delete f.cooldown;}
  f.stamina=Math.min(stats.maxStamina,f.stamina+(f.cup==='tempo'&&action!=='guard'?0:1));
  f.enemyStamina=Math.min(8,f.enemyStamina+1);
  f.log=log.join(' ') || 'Дистанция изменилась.';
  f.turns=[...(old.turns??[]),{round:old.round,action,intent:intent.type,before:turnState(old),after:turnState(f),...(action==='skill'&&id==='lera'&&cell!==undefined?{cell}:{}),log:f.log.slice(0,240)}].slice(-ARENA_TURN_LIMIT);
  if(!f.enemyHp) {
    f.status='won';
    const index=opponentIndex(p),record={rounds:f.round,hp:Math.round(f.hp/stats.maxHp*100)},oldRecord=p.records?.[index];
    if(f.gauntlet){
      if(f.gauntlet.stage<2){f.log+=' Выбери восстановление перед следующим боем.';return {...p,fight:f};}
      const result={rounds:f.gauntlet.turns+f.round,hp:Math.max(1,record.hp)},best=p.gauntletBest;
      const improved=!best||result.rounds<best.rounds||result.rounds===best.rounds&&result.hp>best.hp;
      f.log+=' Три боя пройдены. Результат сохраняется отдельно.';
      return {...p,fight:f,gauntletBest:improved?result:best};
    }
    if(f.cup){
      const c=arenaCup(f.cup)!,previous=p.cups?.[c.id];record.hp=Math.max(1,record.hp);
      const best=!previous||record.rounds<previous.rounds||record.rounds===previous.rounds&&record.hp>previous.hp;
      const cups=best?{...p.cups,[c.id]:record}:p.cups;if(!previous)f.cupFirst=true;
      f.log+=previous?' Кубок повторён, дополнительных наград нет.':` Кубок пройден. +${c.xp} ОМ за первое прохождение.`;
      return {...p,fight:f,cups};
    }
    const records=!oldRecord||record.rounds<oldRecord.rounds||record.rounds===oldRecord.rounds&&record.hp>oldRecord.hp?{...p.records,[index]:record}:p.records;
    const badges=mergeArenaBadges(p.badges,earnedArenaBadges(f.turns??[],index,f.hp,stats.maxHp,f.stamina),f.replay!==undefined?p.wins:p.wins+1);
    const badgeResult=Object.keys(badges).length?{badges}:{};
    if(f.replay!==undefined) {f.log+=' Тренировочная победа, без наград.';return {...p,fight:f,records,...badgeResult};}
    f.log+=` +${opponent.coins} жетонов · +${opponent.xp} мастерства.`;
    return {...p,fight:f,wins:p.wins+1,coins:p.coins+opponent.coins,xp:p.xp+opponent.xp,records,...badgeResult};
  }
  if(!f.hp) {f.status='lost'; return {...p,fight:f};}
  if(f.round===(arenaCup(f.cup)?.limit??60)) {f.status='draw';return {...p,fight:f};}
  f.round++;
  return {...p,fight:f};
}
