import {flCanSpendSpeedSoul} from './forgottenSpeedEconomy';
import {flStaffPowerFactor,flStaffRange,flStaffSpecializationValid,flChooseStaffSpecialization,type FlStaffChoice,type FlStaffSpecialization} from './forgottenStaffSpecialization';
import {flRebirthCombatFactors} from './forgottenRebirthCombat';
import {flIsStandardGear,flLegendaryGearValid,flLegendaryGearBonus,type FlStandardGear,type FlLegendaryGear} from './forgottenLegendaryGear';
export type {FlStandardGear,FlLegendaryGear} from './forgottenLegendaryGear';
import {flWeaponHitPower,flWeaponCooldownTicks,flAdvanceWeaponCrit,flWeaponCritValid,flLifestealHeal,flCanSpendLifesteal} from './forgottenCombatRules';
import {flGridDistance,flGridPath,flGridCombatReach,flResolveKillReward,type FlMobRewardPolicy} from './forgottenRegionalCombat';
import {newFlContractBook,validateFlContractBook,type FlContractBook} from './forgottenLandsContracts';
import {FL_LANDMARKS,flLandmarkAvailable,type FlLandmarkId} from './forgottenLandmarks';
import {FL_WATCH,flWatchSatisfied,flWatchActive} from './forgottenLandsWatch';
/** Separate, single-player persistent RPG. No dependency on Game, campaign or multiplayer saves. */
export const FORGOTTEN_SAVE_KEY='lb_forgotten_lands_v1';
export const FL_REGIONS=[
 {id:'green',name:'Зелёные земли',en:'Green Lands',boss:'Король гоблинов',bossEn:'Goblin King',unlock:'Второе оружие',unlockEn:'Second weapon',ready:true},
 {id:'deadforest',name:'Мёртвый лес',en:'Dead Forest',boss:'Древний энт',bossEn:'Ancient Ent',unlock:'Питомец',unlockEn:'Pet',ready:true},
 {id:'crystal',name:'Кристальные шахты',en:'Crystal Mines',boss:'Каменный титан',bossEn:'Stone Titan',unlock:'Третье оружие',unlockEn:'Third weapon',ready:true},
 {id:'marsh',name:'Проклятые болота',en:'Cursed Marsh',boss:'Некромант',bossEn:'Necromancer',unlock:'Вампиризм',unlockEn:'Lifesteal',ready:true},
 {id:'winter',name:'Ледяные горы',en:'Frozen Mountains',boss:'Ледяной дракон',bossEn:'Ice Dragon',unlock:'Четвёртое оружие',unlockEn:'Fourth weapon',ready:true},
 {id:'fire',name:'Огненные земли',en:'Fire Lands',boss:'Повелитель демонов',bossEn:'Demon Lord',unlock:'Легендарная экипировка',unlockEn:'Legendary gear',ready:true},
 {id:'chaos',name:'Земли хаоса',en:'Chaos Lands',boss:'Бог хаоса',bossEn:'Chaos God',unlock:'Пятое оружие · право перерождения',unlockEn:'Fifth weapon · rebirth eligibility',ready:true},
] as const;
export const FL_WIDTH=58,FL_HEIGHT=34;
export type FlPoint={x:number;y:number};
export type FlStat='health'|'physical'|'magic'|'crush'|'armor'|'regen'|'attackSpeed'|'moveSpeed'|'critDamage'|'lifesteal';
export const FL_STATS:Record<FlStat,[string,string]>={health:['Здоровье','Health'],physical:['Физ. урон','Physical damage'],magic:['Маг. урон','Magic damage'],crush:['Дробящий урон','Blunt damage'],armor:['Броня','Armor'],regen:['Регенерация','Regeneration'],attackSpeed:['Скорость атаки','Attack speed'],moveSpeed:['Скорость движения','Move speed'],critDamage:['Крит. урон','Critical damage'],lifesteal:['Вампиризм (закрыт)','Lifesteal (locked)']};
export type FlGear=FlStandardGear|FlLegendaryGear;
export const FL_GEAR:Record<FlStandardGear,{name:string;en:string;stat:FlStat;amount:number;price:number}>={vest:{name:'Кожаный жилет',en:'Leather vest',stat:'armor',amount:4,price:55},boots:{name:'Сапоги дозора',en:'Watch boots',stat:'moveSpeed',amount:4,price:75},ring:{name:'Кольцо жизни',en:'Life ring',stat:'regen',amount:3,price:100}};

