import { FLAG, KIND, SUMMON_TYPES, type Game } from '@lb/core';
import {HUNT_BOSS_NAMES,CRYSTAL_WARDEN_NAMES} from '@lb/content';
import {worldSprite} from './worldSprite2d';
import { HERO_LOOKS, ENEMY_LOOKS, type Look } from './chibi';

type Ctx=CanvasRenderingContext2D;
const ink='#211b28';
const colors:Record<string,string>={
  raider:'#d6704f',hound:'#e0a367',crossbow:'#e2ac53',plate:'#a6afbd',
  healer:'#76bf91',warlock:'#ad86d9',bomber:'#f7ce63',catapult:'#96714c',
};
function shape(c:Ctx,color:string,points:readonly number[]){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=color;c.strokeStyle=ink;c.fill();c.stroke();
}
function disk(c:Ctx,x:number,y:number,r:number,color:string){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle=ink;c.stroke();}
function shadow(c:Ctx,x:number,y:number,rx:number,ry:number){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle='#100d1c70';c.fill();}
function banner(c:Ctx,x:number,y:number,color:string){
  c.beginPath();c.moveTo(x,y+.68);c.lineTo(x,y-.79);c.strokeStyle='#3a3040';c.stroke();
  shape(c,color,[x,y-.76,x+.91,y-.72,x+.66,y-.44,x+.91,y-.16,x,y-.21]);
}
function foot(c:Ctx,x:number){shape(c,'#484958',[x-.22,.27,x+.22,.27,x+.24,.76,x-.24,.76]);}
function person(c:Ctx,tint:string,head:string,weapon:'sword'|'bow'|'staff'|'shield'|'claws'){
  foot(c,-.34);foot(c,.34);
  shape(c,tint,[-.56,-.45,.53,-.45,.68,.36,.38,.61,-.42,.61,-.67,.34]);
  shape(c,'#e3c285',[-.53,.22,.53,.22,.49,.37,-.49,.37]);
  disk(c,0,-.56,.35,head);
  shape(c,'#d7dce8',[-.26,-.70,0,-.94,.29,-.70,.21,-.53,-.21,-.53]);
  if(weapon==='shield'){
    shape(c,'#72849e',[-.93,-.32,-.45,-.18,-.46,.40,-.68,.59,-.93,.42,-1.04,-.03]);
    shape(c,'#d2d7dc',[-.86,-.14,-.62,-.10,-.65,.30,-.79,.38,-.9,.25]);
  }else if(weapon==='bow'){
    c.beginPath();c.arc(.53,.08,.40,-Math.PI*.54,Math.PI*.54);c.strokeStyle='#fff0b2';c.lineWidth=.14;c.stroke();
    c.beginPath();c.moveTo(.49,-.33);c.lineTo(.49,.49);c.strokeStyle='#5b283c';c.lineWidth=.08;c.stroke();
  }else if(weapon==='staff'){
    c.beginPath();c.moveTo(.67,.50);c.lineTo(.73,-.54);c.strokeStyle='#493254';c.lineWidth=.18;c.stroke();
    shape(c,'#93e5e2',[.74,-.83,.91,-.59,.73,-.41,.59,-.60]);
  }else{
    shape(c,'#e5e6ef',[.56,.20,.54,-.53,.68,-.83,.82,-.51,.77,.26]);
    shape(c,'#dbad5e',[.48,.11,.88,.15,.87,.33,.47,.29]);
  }
}

