/** Visual marker only. Its entire label fits within the real shop service disc. */
type Shop={id:string;x:number;y:number;radius:number};
const accents:Record<string,string>={xp_altar:'#e9c875',training:'#91df9a',forge:'#ffb16e',arcane:'#c7a1fa'};
export function classicShopLabel(s:Shop,scale:number){
 const r=Math.max(.2,s.radius),l=Math.hypot(s.x,s.y)||1,offset=r*.28;
 const dx=-s.x/l*offset,dy=-s.y/l*offset,font=Math.min(r*.44,Math.max(1.2,11/Math.max(.1,scale))),halfHeight=font*.69;
 const halfWidth=Math.max(.12,Math.sqrt(Math.max(0,(r-.12)**2-(Math.abs(dy)+halfHeight)**2))-Math.abs(dx));
 return {x:s.x+dx,y:s.y+dy,font,halfHeight,halfWidth,anchorX:s.x,anchorY:s.y};
}
export function drawClassicShopLabel(c:CanvasRenderingContext2D,s:Shop,text:string,scale:number,view?:{left:number;top:number;right:number;bottom:number}){
 const p=classicShopLabel(s,scale),accent=accents[s.id]??'#e9c875',pad=Math.min(.32,p.halfWidth*.12);
 c.save();c.font='bold '+p.font+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 const width=Math.min(p.halfWidth*2,Math.max(.4,c.measureText(text).width+pad*2)),height=p.halfHeight*2;
 if(view&&(p.x-width/2<view.left||p.x+width/2>view.right||p.y-height/2<view.top||p.y+height/2>view.bottom)){c.restore();return;}
 // The dot is the real trade point; the label lies toward the plaza, away from its obstacle.
 c.beginPath();c.moveTo(p.anchorX,p.anchorY);c.lineTo(p.x,p.y);c.strokeStyle='#241c1799';c.lineWidth=.20;c.stroke();
 c.beginPath();c.arc(p.anchorX,p.anchorY,.32,0,Math.PI*2);c.fillStyle=accent;c.strokeStyle='#201b17';c.lineWidth=.14;c.fill();c.stroke();
 c.fillStyle='#171c1ae8';c.strokeStyle=accent;c.lineWidth=Math.max(.085,.8/Math.max(1,scale));
 c.beginPath();c.roundRect(p.x-width/2,p.y-height/2,width,height,Math.min(.25,height*.2));c.fill();c.stroke();
 c.fillStyle='#fff5df';c.fillText(text,p.x,p.y,Math.max(.15,width-2*pad));c.restore();
}
