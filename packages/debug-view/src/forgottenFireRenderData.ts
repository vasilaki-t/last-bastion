import {FIRE_LANDS_MAP as map,type FireLandsGate,type FireLandsObjectId,type FireLandsSpecies} from '../../core/src/forgottenFireLandsMap';
import type {FlPoint} from '../../core/src/forgottenLands';
type Sprite={art:string;fallback:string;size:number;alpha?:number};
const sprite=(art:string,fallback:string,size:number,alpha?:number):Sprite=>({art,fallback,size,...(alpha===undefined?{}:{alpha})});
export const FIRE_MOB_ART:Record<FireLandsSpecies,Sprite>={emberHound:sprite('emberHound','wolf',1.55),magmaBoar:sprite('magmaBoar','boar',1.65),flameWisp:sprite('flameWisp','spirit',1.45),ashBandit:sprite('ashBandit','goblin',1.45),infernalRare:sprite('infernalRare','wolf',2.1),cinderWarden:sprite('cinderWarden','guardian',2.1),forgeGuardian:sprite('forgeGuardian','guardian',2.35),demonLord:sprite('demonLord','rootMonster',3.2)};
const all:ReadonlySet<FireLandsGate>=new Set(['vault','demon']);
const tileIndex=(p:FlPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<map.width&&p.y<map.height?p.y*map.width+p.x:-1;
function tileDecor(p:FlPoint,gates:ReadonlySet<FireLandsGate>){const terrain=map.terrain(p);return {trunk:map.trunk(p),bridge:map.bridgeLinks(p),locked:map.walkable(p,all)&&!map.walkable(p,gates),terrain};}
const decor:(ReturnType<typeof tileDecor>|undefined)[]=Array(map.width*map.height);let lastGate=-1;
export function fireRegionTileDecor(p:FlPoint,gates:ReadonlySet<FireLandsGate>){const k=tileIndex(p);if(k<0)return tileDecor(p,gates);const bits=Number(gates.has('vault'))+2*Number(gates.has('demon'));if(bits!==lastGate){decor.fill(undefined);lastGate=bits;}return decor[k]??(decor[k]=tileDecor(p,gates));}
const terrainSprites:(Sprite|null|undefined)[]=Array(map.width*map.height);
export function fireTerrainSprite(p:FlPoint):Sprite|null{const k=tileIndex(p);if(k<0)return null;const v=terrainSprites[k];return v===undefined?(terrainSprites[k]=map.trunk(p)?sprite('charredTree','tree',1.85):null):v;}
const objects=new Map(map.objects.map(o=>[o.id,o]));
export const fireMapOnlySite=(id:FireLandsObjectId)=>['fire:westBridge','fire:northBridge','fire:eastBridge','fire:southEastBridge','fire:coreBridge','fire:craterRim'].includes(id);
const obj:Record<string,Sprite>={bastion:sprite('ashWatch','bastion',3.2),npc:sprite('forgeKeeper','elder',1.3),merchant:sprite('fireMerchant','stall',2.1),fountain:sprite('coolingSpring','fountain',1.5),teleport:sprite('emberPortal','portal',1.6),ore:sprite('obsidianOre','ore',1.1),wood:sprite('charredTimber','tree',.9),rescue:sprite('missingSmith','miner',1.3),relic:sprite('emberRelic','ore',1.1),gate:sprite('demonGate','arch',1.85),chest:sprite('wardenCache','chest',1.2)};
export function fireObjectSprite(id:FireLandsObjectId,gates:ReadonlySet<FireLandsGate>,depleted=false):Sprite|null{
 const o=objects.get(id);if(!o||o.gate&&!gates.has(o.gate)||depleted)return null;
 if(o.kind==='gate'){const open=gates.has(id==='fire:secretGate'?'vault':'demon');return sprite('demonGate','arch',open?1.4:1.85,open?.6:1);}
 return obj[o.kind]??null;
}
/** Actual passable mission site artwork; never used as a collision object. */
export function fireSiteSprite(id:FireLandsObjectId):Sprite|null{return id==='fire:infernalForge'?sprite('ancientForge','ore',1.45,.88):null;}
type Rect={x:number;y:number;w:number;h:number};
type DeckPaint=Pick<CanvasRenderingContext2D,'fillStyle'|'fillRect'>;
/** Every arm is rendered only on a real cardinal link. Exactly 48 bridge cells, 141 arms from map data, never a fake crossing. */
export function paintFireDeck(c:DeckPaint,r:Rect,links:readonly ('n'|'s'|'w'|'e')[],mini=false){
 if(!links.length)return;const {x,y,w,h}=r,xx=x+w*.24,yy=y+h*.24,ww=w*.52,hh=h*.52;
 c.fillStyle=mini?'#c6a785':'#6d5142';c.fillRect(xx,yy,ww,hh);
 if(links.includes('n'))c.fillRect(xx,y,ww,h*.24);if(links.includes('s'))c.fillRect(xx,y+h*.76,ww,h*.24);
 if(links.includes('w'))c.fillRect(x,yy,w*.24,hh);if(links.includes('e'))c.fillRect(x+w*.76,yy,w*.24,hh);
 if(mini||Math.min(w,h)<5)return;c.fillStyle='#d2ab79';
 for(let i=0;i<3;i++){const d=.1+i*.16;c.fillRect(xx,yy+h*d,ww,h*.05);if(links.includes('n'))c.fillRect(xx,y+h*(i*.08),ww,h*.025);if(links.includes('s'))c.fillRect(xx,y+h*(.76+i*.08),ww,h*.025);if(links.includes('w'))c.fillRect(x+w*(i*.08),yy,w*.025,hh);if(links.includes('e'))c.fillRect(x+w*(.76+i*.08),yy,w*.025,hh);}
}
