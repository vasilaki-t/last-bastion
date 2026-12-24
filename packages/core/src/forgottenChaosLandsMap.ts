import type {FlPoint,FlTerrain,FlObject} from './forgottenLands';
/** Final-region data only: no live unlock, fifth slot and voluntary rebirth are story milestones. */
export type ChaosLandsGate='rift'|'god';
export type ChaosLandsObjectId=`chaos:${string}`;
export type ChaosLandsObject=Omit<FlObject,'id'>&{id:ChaosLandsObjectId;gate?:ChaosLandsGate};
export type ChaosLandsSpecies='riftHound'|'voidBoar'|'chaosWisp'|'chaosBandit'|'chaosRare'|'riftWarden'|'chaosGuardian'|'chaosGod';
type Spawn={id:ChaosLandsObjectId;species:ChaosLandsSpecies;p:FlPoint;gate?:ChaosLandsGate};
type Site={id:ChaosLandsObjectId;p:FlPoint;name:string;en:string;gate?:ChaosLandsGate};
const width=58,height=42,home={x:27,y:20};
const id=(s:string):ChaosLandsObjectId=>`chaos:${s}`;
const object=(local:string,kind:FlObject['kind'],x:number,y:number,name:string,en:string,gate?:ChaosLandsGate):ChaosLandsObject=>({id:id(local),kind,p:{x,y},name,en,...(gate?{gate}:{})});
const site=(local:string,x:number,y:number,name:string,en:string,gate?:ChaosLandsGate):Site=>({id:id(local),p:{x,y},name,en,...(gate?{gate}:{})});
const spawn=(local:string,species:ChaosLandsSpecies,x:number,y:number,gate?:ChaosLandsGate):Spawn=>({id:id(local),species,p:{x,y},...(gate?{gate}:{})});
const objects:ChaosLandsObject[]=[
 object('bastion','bastion',27,19,'Последний рубеж','Last refuge'),object('keeper','npc',24,20,'Хранитель мироздания','Reality keeper'),object('merchant','merchant',26,23,'Торговец','Merchant'),object('fountain','fountain',30,23,'Источник порядка','Order spring'),object('portal','teleport',31,20,'Камень возврата','Return stone'),
 object('ore1','ore',9,7,'Руда пустоты','Void ore'),object('ore2','ore',43,21,'Осколочная руда','Shard ore'),object('ore3','ore',50,34,'Руда хаоса','Chaos ore'),object('wood1','wood',8,22,'Окаменевшая ветвь','Petrified branch'),object('wood2','wood',44,30,'Пустотная древесина','Void timber'),
 object('lostArchivist','rescue',10,9,'Пропавший архивариус','Missing archivist'),object('riftAnchor1','relic',13,10,'Якорь памяти','Memory anchor'),object('riftAnchor2','relic',28,5,'Якорь времени','Time anchor'),object('riftAnchor3','relic',49,31,'Якорь материи','Matter anchor'),object('chaosRelic','relic',44,20,'Последняя печать порядка','Last seal of order'),
 object('secretGate','gate',13,31,'Врата расколотого святилища','Shattered shrine gate'),object('secretChest','chest',8,31,'Тайник за гранью','Beyond cache','rift'),object('bossGate','gate',45,13,'Врата Бога Хаоса','Chaos God gate')
];
const sites=[
 site('shatteredCamp',8,20,'Лагерь на осколке','Shard camp'),site('memoryRuins',11,8,'Руины памяти','Memory ruins'),site('timeSpire',28,6,'Шпиль времени','Time spire'),site('matterFracture',49,30,'Разлом материи','Matter fracture'),site('chaosSanctum',45,14,'Святилище Хаоса','Chaos sanctum'),site('riftRuins',14,31,'Расколотое святилище','Shattered shrine'),
 site('westernBridge',16,20,'Мост отголосков','Echo bridge'),site('memoryBridge',16,12,'Мост памяти','Memory bridge'),site('timeBridge',27,13,'Мост времени','Time bridge'),site('easternBridge',38,20,'Мост порядка','Order bridge'),site('matterBridge',39,29,'Мост материи','Matter bridge'),site('riftBridge',19,29,'Мост разлома','Rift bridge')
];
const spawns:Spawn[]=[
 spawn('hound1','riftHound',20,22),spawn('hound2','riftHound',22,25),spawn('boar1','voidBoar',31,25),spawn('wisp1','chaosWisp',32,18),
 spawn('hound3','riftHound',7,18),spawn('boar2','voidBoar',9,23),spawn('bandit1','chaosBandit',8,11),spawn('wisp2','chaosWisp',13,7),spawn('bandit2','chaosBandit',14,11),
 spawn('wisp3','chaosWisp',25,6),spawn('boar3','voidBoar',30,7),spawn('bandit3','chaosBandit',29,4),
 spawn('hound4','riftHound',41,19),spawn('wisp4','chaosWisp',46,21),spawn('bandit4','chaosBandit',44,23),spawn('hound5','riftHound',44,33),spawn('boar4','voidBoar',49,35),spawn('wisp5','chaosWisp',51,29),spawn('rare','chaosRare',53,33),
 spawn('riftWarden','riftWarden',8,33,'rift'),spawn('guardian','chaosGuardian',45,15),spawn('godGuard1','chaosBandit',43,7,'god'),spawn('godGuard2','chaosWisp',51,10,'god'),spawn('chaosGod','chaosGod',47,7,'god')
];
const roads:FlPoint[][]=[
 [[27,20],[21,20],[16,20],[12,20],[8,20]],[[8,20],[10,15],[13,12],[16,12],[13,10],[10,9]],
 [[27,20],[27,13],[28,9],[28,5]],[[27,20],[34,20],[38,20],[44,20],[45,15],[45,13],[47,7]],
 [[27,20],[30,27],[39,29],[44,30],[49,31]],[[44,20],[44,26],[44,30],[49,31]],
 [[27,20],[21,25],[19,29],[14,31],[13,31],[8,31]],[[8,20],[8,25],[14,31]],
 [[13,10],[20,9],[28,6]],[[28,6],[35,8],[39,12],[45,15]]
].map(line=>line.map(([x,y])=>({x,y})));
const box=(x:number,y:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=c&&y>=b&&y<=d;
const ring=(x:number,y:number,a:number,b:number,c:number,d:number)=>box(x,y,a,b,c,d)&&(x===a||x===c||y===b||y===d);
const ellipse=(x:number,y:number,cx:number,cy:number,rx:number,ry:number)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1;
const dist=(a:FlPoint,b:FlPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const segment=(p:FlPoint,a:FlPoint,b:FlPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
const islands=[[27,21,9,8],[10,9,8,6],[28,6,6,5],[8,20,5,5],[43,20,7,6],[48,31,8,8],[9,32,8,7],[46,9,10,7]] as const;
function terrainAt(p:FlPoint):FlTerrain{const{x,y}=p;
 if(x<1||y<1||x>=57||y>=41)return 'rock';
 // Disconnected fragments beyond the arenas are depth decorations, never selectable islands.
 if((x>=54&&y>=5&&y<=13)||(x<=2&&y>=29&&y<=35)||(x===46&&y===2)||(x===4&&y===17)||(x===50&&y===20))return 'water';
 if(ring(x,y,3,27,13,36)&&!(x===13&&y===31)||ring(x,y,40,3,53,13)&&!(x===45&&y===13))return 'cliff';
 const land=box(x,y,4,28,12,35)||box(x,y,41,4,52,12)||islands.some(([cx,cy,rx,ry])=>ellipse(x,y,cx,cy,rx,ry));
 if(roads.some(line=>line.slice(1).some((b,i)=>segment(p,line[i],b)<.95)))return land?'road':'bridge';
 if(!land)return 'water'; // The renderer interprets this as empty violet void, never traversable without a bridge.
 if(box(x,y,4,28,12,35)||box(x,y,41,4,52,12)||box(x,y,8,7,14,12)||box(x,y,25,4,31,8))return 'ruin';
 if(box(x,y,4,16,11,24)||box(x,y,19,22,25,27)||box(x,y,29,22,35,27)||box(x,y,43,27,54,37)||box(x,y,39,16,50,24))return 'forest';
 return 'grass';
}
const grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>terrainAt({x,y})));
const terrain=(p:FlPoint):FlTerrain=>grid[p.y]?.[p.x]??'rock';
const reserved=[home,...objects.map(o=>o.p),...sites.map(o=>o.p),...spawns.map(m=>m.p)];
/** True collision for fractured standing stones, not invisible decoration. */
const trunk=(p:FlPoint)=>terrain(p)==='forest'&&(p.x*31+p.y*17)%13<3&&reserved.every(q=>dist(q,p)>1);
function walkable(p:FlPoint,gates:ReadonlySet<ChaosLandsGate>){const{x,y}=p;if(!Number.isInteger(x)||!Number.isInteger(y))return false;const t=terrain(p);
 if(t==='rock'||t==='water'||t==='cliff'||trunk(p)||box(x,y,26,18,28,19))return false;
 if(!gates.has('rift')&&(x===13&&y===31||box(x,y,4,28,12,35)))return false;
 if(!gates.has('god')&&(x===45&&y===13||box(x,y,41,4,52,12)))return false;
 return true;
}
const closedGates:ReadonlySet<ChaosLandsGate>=new Set();
function bridgeLinks(p:FlPoint):readonly ('n'|'s'|'w'|'e')[]{if(terrain(p)!=='bridge')return [];return ([['n',0,-1],['s',0,1],['w',-1,0],['e',1,0]] as const).filter(([,dx,dy])=>walkable({x:p.x+dx,y:p.y+dy},closedGates)).map(([key])=>key);}
export const CHAOS_LANDS_MAP={id:'chaos',ready:false,width,height,home,terrain,walkable,trunk,roads,objects,sites,spawns,palette:{grass:'#716d90',forest:'#45405c',road:'#bcb1c8',water:'#241a43',rock:'#504968',cliff:'#504968',ruin:'#80728f',bridge:'#b4a0db'},liquid:'void',bridgeAxis:'x',bridgeLinks} as const;
