import {CRYSTAL_MINES_MAP as map,type CrystalMinesGate,type CrystalMinesObjectId,type CrystalMinesSpecies} from '../../core/src/forgottenCrystalMinesMap';
import type {FlPoint} from '../../core/src/forgottenLands';
import {regionTileDecor,type RegionTileDecor} from './forgottenRegionDecor';
export type CmSprite={art:string;fallback:string;size:number;alpha?:number};
const sprite=(art:string,fallback:string,size:number,alpha?:number):CmSprite=>({art,fallback,size,...(alpha===undefined?{}:{alpha})});
export const CM_MOB_ART:Record<CrystalMinesSpecies,CmSprite>={
 crystalCrawler:sprite('crystalCrawler','wolf',1.5),
 stoneBoar:sprite('stoneBoar','boar',1.65),
 prismWisp:sprite('prismWisp','spirit',1.45),
 oreBandit:sprite('oreBandit','goblin',1.45),
 geodeBeast:sprite('geodeBeast','wolf',2.15),
 shaftWarden:sprite('shaftWarden','guardian',2.25),
 titanGuardian:sprite('titanGuardian','guardian',2.35),
 stoneTitan:sprite('stoneTitan','rootMonster',3.3),
};
export const CM_ALL_GATES:ReadonlySet<CrystalMinesGate>=new Set(['grotto','titan']);
const LOCAL=(id:CrystalMinesObjectId)=>id.slice('crystal:'.length);
const MAP_ONLY_SITES=new Set(['bridgeW','bridgeE','tunnelN','tunnelM','tunnelS']);
const OBJECT_ART:Record<string,CmSprite>={
 bastion:sprite('mineWatch','bastion',3.5),
 npc:sprite('elder','elder',1.3),
 merchant:sprite('stall','stall',2.1),
 fountain:sprite('fountain','fountain',1.5),
 teleport:sprite('portal','portal',1.6),
 ore:sprite('crystalCluster','ore',1.10),
 rescue:sprite('miner','miner',1.3),
 relic:sprite('crystalCluster','ore',1.10),
 gate:sprite('crystalGate','arch',1.85),
 chest:sprite('chest','chest',1.2),
};
// One bounded generation for the current two gate bits: tile metadata is static
// except locked status. Never cache per camera position, tick, or save.
const tileIndex=(p:FlPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<map.width&&p.y<map.height?p.y*map.width+p.x:-1;
const decorCache:(RegionTileDecor|undefined)[]=Array(map.width*map.height);
let decorGate=-1;
export function cmRegionTileDecor(p:FlPoint,gates:ReadonlySet<CrystalMinesGate>):RegionTileDecor{
 const k=tileIndex(p);if(k<0)return regionTileDecor(map,p,gates,CM_ALL_GATES);
 const gate=Number(gates.has('grotto'))+2*Number(gates.has('titan'));
 if(gate!==decorGate){decorCache.fill(undefined);decorGate=gate;}
 return decorCache[k]??(decorCache[k]=regionTileDecor(map,p,gates,CM_ALL_GATES));
}
/** Only actual blocked crystal clusters become tall scenery. Passable veins are POI markers, not false trunks. */
function terrainSprite(p:FlPoint):CmSprite|null{
 if(map.trunk(p))return sprite('crystalCluster','rock',1.7);
 if(map.terrain(p)==='cliff'&&(p.x*17+p.y*11)%9<3)return sprite('rock','rock',1.33);
 return null;
}
const terrainSprites:(CmSprite|null|undefined)[]=Array(map.width*map.height);
export function cmTerrainSprite(p:FlPoint):CmSprite|null{
 const k=tileIndex(p);if(k<0)return terrainSprite(p);
 const cached=terrainSprites[k];return cached===undefined?terrainSprites[k]=terrainSprite(p):cached;
}
/** Road, bridge and tunnel landmarks are never blocking/interactable scenery. */
export const cmMapOnlySite=(id:CrystalMinesObjectId)=>MAP_ONLY_SITES.has(LOCAL(id));
export function cmObjectSprite(id:CrystalMinesObjectId,gates:ReadonlySet<CrystalMinesGate>,depleted=false):CmSprite|null{
 const o=map.objects.find(o=>o.id===id);if(!o||o.gate&&!gates.has(o.gate)||depleted)return null;
 if(id==='crystal:relay')return sprite('crystalRelay','ore',1.70);
 if(id==='crystal:bossGate'||id==='crystal:secretGate'){
  const opened=gates.has(id==='crystal:bossGate'?'titan':'grotto');
  return sprite('crystalGate','arch',opened?1.4:1.85,opened?.60:1);
 }
 return OBJECT_ART[o.kind]??null;
}
type DeckPaint=Pick<CanvasRenderingContext2D,'fillStyle'|'fillRect'>;
type Rect={x:number;y:number;w:number;h:number};
/** Stone-and-metal shaft decks match each bridge tile exactly, including connected lateral spans. */
export function paintCmDeck(c:DeckPaint,r:Rect,b:NonNullable<RegionTileDecor['bridge']>,mini=false){
 const {x,y,w,h}=r;c.fillStyle=mini?'#9c91a0':'#4b4555';c.fillRect(x,y,w,h);
 if(mini||Math.min(w,h)<5)return;
 c.fillStyle='#8c8295';for(let i=0;i<4;i++){const a=i*.25+.018;if(b.axis==='y')c.fillRect(x,y+h*a,w,h*.212);else c.fillRect(x+w*a,y,w*.212,h)}
 c.fillStyle='#b8a6b4';if(b.axis==='y'){if(b.railA)c.fillRect(x,y,w*.07,h);if(b.railB)c.fillRect(x+w*.93,y,w*.07,h)}
 else{if(b.railA)c.fillRect(x,y,w,h*.07);if(b.railB)c.fillRect(x,y+h*.93,w,h*.07)}
}
