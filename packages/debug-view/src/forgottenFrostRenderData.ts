import {FROST_MOUNTAINS_MAP as map,type FrostMountainsGate,type FrostMountainsObjectId,type FrostMountainsSpecies} from '../../core/src/forgottenFrostMountainsMap';
import type {FlPoint} from '../../core/src/forgottenLands';
type Sprite={art:string;fallback:string;size:number;alpha?:number;flip?:boolean};
const sprite=(art:string,fallback:string,size:number,alpha?:number):Sprite=>({art,fallback,size,...(alpha===undefined?{}:{alpha})});
export const FROST_MOB_ART:Record<FrostMountainsSpecies,Sprite>={frostWolf:sprite('frostWolf','wolf',1.55),iceBoar:sprite('iceBoar','boar',1.65),snowWisp:sprite('snowWisp','spirit',1.45),frostBandit:sprite('frostBandit','goblin',1.45),frostRare:sprite('frostRare','wolf',2.1),cavernWarden:sprite('cavernWarden','guardian',2.1),summitGuardian:sprite('summitGuardian','guardian',2.35),frostDragon:sprite('frostDragon','rootMonster',3.1)};
const all:ReadonlySet<FrostMountainsGate>=new Set(['lowerPermit','highPermit','secret','boss']);
export function frostRegionTileDecor(p:FlPoint,gates:ReadonlySet<FrostMountainsGate>){
 const terrain=map.terrain(p);return {trunk:map.trunk(p),bridge:map.bridgeLinks(p),locked:map.walkable(p,all)&&!map.walkable(p,gates),terrain};
}
/** Only vary art over actual trunk cells. Anchor/collision and map coordinates never change. */
export function frostTerrainSprite(p:FlPoint):Sprite|null{
 if(!map.trunk(p))return null;const variation=(Math.imul(p.x+31,73856093)^Math.imul(p.y+17,19349663))>>>0;
 return {...sprite('frostPine','tree',1.64+(variation%7)*.07),flip:!!(variation&8)};
}
export const frostMapOnlySite=(id:FrostMountainsObjectId)=>['frost:lowerPass','frost:eastPass','frost:middlePass','frost:highPass','frost:summitPass','frost:riverBridge1','frost:riverBridge2'].includes(id);
const obj:Record<string,Sprite>={bastion:sprite('snowWatch','bastion',3.2),npc:sprite('elder','elder',1.3),merchant:sprite('stall','stall',2.1),fountain:sprite('fountain','fountain',1.5),teleport:sprite('frostPortal','portal',1.6),ore:sprite('ore','ore',1.1),wood:sprite('frostPine','tree',.9),rescue:sprite('miner','miner',1.3),relic:sprite('ore','ore',1.1),gate:sprite('frostGate','arch',1.85),chest:sprite('chest','chest',1.2)};
export function frostObjectSprite(id:FrostMountainsObjectId,gates:ReadonlySet<FrostMountainsGate>,depleted=false):Sprite|null{
 const o=map.objects.find(o=>o.id===id);if(!o||o.gate&&!gates.has(o.gate)||depleted)return null;
 if(o.kind==='gate'){const open=gates.has(id==='frost:secretGate'?'secret':'boss');return sprite('frostGate','arch',open?1.4:1.85,open?.6:1);}
 return obj[o.kind]??null;
}
type Rect={x:number;y:number;w:number;h:number};
type DeckPaint=Pick<CanvasRenderingContext2D,'fillStyle'|'fillRect'>;
/** Every arm is rendered only on a real cardinal link. Exactly 12 bridge cells, 37 arms from map data, never a fake crossing. */
export function paintFrostDeck(c:DeckPaint,r:Rect,links:readonly ('n'|'s'|'w'|'e')[],mini=false){
 if(!links.length)return;const {x,y,w,h}=r,xx=x+w*.24,yy=y+h*.24,ww=w*.52,hh=h*.52;
 c.fillStyle=mini?'#94bbc8':'#54768a';c.fillRect(xx,yy,ww,hh);
 if(links.includes('n'))c.fillRect(xx,y,ww,h*.24);if(links.includes('s'))c.fillRect(xx,y+h*.76,ww,h*.24);
 if(links.includes('w'))c.fillRect(x,yy,w*.24,hh);if(links.includes('e'))c.fillRect(x+w*.76,yy,w*.24,hh);
 if(mini||Math.min(w,h)<5)return;c.fillStyle='#bfe3e9';
 for(let i=0;i<3;i++){const d=.1+i*.16;c.fillRect(xx,yy+h*d,ww,h*.05);if(links.includes('n'))c.fillRect(xx,y+h*(i*.08),ww,h*.025);if(links.includes('s'))c.fillRect(xx,y+h*(.76+i*.08),ww,h*.025);if(links.includes('w'))c.fillRect(x+w*(i*.08),yy,w*.025,hh);if(links.includes('e'))c.fillRect(x+w*(.76+i*.08),yy,w*.025,hh);}
}
