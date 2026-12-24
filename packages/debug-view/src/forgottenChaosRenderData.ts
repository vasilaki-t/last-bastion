import {CHAOS_LANDS_MAP as map,type ChaosLandsGate,type ChaosLandsObjectId,type ChaosLandsSpecies} from '../../core/src/forgottenChaosLandsMap';
import type {FlPoint} from '../../core/src/forgottenLands';
type Sprite={art:string;fallback:string;size:number;alpha?:number};
const sprite=(art:string,fallback:string,size:number,alpha?:number):Sprite=>({art,fallback,size,...(alpha===undefined?{}:{alpha})});
export const CHAOS_MOB_ART:Record<ChaosLandsSpecies,Sprite>={riftHound:sprite('riftHound','wolf',1.55),voidBoar:sprite('voidBoar','boar',1.65),chaosWisp:sprite('chaosWisp','spirit',1.45),chaosBandit:sprite('chaosBandit','goblin',1.45),chaosRare:sprite('chaosRare','wolf',2.1),riftWarden:sprite('riftWarden','guardian',2.1),chaosGuardian:sprite('chaosGuardian','guardian',2.35),chaosGod:sprite('chaosGod','rootMonster',3.2)};
const all:ReadonlySet<ChaosLandsGate>=new Set(['rift','god']);
const tileIndex=(p:FlPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<map.width&&p.y<map.height?p.y*map.width+p.x:-1;
function tileDecor(p:FlPoint,gates:ReadonlySet<ChaosLandsGate>){const terrain=map.terrain(p);return {trunk:map.trunk(p),bridge:map.bridgeLinks(p),locked:map.walkable(p,all)&&!map.walkable(p,gates),terrain};}
const decor:(ReturnType<typeof tileDecor>|undefined)[]=Array(map.width*map.height);let lastGate=-1;
export function chaosRegionTileDecor(p:FlPoint,gates:ReadonlySet<ChaosLandsGate>){const k=tileIndex(p);if(k<0)return tileDecor(p,gates);const bits=Number(gates.has('rift'))+2*Number(gates.has('god'));if(bits!==lastGate){decor.fill(undefined);lastGate=bits;}return decor[k]??(decor[k]=tileDecor(p,gates));}
const terrainSprites:(Sprite|null|undefined)[]=Array(map.width*map.height);
export function chaosTerrainSprite(p:FlPoint):Sprite|null{const k=tileIndex(p);if(k<0)return null;const v=terrainSprites[k];return v===undefined?(terrainSprites[k]=map.trunk(p)?sprite('fracturedStone','tree',1.85):null):v;}
const objects=new Map(map.objects.map(o=>[o.id,o]));
export const chaosMapOnlySite=(id:ChaosLandsObjectId)=>['chaos:westernBridge','chaos:memoryBridge','chaos:timeBridge','chaos:easternBridge','chaos:matterBridge','chaos:riftBridge'].includes(id);
const obj:Record<string,Sprite>={bastion:sprite('lastRefuge','bastion',3.2),npc:sprite('realityKeeper','elder',1.3),merchant:sprite('chaosMerchant','stall',2.1),fountain:sprite('orderSpring','fountain',1.5),teleport:sprite('chaosPortal','portal',1.6),ore:sprite('voidOre','ore',1.1),wood:sprite('voidTimber','tree',.9),rescue:sprite('missingArchivist','miner',1.3),relic:sprite('riftAnchor','ore',1.1),gate:sprite('chaosGate','arch',1.85),chest:sprite('beyondCache','chest',1.2)};
export function chaosObjectSprite(id:ChaosLandsObjectId,gates:ReadonlySet<ChaosLandsGate>,depleted=false):Sprite|null{
 const o=objects.get(id);if(!o||o.gate&&!gates.has(o.gate)||depleted)return null;
 if(o.kind==='gate'){const open=gates.has(id==='chaos:secretGate'?'rift':'god');return sprite('chaosGate','arch',open?1.4:1.85,open?.6:1);}
 return obj[o.kind]??null;
}
/** Actual passable mission site artwork; never used as a collision object. */
export function chaosSiteSprite(id:ChaosLandsObjectId):Sprite|null{return id==='chaos:chaosSanctum'?sprite('chaosSanctum','ore',1.45,.88):null;}
type Rect={x:number;y:number;w:number;h:number};
type DeckPaint=Pick<CanvasRenderingContext2D,'fillStyle'|'fillRect'>;
/** Render only the real bridge footprint: a continuous framed stone deck, not repeated white stripes.
 * Connected arms share a top surface and a narrow inlay; no arm reaches an unconnected edge.
 */
export function paintChaosDeck(c:DeckPaint,r:Rect,links:readonly ('n'|'s'|'w'|'e')[],mini=false){
 if(!links.length)return;const {x,y,w,h}=r,has=(d:'n'|'s'|'w'|'e')=>links.includes(d);
 const shape=(edge:number)=>{const span=1-edge*2;
  c.fillRect(x+w*edge,y+h*edge,w*span,h*span);
  if(has('n'))c.fillRect(x+w*edge,y,w*span,h*edge);
  if(has('s'))c.fillRect(x+w*edge,y+h*(1-edge),w*span,h*edge);
  if(has('w'))c.fillRect(x,y+h*edge,w*edge,h*span);
  if(has('e'))c.fillRect(x+w*(1-edge),y+h*edge,w*edge,h*span);
 };
 // Identical outer footprint on world, minimap and full map. The interior is paint only.
 c.fillStyle=mini?'#b49bd7':'#51436f';shape(.24);
 if(mini||Math.min(w,h)<5)return;
 c.fillStyle='#8c79ab';shape(.29);
 // One narrow, muted inlay through connected arms. Its join meets at the actual tile centre.
 c.fillStyle='#b9a4d9';
 if(has('n'))c.fillRect(x+w*.478,y,w*.044,h*.50);
 if(has('s'))c.fillRect(x+w*.478,y+h*.50,w*.044,h*.50);
 if(has('w'))c.fillRect(x,y+h*.478,w*.50,h*.044);
 if(has('e'))c.fillRect(x+w*.50,y+h*.478,w*.50,h*.044);
 // Single slab connection seams replace the former repeated striped pattern.
 c.fillStyle='#71608f';
 if(has('n'))c.fillRect(x+w*.29,y+h*.16,w*.42,h*.028);
 if(has('s'))c.fillRect(x+w*.29,y+h*.81,w*.42,h*.028);
 if(has('w'))c.fillRect(x+w*.16,y+h*.29,w*.028,h*.42);
 if(has('e'))c.fillRect(x+w*.81,y+h*.29,w*.028,h*.42);
 c.fillStyle='#c2aedf';c.fillRect(x+w*.46,y+h*.46,w*.08,h*.08);
}

/** Overview-only marker for real fractured standing stones. The world uses the
 * actual stone sprite; never invent an obstacle or extend beyond its tile. */
export function paintChaosMapBlocker(c:Pick<CanvasRenderingContext2D,'fillStyle'|'strokeStyle'|'lineWidth'|'beginPath'|'moveTo'|'lineTo'|'closePath'|'fill'|'stroke'>,r:Rect){
 const {x,y,w,h}=r;
 c.fillStyle='#241b37';c.strokeStyle='#d2b8ed';c.lineWidth=Math.max(.5,Math.min(w,h)*.10);
 c.beginPath();c.moveTo(x+w*.50,y+h*.14);c.lineTo(x+w*.84,y+h*.78);c.lineTo(x+w*.16,y+h*.78);c.closePath();c.fill();c.stroke();
}