// Match the same design kit as WebGL, including each co-op player's actual class.
// Sprite bodies are cached below; targeting, selection and hit circles remain live.
const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
const shade=(n:number,k:number)=>hex((Math.round((n>>16)*k)<<16)|(Math.round(((n>>8)&255)*k)<<8)|Math.round((n&255)*k));
function line(c:Ctx,color:string,width:number,pts:readonly number[]){
  const old=c.lineWidth;c.lineWidth=width;c.strokeStyle=color;
  c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();c.lineWidth=old;
}
function jewel(c:Ctx,x:number,y:number,r:number,col:string){
  shape(c,col,[x,y-r,x+r*.70,y,x,y+r,x-r*.70,y]);
  line(c,'#fff3d4',.055,[x,y-r*.62,x-r*.31,y]);
}
function weapon(c:Ctx,L:Look){
  const a=hex(L.accent), metal=hex(L.metal??0xdde5ed), h=hex(L.trim);
  const shaft=(x:number,top:number,bottom:number)=>line(c,'#553c30',.12,[x,bottom,x,top]);
  switch(L.weapon){
    case 'none':break;
    case 'sword':case 'daggers':{
      const top=L.weapon==='daggers'?-.46:-.99;
      shape(c,metal,[.68,.24,.68,top+.18,.79,top,.90,top+.18,.90,.24]);
      line(c,h,.15,[.59,.24,1.00,.24]);shaft(.79,.24,.46);
      if(L.weapon==='daggers'){shape(c,metal,[-.90,.15,-.88,-.44,-.74,-.60,-.66,-.41,-.70,.19]);line(c,h,.13,[-.98,.18,-.62,.18]);}
      break;
    }
    case 'bow':
      c.beginPath();c.moveTo(.70,-.88);c.quadraticCurveTo(1.43,-.05,.70,.82);c.strokeStyle='#382d28';c.lineWidth=.19;c.stroke();c.strokeStyle=a;c.lineWidth=.11;c.stroke();
      line(c,'#f5dfb8',.055,[.70,-.88,.70,.82]);line(c,metal,.07,[.48,-.04,1.14,-.04]);c.lineWidth=.085;break;
    case 'staff':shaft(.85,-.80,.86);jewel(c,.85,-.86,.27,a);break;
    case 'spear':shaft(.84,-.85,.91);shape(c,metal,[.84,-1.23,1.01,-.83,.84,-.63,.67,-.83]);break;
    case 'hammer':shaft(.87,-.58,.75);shape(c,metal,[.44,-.83,1.23,-.83,1.23,-.38,.44,-.38]);line(c,a,.12,[.57,-.71,1.09,-.71]);break;
    case 'axes':
      for(const x of [-.83,.83]){shaft(x,-.62,.58);shape(c,metal,[x,-.74,x+Math.sign(x)*.37,-.83,x+Math.sign(x)*.40,-.37,x,-.42]);}break;
    case 'wrench':
      shaft(.87,-.5,.75);shape(c,metal,[.63,-.37,.54,-.81,.76,-.96,.76,-.70,.98,-.70,.98,-.96,1.20,-.81,1.13,-.40]);break;
    case 'anchor':
      shaft(.85,-.82,.58);disk(c,.85,-.86,.15,metal);line(c,metal,.19,[.40,.16,.42,.43,.60,.65,1.09,.65,1.21,.43,1.21,.16]);
      shape(c,metal,[.26,.25,.40,-.03,.55,.25]);shape(c,metal,[1.08,.25,1.21,-.03,1.34,.25]);break;
    case 'hourglass':
      shaft(.85,.36,.76);shape(c,h,[.57,-.91,1.13,-.91,.94,-.53,1.13,-.15,.57,-.15,.77,-.53]);jewel(c,.85,-.52,.27,a);break;
    case 'scythe':shaft(.90,-.93,.84);shape(c,metal,[.89,-.96,.53,-1.12,.17,-.86,.49,-.91,.89,-.72]);break;
  }
}
function lookPerson(c:Ctx,L:Look){
  c.lineWidth=.085;
  const body=hex(L.body), accent=hex(L.accent), trim=hex(L.trim), helm=hex(L.helm??L.trim), hair=hex(L.hair), metal=hex(L.metal??0xdde5ed);
  if(L.cape!==undefined)shape(c,hex(L.cape),[-.47,-.55,.47,-.55,.73,.76,.24,.91,-.26,.85,-.73,.76]);
  if(L.back==='quiver')shape(c,'#79563b',[-.75,-.79,-.45,-.70,-.52,.48,-.78,.41]);
  if(L.back==='pack')shape(c,trim,[-.74,-.49,-.30,-.56,-.21,.46,-.72,.40]);
  for(const x of [-.30,.30])shape(c,hex(L.boots??0x483a37),[x-.18,.23,x+.18,.23,x+.22,.75,x-.21,.75]);
  shape(c,shade(L.body,.66),[-.46,-.47,.46,-.47,.69,.30,.48,.59,-.48,.59,-.69,.30]);
  shape(c,body,L.robe?[-.47,-.47,.47,-.47,.66,.77,-.66,.77]:[-.49,-.48,.49,-.48,.54,.34,.37,.57,-.37,.57,-.54,.34]);
  shape(c,shade(L.body,.77),L.robe?[.18,-.39,.43,-.39,.54,.58,.21,.58]:[.20,-.41,.43,-.41,.44,.23,.25,.29]);
  line(c,trim,.075,[-.40,-.40,-.16,-.31,.16,-.31,.40,-.40]);
  if(L.robe)line(c,hex(L.hem??L.trim),.13,[-.55,.65,.55,.65]);
  else shape(c,trim,[-.46,.27,.46,.27,.43,.42,-.43,.42]);
  jewel(c,0,.18,.16,accent);
  if(L.pauldron!==undefined)for(const x of [-.57,.57])shape(c,hex(L.pauldron),[x-.23,-.39,x,-.56,x+.23,-.39,x+.20,-.07,x-.20,-.07]);
  else for(const x of [-.55,.55])disk(c,x,-.12,.16,hex(L.skin));
  // Hair and face; headwear is deliberately exaggerated for phone-scale readability.
  disk(c,0,-.56,.43,hair);disk(c,0,-.52,.33,hex(L.skin));
  c.fillStyle='#261c22';c.fillRect(-.15,-.61,.105,.105);c.fillRect(.055,-.61,.105,.105);
  if(L.beard!==undefined)shape(c,hex(L.beard),[-.24,-.44,.24,-.44,.15,-.25,0,-.19,-.15,-.25]);
  switch(L.head){
    case 'hood':case 'skullhood':
      shape(c,body,[-.43,-.45,-.47,-.76,0,-1.09,.47,-.76,.43,-.45,.25,-.78,-.25,-.78]);
      if(L.head==='skullhood')disk(c,0,-.91,.10,'#efe7d7');break;
    case 'wizard':case 'tall':
      shape(c,helm,[-.58,-.70,-.28,-.82,-.12,-1.19,.29,-1.02,.32,-.80,.57,-.69,.37,-.57,-.37,-.57]);
      line(c,accent,.12,[-.31,-.78,.31,-.78]);break;
    case 'helmet':case 'crest':case 'horned':
      shape(c,helm,[-.40,-.63,-.30,-.92,0,-1.02,.30,-.92,.40,-.63,.27,-.56,-.27,-.56]);
      line(c,metal,.10,[0,-.99,0,-.68]);
      if(L.head==='crest')shape(c,accent,[-.16,-.98,-.04,-1.30,.20,-1.16,.24,-.91]);
      if(L.head==='horned')for(const k of [-1,1])shape(c,hex(L.horn??0xe8dcc0),[k*.29,-.86,k*.59,-1.16,k*.63,-.88,k*.40,-.69]);
      break;
    case 'antlers':
      for(const k of [-1,1]){line(c,trim,.12,[k*.25,-.76,k*.49,-1.04,k*.46,-1.28]);line(c,trim,.09,[k*.49,-1.04,k*.71,-1.17]);}
      jewel(c,0,-.84,.13,accent);break;
    case 'goggles':
      line(c,trim,.19,[-.36,-.72,.36,-.72]);
      for(const x of [-.17,.17]){disk(c,x,-.72,.14,trim);disk(c,x,-.72,.085,accent);}break;
    case 'band':case 'bandana':
      line(c,accent,.16,[-.34,-.77,.34,-.77]);if(L.head==='bandana')shape(c,accent,[.28,-.80,.56,-.65,.33,-.62]);break;
    case 'hair':
      shape(c,hair,[-.40,-.60,-.35,-.91,0,-1.02,.36,-.91,.40,-.55,.12,-.79,-.14,-.72]);break;
  }
  if(L.braid)line(c,hair,.15,[-.31,-.45,-.45,-.22,-.38,.02]);
  if(L.feather!==undefined)shape(c,hex(L.feather),[.17,-.77,.33,-1.21,.48,-1.12,.35,-.76]);
  if(L.pet==='drake')shape(c,accent,[-.29,-.23,-.09,-.11,0,-.33,.09,-.11,.29,-.23,.19,.01,0,.09,-.19,.01]);
  if(L.offhand==='shield'||L.offhand==='kite'){
    const x=-.69, top=-.32, bottom=L.offhand==='kite'?.68:.51;
    shape(c,metal,[x-.31,top,x+.31,top,x+.26,.36,x,bottom,x-.26,.36]);
    shape(c,hex(L.shield??L.body),[x-.22,top+.11,x+.22,top+.11,x+.18,.30,x,bottom-.13,x-.18,.30]);
    jewel(c,x,.11,.19,hex(L.emblem??L.accent));
  }
  weapon(c,L);
}
function bossBody(c:Ctx,t:string){
  const hunt=(HUNT_BOSS_NAMES[t as keyof typeof HUNT_BOSS_NAMES]??CRYSTAL_WARDEN_NAMES[t as keyof typeof CRYSTAL_WARDEN_NAMES]);if(hunt){lookPerson(c,ENEMY_LOOKS[t]);const glow='#'+hunt.color.toString(16).padStart(6,'0');for(const x of [-.70,0,.70])jewel(c,x,-1.14+Math.abs(x)*.24,.11,glow);return;}

  if(t==='siege_breaker'||t==='bog_matron'||t==='storm_regent'){
    const L=ENEMY_LOOKS[t];lookPerson(c,L);
    if(t==='siege_breaker'){line(c,'#ffb65b',.12,[-.91,.28,-.69,.48,-.47,.28]);}
    if(t==='bog_matron'){for(const x of [-.94,-.53,.32])disk(c,x,.81,.14,'#b8ed67');}
    if(t==='storm_regent')shape(c,'#b3f7ff',[.47,-1.19,.97,-1.19,.80,-.87,1.10,-.87,.64,-.41,.75,-.79,.47,-.78]);
    return;
  }
  if(t==='swarm_queen'){
    for(const s of [-1,1]){
      for(const y of [-.36,.05,.45])line(c,'#59334e',.14,[s*.32,y,s*.78,y-.20,s*1.02,y+.15]);
      shape(c,'#edd0f5',[s*.22,-.31,s*1.25,-.90,s*1.17,-.16,s*.44,.26]);
      shape(c,'#b5a5da',[s*.20,.02,s*1.10,.13,s*.77,.70,s*.32,.47]);
    }
    disk(c,0,.39,.52,'#953b82');line(c,'#e8bd69',.13,[-.41,.35,.41,.35]);line(c,'#e8bd69',.13,[-.35,.58,.35,.58]);
    disk(c,0,-.30,.39,'#744267');for(const x of [-.15,.15])disk(c,x,-.34,.093,'#ff6984');
    shape(c,'#efd46e',[-.34,-.55,-.37,-.85,-.14,-.72,0,-1.01,.14,-.72,.37,-.85,.34,-.55]);return;
  }
  if(t==='guardian'||t==='frost_titan'){
    const ice=t==='frost_titan', stone=ice?'#83cce9':'#ad9476', deep=ice?'#3a739d':'#544b40', light=ice?'#e3faff':'#e5b15f';
    for(const x of [-.40,.40])shape(c,deep,[x-.26,.26,x+.26,.26,x+.29,.82,x-.29,.82]);
    shape(c,stone,[-.66,-.48,-.37,-.73,.40,-.73,.69,-.45,.68,.31,.36,.57,-.38,.57,-.64,.30]);
    for(const x of [-.86,.86]){
      shape(c,ice?'#bceffc':'#718754',[x-.30,-.46,x,-.72,x+.30,-.39,x+.23,-.06,x-.23,-.06]);
      shape(c,stone,[x-.24,-.08,x+.24,-.08,x+.30,.43,x,.64,x-.31,.39]);
      if(ice)shape(c,light,[x-.20,-.29,x,-1.00,x+.20,-.29]);
    }
    shape(c,deep,[-.39,-.72,0,-1.03,.39,-.72,.30,-.36,-.30,-.36]);line(c,light,.13,[-.23,-.60,.23,-.60]);jewel(c,0,.08,.26,light);
    if(ice)for(const x of [-.23,0,.23])shape(c,light,[x-.12,-.86,x,-1.28+Math.abs(x)*.45,x+.12,-.86]);return;
  }
  // The two dark casters have very different silhouettes: horned rift knight vs. floating void wraith.
  const voided=t==='void_herald', glow=voided?'#b7a1ff':'#ff79ac', cloth=voided?'#403068':'#8d386d';
  if(voided)for(const s of [-1,1])shape(c,'#594182',[s*.27,-.47,s*1.13,-1.01,s*.92,-.38,s*1.25,-.03,s*.44,.39]);
  else for(const s of [-1,1])shape(c,'#ecddc2',[s*.20,-.80,s*.45,-1.26,s*.71,-1.08,s*.43,-.78]);
  shape(c,cloth,[-.60,-.47,.60,-.47,.76,.62,0,.91,-.76,.62]);
  shape(c,'#27243e',[-.45,-.55,0,-1.04,.45,-.55,.25,-.28,-.25,-.28]);line(c,glow,.12,[-.20,-.60,.20,-.60]);jewel(c,0,.11,.31,glow);
  if(voided){c.beginPath();c.ellipse(0,-1.02,.50,.15,0,0,Math.PI*2);c.strokeStyle=glow;c.lineWidth=.13;c.stroke();}
  else for(const x of [-.98,.98])jewel(c,x,.01,.24,glow);
}
const spriteCache=new Map<string,HTMLCanvasElement>();
export function battleSprite(kind:'hero'|'enemy'|'boss',id:string):HTMLCanvasElement{
  const key=kind+':'+id, old=spriteCache.get(key);if(old)return old;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d')!;c.translate(64,64);c.scale(43,43);c.lineWidth=.085;c.lineJoin='round';c.lineCap='round';
  if(kind==='boss')bossBody(c,id);
  else lookPerson(c,(kind==='hero'?HERO_LOOKS[id]:ENEMY_LOOKS[id])??HERO_LOOKS.warrior);
  spriteCache.set(key,canvas);return canvas;
}
function sprite(c:Ctx,kind:'hero'|'enemy'|'boss',id:string){c.drawImage(battleSprite(kind,id),-64/43,-64/43,128/43,128/43);}

