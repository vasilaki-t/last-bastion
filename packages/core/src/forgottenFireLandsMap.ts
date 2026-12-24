import type {FlPoint,FlTerrain,FlObject} from './forgottenLands';
/** Data-only volcanic province. No runtime unlock; Fire rewards legendary gear, not a fifth slot. */
export type FireLandsGate='vault'|'demon';
export type FireLandsObjectId=`fire:${string}`;
export type FireLandsObject=Omit<FlObject,'id'>&{id:FireLandsObjectId;gate?:FireLandsGate};
export type FireLandsSpecies='emberHound'|'magmaBoar'|'flameWisp'|'ashBandit'|'infernalRare'|'cinderWarden'|'forgeGuardian'|'demonLord';
type Spawn={id:FireLandsObjectId;species:FireLandsSpecies;p:FlPoint;gate?:FireLandsGate};
type Site={id:FireLandsObjectId;p:FlPoint;name:string;en:string;gate?:FireLandsGate};
const width=52,height=38,home={x:25,y:30};
const id=(s:string):FireLandsObjectId=>`fire:${s}`;
const object=(local:string,kind:FlObject['kind'],x:number,y:number,name:string,en:string,gate?:FireLandsGate):FireLandsObject=>({id:id(local),kind,p:{x,y},name,en,...(gate?{gate}:{})});
const site=(local:string,x:number,y:number,name:string,en:string,gate?:FireLandsGate):Site=>({id:id(local),p:{x,y},name,en,...(gate?{gate}:{})});
const spawn=(local:string,species:FireLandsSpecies,x:number,y:number,gate?:FireLandsGate):Spawn=>({id:id(local),species,p:{x,y},...(gate?{gate}:{})});
const objects:FireLandsObject[]=[
 object('bastion','bastion',25,29,'Пепельный дозор','Ash watch'),object('keeper','npc',22,30,'Хранитель горна','Forge keeper'),object('merchant','merchant',24,33,'Торговец','Merchant'),object('fountain','fountain',28,32,'Оазис прохлады','Cooling spring'),object('portal','teleport',27,30,'Камень возврата','Return stone'),
 object('ore1','ore',20,24,'Обсидиановая руда','Obsidian ore'),object('ore2','ore',6,31,'Медная жила','Copper vein'),object('ore3','ore',45,19,'Огненная руда','Fire ore'),object('wood1','wood',9,33,'Обугленная древесина','Charred timber'),object('wood2','wood',44,27,'Обугленная древесина','Charred timber'),
 object('lostSmith','rescue',7,29,'Пропавший кузнец','Missing smith'),object('ember1','relic',7,11,'Искра лавы','Lava spark'),object('ember2','relic',31,7,'Искра горна','Forge spark'),object('ember3','relic',46,24,'Искра солнца','Solar spark'),object('forgeSeal','relic',28,11,'Печать древней кузни','Ancient forge seal'),
 object('secretGate','gate',9,20,'Врата обсидианового хранилища','Obsidian vault gate'),object('secretChest','chest',5,20,'Тайник хранителя','Warden cache','vault'),object('bossGate','gate',44,11,'Врата демона','Demon gate')
];
const sites=[
 site('ashCamp',21,26,'Пепельный лагерь','Ash camp'),site('magmaCrossing',25,17,'Лавовая переправа','Magma crossing'),site('infernalForge',28,10,'Древняя кузня','Infernal forge'),site('summitGate',44,12,'Цитадель демона','Demon citadel'),site('vaultRuins',10,20,'Обсидиановое хранилище','Obsidian vault'),
 site('westBridge',14,31,'Мост чёрного камня','Blackstone bridge'),site('northBridge',15,8,'Северный мост','North bridge'),site('eastBridge',38,20,'Мост огня','Fire bridge'),site('southEastBridge',38,30,'Южный мост','South bridge'),site('coreBridge',32,17,'Мост раскалённого ядра','Core bridge'),site('craterRim',32,5,'Край кратера','Crater rim')
];
const spawns:Spawn[]=[
 spawn('hound1','emberHound',18,28),spawn('hound2','emberHound',21,24),spawn('boar1','magmaBoar',30,26),spawn('bandit1','ashBandit',32,31),spawn('wisp1','flameWisp',32,23),
 spawn('hound3','emberHound',9,28),spawn('boar2','magmaBoar',6,33),spawn('bandit2','ashBandit',10,27),spawn('wisp2','flameWisp',9,12),spawn('hound4','emberHound',7,9),
 spawn('hound5','emberHound',27,12),spawn('boar3','magmaBoar',32,9),spawn('wisp3','flameWisp',30,6),spawn('bandit3','ashBandit',19,10),spawn('wisp4','flameWisp',27,22),
 spawn('boar4','magmaBoar',43,31),spawn('bandit4','ashBandit',46,22),spawn('wisp5','flameWisp',44,17),spawn('rare','infernalRare',48,24),
 spawn('cinderWarden','cinderWarden',6,21,'vault'),spawn('guardian','forgeGuardian',44,13),spawn('demonGuard1','ashBandit',42,5,'demon'),spawn('demonGuard2','flameWisp',47,7,'demon'),spawn('demonLord','demonLord',44,5,'demon')
];
const roads:FlPoint[][]=[
 [[25,30],[21,26],[20,24],[17,31],[14,31],[10,31],[7,29]],
 [[25,30],[27,24],[25,18],[25,16],[25,12],[28,11],[32,5]],
 [[25,30],[33,30],[38,30],[44,30],[46,24],[45,19],[44,13],[44,11],[44,5]],
 [[21,26],[20,20],[15,20],[10,20],[9,20],[5,20]],[[7,29],[8,24],[10,20],[8,12],[7,11]],
 [[7,11],[11,8],[15,8],[19,10],[25,12],[28,11],[31,7]],
 [[28,11],[32,16],[32,18],[32,22],[38,20],[45,19]],
 [[32,5],[35,7],[38,7],[41,9],[44,13]],[[28,11],[24,8],[19,10]]
].map(line=>line.map(([x,y])=>({x,y})));
const box=(x:number,y:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=c&&y>=b&&y<=d;
const ring=(x:number,y:number,a:number,b:number,c:number,d:number)=>box(x,y,a,b,c,d)&&(x===a||x===c||y===b||y===d);
const dist=(a:FlPoint,b:FlPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const segment=(p:FlPoint,a:FlPoint,b:FlPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
const road=(p:FlPoint)=>roads.some(line=>line.slice(1).some((b,i)=>segment(p,line[i],b)<.95));
/** Two winding lava rivers plus a central thermal fissure. Every crossing is an actual bridge cell. */
function terrainAt(p:FlPoint):FlTerrain{const{x,y}=p;
 if(x<1||y<1||x>=51||y>=37)return 'rock';
 if(ring(x,y,2,17,9,24)&&!(x===9&&y===20)||ring(x,y,40,2,49,11)&&!(x===44&&y===11))return 'cliff';
 const west=y<=12?15:y<=25?14:13,east=y<=12?38:y<=25?37:38;
 if(Math.abs(x-west)<=1)return [8,9,20,21,31,32].includes(y)?'bridge':'water';
 if(Math.abs(x-east)<=1)return [6,7,19,20,30,31].includes(y)?'bridge':'water';
 if(box(x,y,17,16,35,18))return [24,25,31,32].includes(x)?'bridge':'water';
 if(road(p))return 'road';
 if(box(x,y,3,3,6,7)||box(x,y,22,3,27,6)||box(x,y,18,12,20,14)||box(x,y,27,20,29,21)||box(x,y,44,32,48,35)||box(x,y,3,26,5,27))return 'cliff';
 if(box(x,y,3,18,8,23)||box(x,y,41,3,48,10)||box(x,y,26,9,31,13))return 'ruin';
 if(box(x,y,5,8,12,15)||box(x,y,6,26,12,36)||box(x,y,18,21,22,27)||box(x,y,29,25,35,36)||box(x,y,29,2,36,10)||box(x,y,41,17,50,29))return 'forest';
 return 'grass';
}
const grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>terrainAt({x,y})));
const terrain=(p:FlPoint):FlTerrain=>grid[p.y]?.[p.x]??'rock';
const reserved=[home,...objects.map(o=>o.p),...sites.map(o=>o.p),...spawns.map(m=>m.p)];
/** Forest cells are charred basalt spires/trees in the renderer, with genuine collision. */
const trunk=(p:FlPoint)=>terrain(p)==='forest'&&(p.x*31+p.y*17)%13<3&&reserved.every(q=>dist(q,p)>1);
function walkable(p:FlPoint,gates:ReadonlySet<FireLandsGate>){const{x,y}=p;if(!Number.isInteger(x)||!Number.isInteger(y))return false;const t=terrain(p);
 if(t==='rock'||t==='water'||t==='cliff'||trunk(p)||box(x,y,24,28,26,29))return false;
 if(!gates.has('vault')&&(x===9&&y===20||box(x,y,3,18,8,23)))return false;
 if(!gates.has('demon')&&(x===44&&y===11||box(x,y,41,3,48,10)))return false;
 return true;
}
const closedGates:ReadonlySet<FireLandsGate>=new Set();
function bridgeLinks(p:FlPoint):readonly ('n'|'s'|'w'|'e')[]{if(terrain(p)!=='bridge')return [];return ([['n',0,-1],['s',0,1],['w',-1,0],['e',1,0]] as const).filter(([,dx,dy])=>walkable({x:p.x+dx,y:p.y+dy},closedGates)).map(([key])=>key);}
export const FIRE_LANDS_MAP={id:'fire',ready:false,width,height,home,terrain,walkable,trunk,roads,objects,sites,spawns,palette:{grass:'#655249',forest:'#43322f',road:'#a98c71',water:'#ed6930',rock:'#51474c',cliff:'#51474c',ruin:'#74544c',bridge:'#b79b78'},liquid:'lava',bridgeAxis:'x',bridgeLinks} as const;
