import { chapters, content, maps } from '@lb/content';
import { housePos } from '@lb/core';
import { fifthMapChapterId, FIFTH_TOTAL, fifthEscortRoute, fifthRouteName, type FifthCheckpoint } from './fifthStrike';

/** The terrain map comes from the same chapter ID as the actual story battle. */
export function fifthMapChapter(stage:number){
  if(stage<0||stage>=FIFTH_TOTAL)return undefined;
  return chapters.find(c=>c.id===fifthMapChapterId(stage))??chapters[0];
}

export function fifthMapBriefing(stage:number,english:boolean,choice?:Pick<FifthCheckpoint,'smith'|'healer'|'path'|'marches'>):string {
  const chapter=fifthMapChapter(stage);
  if(!chapter)return '';
  const map=maps[chapter.map]??content.map,half=map.size/2;
  const theme={
    meadow:['#304c32','#b8a16d'],winter:['#506778','#d8e5e7'],
    ash:['#402e2c','#bb7254'],swamp:['#35453d','#9c9271'],desert:['#816c47','#e7cb8b']
  }[chapter.theme]??['#33483c','#b7a477'];
  const road=map.gates.map(g=>`<polyline data-stage-road="${g.id}" points="${g.road.map(q=>q.join(',')).join(' ')}" stroke="${theme[1]}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`).join('');
  const route=fifthEscortRoute(stage,map,fifthRouteName(choice??{smith:false,healer:false}),choice?.marches);
  const routeLength=Math.round(route.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-route[i].x,p.y-route[i].y),0));
  const routeArt=route.length>1?`<polyline data-stage-escort points="${route.map(p=>`${p.x},${p.y}`).join(' ')}" stroke="#222d3c" stroke-width="5.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${route.map(p=>`${p.x},${p.y}`).join(' ')}" stroke="#a4ebff" stroke-width="2.7" stroke-dasharray="3 1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${route.map((p,i)=>`<g transform="translate(${p.x} ${p.y})"><circle r="3.2" fill="${i===route.length-1?'#d4f0af':'#223e52'}" stroke="#d2f7ff" stroke-width=".65"/><text text-anchor="middle" y="1" fill="${i===route.length-1?'#243322':'#eefcff'}" font-size="2.9" font-weight="bold">${i+1}</text></g>`).join('')}`:'';
  const gates=map.gates.map(g=>`<circle data-stage-gate="${g.id}" cx="${g.road[0][0]}" cy="${g.road[0][1]}" r="3.5" fill="#6a4a8a" stroke="#dec5f1" stroke-width=".8"/>`).join('');
  const shopColors:Record<string,string>={forge:'#ffb16e',arcane:'#c69dff',training:'#8ddd98',xp_altar:'#ffe087'};
  const shops=map.shops.map(s=>{const p=housePos(s);return `<rect data-stage-shop="${s.id}" x="${p.x-2.5}" y="${p.y-2.5}" width="5" height="5" rx=".5" fill="${shopColors[s.id]??'#ead3a7'}" stroke="#302819" stroke-width=".6"/>`;}).join('');
  return `<svg data-story-map="${chapter.map}" viewBox="${-half} ${-half} ${map.size} ${map.size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${english?'Terrain of the current campaign mission':'Местность текущего этапа кампании'}" style="display:block;width:100%;max-height:248px;border:1px solid #766d52;border-radius:12px;background:${theme[0]}">
  <rect x="${-half}" y="${-half}" width="${map.size}" height="${map.size}" fill="${theme[0]}"/>
  ${road}${gates}
  <circle data-stage-bastion cx="${map.bastion.x}" cy="${map.bastion.y}" r="${map.bastion.radius}" fill="#eec76d" stroke="#473821" stroke-width=".8"/>
  <circle data-stage-fountain cx="${map.fountain.x}" cy="${map.fountain.y}" r="${map.fountain.radius}" fill="#69bffd" stroke="#203e51" stroke-width=".7"/>${shops}${routeArt}
  </svg>${route.length>1?`<p class="briefLegend" data-escort-legend><span style="color:#a4ebff">● ┄ ●</span> ${english?'Caravan route':'Маршрут каравана'} · ${routeLength} ${english?'m':'м'} · 1 = ${english?'start':'старт'}, ${route.length} = ${english?'finish':'финиш'}</p>`:''}<p class="briefLegend"><span style="color:#eec76d">●</span> ${english?'Bastion':'Бастион'} · <span style="color:#69bffd">●</span> ${english?'Fountain':'Фонтан'} · <span style="color:#ffb16e">■</span><span style="color:#c69dff">■</span><span style="color:#8ddd98">■</span> ${english?'Shops':'Магазины'} · <span style="color:#dec5f1">●</span> ${english?'Portals':'Порталы'}</p><p class="briefLegend">${english?'Terrain overview. Live mission markers appear on the minimap during combat.':'Схема местности. Текущие цели появятся на мини-карте в бою.'}</p>`;
}