function beast(c:Ctx,tint:string,winged=false){
  if(winged)shape(c,'#b0659e',[-.39,.19,-1.09,-.36,-.92,.46,-.37,.53,.39,.53,1.01,.42,1.12,-.37,.38,.19]);
  shape(c,tint,[-.63,-.41,-.48,-.77,-.21,-.46,.23,-.46,.51,-.77,.64,-.40,.53,.08,.36,.51,.18,.72,-.17,.72,-.39,.53,-.57,.08]);
  shape(c,'#e6caa1',[-.34,.06,.34,.06,.19,.49,-.20,.49]);
  c.fillStyle='#fff7cf';c.fillRect(-.31,-.24,.19,.13);c.fillRect(.13,-.24,.19,.13);
}
function siege(c:Ctx){
  for(const x of [-.68,.68])for(const y of [-.45,.43])disk(c,x,y,.23,'#594352');
  shape(c,'#aa845e',[-.6,-.60,.64,-.60,.62,.62,-.62,.61]);
  shape(c,'#e5bd7c',[-.18,.58,-.14,-.56,.37,-.98,.49,-.75,.09,-.46,.11,.62]);
  disk(c,.42,-.82,.22,'#a6abc1');
}
function keep(c:Ctx){
  shadow(c,0,.25,1.17,.79);
  shape(c,'#837a90',[-.99,-.44,-.52,-.86,.55,-.87,1.0,-.45,1.00,.65,.68,.94,-.68,.94,-.99,.64]);
  shape(c,'#b1a6b2',[-.86,-.38,-.32,-.62,.53,-.62,.84,-.37,.81,.58,.58,.77,-.55,.77,-.85,.57]);
  shape(c,'#4b405c',[-.23,.82,-.23,.36,0,.18,.23,.36,.23,.82]);
  for(const x of [-.63,.63])shape(c,'#5e6289',[x-.29,-.40,x,-.85,x+.29,-.40,x+.20,.07,x-.20,.07]);
  shape(c,'#506ea4',[-.40,-.30,0,-.88,.41,-.30,.31,-.07,-.32,-.07]);
  c.fillStyle='#ffdd87';c.fillRect(-.08,-.13,.16,.11);
  banner(c,.04,-.80,'#edbb63');
}
export const heroArtSize=(r:number)=>Math.max(r,1.42);
/** The local hero and its HP bar remain legible over crowded later-spawned actors. */
export function localHeroPaintIndex(order:number,count:number,heroId:number){
  if(heroId<0||heroId>=count)return order;
  return order===count-1?heroId:order<heroId?order:order+1;
}

