import {ForgottenFrameClock} from './forgottenFrameClock';
import {paintCrystalGroundGlow,crystalRockView,paintCrystalGoalBadge,paintCrystalMobHp} from './forgottenCrystalLighting';
import {CRYSTAL_MINES_MAP as map,type CrystalMinesObjectId,type CrystalMinesSpecies,type CrystalMinesGate} from '../../core/src/forgottenCrystalMinesMap';
import {CM_MOBS,cmId,flCmGates,flCmGrid,flCmMove,flCmPath,flCmStep,flCmDash,flCmAvailable,flCmPotion,flCmAbility,flCmInteractResource,flCmEquip,flCmBuy,flCmUpgrade,flCmSpendSoul,flCmReturn,flCmStartRaid,flCmFortify,flCrystalMinesLeaveStatus,type FlCmHero,type FlCrystalMinesCombatSnapshot} from '../../core/src/forgottenCrystalMinesCombat';
import {CM_STORY,flCmMissionGoal,flCmGrottoGoal,flCmMissionMobAllowed,flCmMissionPlan,flCmIsMissionId} from '../../core/src/forgottenCrystalMinesMissions';
import {TITAN_PATTERNS,titanArena} from '../../core/src/forgottenCrystalMinesBoss';
import {FL_WEAPONS,FL_GEAR,FL_STATS,flLevel,flEffective,flMoveInterval,flMaxHp,type FlPoint,type FlWeaponId,type FlGear,type FlStat} from '../../core/src/forgottenLands';
import {flWeaponDisplay,flGearDisplay} from './forgottenGearDisplay';
import {flGridDistance as dist,flGridCombatReach} from '../../core/src/forgottenRegionalCombat';
import {FL_PET_GEAR,flPetEquip,flPetUpgrade,type FlPetGear} from '../../core/src/forgottenPetEquipment';
import {regionProjection,regionTileCenter,regionTileRect,regionVisibleTiles,regionClientTile,type MapProjection} from './forgottenMapProjection';
import {regionMapLabels} from './forgottenRegionDecor';
import {FORGOTTEN_ART} from './forgottenArt';
import {CRYSTAL_MINES_ART} from './forgottenCrystalMinesArt';
import {CM_MOB_ART,cmRegionTileDecor,cmTerrainSprite,cmMapOnlySite,cmObjectSprite,paintCmDeck} from './forgottenCrystalRenderData';
import {ForgottenStepMotion} from './forgottenMotion';
import {ForgottenMobMotion} from './forgottenMobMotion';
type Intent={kind:'ground';p:FlPoint}|{kind:'object'|'site'|'mob';id:CrystalMinesObjectId};
type Section=''|'journal'|'gear'|'stats'|'base'|'map'|'regions';
type Callback={save:(s:FlCrystalMinesCombatSnapshot,h:FlCmHero)=>boolean;leave:(s:FlCrystalMinesCombatSnapshot,h:FlCmHero)=>boolean;close:(s:FlCrystalMinesCombatSnapshot,h:FlCmHero)=>boolean};
const TICK=135;
const mobNames:Record<CrystalMinesSpecies,[string,string]>={crystalCrawler:['Кристальный ползун','Crystal crawler'],stoneBoar:['Каменный кабан','Stone boar'],prismWisp:['Призматический дух','Prism wisp'],oreBandit:['Разбойник шахт','Ore bandit'],geodeBeast:['Геодовый зверь','Geode beast'],shaftWarden:['Страж грота','Shaft warden'],titanGuardian:['Страж титана','Titan guardian'],stoneTitan:['Каменный титан','Stone Titan']};
const refs=[...map.objects,...map.sites],find=(id:CrystalMinesObjectId)=>refs.find(o=>o.id===id);
const axis=(dx:number,dy:number)=>Math.max(Math.abs(dx),Math.abs(dy))<8?{x:0,y:0}:Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
const dirs:Record<string,[number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]};
export function createCrystalMinesView(template:HTMLElement,css:string,F:(ru:string,en:string)=>string,callbacks:Callback){
 const root=template.cloneNode(true) as HTMLElement;root.id='cmWorld';root.innerHTML=template.innerHTML.replace(/(["#])fl([A-Z])/g,'$1cm$2');root.hidden=true;root.setAttribute('data-no-translate','');root.querySelector('[data-panel=contracts]')?.remove();
 const style=document.createElement('style');style.textContent=css.replace(/#fl([A-Z])/g,'#cm$1')+'#cmWorld{background:#252738}#cmStage{background:#262d41}#cmPanelBody .flMap{aspect-ratio:48/34;box-sizing:border-box}#cmHead{background:#34374b}#cmQuest{background:#353950}#cmWeaponsHud{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#cmToast{top:clamp(120px,27vh,180px);background:#29243dc9;border-radius:5px;width:max-content;max-width:90%;margin:auto;padding:4px 8px}#cmToast:empty{display:none}#cmAlert{grid-column:1/-1;color:#ffd39a}';document.head.append(style);
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#cm'+id)!;
 const canvas=el<HTMLCanvasElement>('Canvas'),mini=el<HTMLCanvasElement>('Mini'),ctx=canvas.getContext('2d')!,mctx=mini.getContext('2d')!,panelEl=el('Panel'),body=el('PanelBody'),fx=el<HTMLCanvasElement>('Fx');
 const images=new Map<string,HTMLImageElement>();for(const [k,v] of Object.entries({...FORGOTTEN_ART,...CRYSTAL_MINES_ART})){if(v){const im=new Image();im.src=v;images.set(k,im);}}
 let lastPaint=0,hits:{x:number;y:number;w:number;h:number;foot:number;intent:Intent}[]=[];let s:FlCrystalMinesCombatSnapshot|null=null,h:FlCmHero|null=null,current=false,trackGrotto=false,panel:Section='',paused=false,holding=false,intent:Intent|null=null,raf=0,moveAt=0,zoom=1,lastDir={x:1,y:0},projection:MapProjection|null=null,previewKey='',preview:FlPoint[]=[],messageUntil=0,saveFailed=false;
 const frameClock=new ForgottenFrameClock(TICK,3);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),heroMotion=new ForgottenStepMotion(),mobMotion=new ForgottenMobMotion();
 const keys=new Set<string>(),touches=new Map<number,{x:number;y:number}>();let joy:{id:number;x:number;y:number;far:boolean;dx:number;dy:number}|null=null,pinch:{d:number;z:number}|null=null,manual={x:0,y:0};
 const click=(id:string,fn:()=>void)=>el<HTMLButtonElement>(id).onclick=fn;
 const label=(o:{name:string;en:string})=>F(o.name,o.en);
 const mobLabel=(kind:CrystalMinesSpecies)=>F(...mobNames[kind].slice(0,2) as [string,string]);
 const toast=(v:string)=>{el('Toast').textContent=v;messageUntil=performance.now()+2200;};
 const save=()=>{if(!s||!h)return false;const ok=callbacks.save(s,h);saveFailed=!ok;return ok;};
 function resetInput(){keys.clear();manual={x:0,y:0};joy=null;touches.clear();pinch=null;el('FloatingJoy').hidden=true;el('Stick').style.transform='';}
 function target(i:Intent|null){if(!i||!s)return null;if(i.kind==='ground')return i.p;if(i.kind==='mob')return flCmAvailable(s).find(m=>m.id===i.id)?.p??null;return find(i.id)?.p??null;}
 const available=(id:CrystalMinesObjectId)=>{if(!s||cmMapOnlySite(id)||(s.nodes[id]??0)>s.tick)return false;const o=map.objects.find(o=>o.id===id);if(o?.gate&&!flCmGates(s).has(o.gate))return false;if(id===cmId('keeper'))return !s.completed;
  if(flCmIsMissionId(id)){const a=flCmMissionGoal(s),b=flCmGrottoGoal(s);return (a?.id===id&&a.kind!=='mob'||b?.id===id&&b.kind!=='mob')&&!s.claimed.includes(id);}
  return !!o&&(!s.claimed.includes(id)||id===cmId('portal'));};
 const intentId=(i:Intent|null)=>i&&i.kind!=='ground'?i.id:undefined;
 const mission=()=>s?(trackGrotto?flCmGrottoGoal(s):null)??flCmMissionGoal(s):null;
 const range=(i:Intent)=>i.kind==='mob'?Math.max(1,...h!.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)):i.kind==='ground'?0:1;
 function route(i:Intent|null){if(!s||!i)return [];const p=target(i);if(!p)return [];const k=[s.hero.x,s.hero.y,p.x,p.y,range(i),i.kind,s.stage,s.claimed.length].join(':');if(k!==previewKey){previewKey=k;preview=flCmPath(s,p,range(i),i.kind==='mob');}return preview;}
 function setIntent(i:Intent|null){if(paused)frameClock.reset(performance.now(),!!panel);intent=i;holding=false;paused=false;previewKey='';}
 function nearby(id:CrystalMinesObjectId,n=1){const o=find(id);return !!s&&!!o&&dist(s.hero,o.p)<=n;}
 function interact(id:CrystalMinesObjectId){if(!s||!h)return false;if(id===cmId('merchant')){openPanel('gear');return true;}if(id===cmId('bastion')){flCmInteractResource(s,h,id);save();openPanel('base');return true;}
  const old=s.stage,complete=s.completed;const ok=flCmInteractResource(s,h,id);if(ok){if(s.stage>old)toast(s.completed&&!complete?F('Каменный титан повержен. Третий слот оружия открыт!','Stone Titan defeated. Third weapon slot unlocked!'):F(CM_STORY[old].dialogRu,CM_STORY[old].dialogEn));if(trackGrotto&&!flCmGrottoGoal(s)){trackGrotto=false;toast(F('Грот исследован!','Grotto explored!'));}save();}else toast(F('Действие пока недоступно','Action not available yet'));return ok;
 }
 function nearest(){if(!s)return null;return refs.filter(o=>available(o.id)&&dist(s!.hero,o.p)<=1).sort((a,b)=>Number(b.id===intentId(mission()))-Number(a.id===intentId(mission()))||dist(s!.hero,a.p)-dist(s!.hero,b.p))[0]??null;}
 function attack(){if(!s)return;const m=flCmAvailable(s).filter(m=>dist(s!.hero,m.p)<=8).sort((a,b)=>dist(s!.hero,a.p)-dist(s!.hero,b.p))[0];if(m){if(holding)intent=null;else setIntent({kind:'mob',id:m.id});}else toast(F('Рядом нет врага','No enemy nearby'));}
 function dash(){if(!s||!h||panel)return;const d=manual.x||manual.y?manual:lastDir;if(flCmDash(s,h,d.x,d.y)){setIntent(null);moveAt=s.tick+flMoveInterval(h);heroMotion.reset(s.hero);save();render();}}
 function moveTick(d:FlPoint){if(!s||!h||s.tick<moveAt||!d.x&&!d.y)return;lastDir=d;setIntent(null);if(flCmMove(s,{x:s.hero.x+d.x,y:s.hero.y+d.y}))moveAt=s.tick+flMoveInterval(h);}
 function currentAxis(){if(joy?.far)return axis(joy.dx,joy.dy);if(manual.x||manual.y)return manual;let x=0,y=0;for(const k of keys){const d=dirs[k];if(d){x+=d[0];y+=d[1];}}return x||y?Math.abs(x)>Math.abs(y)?{x:Math.sign(x),y:0}:{x:0,y:Math.sign(y)}:{x:0,y:0};}
 function advance(){if(!s||!h)return;const a=currentAxis();if(a.x||a.y)moveTick(a);
  else if(intent&&s.tick>=moveAt&&!holding){const p=target(intent);if(!p)intent=null;else{
   let reached=intent.kind==='mob'?flGridCombatReach(flCmGrid(s),s.hero,p,range(intent)):dist(s.hero,p)<=range(intent);
   if(intent.kind==='mob'&&intent.id===cmId('stoneTitan')&&!titanArena(s.hero))reached=false;
   if(reached){if(intent.kind==='object'||intent.kind==='site'){interact(intent.id);intent=null;}else if(intent.kind==='ground')intent=null;}
   else{const next=route(intent)[0];if(next){lastDir={x:next.x-s.hero.x,y:next.y-s.hero.y};flCmMove(s,next);moveAt=s.tick+flMoveInterval(h);}else intent=null;}
  }}
  const deaths=h.deaths;flCmStep(s,h,intent?.kind==='mob'?intent.id:undefined);if(deaths!==h.deaths){intent=null;heroMotion.reset(s.hero);toast(F('Возвращение в дозор','Returned to the watch'));}
  if(s.tick%12===0)save();
 }
 let ground:HTMLCanvasElement|null=null;
 function terrainTexture(){
  if(ground)return ground;
  const n=26,cv=document.createElement('canvas');cv.width=map.width*n;cv.height=map.height*n;const g=cv.getContext('2d')!,im=g.createImageData(cv.width,cv.height);
  const colors:Record<string,number[]>={grass:[67,75,100],forest:[52,58,88],road:[163,163,174],water:[23,44,76],rock:[98,102,126],ruin:[101,89,107],bridge:[136,117,92],cliff:[98,102,126]};
  const hash=(x:number,y:number)=>{let v=Math.imul(x+77,374761393)+Math.imul(y+312,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
  const smooth=(v:number)=>v*v*(3-2*v),noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;};
  const tiles=Array.from({length:map.height},(_,y)=>Array.from({length:map.width},(_,x)=>map.terrain({x,y})));const tile=(x:number,y:number)=>tiles[Math.max(0,Math.min(map.height-1,y))][Math.max(0,Math.min(map.width-1,x))];
  for(let py=0;py<cv.height;py++)for(let px=0;px<cv.width;px++){
   const x=px/n,y=py/n,tx=Math.floor(x),ty=Math.floor(y),t=tile(tx,ty),a=(px+py*cv.width)*4;
   const warpX=x+(noise(x*1.8,y*1.8)-.5)*.3,warpY=y+(noise(x*1.8+11,y*1.8)-.5)*.3;
   let rr=0,gg=0,bb=0,weight=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const tt=tile(tx+dx,ty+dy),d=Math.hypot(warpX-(tx+dx+.5),warpY-(ty+dy+.5));if(d>1.15)continue;const w=Math.pow(1.15-d,2);const cc=colors[tt];rr+=cc[0]*w;gg+=cc[1]*w;bb+=cc[2]*w;weight+=w;}
   if(t==='water'||t==='bridge'){const cc=colors.water;rr=cc[0];gg=cc[1];bb=cc[2];weight=1;const wet=(tx:number,ty:number)=>['water','bridge'].includes(tile(tx,ty));let edge=1;if(!wet(tx-1,ty))edge=Math.min(edge,x-tx);if(!wet(tx+1,ty))edge=Math.min(edge,tx+1-x);if(!wet(tx,ty-1))edge=Math.min(edge,y-ty);if(!wet(tx,ty+1))edge=Math.min(edge,ty+1-y);const bank=Math.max(0,1-edge/.24+noise(x*8,y*8)*.24-.12);rr+=bank*26;gg+=bank*24;bb+=bank*16;if(edge>.08&&edge<.15){rr+=13;gg+=22;bb+=32;}}
   const variation=(noise(x*1.1,y*1.1)-.5)*24+(noise(x*5.5,y*5.5)-.5)*16+(hash(px,py)-.5)*13+(t==='water'?Math.sin(y*19+Math.sin(x*2.6)*1.3)*4:0);
   im.data[a]=rr/weight+variation;im.data[a+1]=gg/weight+variation;im.data[a+2]=bb/weight+variation;im.data[a+3]=255;
  }
  g.putImageData(im,0,0);ground=cv;return cv;
 }
 function sprite(c:CanvasRenderingContext2D,id:string,fallback:string,x:number,y:number,z:number,size:number,alpha=1,hit?:Intent){const im=images.get(id)?.complete&&images.get(id)?.naturalWidth?images.get(id):images.get(fallback);if(!im?.complete||!im.naturalWidth)return;
  const width=z*size,height=width*im.naturalHeight/im.naturalWidth;c.save();c.globalAlpha=alpha;c.fillStyle='#0b11157a';c.beginPath();c.ellipse(x,y,z*size*.30,z*.11,0,0,Math.PI*2);c.fill();const top=y-height+z*.12;c.drawImage(id==='rock'?crystalRockView(im):im,x-width/2,top,width,height);c.restore();if(hit)hits.push({x:x-width/2,y:top,w:width,h:height,foot:y,intent:hit});return top;
 }
 function renderScene(c:CanvasRenderingContext2D,w:number,height:number,mode:MapProjection['mode']){if(!s||!h)return;
  const large=mode==='world',small=mode==='mini',v=regionProjection(map,w,height,mode,large?heroMotion.point:s.hero,zoom*(w>800?.80:1)),z=v.sx,zh=v.sy,project=(p:FlPoint)=>regionTileCenter(v,p),gates=flCmGates(s),vis=regionVisibleTiles(v,3);
  if(large){projection=v;hits=[];}c.fillStyle='#152124';c.fillRect(0,0,w,height);c.imageSmoothingEnabled=large;const texture=terrainTexture();c.drawImage(texture,0,0,texture.width,texture.height,v.dx-v.camX*z,v.dy-v.camY*zh,map.width*z,map.height*zh);
  const scene:{y:number;draw:()=>void}[]=[],badges:(()=>void)[]=[];
  for(let y=vis.y0;y<vis.y1;y++)for(let x=vis.x0;x<vis.x1;x++){
   const p={x,y},d=cmRegionTileDecor(p,gates),r=regionTileRect(v,p),at=project(p);
   if(d.bridge)paintCmDeck(c,r,d.bridge,!large);
   if(d.locked){c.fillStyle='#121328ad';c.fillRect(r.x,r.y,r.w,r.h);}
   if(large){const art=cmTerrainSprite(p);if(art){if(d.trunk)paintCrystalGroundGlow(c,at.x,at.y,z,zh);scene.push({y:at.y,draw:()=>sprite(c,art.art,art.fallback,at.x,at.y+zh*.3,z,art.size,d.trunk&&dist(p,s!.hero)<=2?.66:art.alpha??1)});}}

  }
  const tr=intent??mission(),path=route(tr);
  c.fillStyle='#e1b65f';if(!small)for(const p of path.slice(0,large?15:100)){const a=project(p);c.beginPath();c.arc(a.x,a.y,Math.max(1,z*.085),0,Math.PI*2);c.fill();}
  const goal=intentId(mission());
  for(const o of refs){const a=project(o.p),can=available(o.id),isSite=!('kind'in o);
   if(!large){if(small&&o.id!==cmId('bastion')&&o.id!==goal)continue;if(!can&&o.id!==goal&&!isSite)continue;c.fillStyle=o.id===goal?'#ffd66d':'#e6d7c0';c.beginPath();c.arc(a.x,a.y,Math.max(2,z*.20),0,Math.PI*2);c.fill();continue;}
   if(a.x<-z*3||a.y<-z*3||a.x>w+z*3||a.y>height+z*3)continue;
   if(isSite){if(goal===o.id){scene.push({y:a.y,draw:()=>{c.strokeStyle='#ffd979';c.lineWidth=2;c.beginPath();c.ellipse(a.x,a.y,z*.30,zh*.24,0,0,7);c.stroke();c.fillStyle='#ffd979';c.font='bold '+Math.max(12,z*.58)+'px system-ui';c.textAlign='center';c.fillText('!',a.x,a.y-z*.35);}});}continue;}
   const art=cmObjectSprite(o.id,gates,(s.nodes[o.id]??0)>s.tick);if(!art||s.claimed.includes(o.id)&&o.kind!=='gate'&&o.kind!=='teleport')continue;
   if(art.art==='crystalCluster'||art.art==='crystalRelay'||art.art==='crystalGate')paintCrystalGroundGlow(c,a.x,a.y,z,zh,'azure',art.art==='crystalRelay'?1.2:1);else if(art.art==='mineWatch')paintCrystalGroundGlow(c,a.x,a.y,z,zh,'amber',1.55);scene.push({y:a.y,draw:()=>{const top=sprite(c,art.art,art.fallback,a.x,a.y+zh*.32,z,art.size,art.alpha??1,can?{kind:'object',id:o.id}:undefined);if(goal===o.id)badges.push(()=>paintCrystalGoalBadge(c,a.x,top??a.y-z*.8,z,w,height,!!intent));}});
  }
  for(const m of flCmAvailable(s)){const a=project(large?mobMotion.pointFor(m):m.p);if(!large){if(goal===m.id){c.fillStyle='#ff9b77';c.beginPath();c.arc(a.x,a.y,Math.max(2,z*.25),0,7);c.fill();}continue;}
   if(a.x<-z*3||a.y<-z*3||a.x>w+z*3||a.y>height+z*3)continue;const art=CM_MOB_ART[m.kind],size=art.size;
   scene.push({y:a.y,draw:()=>{const top=sprite(c,art.art,art.fallback,a.x,a.y+zh*.3,z,size,1,{kind:'mob',id:m.id})??a.y-z*size*.67;badges.push(()=>paintCrystalMobHp(c,a.x,top,z,size,m.hp/CM_MOBS[m.kind].hp,m.kind==='stoneTitan'));if(goal===m.id)badges.push(()=>paintCrystalGoalBadge(c,a.x,top-8,z,w,height,!!intent,'!'));if(goal===m.id){c.strokeStyle='#fbd075';c.lineWidth=2;c.beginPath();c.ellipse(a.x,a.y+zh*.2,z*.40,zh*.23,0,0,7);c.stroke();}}});
  }
  const hero=project(large?heroMotion.point:s.hero);if(large){scene.push({y:hero.y,draw:()=>{c.strokeStyle='#9eeaf1';c.lineWidth=2;c.beginPath();c.ellipse(hero.x,hero.y+zh*.18,z*.40,zh*.24,0,0,7);c.stroke();sprite(c,'hero','hero',hero.x,hero.y+zh*.3,z,1.55);if(h!.pet)sprite(c,'spirit','spirit',hero.x-z*.65,hero.y+zh*.35,z,.82);}});scene.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());for(const draw of badges)draw();
   const ent=s.mobs.find(m=>m.kind==='stoneTitan');if(ent?.pending){for(const cell of ent.pending.cells){const r=regionTileRect(v,cell);c.fillStyle='#df4b3766';c.strokeStyle='#ffe0a2';c.lineWidth=2;c.fillRect(r.x,r.y,r.w,r.h);c.strokeRect(r.x,r.y,r.w,r.h);}}
  }else{c.fillStyle='#85ecff';c.strokeStyle='#101820';c.lineWidth=1.5;c.beginPath();c.arc(hero.x,hero.y,Math.max(3,z*.3),0,7);c.fill();c.stroke();}
  if(mode==='map'&&z>=5){c.font='bold 10px system-ui';c.textAlign='center';const labels=regionMapLabels(map.sites.map(o=>({id:o.id,p:o.p,text:label(o),priority:1})),project,t=>c.measureText(t).width,w,height,10);c.fillStyle='#f2e4c8';c.strokeStyle='#182322';c.lineWidth=3;for(const l of labels){c.strokeText(l.text,l.x,l.y);c.fillText(l.text,l.x,l.y);}}
 }
 function size(c:HTMLCanvasElement){const w=Math.max(1,Math.round(c.clientWidth)),height=Math.max(1,Math.round(c.clientHeight));if(c.width!==w||c.height!==height){c.width=w;c.height=height;}return {w,height};}
 function render(snap=false){if(!s||!h||!current)return;const stage=el('Stage').getBoundingClientRect(),rr=root.getBoundingClientRect();root.style.setProperty('--fl-controls-bottom',Math.max(0,rr.bottom-stage.bottom)+'px');const now=performance.now();heroMotion.sync(s.hero,now,snap||paused||!!panel||reduced.matches);mobMotion.sync(flCmAvailable(s),now,snap||paused||!!panel||reduced.matches);const {w,height}=size(canvas);renderScene(ctx,w,height,'world');const ms=size(mini);renderScene(mctx,ms.w,ms.height,'mini');
  const max=flMaxHp(h),quest=CM_STORY[s.stage],grotto=trackGrotto?flCmGrottoGoal(s):null,ent=s.mobs.find(m=>m.kind==='stoneTitan');
  el('Title').textContent=F('Кристальные шахты','Crystal Mines')+' · '+F('Ур. ','Lv. ')+flLevel(h);el('Subtitle').textContent=F('Забытые земли · III глава','Forgotten Lands · Chapter III');
  el('Hp').innerHTML='<b>♥ '+Math.ceil(h.hp)+' / '+max+'</b><div style="height:7px;background:#481f24;border-radius:5px"><div style="width:'+100*Math.max(0,h.hp)/max+'%;height:100%;background:#d85d58;border-radius:5px"></div></div>';
  el('Money').textContent='◉ '+h.gold+' · ◆ '+h.crystals+' · ✦ '+h.souls+' · '+F('Руда ','Ore ')+h.ore;
  el('WeaponsHud').textContent=h.slots.slice(0,h.unlockedSlots).map(x=>x?label(FL_WEAPONS[x]):'—').join(' · ')+(h.pet?' · '+F('Питомец','Pet'):'');
  el('Alert').textContent=saveFailed?F('Сохранение не записано. Проверь вкладку.','Save not written. Check other tab.'):ent?.pending?F(TITAN_PATTERNS[ent.pending.id].ru,TITAN_PATTERNS[ent.pending.id].en)+' · '+(ent.cycle!%2===1?F('Можно прервать','Interruptible'):F('Под защитой','Armored'))+' · '+(ent.pending.left*TICK/1000).toFixed(1)+'s':s.raidActive?F('Нападение · ','Raid · ')+Math.ceil(s.bastionHp)+'/'+s.bastionMax:'';
  el('QuestTitle').textContent=grotto?F('Тайна грота','Grotto secret'):quest?F(quest.ru,quest.en)+' · '+(s.stage+1)+'/5':F('Кристальные шахты освобождены','Crystal Mines liberated');
  const targetGoal=mission(),targetRef=targetGoal?find(targetGoal.id):undefined,targetMob=targetGoal?.kind==='mob'?s.mobs.find(m=>m.id===targetGoal.id):undefined;
  const liveGoal=targetMob?F('Победи: ','Defeat: ')+mobLabel(targetMob.kind):targetRef?F(targetGoal?.id===cmId('keeper')?'Поговори: ':'Цель: ',targetGoal?.id===cmId('keeper')?'Speak to: ':'Goal: ')+label(targetRef):'';
  el('QuestText').textContent=(liveGoal||(!quest&&!grotto?F('Третий слот открыт. Исследуй шахты.','Third slot unlocked. Explore the mines.'):grotto?F('Исследуй грот','Explore the grotto'):F(quest?.descRu??'',quest?.descEn??'')))+(s.stage===2&&!grotto?' · '+F('Пробы: ','Samples: ')+['ore1','ore2','ore3'].filter(k=>(s!.nodes[cmId(k)]??0)>0).length+'/3':'');
  el('Guide').textContent=quest||grotto?F('К цели','Guide'):F('Карта','Map');el('Guide').setAttribute('aria-label',quest||grotto?F('К текущей цели','Track objective')+(liveGoal?' · '+liveGoal:''):F('Открыть карту','Open map'));el('Marker').textContent=holding?F('Стоять','Hold'):intent?F('Маршрут','Route')+' · '+route(intent).length:F('Коснись цели','Tap a target');
  el('Pause').textContent=paused?'▶':'Ⅱ';el('Pause').setAttribute('aria-label',paused?F('Продолжить','Resume'):F('Пауза','Pause'));el('Pause').setAttribute('aria-pressed',String(paused));
  const texts:Record<string,[string,string]>={Attack:['Атака','Attack'],Dodge:['Рывок','Dash'],Hold:['Стоять','Hold'],Interact:['Действие','Interact'],Potion:['Зелье','Potion'],Ability:['Круг','Circle'],Return:['Возврат','Return']};for(const [k,t] of Object.entries(texts)){const e=el<HTMLButtonElement>(k);e.textContent=(k==='Interact'?F('Действ.','Interact'):F(...t))+(k==='Potion'?' '+h.pots:k==='Dodge'&&h.dodgeCd?' '+Math.ceil(h.dodgeCd*TICK/1000):'');e.setAttribute('aria-label',F(...t));e.title=F(...t);}
  el<HTMLButtonElement>('Dodge').disabled=h.dodgeCd>0;el<HTMLButtonElement>('Potion').disabled=h.pots<=0||h.hp>=max;el<HTMLButtonElement>('Ability').disabled=h.abilityCd>0||!h.abilityUnlocked&&h.shards<1;el<HTMLButtonElement>('Return').disabled=h.returnCd>0||!s.claimed.includes(cmId('portal'));el<HTMLButtonElement>('Interact').disabled=!nearest();el('Hold').setAttribute('aria-pressed',String(holding));
  if(performance.now()>messageUntil)el('Toast').textContent='';const newStage=el('Stage').getBoundingClientRect();root.style.setProperty('--fl-controls-bottom',Math.max(0,root.getBoundingClientRect().bottom-newStage.bottom)+'px');
 }
 const sections:Record<Exclude<Section,''>,[string,string]>={journal:['Задания','Quests'],gear:['Оружие','Gear'],stats:['Статы','Stats'],base:['Дозор','Watch'],map:['Карта','Map'],regions:['Мир','World']};
 function renderPanel(){if(!s||!h||!panel)return;
  el('PanelTitle').textContent=F(...sections[panel]);const b=(a:string,title:string,sub='',disabled=false)=>'<button data-act="'+a+'" '+(disabled?'disabled':'')+'><span>'+title+'<small>'+sub+'</small></span><span>›</span></button>';
  const rows=(v:string)=>'<div class="flRows">'+v+'</div>';
  if(panel==='journal'){body.innerHTML=CM_STORY.map((q,i)=>'<article><b>'+(i<s!.stage?'✓ ':i===s!.stage?'➤ ':'◌ ')+F(q.ru,q.en)+'</b><small>'+F(q.descRu,q.descEn)+'</small></article>').join('')+rows(b('guide',F('К текущей цели','Track objective'),'',s.completed));const side=flCmGrottoGoal(s);if(side){body.innerHTML+='<article><b>'+F('Дополнительное задание: тайна грота','Optional quest: Grotto secret')+'</b><small>'+F('Исследуй грот в удобное время. Не требуется для продвижения по сюжету.','Explore when convenient. Not required for story progression.')+'</small></article>'+rows(b('grottoguide',F('К цели грота','Track grotto')));}else if(s.claimed.includes(cmId('secretChest')))body.innerHTML+='<article>✓ '+F('Тайна грота раскрыта','Grotto secret completed')+'</article>';}
  if(panel==='gear'){
   const shop=nearby(cmId('merchant'),2);body.innerHTML='<article><b>'+F('Торговец','Merchant')+'</b><small>'+F('Покупки и улучшения рядом с торговцем.','Buy and upgrade near the merchant.')+'</small></article>'+rows(b('merchant',F('К торговцу','To merchant'))+b('buy:potion',F('Зелье · 18 золота','Potion · 18 gold'),'',!shop||h.gold<18||h.pots>=9)+Object.entries(FL_WEAPONS).map(([id,w])=>{const wid=id as FlWeaponId,owned=h!.owned.includes(wid),d=flWeaponDisplay(h!,wid,F);return '<article data-weapon-guide="'+id+'"><b>'+label(w)+' · '+F('ур. ','lv. ')+h!.weaponLevels[wid]+' · '+d.status+'</b><small>'+d.detail+'</small><small>'+d.role+'</small>'+(owned?b('upgrade:'+id,h!.weaponLevels[wid]>=5?F('Макс. уровень','Max level'):F('Улучшить · ','Upgrade · ')+h!.weaponLevels[wid]*4+' ◆',d.upgrade,!shop||h!.weaponLevels[wid]>=5||h!.crystals<h!.weaponLevels[wid]*4)+Array.from({length:h!.unlockedSlots},(_,i)=>b('equip:'+i+':'+id,F('В слот ','Equip slot ')+(i+1),h!.slots[i]===wid?'✓':'',h!.slots.includes(wid)) ).join(''):b('buy:'+id,F('Купить · ','Buy · ')+w.price+' ◉ / '+w.ore+' ▧','',!shop||h!.gold<w.price||h!.ore<w.ore))+'</article>';}).join('')+Object.entries(FL_GEAR).map(([id,g])=>'<article data-gear-guide="'+id+'">'+b('buy:'+id,label(g)+' +'+g.amount+' '+F(...FL_STATS[g.stat])+' · '+g.price+' ◉',h!.gear.includes(id as FlGear)?F('Куплено','Owned'):'',!shop||h!.gear.includes(id as FlGear)||h!.gold<g.price)+'<small>'+flGearDisplay(h!,id as FlGear,F)+'</small></article>').join(''));
   if(h.pet){body.innerHTML+='<article><b>'+F('Питомец: лесной дух','Pet: forest wisp')+'</b><small>'+F('Снаряжение питомца у торговца.','Pet equipment at merchant.')+'</small></article>'+rows(Object.entries(FL_PET_GEAR).map(([id,g])=>b('pet:'+id,F(g.ru,g.en),h!.pet!.gear===id?'✓':'',!shop||h!.pet!.gear===id)+b('petup:'+id,F('Улучшить · 8 кристаллов','Upgrade · 8 crystals'),'',!shop||h!.pet!.gear!==id||h!.pet!.upgrades.includes(id as FlPetGear)||h!.crystals<8)).join(''));}
  }
  if(panel==='stats')body.innerHTML='<article><b>'+F('Уровень ','Level ')+flLevel(h)+' · XP '+h.xp+'</b></article>'+rows(Object.entries(FL_STATS).map(([k,t])=>b('stat:'+k,F(...t)+' · '+flEffective(h!,k as FlStat),k==='lifesteal'?F('Закрыто','Locked'):F('+1 за 5 душ','+1 for 5 souls'),k==='lifesteal'||h!.souls<5)).join(''));
  if(panel==='base'){const near=nearby(cmId('bastion'));body.innerHTML='<article><b>'+F('Шахтёрский дозор','Mine Watch')+' · '+Math.ceil(s.bastionHp)+'/'+s.bastionMax+'</b><small>'+F('Дозорные нападения доступны после победы над Титаном.','Patrol raids unlock after defeating the Titan.')+'</small></article>'+rows(b('basego',F('К дозору','Go to watch'))+(['hp','armor','towers','guards'] as const).map((k,i)=>b('fort:'+k,F(['Здоровье','Броня','Башни','Стражи'][i],['Health','Armor','Towers','Guards'][i])+' · '+s!.fort[k],(70+s!.fort[k]*35)+' ◉ / 1 '+F('руда','ore'),!near||s!.fort[k]>=3||h!.gold<70+s!.fort[k]*35||h!.ore<1)).join('')+b('fort:autoRepair',F('Авторемонт','Auto repair'),s.fort.autoRepair?'✓':'',!near)+b('patrol',F('Начать дозор','Start patrol'),F('Побед: ','Wins: ')+s.patrolRaids,!near||!s.completed||s.raidActive));}
  if(panel==='regions')body.innerHTML='<article><b>✓ '+F('Зелёные земли','Green Lands')+'</b></article><article><b>✓ '+F('Мёртвый лес','Dead Forest')+'</b></article><article><b>➤ '+F('Кристальные шахты','Crystal Mines')+'</b><small>'+F('Каменный титан · третий слот оружия','Stone Titan · third weapon slot')+'</small></article>'+rows(b('home',F('К точке перехода','Go to crossing'))+b('travel',F('Вернуться в Мёртвый лес','Return to Dead Forest'),F('Прогресс шахт сохранится','Mines progress is preserved'),flCrystalMinesLeaveStatus(s)!=='ready'))+['Проклятые болота','Ледяные горы','Огненные земли','Земли хаоса'].map((x,i)=>'<article>🔒 '+F(x,['Cursed Marsh','Frost Mountains','Fire Lands','Chaos Lands'][i])+'</article>').join('');
  if(panel==='map'){body.innerHTML='<canvas class="flMap" id="cmMapCanvas"></canvas><article>'+F('Выбери клетку на карте. Мосты и ворота соответствуют реальным путям.','Select a tile. Bridges and gates match real paths.')+'</article>';const m=el<HTMLCanvasElement>('MapCanvas'),r=m.getBoundingClientRect();m.width=Math.max(1,Math.round(r.width));m.height=Math.max(1,Math.round(r.height));renderScene(m.getContext('2d')!,m.width,m.height,'map');m.onclick=e=>{if(!s)return;const r=m.getBoundingClientRect(),cs=getComputedStyle(m),l=parseFloat(cs.borderLeftWidth)||0,t=parseFloat(cs.borderTopWidth)||0,rr=parseFloat(cs.borderRightWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0;const p=regionClientTile(regionProjection(map,m.width,m.height,'map',s.hero),{left:r.left+l,top:r.top+t,width:r.width-l-rr,height:r.height-t-bb},e.clientX,e.clientY);if(p&&map.walkable(p,flCmGates(s))){openPanel('');setIntent({kind:'ground',p});}};}
 }
 function openPanel(p:Section){if(!!panel!==!!p)frameClock.reset(performance.now(),paused||!!p);panel=p;resetInput();panelEl.hidden=!p;mini.setAttribute('aria-expanded',String(p==='map'));root.querySelectorAll<HTMLButtonElement>('nav button').forEach(b=>{b.dataset.active=String(b.dataset.panel===p);b.setAttribute('aria-pressed',String(b.dataset.panel===p));});if(p)renderPanel();else canvas.focus();}
 body.onclick=e=>{const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');if(!btn||btn.disabled||!s||!h)return;const [a,v,n]=btn.dataset.act!.split(':');const value=btn.dataset.act!.slice(a.length+1);let ok=false;
  if(a==='guide'){trackGrotto=false;openPanel('');setIntent(mission());return;}
  if(a==='grottoguide'){trackGrotto=true;openPanel('');setIntent(mission());return;}
  if(a==='merchant'||a==='basego'||a==='home'){openPanel('');setIntent(a==='home'?{kind:'ground',p:map.home}:{kind:'object',id:cmId(a==='merchant'?'merchant':'bastion')});return;}
  if(a==='travel'){if(callbacks.leave(s,h)){stop();return;}toast(F('Не удалось перейти. Сохранение не изменено.','Travel failed. Save not changed.'));return;}
  if(a==='buy')ok=flCmBuy(s,h,v as FlWeaponId|FlGear|'potion'|'repair');
  if(a==='upgrade')ok=flCmUpgrade(s,h,v as FlWeaponId);
  if(a==='equip')ok=flCmEquip(h,Number(v),n as FlWeaponId);
  if(a==='stat')ok=flCmSpendSoul(h,v as FlStat);
  if(a==='fort')ok=flCmFortify(s,h,v as 'hp'|'armor'|'towers'|'guards'|'autoRepair');
  if(a==='patrol')ok=flCmStartRaid(s);
  if(a==='pet'&&h.pet){const prev=h.pet;h.pet=flPetEquip(h.pet,v as FlPetGear,nearby(cmId('merchant'),2));ok=h.pet!==prev;}
  if(a==='petup'){const r=flPetUpgrade(h.pet,v as FlPetGear,h.crystals,nearby(cmId('merchant'),2));if(r.ok){h.pet=r.pet;h.crystals=r.crystals;ok=true;}}
  if(ok){save();renderPanel();render();}
 };
 click('Guide',()=>{if(!s)return;if(s.completed&&!(trackGrotto&&flCmGrottoGoal(s)))openPanel('map');else setIntent(mission());});
 click('PanelClose',()=>openPanel(''));click('Attack',attack);click('Dodge',dash);click('Hold',()=>{holding=!holding;intent=null;resetInput();render();});click('Interact',()=>{const o=nearest();if(o)interact(o.id);render();});click('Potion',()=>{if(h&&flCmPotion(h))save();render();});click('Ability',()=>{if(s&&h&&flCmAbility(s,h))save();render();});click('Return',()=>{if(s&&h&&flCmReturn(s,h)){setIntent(null);heroMotion.reset(s.hero);save();}render();});
 click('Pause',()=>{paused=!paused;frameClock.reset(performance.now(),paused||!!panel);resetInput();render();});click('Back',()=>{if(!s||!h)return;if(!callbacks.close(s,h)){saveFailed=true;paused=true;resetInput();toast(F('Сохранение не записано. Прогресс остаётся открыт.','Save not written. Progress remains open.'));render();return;}stop();});
 mini.onclick=()=>openPanel(panel==='map'?'':'map');mini.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPanel('map');}};
 root.querySelectorAll<HTMLButtonElement>('nav button').forEach(b=>b.onclick=()=>openPanel(panel===b.dataset.panel?'':b.dataset.panel as Section));
 root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(b=>{const [x,y]=b.dataset.dir!.split(',').map(Number);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);manual={x,y};moveTick(manual);render();};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{manual={x:0,y:0};};b.onclick=e=>{if(!e.detail){moveTick({x,y});render();}};});
 const stick=el<HTMLButtonElement>('Stick');let stickOn=false;const steer=(e:PointerEvent)=>{const r=el('Dpad').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;manual=axis(x,y);stick.style.transform='translate('+Math.max(-16,Math.min(16,x))+'px,'+Math.max(-14,Math.min(14,y))+'px)';};stick.onpointerdown=e=>{e.preventDefault();stickOn=true;stick.setPointerCapture(e.pointerId);steer(e);};stick.onpointermove=e=>{if(stickOn)steer(e);};stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=()=>{stickOn=false;manual={x:0,y:0};stick.style.transform='';};
 function tap(x:number,y:number){if(!s||!projection)return;const r=canvas.getBoundingClientRect(),cx=(x-r.left)*canvas.width/r.width,cy=(y-r.top)*canvas.height/r.height,hit=hits.filter(v=>cx>=v.x&&cy>=v.y&&cx<=v.x+v.w&&cy<=v.y+v.h).sort((a,b)=>b.foot-a.foot)[0];if(hit){setIntent(hit.intent);return;}const p=regionClientTile(projection,r,x,y);if(!p)return;
  const m=flCmAvailable(s).filter(m=>dist(m.p,p)<=1).sort((a,b)=>dist(a.p,p)-dist(b.p,p))[0];if(m&&dist(m.p,p)===0){setIntent({kind:'mob',id:m.id});return;}
  const o=refs.find(o=>dist(o.p,p)===0&&available(o.id));if(o){setIntent({kind:'object',id:o.id});return;}
  if(map.walkable(p,flCmGates(s)))setIntent({kind:'ground',p});
 }
 canvas.onpointerdown=e=>{if(!current||panel)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){const [a,b]=[...touches.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:zoom};joy=null;el('FloatingJoy').hidden=true;return;}
  joy={id:e.pointerId,x:e.clientX,y:e.clientY,far:false,dx:0,dy:0};};
 canvas.onpointermove=e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&touches.size===2){const [a,b]=[...touches.values()];zoom=Math.max(.7,Math.min(1.65,pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(10,pinch.d)));return;}
  if(!joy||joy.id!==e.pointerId)return;joy.dx=e.clientX-joy.x;joy.dy=e.clientY-joy.y;if(Math.hypot(joy.dx,joy.dy)>12){joy.far=true;const elj=el('FloatingJoy'),r=canvas.getBoundingClientRect();elj.hidden=false;elj.style.left=joy.x-r.left+'px';elj.style.top=joy.y-r.top+'px';const i=elj.querySelector('i')!;i.style.transform='translate(-50%,-50%) translate('+Math.max(-25,Math.min(25,joy.dx))+'px,'+Math.max(-25,Math.min(25,joy.dy))+'px)';}};
 function end(e:PointerEvent){touches.delete(e.pointerId);if(pinch){if(!touches.size)pinch=null;return;}if(joy?.id===e.pointerId){if(e.type==='pointerup'&&!joy.far)tap(e.clientX,e.clientY);joy=null;el('FloatingJoy').hidden=true;}}
 canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end;canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.7,Math.min(1.65,zoom*Math.exp(-e.deltaY*.0015)));render();};
 document.addEventListener('keydown',e=>{if(!current)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(panel)openPanel('');else el<HTMLButtonElement>('Back').click();return;}if(e.target===mini&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)openPanel('map');return;}if(e.target instanceof HTMLButtonElement&&(e.key===' '||e.key==='Enter'))return;if(panel)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(dirs[k]){e.preventDefault();e.stopImmediatePropagation();keys.add(k);moveTick(currentAxis());render();}else if([' ','q','e','f','r'].includes(k)){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(k===' ')dash();if(k==='q')attack();if(k==='e')el<HTMLButtonElement>('Interact').click();if(k==='f')el<HTMLButtonElement>('Hold').click();if(k==='r')el<HTMLButtonElement>('Ability').click();}},true);
 document.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key),true);window.addEventListener('blur',resetInput);window.addEventListener('pagehide',()=>{if(current)save();});document.addEventListener('visibilitychange',()=>{if(current&&document.hidden){save();paused=true;frameClock.reset(performance.now(),true);resetInput();}});
 function frame(now:number){if(!current)return;const n=frameClock.steps(now,paused||!!panel);if(n){for(let i=0;i<n&&!paused&&!panel&&current;i++)advance();render(n>1);lastPaint=now;}else if(s&&!paused&&!panel&&!reduced.matches&&now-lastPaint>=1000/30&&(heroMotion.needsFrame||projection&&mobMotion.needsFrame(projection.camX,projection.camY,projection.w/projection.sx,projection.h/projection.sy))){heroMotion.sample(now);mobMotion.sample(now);renderScene(ctx,canvas.width,canvas.height,'world');lastPaint=now;}raf=requestAnimationFrame(frame);}
 function stop(){current=false;root.hidden=true;root.remove();mobMotion.clear();cancelAnimationFrame(raf);resetInput();intent=null;panel='';s=null;h=null;}
 function refreshStaticLabels(){el('Back').setAttribute('aria-label',F('В главное меню','Main menu'));el('PanelClose').setAttribute('aria-label',F('Закрыть','Close'));mini.setAttribute('aria-label',F('Карта','Map'));canvas.setAttribute('aria-label',F('Кристальные шахты','Crystal Mines'));root.setAttribute('aria-label',F('Кристальные шахты','Crystal Mines'));el('Stick').setAttribute('aria-label',F('Джойстик движения','Movement joystick'));root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(b=>{const names:Record<string,[string,string]>={'0,-1':['Вверх','Move up'],'0,1':['Вниз','Move down'],'-1,0':['Влево','Move left'],'1,0':['Вправо','Move right']};b.setAttribute('aria-label',F(...names[b.dataset.dir!]));});root.querySelectorAll<HTMLButtonElement>('nav button').forEach(b=>{const k=b.dataset.panel as Exclude<Section,''>;b.textContent=F(...sections[k]);b.setAttribute('aria-label',F(...sections[k]));});}
 window.addEventListener('lb-language-change',()=>{if(current){refreshStaticLabels();render();if(panel)renderPanel();}});
 function start(local:FlCrystalMinesCombatSnapshot,hero:FlCmHero){if(!root.isConnected)document.body.append(root);s=local;h=hero;heroMotion.reset(s.hero);mobMotion.clear();current=true;trackGrotto=false;root.hidden=false;paused=false;holding=false;zoom=1;intent=null;previewKey='';frameClock.reset(performance.now());moveAt=0;saveFailed=false;resetInput();openPanel('');refreshStaticLabels();canvas.focus();render();raf=requestAnimationFrame(frame);}
 return {start,stop,active:()=>current,snapshot:()=>s&&h?JSON.parse(JSON.stringify({local:s,hero:h})) as {local:FlCrystalMinesCombatSnapshot;hero:FlCmHero}:null};
}
