import { FLAG, KIND, SUMMON_TYPES, type Game } from '@lb/core';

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
export function drawUnit2d(c:Ctx,g:Game,i:number){
  const w=g.w,k=w.kind[i],x=w.x[i],y=w.y[i],r=w.r[i],boss=!!(w.flags[i]&FLAG.boss);
  const hero=k===KIND.hero, ally=hero&&i!==g.heroId;
  const t=k===KIND.enemy?g.enemyTypes[w.type[i]]:k===KIND.summon?SUMMON_TYPES[w.type[i]]:'';
  c.save();c.translate(x,y);
  const size=k===KIND.bastion?r:hero?Math.max(r,.92):boss?Math.max(r,1.35):Math.max(r,.66);
  c.scale(size,size);c.lineJoin='round';c.lineCap='round';c.lineWidth=hero||boss ? .16 : .14;
  if(k===KIND.bastion){keep(c);c.restore();return;}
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
    const h=ally?null:g.hero.def.primary;
    person(c,ally?'#6d95c9':'#4f79aa','#d8a68f',h==='int'?'staff':h==='agi'?'bow':'sword');
    if(!ally){
      const {x:dx,y:dy}=g.facing;
      c.save();c.rotate(Math.atan2(dy,dx));
      shape(c,'#fff3bf',[.87,-.16,1.20,0,.87,.16]);c.restore();
    }
  }else if(t==='catapult')siege(c);
  else if(t==='hound'||t==='wolf'||t==='beast'||t==='drake')beast(c,colors[t]??'#d789b1',t==='drake');
  else if(t==='tower'||t==='turret')shape(c,'#85b1a6',[-.60,-.54,0,-.83,.61,-.53,.45,.51,0,.69,-.45,.51]);
  else if(boss){
    shape(c,'#a54f86',[-.75,-.47,-.83,-.89,-.49,-.65,-.32,-.99,-.09,-.65,.17,-.89,.39,-.65,.75,-.87,.64,-.45,.81,.39,.48,.72,-.43,.72,-.73,.40]);
    person(c,'#97547d','#e9bfab','staff');
  }else person(c,colors[t]??'#79a38a',k===KIND.enemy?'#d18e76':'#d0bea0',t==='crossbow'?'bow':t==='warlock'||t==='healer'?'staff':t==='plate'||t==='golem'?'shield':'sword');
  if(t==='healer'){c.fillStyle='#fff7db';c.fillRect(-.09,-.28,.18,.45);c.fillRect(-.21,-.15,.42,.16);}
  if(t==='bomber')disk(c,.58,.28,.31,'#ffbf73');
  c.restore();
}
const shopTints:Record<string,string>={xp_altar:'#9e6cab',arcane:'#667eb4',training:'#bb6550',forge:'#7b6b69'};
export function drawShop2d(c:Ctx,id:string,x:number,y:number){
  c.save();c.translate(x,y);c.scale(2.15,2.15);c.lineWidth=.11;c.lineJoin='round';
  shadow(c,.11,.40,1.12,.69);
  shape(c,'#af947e',[-.88,-.33,.88,-.33,.88,.76,-.88,.76]);
  shape(c,shopTints[id]??'#a0836d',[-1.03,-.22,-.79,-.83,.79,-.83,1.03,-.22,0,.10]);
  shape(c,'#493745',[-.23,.72,-.23,.26,0,.14,.23,.26,.23,.72]);
  c.fillStyle='#ffde90';c.fillRect(-.67,.24,.26,.25);c.fillRect(.42,.24,.26,.25);
  c.restore();
}
export function drawGate2d(c:Ctx,x:number,y:number){
  c.save();c.translate(x,y);c.scale(2.49,2.49);c.lineWidth=.13;c.lineJoin='round';
  shadow(c,0,.36,1.13,.73);
  shape(c,'#82738e',[-.91,.72,-.91,-.35,-.48,-.90,.48,-.90,.91,-.35,.91,.72]);
  shape(c,'#7555a7',[-.67,.63,-.67,-.28,-.34,-.65,.35,-.65,.65,-.28,.65,.63]);
  shape(c,'#a882d0',[0,-.58,.42,.05,0,.42,-.42,.05]);c.restore();
}

