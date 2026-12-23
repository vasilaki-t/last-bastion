import {maps,content,farm} from '@lb/content';
import {expeditionRouteChapter,housePos,type ExpeditionRouteId} from '@lb/core';
export function expeditionMapArt(id:ExpeditionRouteId,english:boolean):string {
 const c=expeditionRouteChapter(id),m=maps[c.map]??content.map,h=m.size/2;
 const palette=m.crystals?['#263b57','#8cbcd0']:{meadow:['#304c32','#b8a16d'],winter:['#506778','#d8e5e7'],ash:['#402e2c','#bb7254'],swamp:['#35453d','#9c9271'],desert:['#816c47','#e7cb8b']}[c.theme]??['#33483c','#b7a477'];
 const roads=m.gates.map(g=>'<polyline data-expedition-road="'+g.id+'" points="'+g.road.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+palette[1]+'" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="'+g.road[0][0]+'" cy="'+g.road[0][1]+'" r="3.2" fill="#b69cda"/>').join('');
 const colors:Record<string,string>={forge:'#ffb16e',arcane:'#c69dff',training:'#8ddd98',xp_altar:'#ffe087'};
 const shops=m.shops.map(s=>{const p=housePos(s);return '<rect x="'+(p.x-2.5)+'" y="'+(p.y-2.5)+'" width="5" height="5" rx=".6" fill="'+colors[s.id]+'"/>';}).join('');
 const fp=m.farmPosition??farm.positions[c.map as keyof typeof farm.positions]??(!m.islands?farm.positions.map:undefined);
 const islands=m.islands?.map(i=>'<ellipse data-island="true" cx="'+i.x+'" cy="'+i.y+'" rx="'+i.rx+'" ry="'+i.ry+'" fill="#506160" stroke="#a3a397" stroke-width=".7"/>').join('')??'';
 const bridges=m.bridges?.map(b=>'<line data-bridge="true" x1="'+b.from[0]+'" y1="'+b.from[1]+'" x2="'+b.to[0]+'" y2="'+b.to[1]+'" stroke="#b4a48b" stroke-width="'+b.width+'" stroke-linecap="butt"/>').join('')??'';
 const crystals=m.crystals?.map(c=>'<circle data-crystal="true" cx="'+c.x+'" cy="'+c.y+'" r="'+c.r+'" fill="#79cce5" stroke="#b8eeff" stroke-width=".5"/>').join('')??'';
 const farmMark=fp&&!m.islands?'<circle cx="'+fp.x+'" cy="'+fp.y+'" r="7" data-farm="true" fill="#ffda54" stroke="#3d321d" stroke-width=".6"/>':'';
 const camp=m.camp?'<circle cx="'+m.camp.x+'" cy="'+m.camp.y+'" r="'+m.camp.radius+'" stroke="#ffb04a" fill="none" stroke-width="1.2"/>':'';
 return '<svg data-expedition-map="'+c.map+'" viewBox="'+[-h,-h,m.size,m.size].join(' ')+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+(english?'Actual expedition routes and landmarks':'Реальные дороги и ориентиры похода')+'"><rect x="'+(-h)+'" y="'+(-h)+'" width="'+m.size+'" height="'+m.size+'" fill="'+(m.islands?'#25475f':palette[0])+'"/>'+islands+bridges+roads+crystals+'<circle cx="'+m.bastion.x+'" cy="'+m.bastion.y+'" r="'+m.bastion.radius+'" fill="#f1ce75"/><circle cx="'+m.fountain.x+'" cy="'+m.fountain.y+'" r="'+m.fountain.radius+'" fill="#69bffd"/>'+shops+camp+farmMark+'</svg>';
}
