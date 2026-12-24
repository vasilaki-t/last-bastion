import type {FlPoint,FlTerrain,FlObject} from './forgottenLands';
/** Data-only Cursed Marsh. Keep locked until its local combat, story and save adapter are verified. */
export type CursedMarshGate='crypt'|'necromancer';
export type CursedMarshObjectId=`marsh:${string}`;
export type CursedMarshObject=Omit<FlObject,'id'>&{id:CursedMarshObjectId;gate?:CursedMarshGate};
export type CursedMarshSpecies='swampHound'|'bogBoar'|'mireWisp'|'boneBandit'|'swampRare'|'cryptWarden'|'graveGuardian'|'necromancer';
type Spawn={id:CursedMarshObjectId;species:CursedMarshSpecies;p:FlPoint;gate?:CursedMarshGate};
type Site={id:CursedMarshObjectId;p:FlPoint;name:string;en:string;gate?:CursedMarshGate};
const width=48,height=34,home={x:23,y:18};
const id=(s:string):CursedMarshObjectId=>`marsh:${s}`;
const object=(local:string,kind:FlObject['kind'],x:number,y:number,name:string,en:string,gate?:CursedMarshGate):CursedMarshObject=>({id:id(local),kind,p:{x,y},name,en,...(gate?{gate}:{})});
const site=(local:string,x:number,y:number,name:string,en:string):Site=>({id:id(local),p:{x,y},name,en});
const spawn=(local:string,species:CursedMarshSpecies,x:number,y:number,gate?:CursedMarshGate):Spawn=>({id:id(local),species,p:{x,y},...(gate?{gate}:{})});
const objects:CursedMarshObject[]=[
 object('bastion','bastion',24,17,'Болотный дозор','Marsh watch'),object('keeper','npc',21,17,'Хранитель переправ','Crossing keeper'),object('merchant','merchant',22,20,'Торговец','Merchant'),object('fountain','fountain',25,20,'Чистый источник','Clear spring'),object('portal','teleport',27,18,'Камень возврата','Return stone'),
 object('reed1','wood',6,7,'Камыш','Reeds'),object('reed2','wood',12,8,'Камыш','Reeds'),object('bogOre','ore',42,15,'Болотная руда','Bog ore'),object('lostScout','rescue',9,26,'Заблудившийся разведчик','Stranded scout'),object('villageChest','chest',12,29,'Тайник деревни','Village cache'),object('herbalist','npc',5,17,'Травница','Herbalist'),object('herb','relic',4,15,'Целебная трава','Healing herb'),
 object('ward1','relic',11,7,'Оберег истока','Spring ward'),object('ward2','relic',42,11,'Костяной оберег','Bone ward'),object('ward3','relic',42,17,'Оберег тумана','Mist ward'),object('swampRelic','relic',42,18,'Сердце болот','Marsh heart'),
 object('cryptGate','gate',38,7,'Вход в склеп','Crypt gate'),object('secretChest','chest',39,5,'Тайник склепа','Crypt cache','crypt'),object('bossGate','gate',36,27,'Врата некроманта','Necromancer gate')
];
const sites=[
 site('witchShrine',10,7,'Затопленное святилище','Drowned shrine'),site('village',9,25,'Затерянная деревня','Lost hamlet'),site('cryptRuins',38,8,'Руины склепа','Crypt ruins'),site('graveyard',43,23,'Кладбище','Graveyard'),site('westBridge',15,12,'Западная переправа','West boardwalk'),site('northBridge',32,12,'Северная переправа','North boardwalk'),site('southBridge',17,23,'Южная переправа','South boardwalk'),site('eastBridge',31,24,'Восточная переправа','East boardwalk')
];
// Optional exploration anchors intentionally do not participate in terrain or root reservation.
const optionalSites=[site('ferryMooring',4,23,'Причальный знак','Mooring sign'),site('ferryCache',2,27,'Тайник паромщика','Ferryman cache')];
const spawns:Spawn[]=[
 spawn('hound1','swampHound',7,6),spawn('hound2','swampHound',11,5),spawn('wisp1','mireWisp',14,7),spawn('hound3','swampHound',5,16),spawn('boar1','bogBoar',6,19),spawn('boar2','bogBoar',10,24),spawn('bandit1','boneBandit',8,28),spawn('bandit2','boneBandit',13,27),spawn('wisp2','mireWisp',34,8),spawn('bandit3','boneBandit',41,9),spawn('wisp3','mireWisp',43,10),spawn('rare','swampRare',43,16),spawn('boar3','bogBoar',43,18),spawn('bandit4','boneBandit',43,22),spawn('hound4','swampHound',34,27),
 spawn('cryptWarden','cryptWarden',39,6,'crypt'),spawn('necromancerGuard1','boneBandit',40,26,'necromancer'),spawn('necromancerGuard2','mireWisp',41,29,'necromancer'),spawn('guardian','graveGuardian',34,26),spawn('necromancer','necromancer',40,28,'necromancer')
];
const roads:FlPoint[][]=[
 [[24,18],[21,15],[18,14],[13,11],[10,7]],[[24,18],[28,15],[32,12],[36,10],[38,8]],[[24,18],[21,22],[18,23],[13,25],[9,26]],[[24,18],[28,21],[31,24],[34,26],[36,27],[40,28]],[[10,7],[7,10],[5,15],[5,17]],[[5,17],[6,21],[9,26]],[[38,8],[42,11],[43,16],[43,20],[43,23]],[[38,8],[38,7],[39,5]],[[9,26],[12,29],[15,28]],
].map(line=>line.map(([x,y])=>({x,y})));
const box=(x:number,y:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=c&&y>=b&&y<=d;
const ring=(x:number,y:number,a:number,b:number,c:number,d:number)=>box(x,y,a,b,c,d)&&(x===a||x===c||y===b||y===d);
const ellipse=(x:number,y:number,cx:number,cy:number,rx:number,ry:number)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1;
const dist=(a:FlPoint,b:FlPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const segment=(p:FlPoint,a:FlPoint,b:FlPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
const islands:[[number,number,number,number],...[number,number,number,number][]]=[[24,17,9,8],[10,7,7,6],[38,7,8,6],[9,26,8,6],[39,27,8,6],[5,16,4,5],[43,16,4,4]];
function terrainAt(p:FlPoint):FlTerrain{const {x,y}=p;
 // Isolated shore pixels have no cardinal route; show water rather than selectable dead-end land.
 if((x===3&&y===12)||(x===38&&y===13)||(x===40&&y===14)||(x===32&&y===20)||(x===45&&y>=24&&y<=30)||(x===46&&y>=25&&y<=29))return 'water';
 if(x<1||y<1||x>=47||y>=33)return 'rock';
 if(ring(x,y,35,3,42,7)&&!(x===38&&y===7)||ring(x,y,36,24,44,31)&&!(x===36&&y===27))return 'cliff';
 const land=islands.some(([cx,cy,rx,ry])=>ellipse(x,y,cx,cy,rx,ry))&&!ellipse(x,y,27,11,2,1.5)&&!ellipse(x,y,7,25,1.5,2)&&!ellipse(x,y,38,11,2,1);
 if(roads.some(line=>line.slice(1).some((b,i)=>segment(p,line[i],b)<.95)))return land?'road':'bridge';
 if(!land)return 'water';
 if(box(x,y,36,4,41,6)||box(x,y,37,25,43,30)||box(x,y,7,25,14,29))return 'ruin';
 if(box(x,y,7,3,14,8)||box(x,y,3,12,7,20)||box(x,y,15,14,20,20)||box(x,y,27,15,32,21)||box(x,y,38,14,46,20)||box(x,y,33,24,35,28))return 'forest';
 return 'grass';
}
const grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>terrainAt({x,y})));
const terrain=(p:FlPoint):FlTerrain=>grid[p.y]?.[p.x]??'rock';
const reserved=[home,...objects.map(o=>o.p),...sites.map(o=>o.p),...spawns.map(m=>m.p)];
const root=(p:FlPoint)=>terrain(p)==='forest'&&(p.x*31+p.y*17)%13<4&&reserved.every(q=>dist(q,p)>1);
function walkable(p:FlPoint,gates:ReadonlySet<CursedMarshGate>){const {x,y}=p;if(!Number.isInteger(x)||!Number.isInteger(y))return false;const t=terrain(p);
 if(t==='rock'||t==='water'||t==='cliff'||root(p)||box(x,y,23,16,25,17))return false;
 if(!gates.has('crypt')&&(x===38&&y===7||box(x,y,36,4,41,6)))return false;
 if(!gates.has('necromancer')&&(x===36&&y===27||box(x,y,37,25,43,30)))return false;
 return true;
}
/** Diagonal boardwalks join actual cardinal neighboring road/bridge tiles, not an axis-aligned fake sprite. */
function bridgeLinks(p:FlPoint):readonly ('n'|'s'|'w'|'e')[]{if(terrain(p)!=='bridge')return [];
 return ([['n',0,-1],['s',0,1],['w',-1,0],['e',1,0]] as const).filter(([,dx,dy])=>['bridge','road'].includes(terrain({x:p.x+dx,y:p.y+dy}))).map(([key])=>key);
}
export const CURSED_MARSH_MAP={id:'marsh',ready:true,width,height,home,terrain,walkable,trunk:root,roads,objects,sites,optionalSites,spawns,palette:{grass:'#52613f',forest:'#2d4437',road:'#a29a72',water:'#344c3e',rock:'#676c59',cliff:'#676c59',ruin:'#6d6259',bridge:'#8e7150'},bridgeAxis:'y',bridgeLinks} as const;