export type FlWeaponId='sword'|'axe'|'hammer'|'staff'|'hook';
export const FL_WEAPONS:Record<FlWeaponId,{name:string;en:string;stat:FlStat;power:number;range:number;interval:number;price:number;ore:number;kind:'fast'|'area'|'stun'|'magic'|'pull'}>={
 sword:{name:'Меч',en:'Sword',stat:'physical',power:7,range:1,interval:2,price:0,ore:0,kind:'fast'},
 axe:{name:'Топор',en:'Axe',stat:'physical',power:12,range:1,interval:4,price:65,ore:0,kind:'area'},
 hammer:{name:'Молот',en:'Hammer',stat:'crush',power:16,range:1,interval:5,price:90,ore:2,kind:'stun'},
 staff:{name:'Посох',en:'Staff',stat:'magic',power:10,range:4,interval:4,price:80,ore:0,kind:'magic'},
 hook:{name:'Крюк',en:'Hook',stat:'physical',power:6,range:5,interval:5,price:110,ore:2,kind:'pull'},
};
export type FlMobKind='wolf'|'boar'|'sprite'|'goblin'|'guard'|'king'|'raider'|'brute'|'rare'|'hidden';
export const FL_MOBS:Record<FlMobKind,{name:string;en:string;hp:number;atk:number;stat:FlStat;xp:number;gold:number;respawn:number;range:number}>={
 wolf:{name:'Волк',en:'Wolf',hp:28,atk:4,stat:'moveSpeed',xp:14,gold:9,respawn:55,range:1},
 boar:{name:'Кабан',en:'Boar',hp:40,atk:5,stat:'physical',xp:18,gold:12,respawn:65,range:1},
 sprite:{name:'Лесной дух',en:'Forest sprite',hp:34,atk:4,stat:'magic',xp:18,gold:12,respawn:65,range:2},
 goblin:{name:'Гоблин',en:'Goblin',hp:55,atk:7,stat:'armor',xp:24,gold:18,respawn:80,range:1},
 guard:{name:'Страж руин',en:'Ruins guardian',hp:135,atk:9,stat:'crush',xp:75,gold:65,respawn:0,range:1},
 king:{name:'Король гоблинов',en:'Goblin King',hp:260,atk:15,stat:'health',xp:150,gold:150,respawn:0,range:1},
 raider:{name:'Налётчик',en:'Raider',hp:45,atk:6,stat:'attackSpeed',xp:14,gold:10,respawn:0,range:1},
 rare:{name:'Серебряный волк',en:'Silver wolf',hp:95,atk:8,stat:'critDamage',xp:48,gold:45,respawn:300,range:1},
 hidden:{name:'Корневой ужас',en:'Root terror',hp:210,atk:11,stat:'regen',xp:100,gold:100,respawn:0,range:2},
 brute:{name:'Тяжёлый налётчик',en:'Raid brute',hp:110,atk:12,stat:'attackSpeed',xp:30,gold:22,respawn:0,range:1},
};
export type FlObjectId='elder'|'smith'|'scout'|'merchant'|'wall'|'chest'|'hiddenChest'|'ore1'|'ore2'|'ore3'|'wood1'|'wood2'|'crate1'|'crate2'|'dungeon'|'bastion'|'prisoner'|'relic'|'fountain'|'portal'|'secretGate'|'ruinCamp'|'eastOre'|'eastWood'|'eastCache'|'eastSpring';
export type FlObject={id:FlObjectId;kind:'npc'|'merchant'|'crate'|'ore'|'wood'|'chest'|'gate'|'bastion'|'teleport'|'rescue'|'relic'|'fountain';p:FlPoint;name:string;en:string};
export const FL_OBJECTS:FlObject[]=[
 {id:'bastion',kind:'bastion',p:{x:24,y:17},name:'Бастион',en:'Bastion'},
 {id:'elder',kind:'npc',p:{x:21,y:17},name:'Старейшина',en:'Elder'},
 {id:'smith',kind:'npc',p:{x:27,y:17},name:'Кузнец',en:'Smith'},
 {id:'scout',kind:'npc',p:{x:24,y:20},name:'Разведчик',en:'Scout'},
 {id:'merchant',kind:'merchant',p:{x:22,y:20},name:'Торговец',en:'Merchant'},
 {id:'crate1',kind:'crate',p:{x:15,y:17},name:'Старый ящик',en:'Old crate'},
 {id:'crate2',kind:'crate',p:{x:34,y:25},name:'Тайник под ящиком',en:'Cache under crate'},
 {id:'chest',kind:'chest',p:{x:8,y:7},name:'Сундук у озера',en:'Lake chest'},
 {id:'hiddenChest',kind:'chest',p:{x:34,y:25},name:'Секретный сундук',en:'Secret chest'},
 {id:'ore1',kind:'ore',p:{x:38,y:9},name:'Руда',en:'Ore'},
 {id:'ore2',kind:'ore',p:{x:40,y:11},name:'Руда',en:'Ore'},
 {id:'ore3',kind:'ore',p:{x:37,y:12},name:'Руда',en:'Ore'},
 {id:'wood1',kind:'wood',p:{x:7,y:24},name:'Древесина',en:'Wood'},
 {id:'wood2',kind:'wood',p:{x:11,y:27},name:'Древесина',en:'Wood'},
 {id:'wall',kind:'gate',p:{x:42,y:26},name:'Вход в руины',en:'Ruins gate'},
 {id:'dungeon',kind:'gate',p:{x:44,y:27},name:'Зал короля',en:'King chamber'},
 {id:'prisoner',kind:'rescue',p:{x:39,y:28},name:'Пленный житель',en:'Captured villager'},
 {id:'relic',kind:'relic',p:{x:8,y:7},name:'Потерянный амулет',en:'Lost amulet'},
 {id:'fountain',kind:'fountain',p:{x:11,y:19},name:'Целебный источник',en:'Healing fountain'},
 {id:'portal',kind:'teleport',p:{x:38,y:20},name:'Камень возврата',en:'Return stone'},
 {id:'secretGate',kind:'gate',p:{x:13,y:29},name:'Тайный ход',en:'Secret passage'},
 {id:'ruinCamp',kind:'chest',p:{x:12,y:30},name:'Покинутое поселение',en:'Abandoned camp'},
 {id:'eastOre',kind:'ore',p:{x:55,y:7},name:'Руда Восточной рощи',en:'Eastwood ore'},
 {id:'eastWood',kind:'wood',p:{x:49,y:21},name:'Древесина Восточной рощи',en:'Eastwood timber'},
 {id:'eastCache',kind:'chest',p:{x:55,y:21},name:'Сундук дозорной тропы',en:'Watch trail cache'},
 {id:'eastSpring',kind:'fountain',p:{x:50,y:7},name:'Родник Восточной рощи',en:'Eastwood spring'},

];
export const FL_HOME={x:23,y:18};
const MOB_SPAWNS:{id:string;kind:FlMobKind;p:FlPoint}[]=[
 ...[[7,9],[8,12],[11,8],[13,11],[10,14]].map(([x,y],i)=>({id:'wolf'+i,kind:'wolf' as const,p:{x,y}})),
 ...[[7,25],[11,25],[15,27],[10,31]].map(([x,y],i)=>({id:'boar'+i,kind:'boar' as const,p:{x,y}})),
 ...[[34,7],[35,11],[40,7],[41,13]].map(([x,y],i)=>({id:'sprite'+i,kind:'sprite' as const,p:{x,y}})),
 ...[[35,23],[38,25],[39,29],[33,28]].map(([x,y],i)=>({id:'goblin'+i,kind:'goblin' as const,p:{x,y}})),
 {id:'rare',kind:'rare',p:{x:13,y:7}},{id:'hidden',kind:'hidden',p:{x:13,y:31}},
 {id:'guard',kind:'guard',p:{x:43,y:26}},{id:'king',kind:'king',p:{x:45,y:29}},
];
export type FlMob={id:string;kind:FlMobKind;p:FlPoint;home:FlPoint;hp:number;cd:number;respawnAt:number;stun?:number;raid?:true;heroCredit?:true;windup?:{p:FlPoint;left:number}};
export const FL_BOSS_STRIKES:Partial<Record<FlMobKind,{windup:number;radius:number;recovery:number;scale:number;ru:string;en:string}>>={king:{windup:6,radius:1,recovery:2,scale:1.5,ru:"Рассекающий удар",en:"Heavy cleave"},hidden:{windup:5,radius:0,recovery:2,scale:1.35,ru:"Удар корнями",en:"Root strike"}};
export type FlPeriodicRaid={dueAt:number;active:boolean};
export type FlState={v:1;periodicRaid?:FlPeriodicRaid;rewardAttribution?:1;contracts:FlContractBook;tick:number;hero:FlPoint;hp:number;stats:Record<FlStat,number>;xp:number;gold:number;ore:number;wood:number;crystals:number;souls:number;shards:number;pots:number;weaponLevels:Record<FlWeaponId,number>;gear:FlGear[];abilityUnlocked:boolean;abilityCd:number;returnCd:number;dodgeCd:number;owned:FlWeaponId[];slots:(FlWeaponId|null)[];unlockedSlots:number;weaponCd:number[];weaponCrit?:Record<FlWeaponId,number>;staffSpecialization?:FlStaffSpecialization;mobs:FlMob[];kills:Record<FlMobKind,number>;quest:number;watchQuest:number;landmarks:FlLandmarkId[];claimed:FlObjectId[];breaks:FlObjectId[];nodes:Partial<Record<FlObjectId,number>>;bastionHp:number;bastionMax:number;defense:number;patrolRaids:number;raidActive:boolean;nextRaidAt:number;fort:{hp:number;armor:number;towers:number;guards:number;autoRepair:boolean};completed:boolean;deaths:number;log:string[]};
export const flWeaponReach=(s:Pick<FlState,'weaponLevels'|'staffSpecialization'>,id:FlWeaponId)=>flStaffRange(id,s.weaponLevels[id],s.staffSpecialization,FL_WEAPONS[id].range);
export const flEquippedRange=(s:Pick<FlState,'slots'|'weaponLevels'|'staffSpecialization'>)=>Math.max(1,...s.slots.filter((id):id is FlWeaponId=>!!id).map(id=>flWeaponReach(s,id)));
export const FL_QUESTS=[
 {name:'Опасные волки',en:'Dangerous wolves',npc:'elder',description:'Убей 3 волков и вернись к старейшине.',descEn:'Defeat 3 wolves and return to the elder.'},
 {name:'Помощь кузнецу',en:'Smith supplies',npc:'smith',description:'Собери 3 руды и 2 древесины, вернись к кузнецу.',descEn:'Gather 3 ore and 2 wood and return to the smith.'},
 {name:'Тропа разведчика',en:'Scout trail',npc:'scout',description:'Победи 3 гоблинов, спаси пленного и найди тайник с амулетом.',descEn:'Defeat 3 goblins, rescue the prisoner and find the hidden cache and amulet.'},
 {name:'Страж руин',en:'Ruins guardian',npc:'scout',description:'Открой тайный ход в заброшенном поселении, победи стража руин и вернись.',descEn:'Open the secret passage in the abandoned settlement, defeat the ruins guardian and return.'},
 {name:'Король гоблинов',en:'Goblin King',npc:'elder',description:'Победи короля в руинах, получи второй слот и вернись к старейшине.',descEn:'Defeat the king in the ruins, unlock slot two and return to the elder.'},
 {name:'Последняя оборона',en:'Final defense',npc:'elder',description:'Отрази три нападения на Бастион, затем поговори со старейшиной.',descEn:'Repel three raids against Bastion, then speak to the elder.'},
] as const;
const mobKinds=Object.keys(FL_MOBS) as FlMobKind[];
const newMob=(id:string,kind:FlMobKind,p:FlPoint,raid?:true):FlMob=>({id,kind,p:{...p},home:{...p},hp:FL_MOBS[kind].hp,cd:0,respawnAt:0,...(raid?{raid}:{})});
const EAST_SPAWNS:typeof MOB_SPAWNS=[{id:'eastRare',kind:'rare',p:{x:55,y:14}},{id:'eastGoblin',kind:'goblin',p:{x:54,y:20}},{id:'eastSprite',kind:'sprite',p:{x:50,y:13}},{id:'eastBoar',kind:'boar',p:{x:49,y:17}}];
function openEastwood(s:FlState){for(const m of EAST_SPAWNS)if(!s.mobs.some(q=>q.id===m.id))s.mobs.push(newMob(m.id,m.kind,m.p));}
export function newForgottenLands():FlState{return {v:1,rewardAttribution:1,contracts:newFlContractBook(),tick:0,hero:{...FL_HOME},hp:100,stats:{health:0,physical:0,magic:0,crush:0,armor:0,regen:0,attackSpeed:0,moveSpeed:0,critDamage:0,lifesteal:0},xp:0,gold:25,ore:0,wood:0,crystals:0,souls:0,shards:0,pots:2,weaponLevels:{sword:1,axe:1,hammer:1,staff:1,hook:1},gear:[],abilityUnlocked:false,abilityCd:0,returnCd:0,dodgeCd:0,owned:['sword'],slots:['sword',null,null,null,null],unlockedSlots:1,weaponCd:[0,0,0,0,0],mobs:MOB_SPAWNS.map(m=>newMob(m.id,m.kind,m.p)),kills:Object.fromEntries(mobKinds.map(k=>[k,0])) as FlState['kills'],quest:0,watchQuest:0,landmarks:['green.haven'],claimed:[],breaks:[],nodes:{},bastionHp:260,bastionMax:260,defense:0,patrolRaids:0,raidActive:false,nextRaidAt:0,fort:{hp:0,armor:0,towers:0,guards:0,autoRepair:false},completed:false,deaths:0,log:[]};}
const box=(x:number,y:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=c&&y>=b&&y<=d;
export type FlTerrain='grass'|'road'|'water'|'rock'|'ruin'|'forest'|'bridge'|'cliff';
/** The same geometry drives collisions, pathfinding and both map renderers. */
export const FL_ROADS:FlPoint[][]=[
 [{x:24,y:17},{x:21,y:16},{x:18,y:17},{x:14,y:17},{x:11,y:14},{x:9,y:11},{x:5,y:9}],
 [{x:24,y:17},{x:25,y:12},{x:23,y:8},{x:25,y:4}],
 [{x:24,y:17},{x:29,y:16},{x:34,y:18},{x:38,y:17},{x:43,y:12},{x:44,y:8}],
 [{x:24,y:17},{x:25,y:22},{x:29,y:24},{x:34,y:25},{x:40,y:25},{x:43,y:27}],
 [{x:24,y:20},{x:21,y:23},{x:18,y:25},{x:13,y:25},{x:10,y:27},{x:6,y:25}],
 [{x:8,y:9},{x:13,y:9},{x:18,y:9},{x:23,y:8}],
];
const riverX=(y:number)=>y<7?16:y<13?18:y<20?19:y<28?17:15;
const bridgeRow=(y:number)=>y===8||y===9||y===16||y===17||y===24||y===25;
const segmentDistance=(p:FlPoint,a:FlPoint,b:FlPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
function terrainAt(p:FlPoint):FlTerrain{
 const {x,y}=p;if(x<1||y<1||x>=FL_WIDTH-1||y>=FL_HEIGHT-1)return 'rock';
 if(x===47)return y===9||y===19?'road':'rock';
 if(x>=48){if(x>=57||y<=3||y>=23)return 'cliff';if(x===52||x===53)return y===9||y===10||y===19||y===20?'bridge':'water';if(y===9||y===19||x===50&&y>=7&&y<=21||x===55&&y>=7&&y<=21)return 'road';if(x===48&&y<7||x===56&&y<6||x===56&&y>21)return 'cliff';return (x<52&&y>=12||x>53&&y<14)?'forest':'grass';}
 if(box(x,y,3,3,6,7)||box(x,y,3,8,4,11)||box(x,y,5,3,9,4))return 'water';
 const r=riverX(y);if(Math.abs(x-r)<=1)return bridgeRow(y)?'bridge':'water';
 const road=FL_ROADS.some(line=>line.slice(1).some((b,i)=>segmentDistance(p,line[i],b)<1.05));
 if(road)return 'road';
 if((Math.abs(x-r)===2&&(y===3||y===4||y===5||y===11||y===12||y===21||y===22||y===30))||box(x,y,31,2,32,13)||box(x,y,36,3,42,4)||box(x,y,3,30,8,31))return 'cliff';
 if(box(x,y,42,24,46,32))return 'ruin';
 if(box(x,y,3,20,16,32)||box(x,y,7,6,15,14)||box(x,y,33,6,45,15))return 'forest';
 return 'grass';
}
const FL_TERRAIN_GRID=Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>terrainAt({x,y})));
export function flTerrain(p:FlPoint):FlTerrain{return FL_TERRAIN_GRID[p.y]?.[p.x]??'rock';}
export function flWalkable(p:FlPoint,s:FlState){if(!Number.isInteger(p.x)||!Number.isInteger(p.y))return false;const t=flTerrain(p);if(t==='water'||t==='rock'||t==='cliff')return false;if(p.x>=47&&!s.completed)return false;if(p.x>=43&&p.y>=24&&p.y<=32&&s.quest<3)return false;if(p.x>=44&&p.y>=28&&p.y<=32&&s.quest<4)return false;if(p.x>=12&&p.x<=14&&p.y>=30&&p.y<=32&&!s.claimed.includes('secretGate'))return false;if(p.y>=16&&p.y<=17&&p.x>=23&&p.x<=25)return false;return true;}
export const flDistance=flGridDistance;
const greenGrid=(s:FlState)=>({width:FL_WIDTH,height:FL_HEIGHT,walkable:(p:FlPoint)=>flWalkable(p,s)});
export function flCombatReach(s:FlState,from:FlPoint,to:FlPoint,range:number){return flGridCombatReach(greenGrid(s),from,to,range);}
export function flPath(s:FlState,from:FlPoint,to:FlPoint,range=0,combat=false):FlPoint[]{return flGridPath(greenGrid(s),from,to,range,combat);}
/** Reveal real, reachable places near the hero. Exploration grants lore only, not power. */
export function flVisitLandmarks(s:FlState){const visited:FlLandmarkId[]=[];for(const l of FL_LANDMARKS){if(s.landmarks.includes(l.id)||!flLandmarkAvailable(s,l.id)||flDistance(s.hero,l.p)>2||!flWalkable(l.p,s))continue;const d=flDistance(s.hero,l.p);if(d){const path=flPath(s,s.hero,l.p);if(!path.length||path.length>2)continue;}s.landmarks.push(l.id);visited.push(l.id);}return visited;}
export const flLevel=(s:Pick<FlState,'xp'>)=>1+Math.floor(Math.sqrt(s.xp/35));
export const flEffective=(s:Pick<FlState,'stats'|'gear'>,stat:FlStat)=>s.stats[stat]+s.gear.reduce((n,k)=>n+(flIsStandardGear(k)&&FL_GEAR[k].stat===stat?FL_GEAR[k].amount:0),0)+flLegendaryGearBonus(s.gear,stat);
export const flMaxHp=(s:Pick<FlState,'xp'|'stats'|'gear'>)=>100+flEffective(s,'health')*5+(flLevel(s)-1)*8;
export const flMoveInterval=(s:Pick<FlState,'stats'|'gear'>)=>Math.max(1,3-Math.min(2,Math.floor(flEffective(s,'moveSpeed')/(flEffective(s,'moveSpeed')+12)*3)));
/** Boots cannot improve a hero already at the actual minimum step interval. */
export const flGearHasBenefit=(s:Pick<FlState,'stats'|'gear'>,id:FlGear)=>id!=='boots'||flMoveInterval(s)>1;

