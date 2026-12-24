import type {FlPoint,FlTerrain,FlObject} from './forgottenLands';
/** The second region uses its own verified geometry and runtime adapter. */
export type DeadForestGate='crypt'|'ent';
export type DeadForestObjectId=`deadforest:${string}`;
export type DeadForestObject=Omit<FlObject,'id'>&{id:DeadForestObjectId;gate?:DeadForestGate};
export type DeadForestSpecies='ashWolf'|'briarBoar'|'ashWisp'|'rootBandit'|'silverShade'|'cryptWarden'|'groveGuardian'|'ancientEnt';
type Spawn={id:DeadForestObjectId;species:DeadForestSpecies;p:FlPoint;gate?:DeadForestGate};
type Site={id:DeadForestObjectId;p:FlPoint;name:string;en:string;gate?:DeadForestGate};
const width=48,height=34,home={x:23,y:18};
const id=(s:string):DeadForestObjectId=>`deadforest:${s}`;
const object=(local:string,kind:FlObject['kind'],x:number,y:number,name:string,en:string,gate?:DeadForestGate):DeadForestObject=>({id:id(local),kind,p:{x,y},name,en,...(gate?{gate}:{})});
const objects:DeadForestObject[]=[
 object('bastion','bastion',24,17,'Лесной дозор','Forest watch'),object('keeper','npc',21,17,'Хранитель','Keeper'),object('merchant','merchant',22,20,'Торговец','Merchant'),object('fountain','fountain',25,20,'Источник','Spring'),object('portal','teleport',27,18,'Камень возврата','Return stone'),
 object('camp','chest',8,21,'Заброшенный лагерь','Abandoned camp'),object('rescue','rescue',7,20,'Лесоруб','Woodcutter'),object('wood1','wood',6,22,'Сухая древесина','Deadwood'),object('wood2','wood',10,24,'Сухая древесина','Deadwood'),object('ore','ore',30,6,'Мрачная руда','Gloom ore'),object('cryptGate','gate',8,27,'Вход в склеп','Crypt gate'),object('secretChest','chest',8,30,'Склеповой тайник','Crypt cache','crypt'),object('bossGate','gate',39,8,'Врата энта','Ent gate'),object('relic','relic',40,20,'Сердце рощи','Grove heart'),object('ore2','ore',35,8,'Мрачная руда','Gloom ore'),object('ore3','ore',21,4,'Мрачная руда','Gloom ore'),object('wood3','wood',14,18,'Сухая древесина','Deadwood'),
];
const site=(local:string,x:number,y:number,name:string,en:string):Site=>({id:id(local),p:{x,y},name,en});
const sites=[site('shrine',13,5,'Пепельное святилище','Ash shrine'),site('ruin',36,19,'Руины рощи','Grove ruins'),site('westBridge',8,10,'Западный мост','West bridge'),site('centerBridge',24,11,'Средний мост','Central bridge'),site('eastBridge',38,13,'Восточный мост','East bridge')];
const spawn=(local:string,species:DeadForestSpecies,x:number,y:number,gate?:DeadForestGate):Spawn=>({id:id(local),species,p:{x,y},...(gate?{gate}:{})});
const spawns:Spawn[]=[
 spawn('ashWisp','ashWisp',11,6),spawn('ashWolf1','ashWolf',14,7),spawn('ashWolf2','ashWolf',15,4),spawn('briarBoar1','briarBoar',5,16),spawn('briarBoar2','briarBoar',7,18),spawn('rootBandit1','rootBandit',12,21),spawn('rootBandit2','rootBandit',14,24),spawn('ashWisp2','ashWisp',30,6),spawn('ashWisp3','ashWisp',33,7),spawn('ashWolf3','ashWolf',34,5),spawn('rootBandit3','rootBandit',35,21),spawn('briarBoar3','briarBoar',37,22),spawn('rootBandit4','rootBandit',40,23),spawn('rare','silverShade',33,23),spawn('cryptWarden','cryptWarden',9,30,'crypt'),spawn('ent','ancientEnt',41,5,'ent'),spawn('entGuard1','rootBandit',40,5,'ent'),spawn('entGuard2','ashWisp',42,6,'ent'),spawn('guardian','groveGuardian',39,9),
];
const roads:FlPoint[][]=[
 [[24,18],[20,18],[15,19],[9,20],[7,22]],[[24,18],[24,14],[24,9],[21,6],[13,5],[7,5]],[[24,18],[29,18],[34,19],[39,19],[45,18]],[[9,20],[9,14],[9,8],[9,5]],[[24,18],[26,23],[21,26],[16,27],[8,26],[8,27]],[[38,19],[38,14],[38,10],[39,9],[39,8],[41,5]],[[13,5],[20,6],[29,7],[34,9],[39,9]],[[7,22],[8,26]],
].map(line=>line.map(([x,y])=>({x,y})));
const box=(x:number,y:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=c&&y>=b&&y<=d;
const ring=(x:number,y:number,a:number,b:number,c:number,d:number)=>box(x,y,a,b,c,d)&&(x===a||x===c||y===b||y===d);
const riverY=(x:number)=>x<9?10:x<21?12:x<31?11:x<41?13:12;
const dist=(a:FlPoint,b:FlPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const segment=(p:FlPoint,a:FlPoint,b:FlPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
function terrainAt(p:FlPoint):FlTerrain{const {x,y}=p;
 if(x<1||y<1||x>=47||y>=33)return 'rock';
 if(Math.abs(y-riverY(x))<=1)return [8,9,24,25,38,39].includes(x)?'bridge':'water';
 if(ring(x,y,36,2,45,8)&&!(x===39&&y===8)||ring(x,y,4,27,11,32)&&!(x===8&&y===27))return 'cliff';
 if(box(x,y,30,25,34,30)||box(x,y,31,24,33,31))return 'water';
 if(roads.some(line=>line.slice(1).some((b,i)=>segment(p,line[i],b)<.95)))return 'road';
 if(box(x,y,2,2,5,6)||box(x,y,18,2,20,4)||box(x,y,29,4,31,5)||box(x,y,42,20,45,22)||box(x,y,18,29,20,31))return 'cliff';
 if(box(x,y,37,3,44,7)||box(x,y,5,28,10,31)||box(x,y,5,18,11,23)||box(x,y,35,18,41,23))return 'ruin';
 if(box(x,y,6,3,16,8)||box(x,y,26,3,35,9)||box(x,y,2,15,18,26)||box(x,y,26,20,42,32))return 'forest';
 return 'grass';
}
const grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>terrainAt({x,y})));
const terrain=(p:FlPoint):FlTerrain=>grid[p.y]?.[p.x]??'rock';
const reserved=[home,...objects.map(o=>o.p),...sites.map(o=>o.p),...spawns.map(m=>m.p)];
const trunk=(p:FlPoint)=>terrain(p)==='forest'&&(p.x*31+p.y*17)%13<4&&reserved.every(q=>dist(q,p)>1);
function walkable(p:FlPoint,gates:ReadonlySet<DeadForestGate>){const {x,y}=p;if(!Number.isInteger(x)||!Number.isInteger(y))return false;const t=terrain(p);
 if(t==='rock'||t==='water'||t==='cliff'||trunk(p)||box(x,y,23,16,25,17))return false;
 if(!gates.has('crypt')&&(x===8&&y===27||box(x,y,5,28,10,31)))return false;
 if(!gates.has('ent')&&(x===39&&y===8||box(x,y,37,3,44,7)))return false;
 return true;
}
export const DEAD_FOREST_MAP={id:'deadforest',ready:true,width,height,home,terrain,walkable,trunk,roads,objects,sites,spawns,palette:{grass:'#404c36',forest:'#293b36',road:'#a29277',water:'#284c58',rock:'#696968',cliff:'#696968',ruin:'#766963',bridge:'#8d6b45'},bridgeAxis:'y'} as const;
