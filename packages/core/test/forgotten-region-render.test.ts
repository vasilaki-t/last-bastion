/// <reference lib="dom" />
import {expect,it} from 'vitest';
import {DEAD_FOREST_MAP as m,type DeadForestGate} from '../src/forgottenDeadForestMap';
import {regionProjection,regionTileCenter,regionTileRect,regionPixelToTile,regionClientTile,regionVisibleTiles} from '../../debug-view/src/forgottenMapProjection';
import {regionTileDecor,paintRegionDeck,regionMapLabels} from '../../debug-view/src/forgottenRegionDecor';
it('actual region map dimensions, projected tiles and content-box clicks agree at phone, landscape and desktop sizes',()=>{
 for(const [w,h] of [[320,420],[393,500],[844,290],[1280,800],[78,78],[126,126]])for(const mode of ['world','map','mini'] as const){
  const v=regionProjection(m,w,h,mode,m.home),range=regionVisibleTiles(v);
  expect(range.x0).toBeGreaterThanOrEqual(0);expect(range.x1).toBeLessThanOrEqual(m.width);
  for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){const p={x,y},at=regionTileCenter(v,p);if(at.x<0||at.y<0||at.x>=w||at.y>=h)continue;
   expect(regionPixelToTile(v,at.x,at.y)).toEqual(p);
   expect(regionClientTile(v,{left:7.5,top:12.25,width:w*.7,height:h*.85},7.5+at.x*.7,12.25+at.y*.85)).toEqual(p);}
  if(mode==='mini')expect(regionPixelToTile(v,0,0)).toBeNull();
 }
});
it('deck painting never extends into water; actual 18 bridge tiles/22 rail edges and 99 blocked trunks, gate overlays distinct',()=>{
 const none=new Set<DeadForestGate>(),all=new Set<DeadForestGate>(['crypt','ent']),v=regionProjection(m,393,500,'world',m.home);
 let bridges=0,rails=0,trunks=0,locks=0;
 for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){const p={x,y},d=regionTileDecor(m,p,none,all);if(d.trunk)trunks++;if(d.locked)locks++;
  if(d.bridge){bridges++;rails+=Number(d.bridge.railA)+Number(d.bridge.railB);const rect=regionTileRect(v,p);const c={fillStyle:'',fillRect:(a:number,b:number,w:number,h:number)=>{expect(a).toBeGreaterThanOrEqual(rect.x-1e-8);expect(b).toBeGreaterThanOrEqual(rect.y-1e-8);expect(a+w).toBeLessThanOrEqual(rect.x+rect.w+1e-8);expect(b+h).toBeLessThanOrEqual(rect.y+rect.h+1e-8);}};paintRegionDeck(c,rect,d.bridge);expect(d.blocked).toBe(false);}
 }
 expect([bridges,rails,trunks,locks]).toEqual([18,22,99,66]);
 const labels=regionMapLabels([...m.sites,...m.objects].map((o,i)=>({id:o.id,p:o.p,text:o.en,priority:i%4})),p=>regionTileCenter(regionProjection(m,320,260,'map',m.home),p),s=>s.length*4,320,260,10);
 expect(labels.length).toBeGreaterThan(3);for(const l of labels){expect(l.left).toBeGreaterThanOrEqual(0);expect(l.right).toBeLessThanOrEqual(320);expect(l.top).toBeGreaterThanOrEqual(0);expect(l.bottom).toBeLessThanOrEqual(260);}
});
