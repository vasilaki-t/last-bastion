import type {FlPoint,FlTerrain,FlObject} from './forgottenLands';
/** Data-only Frost Mountains. Locked until combat, story and persistent progression are verified. */
export type FrostMountainsGate='lowerPermit'|'highPermit'|'secret'|'boss';
export type FrostMountainsObjectId=`frost:${string}`;
export type FrostMountainsObject=Omit<FlObject,'id'>&{id:FrostMountainsObjectId;gate?:FrostMountainsGate};
export type FrostMountainsSpecies='frostWolf'|'iceBoar'|'snowWisp'|'frostBandit'|'frostRare'|'cavernWarden'|'summitGuardian'|'frostDragon';
type Spawn={id:FrostMountainsObjectId;species:FrostMountainsSpecies;p:FlPoint;gate?:FrostMountainsGate};
type Site={id:FrostMountainsObjectId;p:FlPoint;name:string;en:string;gate?:FrostMountainsGate};
const width=50,height=38,home={x:9,y:31};
const id=(s:string):FrostMountainsObjectId=>`frost:${s}`;
const object=(local:string,kind:FlObject['kind'],x:number,y:number,name:string,en:string,gate?:FrostMountainsGate):FrostMountainsObject=>({id:id(local),kind,p:{x,y},name,en,...(gate?{gate}:{})});
const site=(local:string,x:number,y:number,name:string,en:string,gate?:FrostMountainsGate):Site=>({id:id(local),p:{x,y},name,en,...(gate?{gate}:{})});
const spawn=(local:string,species:FrostMountainsSpecies,x:number,y:number,gate?:FrostMountainsGate):Spawn=>({id:id(local),species,p:{x,y},...(gate?{gate}:{})});
const objects:FrostMountainsObject[]=[
 object('bastion','bastion',9,30,'Снежный дозор','Snow watch'),object('keeper','npc',6,31,'Хранитель перевалов','Pass keeper'),object('merchant','merchant',11,32,'Торговец','Merchant'),object('fountain','fountain',12,29,'Тёплый источник','Warm spring'),object('portal','teleport',11,31,'Камень возврата','Return stone'),
 object('ore1','ore',24,29,'Ледяная руда','Frost ore'),object('ore2','ore',40,32,'Ледяная руда','Frost ore'),object('ore3','ore',26,10,'Ледяная руда','Frost ore','highPermit'),
 object('wood1','wood',17,29,'Морозная сосна','Frost pine'),object('wood2','wood',38,33,'Морозная сосна','Frost pine'),
 object('climber','rescue',14,19,'Пропавший проводник','Lost guide','lowerPermit'),object('supplyToken','relic',34,30,'Провизия экспедиции','Expedition supplies'),
 object('frozenCache','chest',44,34,'Снежный тайник','Snow cache'),object('iceSeal','relic',21,10,'Печать вершины','Summit seal','highPermit'),
 object('secretGate','gate',9,20,'Вход в ледяную пещеру','Ice cavern entrance','lowerPermit'),object('secretChest','chest',5,20,'Тайник пещеры','Cavern cache','secret'),object('bossGate','gate',41,7,'Врата дракона','Dragon gate','highPermit')
];
const sites=[
 site('valleyCamp',17,27,'Лагерь в долине','Valley camp'),site('mountainScout',24,20,'Средний перевал','Middle survey','lowerPermit'),site('summitKeeper',39,10,'Высокий перевал','High survey','highPermit'),
 site('lowerPass',19,24,'Нижний перевал','Lower pass','lowerPermit'),site('eastPass',42,24,'Восточный проход','East pass','lowerPermit'),site('middlePass',13,14,'Средний проход','Middle pass','highPermit'),site('highPass',33,14,'Высокий проход','High pass','highPermit'),
 site('summitPass',21,7,'Снежная седловина','Snow saddle','highPermit'),site('riverBridge1',31,29,'Северная переправа','North ice bridge'),site('riverBridge2',32,34,'Южная переправа','South ice bridge')
];
const spawns:Spawn[]=[
 spawn('wolf1','frostWolf',15,29),spawn('wolf2','frostWolf',17,33),spawn('boar1','iceBoar',23,30),spawn('bandit1','frostBandit',26,28),spawn('wolf3','frostWolf',35,29),spawn('wisp1','snowWisp',38,31),spawn('boar2','iceBoar',45,34),
 spawn('wolf4','frostWolf',14,18,'lowerPermit'),spawn('bandit2','frostBandit',17,20,'lowerPermit'),spawn('wisp2','snowWisp',25,18,'lowerPermit'),spawn('boar3','iceBoar',29,18,'lowerPermit'),spawn('bandit3','frostBandit',36,19,'lowerPermit'),spawn('wisp3','snowWisp',41,21,'lowerPermit'),
 spawn('wolf5','frostWolf',12,11,'highPermit'),spawn('wisp4','snowWisp',18,10,'highPermit'),spawn('bandit4','frostBandit',26,9,'highPermit'),spawn('wisp5','snowWisp',31,10,'highPermit'),spawn('rare','frostRare',27,3,'highPermit'),
 spawn('cavernWarden','cavernWarden',5,21,'secret'),spawn('guardian','summitGuardian',41,8,'highPermit'),spawn('dragonGuard1','snowWisp',43,4,'boss'),spawn('dragonGuard2','frostBandit',44,3,'boss'),spawn('frostDragon','frostDragon',42,4,'boss')
];
const roads:FlPoint[][]=[
 [[9,31],[13,30],[17,27],[19,24],[19,22],[14,19],[10,20],[9,20],[5,20]],
 [[9,31],[17,31],[24,29],[31,29],[34,29],[41,31],[45,34]],
 [[19,22],[24,20],[30,19],[39,21],[42,24],[42,27],[41,31]],
 [[19,22],[15,17],[13,14],[13,11],[17,9],[21,10]],
 [[24,20],[29,17],[33,14],[33,11],[39,10],[41,8],[41,7],[42,4]],
 [[21,10],[21,7],[21,4],[27,3],[34,4]],[[34,29],[36,34],[31,34],[26,34],[22,31]],[[33,11],[30,9],[25,10],[21,10]],[[19,22],[24,19],[28,18]]
].map(line=>line.map(([x,y])=>({x,y})));
const box=(x:number,y:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=c&&y>=b&&y<=d;
const ring=(x:number,y:number,a:number,b:number,c:number,d:number)=>box(x,y,a,b,c,d)&&(x===a||x===c||y===b||y===d);
const dist=(a:FlPoint,b:FlPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const segment=(p:FlPoint,a:FlPoint,b:FlPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
const road=(p:FlPoint)=>roads.some(line=>line.slice(1).some((b,i)=>segment(p,line[i],b)<.95));
function terrainAt(p:FlPoint):FlTerrain{const{x,y}=p;
 if(x<1||y<1||x>=49||y>=37||(x===48&&(y<=5||y===36)))return 'rock';
 // Open a signed trail into the western sheltered plateau.
 if(y===16&&x>=10&&x<=13)return 'road';
 if(ring(x,y,36,1,47,7)&&!(x===41&&y===7)||ring(x,y,2,17,9,22)&&!(x===9&&y===20))return 'cliff';
 if((y===23||y===24)&&![18,19,20,41,42,43].includes(x)||(y===13||y===14)&&![12,13,14,32,33,34].includes(x)||(y===6||y===7)&&![20,21,22,40,41,42].includes(x)&&!box(x,y,37,2,46,6))return 'cliff';
 if(y>=25&&Math.abs(x-(y<30?31:y<34?32:31))<=1)return [29,30,34,35].includes(y)?'bridge':'water';
 if(road(p))return 'road';
 if(box(x,y,2,25,4,29)||box(x,y,20,25,23,27)||box(x,y,35,25,38,27)||box(x,y,22,15,25,17)||box(x,y,3,8,8,11)||box(x,y,27,1,31,2))return 'cliff';
 if(box(x,y,37,2,46,6)||box(x,y,3,18,8,21))return 'ruin';
 if(box(x,y,12,25,18,36)||box(x,y,20,28,29,36)||box(x,y,34,28,48,36)||box(x,y,10,15,21,22)||box(x,y,26,15,46,22)||box(x,y,10,8,31,12)||box(x,y,22,1,35,5))return 'forest';
 return 'grass';
}
const grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>terrainAt({x,y})));
const terrain=(p:FlPoint):FlTerrain=>grid[p.y]?.[p.x]??'rock';
const reserved=[home,...objects.map(o=>o.p),...sites.map(o=>o.p),...spawns.map(m=>m.p)];
const trunk=(p:FlPoint)=>terrain(p)==='forest'&&(p.x*31+p.y*17)%13<4&&reserved.every(q=>dist(q,p)>1);
function walkable(p:FlPoint,gates:ReadonlySet<FrostMountainsGate>){const{x,y}=p;if(!Number.isInteger(x)||!Number.isInteger(y))return false;const t=terrain(p);
 if(t==='rock'||t==='water'||t==='cliff'||trunk(p)||box(x,y,8,29,10,30))return false;
 // Noncanonical combinations cannot expose disconnected higher-elevation walkable pixels.
 if(!gates.has('lowerPermit')&&y<=24)return false;
 if(!gates.has('highPermit')&&y<=14)return false;
 if(!gates.has('secret')&&(x===9&&y===20||box(x,y,3,18,8,21)))return false;
 if(!gates.has('boss')&&(x===41&&y===7||box(x,y,37,2,46,6)))return false;
 return true;
}
const closedGates:ReadonlySet<FrostMountainsGate>=new Set();
/** Bridge arms follow each genuine crossing edge, including snowy walkable banks. */
function bridgeLinks(p:FlPoint):readonly ('n'|'s'|'w'|'e')[]{if(terrain(p)!=='bridge')return [];return ([['n',0,-1],['s',0,1],['w',-1,0],['e',1,0]] as const).filter(([,dx,dy])=>walkable({x:p.x+dx,y:p.y+dy},closedGates)).map(([key])=>key);}
export const FROST_MOUNTAINS_MAP={id:'frost',ready:false,width,height,home,terrain,walkable,trunk,roads,objects,sites,spawns,palette:{grass:'#b9ccd3',forest:'#829db4',road:'#afaa99',water:'#294f79',rock:'#72889f',cliff:'#72889f',ruin:'#7b8893',bridge:'#8e7864'},bridgeAxis:'x',bridgeLinks} as const;
