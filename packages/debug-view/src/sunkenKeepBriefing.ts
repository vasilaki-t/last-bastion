import { sunkenKeep } from '@lb/content';
import { keepEncounters } from './fifthStrike';

const fixed=(n:number)=>Math.round(n*10)/10;
const island=(x:number,y:number,rx:number,ry:number)=>{
 return `<ellipse data-sunken-island cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#skLand)" stroke="#90ae91" stroke-width=".55"/><ellipse cx="${x}" cy="${y}" rx="${fixed(rx*.80)}" ry="${fixed(ry*.76)}" fill="none" stroke="#a7b78c" stroke-width=".32" stroke-dasharray="1 1.8"/>`;
};
const fortress=(x:number,y:number,r:number)=>{
 return '<g transform="translate('+x+' '+y+') scale('+r+')">'+
  '<path d="M-6-3-4-5H4L6-3V3L4 5H-4L-6 3Z" fill="#1a2528" stroke="#b4b69a" stroke-width=".7"/>'+
  '<path d="M-5-2h3v-2h4v2h3v5h-3v-2h-4v2h-3Z" fill="#59706b"/>'+
  '<path d="M-2 5V1H2V5" fill="#c1a365"/><circle cy="-5.7" r=".9" fill="#ffc67a"/></g>';
};
export function sunkenKeepBriefing(english:boolean):string {
 const labels=english ? [
  [-8,-51,'Upper sluice'], [53,-3,'Watch island'], [11,53,'Sunken court'], [-53,12,'Old quay'],[-34,44,'Refuge']
 ]:[
  [-8,-51,'Верхний шлюз'], [53,-3,'Дозорный остров'], [11,53,'Затопленный двор'],[-53,12,'Старый причал'],[-34,44,'Укрытие']
 ];
 const land=(sunkenKeep.islands??[]).map(({x,y,rx,ry})=>island(x,y,rx,ry)).join('');
 const bridges=(sunkenKeep.bridges??[]).map(({from,to,width},i)=>{
  const [x,y]=from,[u,v]=to,L=Math.hypot(u-x,v-y),a=Math.atan2(v-y,u-x)*180/Math.PI;
  const planks=Array.from({length:Math.floor(L/2)},(_,j)=>'<path d="M'+(j*2+1)+' '+(-width/2+.45)+'v'+(width-.9)+'" stroke="#b49e75" stroke-width=".26"/>').join('');
  return `<g transform="translate(${x} ${y}) rotate(${a})"><rect data-sunken-bridge x="0" y="${-width/2}" width="${L}" height="${width}" fill="${i>3?'#695845':'#927552'}" stroke="#413d35" stroke-width=".55"/>${planks}</g>`;
 }).join('');
 const points=labels.map(([x,y,name],i)=>fortress(Number(x),Number(y)-2,i===4?.58:.82)+
  '<text x="'+x+'" y="'+(Number(y)+7)+'" text-anchor="middle" fill="#e9e0c8" font-size="2.75" stroke="#253e39" stroke-width=".75" paint-order="stroke">'+name+'</text>').join('');
 const half=sunkenKeep.size/2,{x:bx,y:by}=sunkenKeep.bastion;
 const sites=keepEncounters.map(({at:[x,y]},i)=>`<g data-sunken-site="${i+1}" transform="translate(${x} ${y})"><circle r="3.65" fill="#273b31" stroke="#c8eca9" stroke-width=".65"/><text y="1.2" text-anchor="middle" fill="#f1ffe0" font-size="3.5" font-weight="700">${i+1}</text></g>`).join('');
 const route=keepEncounters.map(({label},i)=>`${i+1}. ${label[english?'en':'ru']}`).join(' → ');
 return `<svg viewBox="${-half} ${-half} ${sunkenKeep.size} ${sunkenKeep.size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${english?'Map of the Sunken Keep':'Карта Затопленной крепости'}" style="display:block;width:100%;max-height:248px;border:1px solid #4c6c6a;border-radius:12px;background:#142b38"><defs>
 <radialGradient id="skWater"><stop stop-color="#365d62"/><stop offset="1" stop-color="#142e41"/></radialGradient>
 <linearGradient id="skLand" x2="1" y2="1"><stop stop-color="#697e60"/><stop offset="1" stop-color="#354c42"/></linearGradient>
 <pattern id="skRipples" width="11" height="7" patternUnits="userSpaceOnUse"><path d="M1 2q2-.65 4 0t4 0M5 5q2-.5 4 0" fill="none" stroke="#9cbdaf" stroke-width=".38" opacity=".22"/></pattern></defs>
 <rect x="${-half}" y="${-half}" width="${sunkenKeep.size}" height="${sunkenKeep.size}" fill="url(#skWater)"/><rect x="${-half}" y="${-half}" width="${sunkenKeep.size}" height="${sunkenKeep.size}" fill="url(#skRipples)"/>
 ${land}${bridges}${points}${fortress(bx,by,1.52)}${sites}<text x="${bx}" y="${by+13}" text-anchor="middle" fill="#fee2a8" font-size="3.25" font-family="system-ui">${english?'Central keep':'Центральная крепость'}</text>
 <path d="M65-60v13m-3-10 3-5 3 5" stroke="#e1cc98" fill="none" stroke-width=".7"/><text x="65" y="-64" text-anchor="middle" font-size="3.2" fill="#e1cc98">${english?'N':'С'}</text>
 </svg><p data-sunken-route style="text-align:center;font-size:.81em;margin:.4em 0 0">${route}</p>`;
}
