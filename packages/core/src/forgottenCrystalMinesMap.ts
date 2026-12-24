import type {FlPoint,FlTerrain,FlObject} from './forgottenLands';
export type CrystalMinesGate='grotto'|'titan';
export type CrystalMinesObjectId=`crystal:${string}`;
export type CrystalMinesObject=Omit<FlObject,'id'>&{id:CrystalMinesObjectId;gate?:CrystalMinesGate};
export type CrystalMinesSpecies='crystalCrawler'|'stoneBoar'|'prismWisp'|'oreBandit'|'geodeBeast'|'shaftWarden'|'titanGuardian'|'stoneTitan';
type Spawn={id:CrystalMinesObjectId;species:CrystalMinesSpecies;p:FlPoint;gate?:CrystalMinesGate};
type Site={id:CrystalMinesObjectId;p:FlPoint;name:string;en:string;gate?:CrystalMinesGate};
const width=48,height=34,home={x:23,y:18};
const id=(s:string):CrystalMinesObjectId=>`crystal:${s}`;
const object=(local:string,kind:FlObject['kind'],x:number,y:number,name:string,en:string,gate?:CrystalMinesGate):CrystalMinesObject=>({id:id(local),kind,p:{x,y},name,en,...(gate?{gate}:{})});
const site=(local:string,x:number,y:number,name:string,en:string):Site=>({id:id(local),p:{x,y},name,en});
const spawn=(local:string,species:CrystalMinesSpecies,x:number,y:number,gate?:CrystalMinesGate):Spawn=>({id:id(local),species,p:{x,y},...(gate?{gate}:{})});
const objects:CrystalMinesObject[]=[
 object('bastion','bastion',24,17,'Шахтёрский дозор','Mine watch'),object('keeper','npc',21,17,'Мастер шахт','Mine master'),object('merchant','merchant',22,20,'Торговец','Merchant'),object('fountain','fountain',25,20,'Кристальный источник','Crystal spring'),object('portal','teleport',27,18,'Камень возврата','Return stone'),
 object('ore1','ore',8,9,'Кристальная руда','Crystal ore'),object('ore2','ore',12,12,'Кристальная руда','Crystal ore'),object('ore3','ore',7,26,'Кристальная руда','Crystal ore'),object('minerRescue','rescue',10,27,'Пропавший шахтёр','Missing miner'),
 object('relay','relic',34,18,'Разбитый ретранслятор','Broken relay'),object('crystalRelic','relic',42,20,'Сердце кристалла','Crystal heart'),object('bossGate','gate',40,9,'Врата титана','Titan gate'),object('secretGate','gate',39,25,'Вход в грот','Grotto gate'),object('secretChest','chest',39,29,'Тайник грота','Grotto cache','grotto')
];
const sites=[site('westVein',6,8,'Западная жила','West vein'),site('collapsedShaft',7,25,'Обвал шахты','Collapsed shaft'),site('eastVein',40,17,'Восточная жила','East vein'),site('bridgeW',8,22,'Западный мост','West bridge'),site('bridgeE',15,23,'Восточный мост','East bridge'),site('tunnelN',30,7,'Северный тоннель','North tunnel'),site('tunnelM',30,18,'Средний тоннель','Central tunnel'),site('tunnelS',30,28,'Южный тоннель','South tunnel')];
const spawns:Spawn[]=[
 spawn('crawler1','crystalCrawler',5,7),spawn('crawler2','crystalCrawler',7,10),spawn('crawler3','crystalCrawler',10,11),spawn('stoneBoar1','stoneBoar',12,14),spawn('stoneBoar2','stoneBoar',8,16),spawn('oreBandit1','oreBandit',14,19),spawn('oreBandit2','oreBandit',12,25),spawn('oreBandit3','oreBandit',6,28),spawn('stoneBoar3','stoneBoar',14,28),spawn('prismWisp1','prismWisp',25,8),spawn('prismWisp2','prismWisp',27,10),spawn('prismWisp3','prismWisp',34,6),spawn('oreBandit4','oreBandit',37,15),spawn('stoneBoar4','stoneBoar',40,16),spawn('prismWisp4','prismWisp',42,18),spawn('rare','geodeBeast',35,21),spawn('shaftWarden','shaftWarden',41,29,'grotto'),spawn('grottoGuard','prismWisp',38,29,'grotto'),spawn('titanGuard1','oreBandit',40,6,'titan'),spawn('titanGuard2','prismWisp',42,5,'titan'),spawn('guardian','titanGuardian',40,10),spawn('stoneTitan','stoneTitan',41,5,'titan')
];
const roads:FlPoint[][]=[[[24,18],[20,18],[15,17],[12,12],[6,8]],[[24,18],[24,12],[24,6],[32,6],[36,10],[40,10],[40,9],[41,5]],[[24,18],[29,18],[32,18],[39,18],[44,17]],[[24,18],[22,23],[20,27],[15,27],[15,21],[12,19]],[[20,27],[29,28],[32,28],[35,23],[39,24],[39,25],[39,29]],[[15,27],[8,26],[8,22],[6,18]],[[39,18],[39,24]]].map(line=>line.map(([x,y])=>({x,y})));
const box=(x:number,y:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=c&&y>=b&&y<=d;
const ring=(x:number,y:number,a:number,b:number,c:number,d:number)=>box(x,y,a,b,c,d)&&(x===a||x===c||y===b||y===d);
const dist=(a:FlPoint,b:FlPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const segment=(p:FlPoint,a:FlPoint,b:FlPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)};
function terrainAt(p:FlPoint):FlTerrain{const {x,y}=p;if(x<1||y<1||x>=47||y>=33)return 'rock';if(ring(x,y,37,2,45,9)&&!(x===40&&y===9)||ring(x,y,35,25,44,32)&&!(x===39&&y===25))return 'cliff';if((x===30||x===31)&&![6,7,8,17,18,19,27,28,29].includes(y))return 'cliff';if(box(x,y,3,22,17,23))return [8,9,15,16].includes(x)?'bridge':'water';if(box(x,y,33,12,36,14)||box(x,y,34,11,35,15))return 'water';if(roads.some(line=>line.slice(1).some((b,i)=>segment(p,line[i],b)<.95)))return 'road';if(box(x,y,3,2,5,5)||box(x,y,13,2,18,5)||box(x,y,3,12,5,16)||box(x,y,17,7,19,13)||box(x,y,16,29,19,31)||box(x,y,44,12,46,14))return 'cliff';if(box(x,y,38,3,44,8)||box(x,y,36,26,43,31)||box(x,y,5,24,12,30))return 'ruin';if(box(x,y,6,5,16,15)||box(x,y,23,3,29,12)||box(x,y,33,3,36,10)||box(x,y,37,14,44,23)||box(x,y,5,16,18,21)||box(x,y,21,24,29,32))return 'forest';return 'grass';}
const grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>terrainAt({x,y})));
const terrain=(p:FlPoint):FlTerrain=>grid[p.y]?.[p.x]??'rock';
const reserved=[home,...objects.map(o=>o.p),...sites.map(o=>o.p),...spawns.map(m=>m.p)];
const cluster=(p:FlPoint)=>terrain(p)==='forest'&&(p.x*31+p.y*17)%13<4&&reserved.every(q=>dist(q,p)>1);
function walkable(p:FlPoint,gates:ReadonlySet<CrystalMinesGate>){const {x,y}=p;if(!Number.isInteger(x)||!Number.isInteger(y))return false;const t=terrain(p);if(t==='rock'||t==='water'||t==='cliff'||cluster(p)||box(x,y,23,16,25,17))return false;if(!gates.has('grotto')&&(x===39&&y===25||box(x,y,36,26,43,31)))return false;if(!gates.has('titan')&&(x===40&&y===9||box(x,y,38,3,44,8)))return false;return true;}
export const CRYSTAL_MINES_MAP={id:'crystal',ready:true,width,height,home,terrain,walkable,trunk:cluster,roads,objects,sites,spawns,palette:{grass:'#434b64',forest:'#343a58',road:'#a3a3ae',water:'#172c4c',rock:'#62667e',cliff:'#62667e',ruin:'#65596b',bridge:'#88755c'},bridgeAxis:'y'} as const;