const msg=(s:FlState,v:string)=>{s.log.push(v);s.log=s.log.slice(-8);};
export function flMove(s:FlState,p:FlPoint){if(flDistance(s.hero,p)!==1||!flWalkable(p,s))return false;s.hero={...p};flVisitLandmarks(s);return true;}
/** Two collision-checked tiles, no damage or immunity; cooldown is saved and cannot be skipped by reloading. */
export function flDash(s:FlState,dx:number,dy:number){
 if(s.dodgeCd>0||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
 let moved=false;for(let n=0;n<2;n++){if(!flMove(s,{x:s.hero.x+dx,y:s.hero.y+dy}))break;moved=true;}
 if(moved)s.dodgeCd=12;return moved;
}
export const flAvailableMobs=(s:FlState)=>s.mobs.filter(m=>m.hp>0&&(m.kind!=='guard'||s.quest>=3)&&(m.kind!=='king'||s.quest>=4)&&(m.kind!=='hidden'||s.claimed.includes('secretGate')));
export function flEquip(s:FlState,slot:number,id:FlWeaponId|null){if(!Number.isInteger(slot)||slot<0||slot>=s.unlockedSlots||id===null&&slot===0||id!==null&&(!s.owned.includes(id)||s.slots.some((x,i)=>x===id&&i!==slot)))return false;const floor=s.unlockedSlots>=3&&id!==null&&s.slots[slot]!==id?flWeaponCooldownTicks(FL_WEAPONS[id].interval,flEffective(s,'attackSpeed')):1;s.slots[slot]=id;s.weaponCd[slot]=Math.max(s.weaponCd[slot],floor);return true;}
export function flBuy(s:FlState,id:FlWeaponId|FlGear|'potion'|'repair'){
 if(flDistance(s.hero,FL_OBJECTS.find(o=>o.id==='merchant')!.p)>2)return false;
 if(id==='potion'){if(s.gold<18||s.pots>=9)return false;s.gold-=18;s.pots++;return true;}
 if(id==='repair'){if(s.gold<40||s.bastionHp===s.bastionMax)return false;s.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);return true;}
 if(flIsStandardGear(id)){const k=id;if(s.gear.includes(k)||!flGearHasBenefit(s,k)||s.gold<FL_GEAR[k].price)return false;s.gold-=FL_GEAR[k].price;s.gear.push(k);return true;}
 const wid=id as FlWeaponId;if(!Object.hasOwn(FL_WEAPONS,wid)||s.owned.includes(wid))return false;const w=FL_WEAPONS[wid];if(s.gold<w.price||s.ore<w.ore)return false;s.gold-=w.price;s.ore-=w.ore;s.owned.push(wid);return true;
}
export function flPotion(s:FlState){if(s.pots<=0||s.hp>=flMaxHp(s))return false;s.pots--;s.hp=Math.min(flMaxHp(s),s.hp+65);return true;}
const near=(s:FlState,id:FlObjectId)=>flDistance(s.hero,FL_OBJECTS.find(o=>o.id===id)!.p)<=1;
export function flClaimWatchQuest(s:FlState,id:FlObjectId){const q=flWatchActive(s);if(!q||q.npc!==id||!near(s,id)||!flWatchSatisfied(s,s.watchQuest))return false;s.watchQuest++;s.gold+=q.reward.gold;s.crystals+=q.reward.crystals;s.souls+=q.reward.souls;s.xp+=q.reward.xp;msg(s,'watch:'+s.watchQuest);return true;}
export function flQuestReady(s:FlState){switch(s.quest){case 0:return s.kills.wolf>=3;case 1:return s.ore>=3&&s.wood>=2;case 2:return s.kills.goblin>=3&&s.claimed.includes('hiddenChest')&&s.claimed.includes('prisoner')&&s.claimed.includes('relic');case 3:return s.kills.guard>0&&s.claimed.includes('secretGate');case 4:return s.kills.king>0;case 5:return s.defense>=3;default:return false;}}
export function flInteract(s:FlState,id:FlObjectId){
 const o=FL_OBJECTS.find(o=>o.id===id);if(!o||!near(s,id)||o.p.x>=47&&!s.completed)return false;
 if(o.kind==='npc'){if(FL_QUESTS[s.quest]?.npc!==id||!flQuestReady(s))return false;const q=s.quest;s.quest++;s.gold+=q===5?120:45+q*12;s.xp+=30+q*10;if(q===1){s.ore-=3;s.wood-=2;}if(q===4)s.nextRaidAt=s.tick+100;if(q===5){s.completed=true;openEastwood(s);}msg(s,'quest:'+s.quest);return true;}
 if(o.kind==='crate'){if(s.breaks.includes(id))return false;s.breaks.push(id);s.gold+=12;s.stats[id==='crate1'?'attackSpeed':'critDamage']++;return true;}
 if(o.kind==='ore'||o.kind==='wood'){if((s.nodes[id]??0)>s.tick)return false;s.nodes[id]=s.tick+90;if(o.kind==='ore')s.ore++;else s.wood++;return true;}
 if(o.kind==='chest'){if(s.claimed.includes(id)||id==='hiddenChest'&&!s.breaks.includes('crate2')||id==='ruinCamp'&&!s.claimed.includes('secretGate'))return false;s.claimed.push(id);s.gold+=id==='hiddenChest'?80:50;s.pots=Math.min(9,s.pots+1);return true;}
 if(id==='prisoner'||id==='relic'||id==='secretGate'){if(s.claimed.includes(id)||id==='prisoner'&&s.kills.goblin<3||id==='relic'&&!s.claimed.includes('chest')||id==='secretGate'&&s.quest<3)return false;s.claimed.push(id);return true;}
 if(o.kind==='fountain'){s.hp=flMaxHp(s);return true;}
 if(o.kind==='teleport'){s.claimed.includes('portal')||s.claimed.push('portal');s.hero={...FL_HOME};return true;}
 if(o.kind==='bastion'){s.hp=flMaxHp(s);return true;}
 return false;
}
/** An optional post-story raid clock: only actual Green combat ticks advance it. */
export const FL_PERIODIC_RAID_INTERVAL=900,FL_PERIODIC_RAID_WARNING=300;
const FL_RAID_OFFSETS=[{x:2,y:17},{x:45,y:17},{x:24,y:2},{x:24,y:31}];
const periodicKind=(i:number):FlMobKind=>i%3===2?'brute':'raider';
const periodicId=(i:number)=>'periodicRaid'+i;
export function flPeriodicRaidStatus(s:FlState):{phase:'disabled'|'waiting'|'warning'|'active';remaining:number}{
 const c=s.periodicRaid;if(!c)return {phase:'disabled',remaining:0};
 if(c.active)return {phase:'active',remaining:0};
 const remaining=Math.max(0,c.dueAt-s.tick);return {phase:remaining<=FL_PERIODIC_RAID_WARNING?'warning':'waiting',remaining};
}
export function flSetPeriodicRaids(s:FlState,enabled:boolean){
 if(typeof enabled!=='boolean'||!s.completed||s.raidActive||!near(s,'bastion')||s.tick>1e9-FL_PERIODIC_RAID_INTERVAL)return false;
 if(enabled){if(!s.periodicRaid)s.periodicRaid={dueAt:s.tick+FL_PERIODIC_RAID_INTERVAL,active:false};}
 else delete s.periodicRaid;return true;
}
function flAdvancePeriodicRaid(s:FlState){
 const c=s.periodicRaid;if(!s.completed||!c||c.active)return;
 if(s.tick===c.dueAt-FL_PERIODIC_RAID_WARNING)msg(s,'periodicWarning');
 if(s.tick<c.dueAt||s.raidActive)return;
 c.active=true;s.raidActive=true;s.nextRaidAt=0;
 for(let i=0;i<6;i++)s.mobs.push(newMob(periodicId(i),periodicKind(i),FL_RAID_OFFSETS[i%4],true));
 msg(s,'periodicStart');
}
function flFinishPeriodicRaid(s:FlState,success:boolean){
 const c=s.periodicRaid;if(!c?.active)return false;
 if(s.tick>1e9-FL_PERIODIC_RAID_INTERVAL)delete s.periodicRaid;
 else s.periodicRaid={dueAt:s.tick+FL_PERIODIC_RAID_INTERVAL,active:false};
 msg(s,success?'periodicWon':'periodicLost');return true;
}
/** Finalize all Green raid variants before any immediate save (including active abilities). */
function flFinishGreenRaidVictory(s:FlState){
 if(!s.raidActive||s.mobs.some(m=>m.raid&&m.hp>0))return;
 s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);
 if(flFinishPeriodicRaid(s,true)){s.nextRaidAt=0;}
 else if(s.completed){s.patrolRaids++;s.nextRaidAt=0;s.gold+=85+Math.min(15,s.patrolRaids)*5;msg(s,'patrol:'+s.patrolRaids);}
 else{s.defense++;s.nextRaidAt=s.defense<3?s.tick+150:0;s.gold+=50+s.defense*25;msg(s,'raid:'+s.defense);}
}
export function flStartRaid(s:FlState,automatic=false){if(s.raidActive||s.periodicRaid&&flPeriodicRaidStatus(s).phase==='warning'||!automatic&&flDistance(s.hero,FL_HOME)>4||(!s.completed&&(s.quest!==5||s.defense>=3))||s.completed&&automatic)return false;s.raidActive=true;s.nextRaidAt=0;
 const offsets=FL_RAID_OFFSETS;
 const n=s.completed?Math.min(15,9+s.patrolRaids):3+s.defense*2;for(let i=0;i<n;i++){const p=offsets[i%4];s.mobs.push(newMob('raid'+s.defense+'-'+i,i%3===2&&s.defense>0?'brute':'raider',p,true));}return true;
}
const standardKill:FlMobRewardPolicy={crystals:1,souls:1,shards:0};
export const FL_GREEN_KILL_REWARDS:Record<FlMobKind,FlMobRewardPolicy>={wolf:standardKill,boar:standardKill,sprite:standardKill,goblin:standardKill,raider:standardKill,brute:standardKill,rare:{crystals:4,souls:1,shards:0},guard:{crystals:8,souls:1,shards:1},hidden:{crystals:8,souls:4,shards:1},king:{crystals:8,souls:8,shards:1,unlockSlots:2}};
const kill=(s:FlState,m:FlMob,source:'hero'|'fort'='hero')=>{const d=FL_MOBS[m.kind],r=flResolveKillReward(d,FL_GREEN_KILL_REWARDS[m.kind],source==='hero'||m.heroCredit===true);m.hp=0;delete m.windup;m.respawnAt=d.respawn?s.tick+d.respawn:0;if(m.raid&&s.periodicRaid?.active)return;s.kills[m.kind]++;s.xp+=r.xp;s.gold+=r.gold;s.crystals+=r.crystals;s.souls+=r.souls;s.shards+=r.shards;if(r.stat!==null){s.stats[r.stat]++;if(r.stat==='health')s.hp=Math.min(flMaxHp(s),s.hp+5);}if(r.unlockSlots!==undefined){s.unlockedSlots=Math.max(s.unlockedSlots,r.unlockSlots);msg(s,'slot:'+r.unlockSlots);}msg(s,'kill:'+m.kind);};
export function flStep(s:FlState,target?:string,ward?:(damage:number)=>number,lifestealUnlocked=false,cycle='0'){
 const scale=flRebirthCombatFactors(cycle);
 s.tick++;flAdvancePeriodicRaid(s);s.abilityCd=Math.max(0,s.abilityCd-1);s.returnCd=Math.max(0,s.returnCd-1);s.dodgeCd=Math.max(0,s.dodgeCd-1);if(s.quest===5&&!s.raidActive&&s.defense<3&&s.nextRaidAt&&s.tick>=s.nextRaidAt)flStartRaid(s,true);if(s.fort.towers+s.fort.guards>0&&s.tick%40===0)s.gold+=s.fort.towers+s.fort.guards;const max=flMaxHp(s);for(let i=0;i<s.weaponCd.length;i++)s.weaponCd[i]=Math.max(0,s.weaponCd[i]-1);
 for(const m of s.mobs)if(m.hp<=0&&m.respawnAt&&m.respawnAt<=s.tick){m.hp=FL_MOBS[m.kind].hp;m.p={...m.home};m.respawnAt=0;m.cd=0;delete m.heroCredit;delete m.windup;}
 let weaponDamage=0;const live=flAvailableMobs(s),ordered=live.slice().sort((a,b)=>Number(b.id===target)-Number(a.id===target)||flDistance(s.hero,a.p)-flDistance(s.hero,b.p));
 for(let i=0;i<s.unlockedSlots;i++){const id=s.slots[i];if(!id||s.weaponCd[i])continue;const w=FL_WEAPONS[id],m=ordered.find(x=>x.hp>0&&flCombatReach(s,s.hero,x.p,flStaffRange(id,s.weaponLevels[id],s.staffSpecialization,w.range)));if(!m)continue;
  const damage=flWeaponHitPower(w.power,s.weaponLevels[id],flEffective(s,w.stat),flLevel(s),flEffective(s,'critDamage'),flAdvanceWeaponCrit(s,id,FL_WEAPONS),flStaffPowerFactor(id,s.weaponLevels[id],s.staffSpecialization))*scale.hero;
  const hit=(x:FlMob,power:number)=>{if(x.hp<=0||!(power>0))return;x.heroCredit=true;const before=x.hp;x.hp=Math.max(0,x.hp-power);weaponDamage+=before-x.hp;if(!x.hp)kill(s,x);};
  hit(m,damage);if(w.kind==='area')for(const x of ordered)if(x!==m&&x.hp>0&&flDistance(x.p,m.p)<=1)hit(x,damage*.65);
  if(w.kind==='stun'&&m.hp>0)m.stun=3;
  if(w.kind==='pull'&&m.hp>0&&flDistance(s.hero,m.p)>1){const next=flPath(s,m.p,s.hero,1)[0];if(next)m.p=next;}
  s.weaponCd[i]=flWeaponCooldownTicks(w.interval,flEffective(s,'attackSpeed'));}
 if(lifestealUnlocked&&s.stats.lifesteal>0)s.hp=Math.min(flMaxHp(s),s.hp+flLifestealHeal(weaponDamage,s.stats.lifesteal,flMaxHp(s)));
 for(const m of live){if(m.hp<=0)continue;if(m.stun){m.stun--;if(m.windup){delete m.windup;m.cd=Math.max(m.cd,3);}continue;}const d=FL_MOBS[m.kind],dist=flDistance(s.hero,m.p);m.cd=Math.max(0,m.cd-1);
  if(m.raid){const b=FL_OBJECTS[0].p;if(flDistance(m.p,b)<=4&&s.tick%4===0){m.hp=Math.max(0,m.hp-s.fort.towers*9-s.fort.guards*5);if(!m.hp){kill(s,m,'fort');continue;}}if(flDistance(m.p,b)<=1){if(!m.cd){s.bastionHp=Math.max(0,s.bastionHp-Math.max(1,d.atk*scale.enemy-s.fort.armor*2));m.cd=5;}}else if(s.tick%3===0){const p=flPath(s,m.p,b,1)[0];if(p)m.p=p;}continue;}
  const strike=FL_BOSS_STRIKES[m.kind];
  if(m.windup&&strike){if(--m.windup.left<=0){if(flDistance(s.hero,m.windup.p)<=strike.radius){const damage=Math.max(1,d.atk*strike.scale/(1+flEffective(s,'armor')/12))*scale.enemy;s.hp-=ward?ward(damage):damage;}delete m.windup;m.cd=strike.recovery;}continue;}
  const inReach=flCombatReach(s,m.p,s.hero,d.range);
  if(!inReach&&dist<=5&&flDistance(m.p,m.home)<6&&s.tick%3===0){const p=flPath(s,m.p,s.hero,d.range,true)[0];if(p)m.p=p;}
  else if(inReach&&!m.cd){if(strike)m.windup={p:{...s.hero},left:strike.windup};else{const damage=Math.max(1,d.atk/(1+flEffective(s,'armor')/12))*scale.enemy;s.hp-=ward?ward(damage):damage;m.cd=5;}}
  else if(dist>7&&flDistance(m.p,m.home)>0&&s.tick%3===0){const p=flPath(s,m.p,m.home)[0];if(p)m.p=p;}
 }
 if(s.hp<=0){s.deaths++;s.hero={...FL_HOME};s.hp=max;s.gold=Math.floor(s.gold*.9);msg(s,'death');}
 if(s.tick%3===0)s.hp=Math.min(lifestealUnlocked?flMaxHp(s):max,s.hp+flEffective(s,'regen')*.35+(flDistance(s.hero,FL_HOME)<=3?3:0));
 if(s.raidActive&&s.fort.autoRepair&&s.bastionHp>0&&s.bastionHp<s.bastionMax*.5&&s.gold>=40){s.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);}
 if(s.raidActive&&s.bastionHp<=0){s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.bastionHp=s.bastionMax;s.nextRaidAt=s.completed?0:s.tick+100;s.gold=Math.floor(s.gold*.9);if(!flFinishPeriodicRaid(s,false))msg(s,'raidLost');}
 flFinishGreenRaidVictory(s);
 if(s.periodicRaid&&!s.periodicRaid.active&&!s.raidActive&&s.periodicRaid.dueAt<s.tick)s.periodicRaid.dueAt=s.tick;
 flVisitLandmarks(s);
}
export function flUpgradeWeapon(s:FlState,id:FlWeaponId){if(!s.owned.includes(id)||s.weaponLevels[id]>=5||!near(s,'smith'))return false;const price=s.weaponLevels[id]*4;if(s.crystals<price)return false;s.crystals-=price;s.weaponLevels[id]++;return true;}
export function flSpecializeStaff(s:FlState,mode:FlStaffChoice){return flChooseStaffSpecialization(s,mode,near(s,'smith'),s.raidActive);}
export function flSpendSoul(s:FlState,stat:FlStat,lifestealUnlocked=false){if(!Object.hasOwn(s.stats,stat)||!flCanSpendSpeedSoul(s.stats,stat)||stat==='lifesteal'&&!flCanSpendLifesteal(s.stats.lifesteal,lifestealUnlocked)||s.souls<5)return false;s.souls-=5;s.stats[stat]++;if(stat==='health')s.hp=Math.min(flMaxHp(s),s.hp+5);return true;}
export function flTeleport(s:FlState){if(!s.claimed.includes('portal')||s.returnCd>0)return false;s.hero={...FL_HOME};s.returnCd=45;return true;}
export function flAbility(s:FlState,cycle='0'){const factor=flRebirthCombatFactors(cycle).hero;if(s.abilityCd>0||!s.abilityUnlocked&&s.shards<1)return false;if(!s.abilityUnlocked){s.shards--;s.abilityUnlocked=true;}s.abilityCd=18;for(const m of flAvailableMobs(s))if(flCombatReach(s,s.hero,m.p,3)){m.heroCredit=true;m.hp=Math.max(0,factor===1?m.hp-20-flLevel(s)*3:m.hp-(20+flLevel(s)*3)*factor);if(!m.hp)kill(s,m);}s.hp=Math.min(flMaxHp(s),s.hp+18);flFinishGreenRaidVictory(s);return true;}
export function flFortify(s:FlState,key:'hp'|'armor'|'towers'|'guards'|'autoRepair'){if(!near(s,'bastion'))return false;
 if(key==='autoRepair'){s.fort.autoRepair=!s.fort.autoRepair;return true;}
 const level=s.fort[key],cost=55+level*30;if(level>=3||s.gold<cost||s.wood<1)return false;s.gold-=cost;s.wood--;s.fort[key]++;
 if(key==='hp'){s.bastionMax+=60;s.bastionHp+=60;}return true;
}
export function serializeForgottenLands(s:FlState){return JSON.stringify(s);}
/** Shared hero milestone permits only globally earned slots and lifesteal. Do not derive
 * these from hero fields; callers must obtain them from canonical regional achievements. */
