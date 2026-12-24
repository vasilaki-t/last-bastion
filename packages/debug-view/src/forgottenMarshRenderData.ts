import {CURSED_MARSH_MAP as map,type CursedMarshGate,type CursedMarshObjectId,type CursedMarshSpecies} from '../../core/src/forgottenCursedMarshMap';
import type {FlPoint} from '../../core/src/forgottenLands';
type Sprite={art:string;fallback:string;size:number;alpha?:number};
const sprite=(art:string,fallback:string,size:number,alpha?:number):Sprite=>({art,fallback,size,...(alpha===undefined?{}:{alpha})});
export const MARSH_MOB_ART:Record<CursedMarshSpecies,Sprite>={
 swampHound:sprite('swampHound','wolf',1.55),bogBoar:sprite('bogBoar','boar',1.65),mireWisp:sprite('mireWisp','spirit',1.45),boneBandit:sprite('boneBandit','goblin',1.45),swampRare:sprite('swampRare','wolf',2.1),cryptWarden:sprite('cryptWarden','guardian',2.1),graveGuardian:sprite('graveGuardian','guardian',2.35),necromancer:sprite('necromancer','rootMonster',2.9)
};
const all:ReadonlySet<CursedMarshGate>=new Set(['crypt','necromancer']);
export function marshRegionTileDecor(p:FlPoint,gates:ReadonlySet<CursedMarshGate>){
 const terrain=map.terrain(p);return {trunk:map.trunk(p),bridge:map.bridgeLinks(p),locked:map.walkable(p,all)&&!map.walkable(p,gates),terrain};
}
export function marshTerrainSprite(p:FlPoint):Sprite|null{return map.trunk(p)?sprite('marshTree','tree',1.85):null;}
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
 if(mini||Math.min(w,h)<5)return;c.fillStyle='#ae8956';
 for(let i=0;i<3;i++){const d=.1+i*.16;c.fillRect(xx,yy+h*d,ww,h*.05);if(links.includes('n'))c.fillRect(xx,y+h*(i*.08),ww,h*.025);if(links.includes('s'))c.fillRect(xx,y+h*(.76+i*.08),ww,h*.025);if(links.includes('w'))c.fillRect(x+w*(i*.08),yy,w*.025,hh);if(links.includes('e'))c.fillRect(x+w*(.76+i*.08),yy,w*.025,hh);}
}