export function drawUnit2d(c:Ctx,g:Game,i:number){
  const w=g.w,k=w.kind[i],x=w.x[i],y=w.y[i],r=w.r[i],boss=!!(w.flags[i]&FLAG.boss);
  const hero=k===KIND.hero, ally=hero&&i!==g.heroId;
  const t=k===KIND.enemy?g.enemyTypes[w.type[i]]:k===KIND.summon?SUMMON_TYPES[w.type[i]]:'';
  c.save();c.translate(x,y);
  const size=k===KIND.bastion?r:hero?heroArtSize(r):boss?Math.max(r,1.35):Math.max(r,.66);
  c.scale(size,size);c.lineJoin='round';c.lineCap='round';c.lineWidth=hero||boss ? .16 : .14;
  if(k===KIND.bastion){const hx=(w.x[g.heroId]-x)/r,hy=(w.y[g.heroId]-y)/r;shadow(c,0,.25,1.17,.79);const alpha=Math.abs(hx)<1.2&&hy<.78&&hy>-1.85?.58:1;if(!worldSprite(c,'bastion',0,.82,2.25,alpha))keep(c);c.restore();return;}
  shadow(c,0,.50,.86,.40);
  if(hero||boss||w.flags[i]&FLAG.elite){
    c.beginPath();c.ellipse(0,.17,1.02,.88,0,0,Math.PI*2);
    c.strokeStyle=hero?(ally?'#88ccfb':'#ffe194'):boss?'#f39ee0':'#edbd60';c.stroke();
  }
  if(k===KIND.enemy&&w.validTarget(g.heroId)===i){
    c.strokeStyle='#ffe9a9';c.lineWidth=.18;
    for(const q of [-1,1])for(const p of [-1,1]){
      c.beginPath();c.moveTo(q*.79,p*1.12);c.lineTo(q*1.12,p*1.12);c.lineTo(q*1.12,p*.79);c.stroke();
    }
  }
  if(hero){
    const p=g.ownerOf(i);
    sprite(c,'hero',g.heroClassOf(p)||'warrior');
    if(!ally){
      const {x:dx,y:dy}=g.facing;
      c.save();c.rotate(Math.atan2(dy,dx));
      shape(c,'#fff3bf',[.87,-.16,1.20,0,.87,.16]);c.restore();
    }
  }else if(t==='catapult')siege(c);
  else if(t==='hound'||t==='wolf'||t==='beast'||t==='drake')beast(c,colors[t]??'#d789b1',t==='drake');
  else if(t==='tower'||t==='turret')shape(c,'#85b1a6',[-.60,-.54,0,-.83,.61,-.53,.45,.51,0,.69,-.45,.51]);
  else if(boss){
    sprite(c,'boss',t);
  }else if(k===KIND.enemy&&ENEMY_LOOKS[t])sprite(c,'enemy',t);
  else person(c,colors[t]??'#79a38a',k===KIND.enemy?'#d18e76':'#d0bea0',t==='crossbow'?'bow':t==='warlock'||t==='healer'?'staff':t==='plate'||t==='golem'?'shield':'sword');
  if(t==='healer'){c.fillStyle='#fff7db';c.fillRect(-.09,-.28,.18,.45);c.fillRect(-.21,-.15,.42,.16);}
  if(t==='bomber')disk(c,.58,.28,.31,'#ffbf73');
  c.restore();
}
/** Distinct shop silhouettes within the same 2.5-unit building footprint. */
export function drawShop2d(c:Ctx,id:string,x:number,y:number){
  c.save();c.translate(x,y);c.scale(2.15,2.15);c.lineWidth=.10;c.lineJoin='round';
  shadow(c,.11,.40,1.12,.69);
  if(id==='xp_altar'){
    // Experience: layered stone altar and a tall amethyst crystal.
    shape(c,'#82768e',[-.95,.68,-.78,.35,.78,.35,.95,.68,.78,.88,-.78,.88]);
    shape(c,'#b0a1bf',[-.69,.36,-.53,.10,.53,.10,.69,.36,.51,.53,-.51,.53]);
    shape(c,'#5e3d82',[-.38,.10,-.43,-.48,0,-1.04,.43,-.48,.38,.10,0,.35]);
    shape(c,'#b69bed',[-.38,.10,-.43,-.48,0,-1.04,0,.35]);
    shape(c,'#e4c6ff',[0,-1.04,.26,-.40,0,-.18,-.20,-.41]);
    disk(c,-.52,.48,.08,'#e7c2ff');disk(c,.52,.48,.08,'#e7c2ff');
  }else if(id==='forge'){
    // Forge: charcoal roof, orange furnace mouth and an anvil sign.
    shape(c,'#9a8979',[-.88,-.24,.88,-.24,.88,.77,-.88,.77]);
    shape(c,'#5f575a',[.48,-.38,.48,-.94,.80,-.94,.80,-.38]);
    shape(c,'#776d6b',[-1.03,-.19,-.75,-.77,.77,-.77,1.03,-.19,0,.06]);
    shape(c,'#382c2b',[-.44,.73,-.44,.26,-.25,.10,.25,.10,.44,.26,.44,.73]);
    shape(c,'#e07839',[-.30,.69,-.26,.39,0,.28,.26,.39,.30,.69]);
    shape(c,'#ffe18a',[-.15,.69,-.05,.38,.15,.58,.25,.69]);
    shape(c,'#d5d1ca',[-.45,-.28,-.20,-.43,.39,-.43,.18,-.24,.10,-.15,-.10,-.15,-.10,-.25]);
  }else if(id==='training'){
    // Training hall: russet tiled roof, a shield and crossed practice sword.
    shape(c,'#b39b7b',[-.90,-.23,.90,-.23,.90,.78,-.90,.78]);
    shape(c,'#ac604d',[-1.05,-.20,-.78,-.80,.78,-.80,1.05,-.20,0,.05]);
    c.strokeStyle='#e4a17d';c.lineWidth=.055;for(const q of [-.5,0,.5]){c.beginPath();c.moveTo(q*.72,-.74);c.lineTo(q,-.24);c.stroke();}
    shape(c,'#513838',[-.25,.73,-.25,.21,0,.12,.25,.21,.25,.73]);
    shape(c,'#e4c785',[-.23,-.60,.23,-.60,.21,-.35,0,-.18,-.21,-.35]);
    c.strokeStyle='#fff0c2';c.lineWidth=.065;c.beginPath();c.moveTo(-.13,-.40);c.lineTo(.13,-.55);c.stroke();
    c.fillStyle='#d8bd89';c.fillRect(-.67,.22,.22,.26);c.fillRect(.45,.22,.22,.26);
  }else if(id==='arcane'){
    // Arcane shop: hexagonal tower with indigo roof and a luminous rune.
    shape(c,'#a2aab9',[-.81,.62,-.81,-.22,-.55,-.47,.55,-.47,.81,-.22,.81,.62,.56,.83,-.56,.83]);
    shape(c,'#5268a2',[-.97,-.20,0,-1.04,.97,-.20,.57,.04,-.57,.04]);
    shape(c,'#7e99d5',[-.97,-.20,0,-1.04,0,.04,-.57,.04]);
    shape(c,'#292d53',[-.22,.73,-.22,.27,0,.13,.22,.27,.22,.73]);
    shape(c,'#c6ecff',[0,-.70,.17,-.45,0,-.25,-.17,-.45]);
    disk(c,-.52,.33,.13,'#96d8ef');disk(c,.52,.33,.13,'#96d8ef');
  }else{
    shape(c,'#af947e',[-.88,-.33,.88,-.33,.88,.76,-.88,.76]);
    shape(c,'#a0836d',[-1.03,-.22,-.79,-.83,.79,-.83,1.03,-.22,0,.10]);
    shape(c,'#493745',[-.23,.72,-.23,.26,0,.14,.23,.26,.23,.72]);
  }
  c.restore();
}
export function drawGate2d(c:Ctx,x:number,y:number){
  c.save();c.translate(x,y);c.scale(2.49,2.49);c.lineWidth=.13;c.lineJoin='round';
  shadow(c,0,.36,1.13,.73);
  shape(c,'#82738e',[-.91,.72,-.91,-.35,-.48,-.90,.48,-.90,.91,-.35,.91,.72]);
  shape(c,'#7555a7',[-.67,.63,-.67,-.28,-.34,-.65,.35,-.65,.65,-.28,.65,.63]);
  shape(c,'#a882d0',[0,-.58,.42,.05,0,.42,-.42,.05]);c.restore();
}

