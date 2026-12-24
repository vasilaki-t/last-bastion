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
/** Every arm is rendered only on a real cardinal link. Actual cardinal links only, never a fake crossing. */
export function paintChaosDeck(c:DeckPaint,r:Rect,links:readonly ('n'|'s'|'w'|'e')[],mini=false){
 if(!links.length)return;const {x,y,w,h}=r,xx=x+w*.24,yy=y+h*.24,ww=w*.52,hh=h*.52;
 c.fillStyle=mini?'#c6a9e7':'#746191';c.fillRect(xx,yy,ww,hh);
 if(links.includes('n'))c.fillRect(xx,y,ww,h*.24);if(links.includes('s'))c.fillRect(xx,y+h*.76,ww,h*.24);
 if(links.includes('w'))c.fillRect(x,yy,w*.24,hh);if(links.includes('e'))c.fillRect(x+w*.76,yy,w*.24,hh);
 if(mini||Math.min(w,h)<5)return;c.fillStyle='#d7c1ff';
 for(let i=0;i<3;i++){const d=.1+i*.16;c.fillRect(xx,yy+h*d,ww,h*.05);if(links.includes('n'))c.fillRect(xx,y+h*(i*.08),ww,h*.025);if(links.includes('s'))c.fillRect(xx,y+h*(.76+i*.08),ww,h*.025);if(links.includes('w'))c.fillRect(x+w*(i*.08),yy,w*.025,hh);if(links.includes('e'))c.fillRect(x+w*(.76+i*.08),yy,w*.025,hh);}
}