export type FlHeroMilestones={unlockedSlots:1|2|3|4|5;lifestealUnlocked:boolean;legendaryUnlocked?:boolean};
export function flValidateSharedHero(s:Pick<FlState,'stats'|'xp'|'gold'|'ore'|'wood'|'crystals'|'souls'|'shards'|'deaths'|'abilityCd'|'returnCd'|'dodgeCd'|'pots'|'hp'|'owned'|'slots'|'unlockedSlots'|'weaponCd'|'weaponCrit'|'staffSpecialization'|'gear'|'weaponLevels'|'abilityUnlocked'>,milestones:FlHeroMilestones):boolean{
 const integer=(v:unknown,min=0,max=1e9)=>Number.isInteger(v)&&Number(v)>=min&&Number(v)<=max;
 try{
  if(!integer(milestones.unlockedSlots,1,5)||typeof milestones.lifestealUnlocked!=='boolean'||milestones.legendaryUnlocked!==undefined&&typeof milestones.legendaryUnlocked!=='boolean'||s.unlockedSlots!==milestones.unlockedSlots||typeof s.abilityUnlocked!=='boolean')return false;
  if(!s.stats||!Object.keys(FL_STATS).every(k=>integer(s.stats[k as FlStat],0,1e6))||!milestones.lifestealUnlocked&&s.stats.lifesteal!==0||![s.xp,s.gold,s.ore,s.wood,s.crystals,s.souls,s.shards,s.deaths,s.abilityCd,s.returnCd].every(v=>integer(v))||!integer(s.dodgeCd,0,12)||!integer(s.pots,0,9)||!Number.isFinite(s.hp)||s.hp<=0||s.hp>flMaxHp(s))return false;
  if(!Array.isArray(s.owned)||s.owned.length>5||!s.owned.includes('sword')||new Set(s.owned).size!==s.owned.length||!s.owned.every(id=>Object.hasOwn(FL_WEAPONS,id))||!Array.isArray(s.slots)||s.slots.length!==5||!s.slots[0]||s.slots.some((x,i)=>x!==null&&(!s.owned.includes(x)||i>=s.unlockedSlots))||new Set(s.slots.filter(Boolean)).size!==s.slots.filter(Boolean).length||!Array.isArray(s.weaponCd)||s.weaponCd.length!==5||!s.weaponCd.every(n=>integer(n,0,5))||!flWeaponCritValid(s.weaponCrit,FL_WEAPONS))return false;
  if(!flLegendaryGearValid(s.gear,milestones.legendaryUnlocked===true)||!s.weaponLevels||!Object.keys(FL_WEAPONS).every(k=>integer(s.weaponLevels[k as FlWeaponId],1,5)))return false;
  if(!flStaffSpecializationValid(s.staffSpecialization,s.weaponLevels.staff,s.owned.includes('staff')))return false;
  return true;
 }catch{return false;}
}
/** Future world-only adapter: Green still needs its real King milestone, and later
 * slot unlocks must come from a validated regional envelope. No live route calls this. */
