import {CURSED_MARSH_MAP as map,type CursedMarshGate,type CursedMarshObjectId,type CursedMarshSpecies} from '../../core/src/forgottenCursedMarshMap';
import type {FlPoint} from '../../core/src/forgottenLands';
type Sprite={art:string;fallback:string;size:number;alpha?:number;flip?:boolean};
const sprite=(art:string,fallback:string,size:number,alpha?:number):Sprite=>({art,fallback,size,...(alpha===undefined?{}:{alpha})});
export const MARSH_MOB_ART:Record<CursedMarshSpecies,Sprite>={
 swampHound:sprite('swampHound','wolf',1.55),bogBoar:sprite('bogBoar','boar',1.65),mireWisp:sprite('mireWisp','spirit',1.45),boneBandit:sprite('boneBandit','goblin',1.45),swampRare:sprite('swampRare','wolf',2.1),cryptWarden:sprite('cryptWarden','guardian',2.1),graveGuardian:sprite('graveGuardian','guardian',2.35),necromancer:sprite('necromancer','rootMonster',2.9)
};
const all:ReadonlySet<CursedMarshGate>=new Set(['crypt','necromancer']);
// Map geometry is static; only the two actual gate identities affect locked status.
const tileIndex=(p:FlPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<map.width&&p.y<map.height?p.y*map.width+p.x:-1;
function computeDecor(p:FlPoint,gates:ReadonlySet<CursedMarshGate>){
 const terrain=map.terrain(p);return {trunk:map.trunk(p),bridge:map.bridgeLinks(p),locked:map.walkable(p,all)&&!map.walkable(p,gates),terrain};
}
const decorCache:(ReturnType<typeof computeDecor>|undefined)[]=Array(map.width*map.height);
let decorGate=-1;
export function marshRegionTileDecor(p:FlPoint,gates:ReadonlySet<CursedMarshGate>){
 const k=tileIndex(p);if(k<0)return computeDecor(p,gates);
 const gate=Number(gates.has('crypt'))+2*Number(gates.has('necromancer'));
 if(gate!==decorGate){decorCache.fill(undefined);decorGate=gate;}
 return decorCache[k]??(decorCache[k]=computeDecor(p,gates));
}
/** Stable variation of genuine trunk art, preserving the exact trunk foot and walkability. */
function computeSprite(p:FlPoint):Sprite|null{
 if(!map.trunk(p))return null;
 const v=(Math.imul(p.x+19,374761393)^Math.imul(p.y+41,668265263))>>>0,roll=(v^(v>>>15))>>>0;
 return {...sprite('marshTree','tree',1.64+(roll%7)*.055),flip:!!((roll>>>7)&1)};
}
const terrainSprites:(Sprite|null|undefined)[]=Array(map.width*map.height);
export function marshTerrainSprite(p:FlPoint):Sprite|null{
 const k=tileIndex(p);if(k<0)return computeSprite(p);
 const cached=terrainSprites[k];return cached===undefined?terrainSprites[k]=computeSprite(p):cached;
}
export const marshMapOnlySite=(id:CursedMarshObjectId)=>['marsh:westBridge','marsh:northBridge','marsh:southBridge','marsh:eastBridge'].includes(id);
const obj:Record<string,Sprite>={bastion:sprite('marshWatch','bastion',3.2),npc:sprite('elder','elder',1.3),merchant:sprite('stall','stall',2.1),fountain:sprite('fountain','fountain',1.5),teleport:sprite('portal','portal',1.6),ore:sprite('ore','ore',1.1),wood:sprite('tree','tree',.8),rescue:sprite('miner','miner',1.3),relic:sprite('marshWard','ore',1.1),gate:sprite('marshCryptGate','arch',1.85),chest:sprite('chest','chest',1.2)};
export function marshObjectSprite(id:CursedMarshObjectId,gates:ReadonlySet<CursedMarshGate>,depleted=false):Sprite|null{
 const o=map.objects.find(o=>o.id===id);if(!o||o.gate&&!gates.has(o.gate)||depleted)return null;
 if(o.kind==='gate'){const open=gates.has(id==='marsh:cryptGate'?'crypt':'necromancer');return sprite('marshCryptGate','arch',open?1.4:1.85,open?.6:1);}
 return obj[o.kind]??null;
}
type Rect={x:number;y:number;w:number;h:number};
type DeckPaint=Pick<CanvasRenderingContext2D,'fillStyle'|'fillRect'>;
/** Every arm is rendered only on a real cardinal link. Exactly 27 bridge cells, 71 arms from map data, never a fake crossing. */
export function paintMarshDeck(c:DeckPaint,r:Rect,links:readonly ('n'|'s'|'w'|'e')[],mini=false){
 if(!links.length)return;const {x,y,w,h}=r,xx=x+w*.24,yy=y+h*.24,ww=w*.52,hh=h*.52;
 c.fillStyle=mini?'#aa8960':'#7b5836';c.fillRect(xx,yy,ww,hh);
 if(links.includes('n'))c.fillRect(xx,y,ww,h*.24);if(links.includes('s'))c.fillRect(xx,y+h*.76,ww,h*.24);
 if(links.includes('w'))c.fillRect(x,yy,w*.24,hh);if(links.includes('e'))c.fillRect(x+w*.76,yy,w*.24,hh);
 if(mini||Math.min(w,h)<5)return;
 // Highlight plank edges and dark side beams strictly inside the same linked strips.
 c.fillStyle='#a77c4c';
 for(let i=0;i<3;i++){
  const d=.08+i*.17;c.fillRect(xx+w*.025,yy+h*d,ww-w*.05,h*.035);
  if(links.includes('n'))c.fillRect(xx+w*.025,y+h*(.035+i*.075),ww-w*.05,h*.025);
  if(links.includes('s'))c.fillRect(xx+w*.025,y+h*(.785+i*.075),ww-w*.05,h*.025);
  if(links.includes('w'))c.fillRect(x+w*(.035+i*.075),yy+h*.025,w*.025,hh-h*.05);
  if(links.includes('e'))c.fillRect(x+w*(.785+i*.075),yy+h*.025,w*.025,hh-h*.05);
 }
 c.fillStyle='#523a2a';
 if(links.includes('n')){c.fillRect(xx,y,w*.045,h*.24);c.fillRect(xx+ww-w*.045,y,w*.045,h*.24);}
 if(links.includes('s')){c.fillRect(xx,y+h*.76,w*.045,h*.24);c.fillRect(xx+ww-w*.045,y+h*.76,w*.045,h*.24);}
 if(links.includes('w')){c.fillRect(x,yy,w*.24,h*.045);c.fillRect(x,yy+hh-h*.045,w*.24,h*.045);}
 if(links.includes('e')){c.fillRect(x+w*.76,yy,w*.24,h*.045);c.fillRect(x+w*.76,yy+hh-h*.045,w*.24,h*.045);}
}