export function readForgottenGreenForWorld(raw:string|null,milestones:FlHeroMilestones):FlState|null{
 return readForgottenGreenState(raw,milestones);
}
export function readForgottenLands(raw:string|null):FlState|null{
 return readForgottenGreenState(raw);
}
function readForgottenGreenState(raw:string|null,milestones?:FlHeroMilestones):FlState|null{
 if(!raw||raw.length>150000)return null;
 try{
  const s=JSON.parse(raw) as FlState;
  s.patrolRaids=s.patrolRaids??0;s.dodgeCd=s.dodgeCd??0;if(s.watchQuest===undefined)s.watchQuest=0;if(s.landmarks===undefined)s.landmarks=[];
  const integer=(v:unknown,min=0,max=1e9)=>Number.isInteger(v)&&Number(v)>=min&&Number(v)<=max;
  const point=(p:FlPoint)=>!!p&&integer(p.x,1,FL_WIDTH-2)&&integer(p.y,1,FL_HEIGHT-2);
  if(s.v!==1||!integer(s.tick)||!point(s.hero)||!flWalkable(s.hero,s)||!integer(s.quest,0,6)||!integer(s.watchQuest,0,FL_WATCH.length)||!integer(s.defense,0,3)||!integer(s.patrolRaids)||typeof s.raidActive!=='boolean'||typeof s.completed!=='boolean'||s.completed!==(s.quest===6)||s.quest===6&&(s.defense!==3||!s.kills.king))return null;
  const legacySlots=s.kills?.king?2:1,heroPolicy=milestones??{unlockedSlots:legacySlots as 1|2,lifestealUnlocked:false};
  if(heroPolicy.unlockedSlots<legacySlots||heroPolicy.unlockedSlots!==legacySlots&&!s.completed||(heroPolicy.lifestealUnlocked||heroPolicy.legendaryUnlocked)&&!s.completed||!flValidateSharedHero(s,heroPolicy)||!integer(s.nextRaidAt)||!integer(s.bastionMax,260,440)||!Number.isFinite(s.bastionHp)||s.bastionHp<=0||s.bastionHp>s.bastionMax)return null;

  if(!s.fort||!['hp','armor','towers','guards'].every(k=>integer(s.fort[k as 'hp'],0,3))||typeof s.fort.autoRepair!=='boolean')return null;
  if(!s.kills||!mobKinds.every(k=>integer(s.kills[k]))||!Array.isArray(s.mobs)||s.mobs.length>42||new Set(s.mobs.map(m=>m.id)).size!==s.mobs.length||!s.mobs.every(m=>typeof m.id==='string'&&Object.hasOwn(FL_MOBS,m.kind)&&point(m.p)&&point(m.home)&&Number.isFinite(m.hp)&&m.hp>=0&&m.hp<=FL_MOBS[m.kind].hp&&integer(m.cd,0,5)&&integer(m.respawnAt)&&(m.heroCredit===undefined||m.heroCredit===true)&&(m.windup===undefined||!!FL_BOSS_STRIKES[m.kind]&&!m.raid&&m.hp>0&&m.cd===0&&point(m.windup.p)&&flWalkable(m.windup.p,s)&&integer(m.windup.left,1,FL_BOSS_STRIKES[m.kind]!.windup))))return null;
  if(s.completed&&EAST_SPAWNS.every(m=>!s.mobs.some(x=>x.id===m.id))){if(s.hero.x>=47||s.claimed?.includes('eastCache')||s.nodes?.eastOre!==undefined||s.nodes?.eastWood!==undefined)return null;openEastwood(s);}
  if(EAST_SPAWNS.some(m=>s.completed?!s.mobs.some(x=>x.id===m.id&&x.kind===m.kind&&!x.raid&&flDistance(x.home,m.p)===0):s.mobs.some(x=>x.id===m.id))||s.mobs.length>42||!s.completed&&s.mobs.some(m=>m.p.x>=47||m.home.x>=47))return null;
  if(!MOB_SPAWNS.every(m=>s.mobs.some(x=>x.id===m.id&&x.kind===m.kind&&!x.raid&&flDistance(x.home,m.p)===0))||s.raidActive!==s.mobs.some(m=>m.raid&&m.hp>0))return null;
  const periodic=s.periodicRaid,periodicMobs=s.mobs.filter(m=>m.id.startsWith('periodicRaid'));
  if(periodic!==undefined){
   if(!s.completed||!periodic||typeof periodic!=='object'||Object.keys(periodic).length!==2||!integer(periodic.dueAt,1)||typeof periodic.active!=='boolean'||periodic.dueAt>s.tick+FL_PERIODIC_RAID_INTERVAL)return null;
   if(periodic.active){if(!s.raidActive||periodic.dueAt>s.tick||s.nextRaidAt!==0||periodicMobs.length!==6||s.mobs.filter(m=>m.raid).length!==6)return null;
    for(let i=0;i<6;i++){const m=periodicMobs.find(m=>m.id===periodicId(i));if(!m||m.kind!==periodicKind(i)||m.raid!==true||m.respawnAt!==0||flDistance(m.home,FL_RAID_OFFSETS[i%4])!==0)return null;}
   }else if(periodicMobs.length||periodic.dueAt<=s.tick&&!s.raidActive&&periodic.dueAt!==s.tick)return null;
  }else if(periodicMobs.length)return null;
  if(!Array.isArray(s.claimed)||!s.claimed.every(id=>['chest','hiddenChest','prisoner','relic','secretGate','portal','ruinCamp','eastCache'].includes(id))||!Array.isArray(s.breaks)||!s.breaks.every(id=>id==='crate1'||id==='crate2')||!s.nodes||typeof s.nodes!=='object'||!Object.values(s.nodes).every(v=>integer(v))||!Array.isArray(s.log)||s.log.length>8||!s.log.every(v=>typeof v==='string'&&v.length<80))return null;
  if(!s.completed&&(s.claimed.includes('eastCache')||s.nodes.eastOre!==undefined||s.nodes.eastWood!==undefined))return null;
  if(!Array.isArray(s.landmarks)||s.landmarks.length>FL_LANDMARKS.length||new Set(s.landmarks).size!==s.landmarks.length||!s.landmarks.every(id=>FL_LANDMARKS.some(l=>l.id===id)&&flLandmarkAvailable(s,id)))return null;
  for(let i=0;i<s.watchQuest;i++)if(!flWatchSatisfied(s,i))return null;
  if(s.rewardAttribution!==undefined&&s.rewardAttribution!==1)return null;
  // Older active raids may contain hero damage not tracked at the time. Preserve those rewards once.
  if(s.rewardAttribution===undefined){if(s.raidActive)for(const m of s.mobs)if(m.raid&&m.hp>0)m.heroCredit=true;s.rewardAttribution=1;}
  if(s.contracts===undefined)s.contracts=newFlContractBook();if(!validateFlContractBook(s.contracts,s))return null;
  return s;
 }catch{return null;}
}
