import {regionalShopStatus} from './forgottenRegionalShop';
import {installRegionalTouchControls} from './forgottenRegionalTouch';
import {chaosContractGuide} from '../../core/src/forgottenChaosContractGuide';
import {FL_CHAOS_LANDMARKS} from '../../core/src/forgottenChaosLandsLandmarks';
import {renderChaosChronicle} from './forgottenChaosChronicle';
import {CHAOS_CATALOG_READY,CHAOS_CONTRACTS,CHAOS_CONTRACT_BY_ID,chaosContractAccept,chaosContractBoard,chaosContractCancel,chaosContractClaim,chaosContractProgress,chaosContractObjectiveText} from '../../core/src/forgottenChaosLandsContracts';
import {createRebirthPanel,type RebirthPreview,type RebirthSummary} from './forgottenRebirthUi';
import type {FlRebirthBoon,FlRebirthConfirm} from '../../core/src/forgottenRebirthWorld';
import {renderHealthHud,renderPauseButton} from './forgottenHudStatus';
import {FL_LIFESTEAL_MAX_STAT,flCanSpendLifesteal} from '../../core/src/forgottenCombatRules';
import {ForgottenFrameClock} from './forgottenFrameClock';
import {paintCrystalGoalBadge,paintCrystalMobHp} from './forgottenCrystalLighting';
import {CHAOS_LANDS_MAP as map,type ChaosLandsObjectId,type ChaosLandsSpecies,type ChaosLandsGate} from '../../core/src/forgottenChaosLandsMap';
import {CHAOS_MOBS,chaosId,flChaosGates,flChaosGrid,flChaosMove,flChaosPath,flChaosStep,flChaosDash,flChaosAvailable,flChaosPotion,flChaosAbility,flChaosInteractResource,flChaosEquip,flChaosBuy,flChaosUpgrade,flChaosSpendSoul,flChaosReturn,flChaosStartRaid,flChaosFortify,flChaosLandsLeaveStatus,type FlChaosHero,type FlChaosLandsCombatSnapshot} from '../../core/src/forgottenChaosLandsCombat';
import {chaosHudModel,chaosGoalLabel} from './forgottenChaosHud';
import {CHAOS_STORY,flChaosMissionGoal,flChaosOptionalGoal,flChaosMissionMobAllowed,flChaosMissionPlan,flChaosIsMissionId} from '../../core/src/forgottenChaosLandsMissions';
import {GOD_PATTERNS,godArena} from '../../core/src/forgottenChaosLandsBoss';
import {FL_WEAPONS,FL_GEAR,FL_STATS,flLevel,flEffective,flMoveInterval,flMaxHp,type FlPoint,type FlWeaponId,type FlGear,type FlStat} from '../../core/src/forgottenLands';
import {flWeaponDisplay,flGearDisplay,flEarnedLegendaryCard,flWeaponProgress} from './forgottenGearDisplay';
import {flGridDistance as dist,flGridCombatReach} from '../../core/src/forgottenRegionalCombat';
import {FL_PET_GEAR,flPetEquip,flPetUpgrade,type FlPetGear} from '../../core/src/forgottenPetEquipment';
import {regionProjection,regionTileCenter,regionTileRect,regionVisibleTiles,regionClientTile,type MapProjection} from './forgottenMapProjection';
import {regionMapLabels} from './forgottenRegionDecor';
import {FORGOTTEN_ART} from './forgottenArt';
import {CHAOS_LANDS_ART} from './forgottenChaosLandsArt';
import {CHAOS_MOB_ART,chaosRegionTileDecor,chaosTerrainSprite,chaosMapOnlySite,chaosObjectSprite,chaosSiteSprite,paintChaosDeck} from './forgottenChaosRenderData';
import {ForgottenStepMotion} from './forgottenMotion';
import {ForgottenMobMotion} from './forgottenMobMotion';
type Intent={kind:'ground';p:FlPoint}|{kind:'object'|'site'|'mob';id:ChaosLandsObjectId};
type Section=''|'contracts'|'journal'|'gear'|'stats'|'base'|'map'|'regions'|'passport';
type Callback={passport?:(s:FlChaosLandsCombatSnapshot,h:FlChaosHero)=>string;cycle?:()=>string;lifestealUnlocked:()=>boolean;rebirthEligible:()=>boolean;rebirthPreview:(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,boon:FlRebirthBoon)=>RebirthPreview|null;rebirthConfirm:(capture:FlRebirthConfirm)=>boolean;rebirthSummary:()=>RebirthSummary;save:(s:FlChaosLandsCombatSnapshot,h:FlChaosHero)=>boolean;leave:(s:FlChaosLandsCombatSnapshot,h:FlChaosHero)=>boolean;close:(s:FlChaosLandsCombatSnapshot,h:FlChaosHero)=>boolean};
const TICK=135;
const mobNames:Record<ChaosLandsSpecies,[string,string]>={riftHound:['Гончая разлома','Rift hound'],voidBoar:['Кабан пустоты','Void boar'],chaosWisp:['Дух хаоса','Chaos wisp'],chaosBandit:['Разбойник хаоса','Chaos bandit'],chaosRare:['Редкий зверь хаоса','Rare chaos beast'],riftWarden:['Страж разлома','Rift warden'],chaosGuardian:['Страж хаоса','Chaos guardian'],chaosGod:['Бог Хаоса','Chaos God']};
const refs=[...map.objects,...map.sites],find=(id:ChaosLandsObjectId)=>refs.find(o=>o.id===id);
const axis=(dx:number,dy:number)=>Math.max(Math.abs(dx),Math.abs(dy))<8?{x:0,y:0}:Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
const dirs:Record<string,[number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]};
export function createChaosLandsView(template:HTMLElement,css:string,F:(ru:string,en:string)=>string,callbacks:Callback){
 const root=template.cloneNode(true) as HTMLElement;root.id='chaosWorld';root.innerHTML=template.innerHTML.replace(/(["#])fl([A-Z])/g,'$1chaos$2');root.hidden=true;root.setAttribute('data-no-translate','');root.querySelector('[data-panel=contracts]')?.remove();
 const style=document.createElement('style');style.textContent=css.replace(/#fl([A-Z])/g,'#chaos$1')+'#chaosWorld{background:#201c36}#chaosStage{background:#231a40}#chaosPanelBody .flMap{aspect-ratio:58/42;box-sizing:border-box}#chaosHead{background:#35284a}#chaosQuest{background:#372850}#chaosToast{top:clamp(120px,27vh,180px);background:#39284cdc;border-radius:5px;width:max-content;max-width:90%;margin:auto;padding:4px 8px}#chaosToast:empty{display:none}#chaosAlert{grid-column:1/-1;color:#cdb4ff}#chaosPanel [data-rebirth-stats]{display:grid;gap:4px;margin:6px 0}#chaosPanel [data-rebirth-stats]>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;padding:5px;border:1px solid #8d7194;border-radius:5px}#chaosPanel [data-rebirth-stats]>div small{grid-column:1/-1;margin:0}#chaosPanel [data-act^="rebirth:"]{white-space:normal;overflow-wrap:anywhere}#chaosPanel [data-act^="rebirth:"][aria-pressed=true]{outline:2px solid #c6a9e7;outline-offset:-2px}';document.head.append(style);
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#chaos'+id)!;
 el('QuestText').setAttribute('role','status');el('QuestText').setAttribute('aria-live','polite');el('QuestText').setAttribute('aria-atomic','true');
 const canvas=el<HTMLCanvasElement>('Canvas'),mini=el<HTMLCanvasElement>('Mini'),ctx=canvas.getContext('2d')!,mctx=mini.getContext('2d')!,panelEl=el('Panel'),body=el('PanelBody'),fx=el<HTMLCanvasElement>('Fx');
 const images=new Map<string,HTMLImageElement>();for(const [k,v] of Object.entries({...FORGOTTEN_ART,...CHAOS_LANDS_ART})){if(v){const im=new Image();im.src=v;images.set(k,im);}}
 let lastPaint=0,hits:{x:number;y:number;w:number;h:number;foot:number;intent:Intent}[]=[];let s:FlChaosLandsCombatSnapshot|null=null,h:FlChaosHero|null=null,current=false,trackContract=false,trackSide=false,panel:Section='',paused=false,holding=false,intent:Intent|null=null,raf=0,moveAt=0,zoom=1,lastDir={x:1,y:0},projection:MapProjection|null=null,previewKey='',preview:FlPoint[]=[],messageUntil=0,saveFailed=false;
 const frameClock=new ForgottenFrameClock(TICK,3);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),heroMotion=new ForgottenStepMotion(),mobMotion=new ForgottenMobMotion();
 const keys=new Set<string>(),touches=new Map<number,{x:number;y:number}>();let joy:{id:number;x:number;y:number;far:boolean;dx:number;dy:number}|null=null,pinch:{d:number;z:number}|null=null,manual={x:0,y:0};
 const click=(id:string,fn:()=>void)=>el<HTMLButtonElement>(id).onclick=fn;
 const label=(o:{name:string;en:string})=>F(o.name,o.en);
 const mobLabel=(kind:ChaosLandsSpecies)=>F(...mobNames[kind].slice(0,2) as [string,string]);
 const toast=(v:string)=>{el('Toast').textContent=v;messageUntil=performance.now()+2200;};
 const save=()=>{if(!s||!h)return false;const ok=callbacks.save(s,h);saveFailed=!ok;return ok;};
 const rebirth=createRebirthPanel(F,{summary:callbacks.rebirthSummary,preview:boon=>s&&h?callbacks.rebirthPreview(s,h,boon):null,confirm:callbacks.rebirthConfirm,save});
 function resetInput(){keys.clear();manual={x:0,y:0};joy=null;touches.clear();pinch=null;el('FloatingJoy').hidden=true;regionalTouch.reset();}
 function target(i:Intent|null){if(!i||!s)return null;if(i.kind==='ground')return i.p;if(i.kind==='mob')return flChaosAvailable(s).find(m=>m.id===i.id)?.p??null;return find(i.id)?.p??null;}
 let missionKey='',goalMemo:{main:ReturnType<typeof flChaosMissionGoal>;shrine:ReturnType<typeof flChaosOptionalGoal>}={main:null,shrine:null};
 const goals=()=>{if(!s)return {main:null,shrine:null};const key=[s.stage,s.claimed.length,s.hero.x,s.hero.y,s.kills.riftWarden,s.kills.chaosGuardian,s.kills.chaosGod].join(':');if(key!==missionKey){missionKey=key;goalMemo={main:flChaosMissionGoal(s),shrine:flChaosOptionalGoal(s)};}return goalMemo;};
 const available=(id:ChaosLandsObjectId)=>{if(!s||chaosMapOnlySite(id)||(s.nodes[id]??0)>s.tick)return false;const o=find(id);if(o?.gate&&!flChaosGates(s).has(o.gate))return false;
 if(id===chaosId('keeper'))return !s.completed||CHAOS_CATALOG_READY;
 if(flChaosIsMissionId(id)){const g=goals(),ref=find(id);return Object.values(g).some(g=>g?.id===id&&g.kind!=='mob')||!!ref&&dist(s.hero,ref.p)<=1&&!!flChaosMissionPlan(s,id);}
 return !!o&&(!s.claimed.includes(id)||id===chaosId('portal'));};
 const intentId=(i:Intent|null)=>i&&i.kind!=='ground'?i.id:undefined;
 const activeContract=()=>CHAOS_CATALOG_READY&&s?.completed&&s.contracts.active?CHAOS_CONTRACT_BY_ID.get(s.contracts.active.id):undefined;
 let contractGuideKey='',contractGuideMemo:Intent|null=null;
 function contractGoal():Intent|null{
  if(!s||!h||!activeContract())return null;
  // Several HUD and paint paths ask for the same route every frame. Cache within a simulation tick,
  // invalidating on save/goal changes and resource/weapon state changes even while paused.
  const key=[s.tick,s.hero.x,s.hero.y,s.claimed.length,s.contracts.active?.id,Object.values(s.kills).join(','),h.ore,h.wood,h.slots.join(',')].join(':');
  if(key!==contractGuideKey){contractGuideKey=key;contractGuideMemo=chaosContractGuide(s,h);}
  return contractGuideMemo;
 }
 const mission=():Intent|null=>{const g=goals();return (trackContract?contractGoal():null)??(trackSide?g.shrine:null)??g.main;};
 const range=(i:Intent)=>i.kind==='mob'?Math.max(1,...h!.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)):i.kind==='ground'?0:1;
 function route(i:Intent|null){if(!s||!i)return [];const p=target(i);if(!p)return [];const k=[s.hero.x,s.hero.y,p.x,p.y,range(i),i.kind,s.stage,s.claimed.length].join(':');if(k!==previewKey){previewKey=k;preview=flChaosPath(s,p,range(i),i.kind==='mob');}return preview;}
 function setIntent(i:Intent|null){if(paused)frameClock.reset(performance.now(),!!panel);intent=i;holding=false;paused=false;previewKey='';}
 function nearby(id:ChaosLandsObjectId,n=1){const o=find(id);return !!s&&!!o&&dist(s.hero,o.p)<=n;}
 function interact(id:ChaosLandsObjectId){if(!s||!h)return false;if(CHAOS_CATALOG_READY&&s.completed&&id===chaosId('keeper')){if(trackContract&&activeContract()&&chaosContractClaim(s,h,s.contracts,id)){trackContract=false;save();toast(F('Контракт выполнен!','Contract completed!'));openPanel('contracts');return true;}openPanel('contracts');return true;}if(id===chaosId('merchant')){openPanel('gear');return true;}if(id===chaosId('bastion')){flChaosInteractResource(s,h,id,callbacks.lifestealUnlocked());save();openPanel('base');return true;}
 const old=s.stage,complete=s.completed;const ok=flChaosInteractResource(s,h,id,callbacks.lifestealUnlocked());if(ok){missionKey='';if(s.stage>old)toast(s.completed&&!complete?F('Бог Хаоса повержен. Открыт пятый слот оружия!','Chaos God defeated. Fifth weapon slot unlocked!'):F(CHAOS_STORY[old].dialogRu,CHAOS_STORY[old].dialogEn));if(trackSide&&!flChaosOptionalGoal(s)){trackSide=false;toast(F('Дополнительное задание выполнено!','Optional quest completed!'));}save();}else toast(F('Действие пока недоступно','Action not available yet'));return ok;
 }
 function nearest(){if(!s)return null;return refs.filter(o=>available(o.id)&&dist(s!.hero,o.p)<=1).sort((a,b)=>Number(b.id===intentId(mission()))-Number(a.id===intentId(mission()))||dist(s!.hero,a.p)-dist(s!.hero,b.p))[0]??null;}
 function attack(){if(!s)return;const m=flChaosAvailable(s).filter(m=>dist(s!.hero,m.p)<=8).sort((a,b)=>dist(s!.hero,a.p)-dist(s!.hero,b.p))[0];if(m){if(holding)intent=null;else setIntent({kind:'mob',id:m.id});}else toast(F('Рядом нет врага','No enemy nearby'));}
 function dash(){if(!s||!h||panel)return;const input=currentAxis(),d=input.x||input.y?input:lastDir;if(flChaosDash(s,h,d.x,d.y)){setIntent(null);moveAt=s.tick+flMoveInterval(h);heroMotion.reset(s.hero);save();render();}}
 function moveTick(d:FlPoint){if(!s||!h||s.tick<moveAt||!d.x&&!d.y)return;lastDir=d;setIntent(null);if(flChaosMove(s,{x:s.hero.x+d.x,y:s.hero.y+d.y}))moveAt=s.tick+flMoveInterval(h);}
 function currentAxis(){if(joy?.far)return axis(joy.dx,joy.dy);if(manual.x||manual.y)return manual;let x=0,y=0;for(const k of keys){const d=dirs[k];if(d){x+=d[0];y+=d[1];}}return x||y?Math.abs(x)>Math.abs(y)?{x:Math.sign(x),y:0}:{x:0,y:Math.sign(y)}:{x:0,y:0};}
 function advance(){if(!s||!h)return;const a=currentAxis();if(a.x||a.y)moveTick(a);
  else if(intent&&s.tick>=moveAt&&!holding){const p=target(intent);if(!p)intent=null;else{
   let reached=intent.kind==='mob'?flGridCombatReach(flChaosGrid(s),s.hero,p,range(intent)):dist(s.hero,p)<=range(intent);
   if(intent.kind==='mob'&&intent.id===chaosId('chaosGod')&&!godArena(s.hero))reached=false;
   if(reached){if(intent.kind==='object'||intent.kind==='site'){interact(intent.id);intent=null;}else if(intent.kind==='ground')intent=null;}
   else{const next=route(intent)[0];if(next){lastDir={x:next.x-s.hero.x,y:next.y-s.hero.y};flChaosMove(s,next);moveAt=s.tick+flMoveInterval(h);}else intent=null;}
  }}
  const deaths=h.deaths;flChaosStep(s,h,intent?.kind==='mob'?intent.id:undefined,callbacks.lifestealUnlocked(),callbacks.cycle?.()??'0');if(deaths!==h.deaths){intent=null;heroMotion.reset(s.hero);toast(F('Возвращение на рубеж','Returned to the refuge'));}
  if(s.tick%12===0)save();
 }
 let ground:HTMLCanvasElement|null=null;
 function terrainTexture(){
  if(ground)return ground;
  const n=26,cv=document.createElement('canvas');cv.width=map.width*n;cv.height=map.height*n;const g=cv.getContext('2d')!,im=g.createImageData(cv.width,cv.height);
  const colors:Record<string,number[]>={grass:[113,109,144],forest:[69,64,92],road:[188,177,200],water:[36,26,67],rock:[80,73,104],ruin:[128,114,143],bridge:[180,160,219],cliff:[80,73,104]};
  const hash=(x:number,y:number)=>{let v=Math.imul(x+77,374761393)+Math.imul(y+312,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
  const smooth=(v:number)=>v*v*(3-2*v),noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;};
  const tiles=Array.from({length:map.height},(_,y)=>Array.from({length:map.width},(_,x)=>map.terrain({x,y})));const tile=(x:number,y:number)=>tiles[Math.max(0,Math.min(map.height-1,y))][Math.max(0,Math.min(map.width-1,x))];
  for(let py=0;py<cv.height;py++)for(let px=0;px<cv.width;px++){
   const x=px/n,y=py/n,tx=Math.floor(x),ty=Math.floor(y),t=tile(tx,ty),a=(px+py*cv.width)*4;
   const warpX=x+(noise(x*1.8,y*1.8)-.5)*.3,warpY=y+(noise(x*1.8+11,y*1.8)-.5)*.3;
   let rr=0,gg=0,bb=0,weight=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const tt=tile(tx+dx,ty+dy),d=Math.hypot(warpX-(tx+dx+.5),warpY-(ty+dy+.5));if(d>1.15)continue;const w=Math.pow(1.15-d,2);const cc=colors[tt];rr+=cc[0]*w;gg+=cc[1]*w;bb+=cc[2]*w;weight+=w;}
   if(t==='water'||t==='bridge'){const cc=colors.water;rr=cc[0];gg=cc[1];bb=cc[2];weight=1;const wet=(tx:number,ty:number)=>['water','bridge'].includes(tile(tx,ty));let edge=1;if(!wet(tx-1,ty))edge=Math.min(edge,x-tx);if(!wet(tx+1,ty))edge=Math.min(edge,tx+1-x);if(!wet(tx,ty-1))edge=Math.min(edge,y-ty);if(!wet(tx,ty+1))edge=Math.min(edge,ty+1-y);const bank=Math.max(0,1-edge/.24+noise(x*8,y*8)*.24-.12);rr+=bank*26;gg+=bank*24;bb+=bank*16;if(edge>.08&&edge<.15){rr+=13;gg+=22;bb+=4;}}
   const variation=(noise(x*1.1,y*1.1)-.5)*24+(noise(x*5.5,y*5.5)-.5)*16+(hash(px,py)-.5)*13+(t==='water'?Math.sin(y*19+Math.sin(x*2.6)*1.3)*4:0);
   im.data[a]=rr/weight+variation;im.data[a+1]=gg/weight+variation;im.data[a+2]=bb/weight+variation;im.data[a+3]=255;
  }
  g.putImageData(im,0,0);ground=cv;return cv;
 }
 function sprite(c:CanvasRenderingContext2D,id:string,fallback:string,x:number,y:number,z:number,size:number,alpha=1,hit?:Intent){const im=images.get(id)?.complete&&images.get(id)?.naturalWidth?images.get(id):images.get(fallback);if(!im?.complete||!im.naturalWidth)return;
  const width=z*size,height=width*im.naturalHeight/im.naturalWidth;c.save();c.globalAlpha=alpha;c.fillStyle='#0b11157a';c.beginPath();c.ellipse(x,y,z*size*.30,z*.11,0,0,Math.PI*2);c.fill();const top=y-height+z*.12;c.drawImage(im,x-width/2,top,width,height);c.restore();if(hit)hits.push({x:x-width/2,y:top,w:width,h:height,foot:y,intent:hit});return top;
 }
 function renderScene(c:CanvasRenderingContext2D,w:number,height:number,mode:MapProjection['mode']){if(!s||!h)return;
  const large=mode==='world',small=mode==='mini',v=regionProjection(map,w,height,mode,large?heroMotion.point:s.hero,zoom*(w>800?.80:1)),z=v.sx,zh=v.sy,project=(p:FlPoint)=>regionTileCenter(v,p),gates=flChaosGates(s),vis=regionVisibleTiles(v,3);
  if(large){projection=v;hits=[];}c.fillStyle='#152124';c.fillRect(0,0,w,height);c.imageSmoothingEnabled=large;const texture=terrainTexture();c.drawImage(texture,0,0,texture.width,texture.height,v.dx-v.camX*z,v.dy-v.camY*zh,map.width*z,map.height*zh);
  const scene:{y:number;draw:()=>void}[]=[],badges:(()=>void)[]=[];
  for(let y=vis.y0;y<vis.y1;y++)for(let x=vis.x0;x<vis.x1;x++){
   const p={x,y},d=chaosRegionTileDecor(p,gates),r=regionTileRect(v,p),at=project(p);
   if(d.bridge.length)paintChaosDeck(c,r,d.bridge,!large);
   if(d.locked){c.fillStyle='#121328ad';c.fillRect(r.x,r.y,r.w,r.h);}
   if(large){const art=chaosTerrainSprite(p);if(art){scene.push({y:at.y,draw:()=>sprite(c,art.art,art.fallback,at.x,at.y+zh*.3,z,art.size,d.trunk&&dist(p,s!.hero)<=2?.66:art.alpha??1)});}}

  }
  const tr=intent??mission(),path=route(tr);
  c.fillStyle='#e1b65f';if(!small)for(const p of path.slice(0,large?15:100)){const a=project(p);c.beginPath();c.arc(a.x,a.y,Math.max(1,z*.085),0,Math.PI*2);c.fill();}
  const goal=intentId(mission());
  for(const o of refs){const a=project(o.p),can=available(o.id),isSite=!('kind'in o);
   if(!large){if(small&&o.id!==chaosId('bastion')&&o.id!==goal)continue;if(!can&&o.id!==goal&&!isSite)continue;c.fillStyle=o.id===goal?'#ffd66d':'#e6d7c0';c.beginPath();c.arc(a.x,a.y,Math.max(2,z*.20),0,Math.PI*2);c.fill();continue;}
   if(a.x<-z*3||a.y<-z*3||a.x>w+z*3||a.y>height+z*3)continue;
   if(isSite){const siteArt=chaosSiteSprite(o.id);if(siteArt)scene.push({y:a.y,draw:()=>sprite(c,siteArt.art,siteArt.fallback,a.x,a.y+zh*.25,z,siteArt.size,siteArt.alpha??1,can?{kind:'site',id:o.id}:undefined)});if(goal===o.id){scene.push({y:a.y,draw:()=>{c.strokeStyle='#ffd979';c.lineWidth=2;c.beginPath();c.ellipse(a.x,a.y,z*.30,zh*.24,0,0,7);c.stroke();c.fillStyle='#ffd979';c.font='bold '+Math.max(12,z*.58)+'px system-ui';c.textAlign='center';c.fillText('!',a.x,a.y-z*.35);}});}continue;}
   const art=chaosObjectSprite(o.id,gates,(s.nodes[o.id]??0)>s.tick);if(!art||s.claimed.includes(o.id)&&o.kind!=='gate'&&o.kind!=='teleport')continue;
   scene.push({y:a.y,draw:()=>{const top=sprite(c,art.art,art.fallback,a.x,a.y+zh*.32,z,art.size,art.alpha??1,can?{kind:'object',id:o.id}:undefined);if(goal===o.id)badges.push(()=>paintCrystalGoalBadge(c,a.x,top??a.y-z*.8,z,w,height,!!intent));}});
  }
  for(const m of flChaosAvailable(s)){const a=project(large?mobMotion.pointFor(m):m.p);if(!large){if(goal===m.id){c.fillStyle='#ff9b77';c.beginPath();c.arc(a.x,a.y,Math.max(2,z*.25),0,7);c.fill();}continue;}
   if(a.x<-z*3||a.y<-z*3||a.x>w+z*3||a.y>height+z*3)continue;const art=CHAOS_MOB_ART[m.kind],size=art.size;
   scene.push({y:a.y,draw:()=>{const top=sprite(c,art.art,art.fallback,a.x,a.y+zh*.3,z,size,1,{kind:'mob',id:m.id})??a.y-z*size*.67;badges.push(()=>paintCrystalMobHp(c,a.x,top,z,size,m.hp/CHAOS_MOBS[m.kind].hp,m.kind==='chaosGod'));if(goal===m.id)badges.push(()=>paintCrystalGoalBadge(c,a.x,top-8,z,w,height,!!intent,'!'));if(goal===m.id){c.strokeStyle='#fbd075';c.lineWidth=2;c.beginPath();c.ellipse(a.x,a.y+zh*.2,z*.40,zh*.23,0,0,7);c.stroke();}}});
  }
  const hero=project(large?heroMotion.point:s.hero);if(large){scene.push({y:hero.y,draw:()=>{c.strokeStyle='#9eeaf1';c.lineWidth=2;c.beginPath();c.ellipse(hero.x,hero.y+zh*.18,z*.40,zh*.24,0,0,7);c.stroke();sprite(c,'hero','hero',hero.x,hero.y+zh*.3,z,1.55);if(h!.pet)sprite(c,'spirit','spirit',hero.x-z*.65,hero.y+zh*.35,z,.82);}});scene.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());for(const draw of badges)draw();
   const ent=s.mobs.find(m=>m.kind==='chaosGod');if(ent?.pending){for(const cell of ent.pending.cells){const r=regionTileRect(v,cell);c.fillStyle='#d03c558c';c.strokeStyle='#fff2ab';c.lineWidth=2;c.fillRect(r.x,r.y,r.w,r.h);c.strokeRect(r.x,r.y,r.w,r.h);}}
  }else{c.fillStyle='#85ecff';c.strokeStyle='#101820';c.lineWidth=1.5;c.beginPath();c.arc(hero.x,hero.y,Math.max(3,z*.3),0,7);c.fill();c.stroke();}
  if(mode==='map'&&z>=5){c.font='bold 10px system-ui';c.textAlign='center';const labels=regionMapLabels(map.sites.map(o=>({id:o.id,p:o.p,text:label(o),priority:1})),project,t=>c.measureText(t).width,w,height,10);c.fillStyle='#f2e4c8';c.strokeStyle='#182322';c.lineWidth=3;for(const l of labels){c.strokeText(l.text,l.x,l.y);c.fillText(l.text,l.x,l.y);}}
 }
 function size(c:HTMLCanvasElement){const w=Math.max(1,Math.round(c.clientWidth)),height=Math.max(1,Math.round(c.clientHeight));if(c.width!==w||c.height!==height){c.width=w;c.height=height;}return {w,height};}
 function render(snap=false){if(!s||!h||!current)return;const stage=el('Stage').getBoundingClientRect(),rr=root.getBoundingClientRect();root.style.setProperty('--fl-controls-bottom',Math.max(0,rr.bottom-stage.bottom)+'px');const now=performance.now();heroMotion.sync(s.hero,now,snap||paused||!!panel||reduced.matches);mobMotion.sync(flChaosAvailable(s),now,snap||paused||!!panel||reduced.matches);const {w,height}=size(canvas);renderScene(ctx,w,height,'world');const ms=size(mini);renderScene(mctx,ms.w,ms.height,'mini');
  if(panel==='map'){const m=body.querySelector<HTMLCanvasElement>('.flMap');if(m)refreshMapCanvas(m);}
  const max=flMaxHp(h),quest=CHAOS_STORY[s.stage],contract=trackContract?activeContract():undefined,side=trackSide?flChaosOptionalGoal(s):null,ent=s.mobs.find(m=>m.kind==='chaosGod');
  el('Title').textContent=F('Земли хаоса','Chaos Lands')+' · '+F('Ур. ','Lv. ')+flLevel(h);el('Subtitle').textContent=F('Забытые земли · VII глава','Forgotten Lands · Chapter VII');
  renderHealthHud(el('Hp'),h.hp,max,F('Здоровье героя','Hero health'));
  el('Money').textContent='◉ '+h.gold+' · ◆ '+h.crystals+' · ✦ '+h.souls+' · '+F('Руда ','Ore ')+h.ore+' / '+F('Дерево ','Wood ')+h.wood;
  const weapons=el('WeaponsHud');if(!weapons.children.length){for(let i=0;i<5;i++){const button=document.createElement('button');button.type='button';button.onclick=()=>openPanel('gear');weapons.append(button);}}
  const marks:Record<FlWeaponId,string>={sword:'⚔',axe:'🪓',hammer:'⚒',staff:'✦',hook:'⚓'};
  for(let i=0;i<5;i++){const button=weapons.children[i] as HTMLButtonElement,id=h.slots[i],locked=i>=h.unlockedSlots,progress=id&&!locked?flWeaponProgress(h,id,F):null,text=locked?'🔒 '+(i+1):id?marks[id]+' '+h.weaponLevels[id]+(h.weaponCd[i]?' · '+h.weaponCd[i]:''):F('Пусто','Empty');
   if(button.textContent!==text)button.textContent=text;button.dataset.locked=String(locked);button.dataset.cd=String(!!h.weaponCd[i]);button.dataset.critCharged=String(!!progress?.charged);button.title=locked?F('Слот закрыт','Slot locked'):id?label(FL_WEAPONS[id]):F('Пустой слот','Empty slot');const aria=F('Слот ','Slot ')+(i+1)+' · '+button.title+(id&&!locked?F(' · ур. ',' · Lv. ')+h.weaponLevels[id]:'')+(progress?' · '+progress.text:'');button.setAttribute('aria-label',aria);button.title=aria;}

  el('Alert').textContent=saveFailed?F('Сохранение не записано. Проверь вкладку.','Save not written. Check other tab.'):ent?.pending?F(GOD_PATTERNS[ent.pending.id].ru,GOD_PATTERNS[ent.pending.id].en)+' · '+(ent.cycle!%2===1?F('Можно прервать','Interruptible'):F('Под защитой','Armored'))+' · '+(ent.pending.left*TICK/1000).toFixed(1)+'s':s.raidActive?F('Нападение · ','Raid · ')+Math.ceil(s.bastionHp)+'/'+s.bastionMax:'';
  const hud=chaosHudModel(s,{active:true,completed:s.completed,side:trackSide,goal:(trackSide?goals().shrine:null)??goals().main},F);
  el('QuestTitle').textContent=contract?F(contract.titleRu,contract.titleEn):hud.title;const detail=contract?chaosContractProgress(s,h,s.contracts).map(p=>F(chaosContractObjectiveText(p.goal,'ru'),chaosContractObjectiveText(p.goal,'en'))+' '+p.done+'/'+p.need).join(' · '):hud.detail;const qt=el('QuestText');if(qt.textContent!==detail)qt.textContent=detail;
  el('Guide').textContent=contract?F('К цели','Guide'):hud.guide;el('Guide').setAttribute('aria-label',contract?F('К цели контракта','Track contract'):hud.aria);el<HTMLButtonElement>('Guide').disabled=!contract&&!hud.enabled;el('Marker').textContent=holding?F('Стоять','Hold'):intent?F('Маршрут','Route')+' · '+route(intent).length:F('Коснись цели','Tap a target');
  renderPauseButton(el('Pause'),paused,paused?F('Продолжить','Resume'):F('Пауза','Pause'));
  const texts:Record<string,[string,string]>={Attack:['Атака','Attack'],Dodge:['Рывок','Dash'],Hold:['Стоять','Hold'],Interact:['Действие','Interact'],Potion:['Зелье','Potion'],Ability:['Круг','Circle'],Return:['Возврат','Return']};for(const [k,t] of Object.entries(texts)){const e=el<HTMLButtonElement>(k);e.textContent=(k==='Interact'?F('Действ.','Interact'):F(...t))+(k==='Potion'?' '+h.pots:k==='Dodge'&&h.dodgeCd?' '+Math.ceil(h.dodgeCd*TICK/1000):'');e.setAttribute('aria-label',F(...t));e.title=F(...t);}
  el<HTMLButtonElement>('Dodge').disabled=h.dodgeCd>0;el<HTMLButtonElement>('Potion').disabled=h.pots<=0||h.hp>=max;el<HTMLButtonElement>('Ability').disabled=h.abilityCd>0||!h.abilityUnlocked&&h.shards<1;el<HTMLButtonElement>('Return').disabled=h.returnCd>0||!s.claimed.includes(chaosId('portal'));const near=nearest(),interactBtn=el<HTMLButtonElement>('Interact');interactBtn.disabled=!near;if(near){const text='kind' in near?near.kind==='npc'?F('Диалог','Talk'):near.kind==='merchant'?F('Лавка','Shop'):near.kind==='fountain'?F('Лечить','Heal'):near.kind==='bastion'?F('Рубеж','Refuge'):near.kind==='rescue'?F('Спасти','Rescue'):near.kind==='gate'?F('Вход','Gate'):near.kind==='teleport'?F('Камень','Stone'):F('Взять','Take'):F('Осмотр','Inspect');interactBtn.textContent=text;interactBtn.setAttribute('aria-label',text+' · '+label(near));interactBtn.title=label(near);}el('Hold').setAttribute('aria-pressed',String(holding));
  if(performance.now()>messageUntil)el('Toast').textContent='';const newStage=el('Stage').getBoundingClientRect();root.style.setProperty('--fl-controls-bottom',Math.max(0,root.getBoundingClientRect().bottom-newStage.bottom)+'px');
 }
 const sections:Record<Exclude<Section,''>,[string,string]>={contracts:['Контракты','Contracts'],journal:['Задания','Quests'],gear:['Оружие','Gear'],stats:['Статы','Stats'],base:['Дозор','Watch'],map:['Карта','Map'],regions:['Мир','World'],passport:['Паспорт экспедиции','Expedition passport']};
 function refreshMapCanvas(m:HTMLCanvasElement,force=false){const r=m.getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(!force&&m.width===w&&m.height===h)return;m.width=w;m.height=h;renderScene(m.getContext('2d')!,w,h,'map');}
 function renderPanel(){if(!s||!h||!panel)return;
  el('PanelTitle').textContent=F(...sections[panel]);const b=(a:string,title:string,sub='',disabled=false)=>'<button data-act="'+a+'" '+(disabled?'disabled':'')+'><span>'+title+'<small>'+sub+'</small></span><span>›</span></button>';
  const rows=(v:string)=>'<div class="flRows">'+v+'</div>';
  if(panel==='journal'){body.innerHTML=CHAOS_STORY.map((q,i)=>'<article><b>'+(i<s!.stage?'✓ ':i===s!.stage?'➤ ':'◌ ')+F(q.ru,q.en)+'</b><small>'+F(q.descRu,q.descEn)+'</small>'+(i===s!.stage?'<small>'+chaosGoalLabel(flChaosMissionGoal(s!),F)+'</small>':'')+'</article>').join('')+rows(b('guide',F('К текущей цели','Track objective'),'',s.completed));const side=flChaosOptionalGoal(s);if(side)body.innerHTML+='<article><b>'+F('Тайна святилища','Shrine secret')+'</b><small>'+chaosGoalLabel(side,F)+'</small></article>'+rows(b('side:shrine',F('К цели','Track optional quest')));else if(s.claimed.includes(chaosId('secretChest')))body.innerHTML+='<article>✓ '+F('Тайна святилища','Shrine secret')+'</article>';}
  if(panel==='journal'&&s.completed&&CHAOS_CATALOG_READY)body.innerHTML+=rows(b('contracts',F('Контракты Земель Хаоса','Chaos contracts'),s.contracts.claimed.length+'/'+CHAOS_CONTRACTS.length));
  if(panel==='contracts'&&CHAOS_CATALOG_READY){const c=activeContract(),reward=(q:NonNullable<typeof c>)=>'◉ '+q.reward.gold+' · ◆ '+q.reward.crystals+' · ✦ '+q.reward.souls+' · XP '+q.reward.xp;
   body.innerHTML='<article><b>'+F('Контракты Земель Хаоса','Chaos contracts')+' · '+s.contracts.claimed.length+'/'+CHAOS_CONTRACTS.length+'</b><small>'+F('Четыре предложения. Один активный контракт, награды у Хранителя мироздания.','Four offers. One active contract, rewards from the Reality keeper.')+'</small></article>';
   if(!s.completed){body.innerHTML+='<article>'+F('Откроется после освобождения Земель Хаоса.','Unlocks after liberating Chaos Lands.')+'</article>';}
   else if(c){body.innerHTML+='<article data-chaos-contract-active="'+c.id+'"><b>'+F(c.titleRu,c.titleEn)+'</b>'+chaosContractProgress(s,h,s.contracts).map(p=>'<small data-chaos-contract-progress>'+F(chaosContractObjectiveText(p.goal,'ru'),chaosContractObjectiveText(p.goal,'en'))+' · '+p.done+'/'+p.need+(p.goal.kind==='supply'?' · '+F('В наличии: ','In stock: ')+h![p.goal.resource]:'')+'</small>').join('')+'<small>'+reward(c)+'</small></article>'+rows(b('contractguide',F('К цели','Track contract'))+b('contractclaim',F('Получить награду','Claim reward'),'',!nearby(chaosId('keeper'))||chaosContractProgress(s,h,s.contracts).some(p=>p.done<p.need))+b('contractcancel',F('Отменить контракт','Cancel contract')));}
   else body.innerHTML+=rows(chaosContractBoard(s,s.contracts).map(q=>'<article data-chaos-contract-id="'+q.id+'"><b>'+F(q.titleRu,q.titleEn)+'</b><small>'+F(q.descRu,q.descEn)+'</small><small>'+reward(q)+'</small>'+b('contractaccept:'+q.id,F('Принять','Accept'))+'</article>').join(''))+(s.contracts.claimed.length===CHAOS_CONTRACTS.length?'<article>'+F('Все контракты выполнены!','All contracts completed!')+'</article>':'');body.innerHTML+=rows(b('contractjournal',F('К журналу','Back to journal')));
  }
  if(panel==='journal')body.innerHTML+=renderChaosChronicle(s.landmarks,flChaosGates(s),F,b);
  if(panel==='gear'){
   const shop=nearby(chaosId('merchant'),2),status=regionalShopStatus(dist(s.hero,find(chaosId('merchant'))!.p),shop,h,F);body.innerHTML='<article><b>'+F('Торговец','Merchant')+'</b><small>'+F('Покупки и улучшения рядом с торговцем.','Buy and upgrade near the merchant.')+'</small></article>'+rows(b('merchant',F('К торговцу','To merchant')+' · '+status.distance)+b('buy:potion',F('Зелье · 18 золота','Potion · 18 gold'),h.pots>=9?F('Пояс заполнен','Potion belt full'):status.reason({gold:18}),!shop||h.gold<18||h.pots>=9)+b('buy:repair',F('Ремонт рубежа · 40 золота','Refuge repair · 40 gold'),s.bastionHp===s.bastionMax?F('Прочность полная','Full health'):status.reason({gold:40}),!shop||h.gold<40||s.bastionHp===s.bastionMax)+Object.entries(FL_WEAPONS).map(([id,w])=>{const wid=id as FlWeaponId,owned=h!.owned.includes(wid),d=flWeaponDisplay(h!,wid,F,callbacks.cycle?.()??'0');return '<article data-weapon-guide="'+id+'"><b>'+label(w)+' · '+F('ур. ','lv. ')+h!.weaponLevels[wid]+' · '+d.status+'</b><small>'+d.detail+'</small><small>'+d.role+'</small>'+d.progressHtml+(owned?b('upgrade:'+id,h!.weaponLevels[wid]>=5?F('Макс. уровень','Max level'):F('Улучшить · ','Upgrade · ')+h!.weaponLevels[wid]*4+' ◆',status.withReason(d.upgrade,h!.weaponLevels[wid]>=5?'':status.reason({crystals:h!.weaponLevels[wid]*4})),!shop||h!.weaponLevels[wid]>=5||h!.crystals<h!.weaponLevels[wid]*4)+Array.from({length:h!.unlockedSlots},(_,i)=>b('equip:'+i+':'+id,F('В слот ','Equip slot ')+(i+1),h!.slots[i]===wid?'✓':'',h!.slots.includes(wid)) ).join(''):b('buy:'+id,F('Купить · ','Buy · ')+w.price+' ◉ / '+w.ore+' ▧',status.reason({gold:w.price,ore:w.ore}),!shop||h!.gold<w.price||h!.ore<w.ore))+'</article>';}).join('')+Object.entries(FL_GEAR).map(([id,g])=>'<article data-gear-guide="'+id+'">'+b('buy:'+id,label(g)+' +'+g.amount+' '+F(...FL_STATS[g.stat])+' · '+g.price+' ◉',h!.gear.includes(id as FlGear)?F('Куплено','Owned'):status.reason({gold:g.price}),!shop||h!.gear.includes(id as FlGear)||h!.gold<g.price)+'<small>'+flGearDisplay(h!,id as keyof typeof FL_GEAR,F)+'</small></article>').join(''));
   body.innerHTML+=flEarnedLegendaryCard(h,F);
   if(h.pet){body.innerHTML+='<article><b>'+F('Питомец: лесной дух','Pet: forest wisp')+'</b><small>'+F('Снаряжение питомца у торговца.','Pet equipment at merchant.')+'</small></article>'+rows(Object.entries(FL_PET_GEAR).map(([id,g])=>b('pet:'+id,F(g.ru,g.en),h!.pet!.gear===id?'✓':status.reason(),!shop||h!.pet!.gear===id)+b('petup:'+id,F('Улучшить · 8 кристаллов','Upgrade · 8 crystals'),h!.pet!.upgrades.includes(id as FlPetGear)?F('Улучшено','Upgraded'):h!.pet!.gear!==id?F('Сначала экипируйте','Equip first'):status.reason({crystals:8}),!shop||h!.pet!.gear!==id||h!.pet!.upgrades.includes(id as FlPetGear)||h!.crystals<8)).join(''));}
  }
  if(panel==='stats')body.innerHTML='<article><b>'+F('Уровень ','Level ')+flLevel(h)+' · XP '+h.xp+'</b></article>'+rows(Object.entries(FL_STATS).map(([k,t])=>b('stat:'+k,(k==='lifesteal'&&callbacks.lifestealUnlocked()?F('Вампиризм','Lifesteal')+' · '+h!.stats.lifesteal+' · '+Math.min(20,h!.stats.lifesteal*2)+'%':F(...t)+' · '+flEffective(h!,k as FlStat)),k==='lifesteal'&&!callbacks.lifestealUnlocked()?F('Закрыто','Locked'):k==='lifesteal'&&h!.stats.lifesteal>=FL_LIFESTEAL_MAX_STAT?F('Макс. · 20%','Max · 20%'):F('+1 за 5 душ','+1 for 5 souls'),k==='lifesteal'&&!flCanSpendLifesteal(h!.stats.lifesteal,callbacks.lifestealUnlocked())||h!.souls<5)).join(''));
  if(panel==='stats'&&callbacks.lifestealUnlocked())body.innerHTML+='<article><small>'+F('Лечит только за нанесённый оружием урон, до 20% урона и 6% макс. здоровья за тик.','Heals from actual weapon damage only, up to 20% of damage and 6% of max HP per tick.')+'</small></article>';
  if(panel==='base'){const near=nearby(chaosId('bastion'));body.innerHTML='<article><b>'+F('Последний рубеж','Last refuge')+' · '+Math.ceil(s.bastionHp)+'/'+s.bastionMax+'</b><small>'+F('Дозорные нападения доступны после победы над Богом Хаоса.','Patrol raids unlock after defeating the Chaos God.')+'</small></article>'+rows(b('basego',F('К рубежу','Go to refuge'))+(['hp','armor','towers','guards'] as const).map((k,i)=>b('fort:'+k,F(['Здоровье','Броня','Башни','Стражи'][i],['Health','Armor','Towers','Guards'][i])+' · '+s!.fort[k],(70+s!.fort[k]*35)+' ◉ / 1 '+F('дерево','wood'),!near||s!.fort[k]>=3||h!.gold<70+s!.fort[k]*35||h!.wood<1)).join('')+b('fort:autoRepair',F('Авторемонт','Auto repair'),s.fort.autoRepair?'✓':'',!near)+b('patrol',F('Начать дозор','Start patrol'),F('Побед: ','Wins: ')+s.patrolRaids,!near||!s.completed||s.raidActive));}
  if(panel==='regions')body.innerHTML=(rebirth.isOpen()?'':'<article><b>✓ '+F('Зелёные земли','Green Lands')+'</b></article><article><b>✓ '+F('Мёртвый лес','Dead Forest')+'</b></article><article><b>✓ '+F('Кристальные шахты','Crystal Mines')+'</b></article><article><b>✓ '+F('Проклятые болота','Cursed Marsh')+'</b></article><article><b>✓ '+F('Ледяные горы','Frost Mountains')+'</b></article><article><b>✓ '+F('Огненные земли','Fire Lands')+'</b></article><article><b>➤ '+F('Земли хаоса','Chaos Lands')+'</b><small>'+F('Бог Хаоса · пятое оружие','Chaos God · fifth weapon')+'</small></article>'+rows(b('home',F('К точке перехода','Go to crossing'))+b('travel',F('Вернуться в Огненные земли','Return to Fire Lands'),F('Прогресс земель сохранится','Chaos progress is preserved'),flChaosLandsLeaveStatus(s)!=='ready')))+rebirth.render(callbacks.rebirthEligible(),flChaosLandsLeaveStatus(s)==='ready');
  if(panel==='regions'&&callbacks.passport&&!rebirth.isOpen())body.insertAdjacentHTML('afterbegin',rows(b('passport',F('Паспорт экспедиции','Expedition passport'),F('Семь земель · памятный знак','Seven lands · keepsake'))));
  if(panel==='passport')body.innerHTML=rows(b('passportback',F('Назад к миру','Back to world')))+(callbacks.passport?.(s,h)??'<article>'+F('Паспорт недоступен','Passport unavailable')+'</article>');
  if(panel==='map'){body.innerHTML='<canvas class="flMap" id="chaosMapCanvas"></canvas><article>'+F('Выбери клетку на карте. Мосты и ворота соответствуют реальным путям.','Select a tile. Bridges and gates match real paths.')+'</article>';const m=el<HTMLCanvasElement>('MapCanvas');refreshMapCanvas(m,true);m.onclick=e=>{if(!s)return;const r=m.getBoundingClientRect(),cs=getComputedStyle(m),l=parseFloat(cs.borderLeftWidth)||0,t=parseFloat(cs.borderTopWidth)||0,rr=parseFloat(cs.borderRightWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0;const p=regionClientTile(regionProjection(map,m.width,m.height,'map',s.hero),{left:r.left+l,top:r.top+t,width:r.width-l-rr,height:r.height-t-bb},e.clientX,e.clientY);if(p&&map.walkable(p,flChaosGates(s))){openPanel('');setIntent({kind:'ground',p});}};}
 }
 function openPanel(p:Section){if(p==='contracts'&&(!CHAOS_CATALOG_READY||!s?.completed))p='journal';const changed=panel!==p;if(panel==='regions'&&p!=='regions')rebirth.reset();if(!!panel!==!!p)frameClock.reset(performance.now(),paused||!!p);panel=p;resetInput();panelEl.hidden=!p;mini.setAttribute('aria-expanded',String(p==='map'));root.querySelectorAll<HTMLButtonElement>('nav button').forEach(b=>{b.dataset.active=String(b.dataset.panel===p);b.setAttribute('aria-pressed',String(b.dataset.panel===p));});if(p){renderPanel();if(changed)body.scrollTop=0;}else canvas.focus();}
 body.onclick=e=>{const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');if(!btn||btn.disabled||!s||!h)return;const [a,v,n]=btn.dataset.act!.split(':');const value=btn.dataset.act!.slice(a.length+1);let ok=false;
  if(a==='passport'){openPanel('passport');body.scrollTop=0;return;}if(a==='passportback'){openPanel('regions');body.scrollTop=0;return;}
  if(a==='rebirth'){if(rebirth.action(v)){stop();return;}renderPanel();if(v==='open'||v==='cancel'||v==='save')body.scrollTop=0;else if(v.startsWith('boon-'))body.querySelector('[data-rebirth-preview]')?.scrollIntoView({block:'start'});else if(v==='export')body.querySelector('[data-act="rebirth:ack"]')?.scrollIntoView({block:'nearest'});return;}
  if(a==='guide'){trackContract=false;trackSide=false;missionKey='';openPanel('');setIntent(mission());return;}
  if(a==='landmark'){const l=FL_CHAOS_LANDMARKS.find(l=>l.id===value),gs=flChaosGates(s);if(l&&(!l.gate||gs.has(l.gate))&&map.walkable(l.p,gs)){trackContract=false;trackSide=false;missionKey='';openPanel('');setIntent({kind:'ground',p:l.p});}return;}
  if(a==='side'&&v==='shrine'&&flChaosOptionalGoal(s)){trackContract=false;trackSide=true;missionKey='';openPanel('');setIntent(mission());return;}
  if(CHAOS_CATALOG_READY&&s.completed){if(a==='contracts'){openPanel('contracts');return;}if(a==='contractjournal'){openPanel('journal');return;}
   if(a==='contractaccept'){if(chaosContractAccept(s,s.contracts,value)){save();renderPanel();toast(F('Контракт принят','Contract accepted'));}return;}
   if(a==='contractguide'){trackSide=false;trackContract=!!activeContract();openPanel('');setIntent(mission());return;}
   if(a==='contractclaim'){if(chaosContractClaim(s,h,s.contracts,chaosId('keeper'))){trackContract=false;save();renderPanel();toast(F('Награда получена','Reward received'));}return;}
   if(a==='contractcancel'){if(confirm(F('Отменить контракт? Прогресс охоты будет потерян.','Cancel contract? Hunt progress will be lost.'))&&chaosContractCancel(s.contracts)){trackContract=false;save();renderPanel();}return;}
  }
  if(a==='merchant'||a==='basego'||a==='home'){openPanel('');setIntent(a==='home'?{kind:'ground',p:map.home}:{kind:'object',id:chaosId(a==='merchant'?'merchant':'bastion')});return;}
  if(a==='travel'){if(callbacks.leave(s,h)){stop();return;}toast(F('Не удалось перейти. Сохранение не изменено.','Travel failed. Save not changed.'));return;}
  if(a==='buy')ok=flChaosBuy(s,h,v as FlWeaponId|FlGear|'potion'|'repair');
  if(a==='upgrade')ok=flChaosUpgrade(s,h,v as FlWeaponId);
  if(a==='equip')ok=flChaosEquip(h,Number(v),n as FlWeaponId);
  if(a==='stat')ok=flChaosSpendSoul(s,h,v as FlStat,callbacks.lifestealUnlocked());
  if(a==='fort')ok=flChaosFortify(s,h,v as 'hp'|'armor'|'towers'|'guards'|'autoRepair');
  if(a==='patrol')ok=flChaosStartRaid(s);
  if(a==='pet'&&h.pet){const prev=h.pet;h.pet=flPetEquip(h.pet,v as FlPetGear,nearby(chaosId('merchant'),2));ok=h.pet!==prev;}
  if(a==='petup'){const r=flPetUpgrade(h.pet,v as FlPetGear,h.crystals,nearby(chaosId('merchant'),2));if(r.ok){h.pet=r.pet;h.crystals=r.crystals;ok=true;}}
  if(ok){save();renderPanel();render();}
 };
 click('Guide',()=>{if(!s)return;const g=mission();if(g)setIntent(g);else if(s.completed)openPanel('map');});
 click('PanelClose',()=>openPanel(''));click('Attack',attack);click('Dodge',dash);click('Hold',()=>{holding=!holding;intent=null;resetInput();render();});click('Interact',()=>{const o=nearest();if(o)interact(o.id);render();});click('Potion',()=>{if(h&&flChaosPotion(h))save();render();});click('Ability',()=>{if(s&&h&&flChaosAbility(s,h,callbacks.cycle?.()??'0'))save();render();});click('Return',()=>{if(s&&h&&flChaosReturn(s,h)){setIntent(null);heroMotion.reset(s.hero);save();}render();});
 click('Pause',()=>{paused=!paused;frameClock.reset(performance.now(),paused||!!panel);resetInput();render();});click('Back',()=>{if(!s||!h)return;if(!callbacks.close(s,h)){saveFailed=true;paused=true;resetInput();toast(F('Сохранение не записано. Прогресс остаётся открыт.','Save not written. Progress remains open.'));render();return;}stop();});
 mini.onclick=()=>openPanel(panel==='map'?'':'map');mini.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPanel('map');}};
 root.querySelectorAll<HTMLButtonElement>('nav button').forEach(b=>b.onclick=()=>openPanel(panel===b.dataset.panel?'':b.dataset.panel as Section));
 const regionalTouch=installRegionalTouchControls({pad:el('Dpad'),stick:el<HTMLButtonElement>('Stick'),actions:el('Actions'),active:()=>current&&!panel,fieldMoving:()=>!!joy?.far,axis,setManual:d=>{manual=d;},move:moveTick,render:()=>render()});
 function tap(x:number,y:number){if(!s||!projection)return;const r=canvas.getBoundingClientRect(),cx=(x-r.left)*canvas.width/r.width,cy=(y-r.top)*canvas.height/r.height,hit=hits.filter(v=>cx>=v.x&&cy>=v.y&&cx<=v.x+v.w&&cy<=v.y+v.h).sort((a,b)=>b.foot-a.foot)[0];if(hit){setIntent(hit.intent);return;}const p=regionClientTile(projection,r,x,y);if(!p)return;
  const m=flChaosAvailable(s).filter(m=>dist(m.p,p)<=1).sort((a,b)=>dist(a.p,p)-dist(b.p,p))[0];if(m&&dist(m.p,p)===0){setIntent({kind:'mob',id:m.id});return;}
  const o=refs.find(o=>dist(o.p,p)===0&&available(o.id));if(o){setIntent({kind:'kind' in o?'object':'site',id:o.id});return;}
  if(map.walkable(p,flChaosGates(s)))setIntent({kind:'ground',p});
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
 function stop(){rebirth.reset();current=false;root.hidden=true;root.remove();mobMotion.clear();cancelAnimationFrame(raf);resetInput();intent=null;panel='';s=null;h=null;}
 function refreshStaticLabels(){el('Back').setAttribute('aria-label',F('В главное меню','Main menu'));el('PanelClose').setAttribute('aria-label',F('Закрыть','Close'));mini.setAttribute('aria-label',F('Карта','Map'));canvas.setAttribute('aria-label',F('Земли хаоса','Chaos Lands'));root.setAttribute('aria-label',F('Земли хаоса','Chaos Lands'));el('Stick').setAttribute('aria-label',F('Джойстик движения','Movement joystick'));root.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(b=>{const names:Record<string,[string,string]>={'0,-1':['Вверх','Move up'],'0,1':['Вниз','Move down'],'-1,0':['Влево','Move left'],'1,0':['Вправо','Move right']};b.setAttribute('aria-label',F(...names[b.dataset.dir!]));});root.querySelectorAll<HTMLButtonElement>('nav button').forEach(b=>{const k=b.dataset.panel as Exclude<Section,''>;b.textContent=F(...sections[k]);b.setAttribute('aria-label',F(...sections[k]));});}
 window.addEventListener('lb-language-change',()=>{if(current){refreshStaticLabels();render();if(panel)renderPanel();}});
 function start(local:FlChaosLandsCombatSnapshot,hero:FlChaosHero){rebirth.reset();if(!root.isConnected)document.body.append(root);s=local;h=hero;heroMotion.reset(s.hero);mobMotion.clear();current=true;contractGuideKey='';contractGuideMemo=null;trackContract=!!local.contracts.active;trackSide=false;missionKey='';root.hidden=false;paused=false;holding=false;zoom=1;intent=null;previewKey='';frameClock.reset(performance.now());moveAt=0;saveFailed=false;resetInput();openPanel('');refreshStaticLabels();canvas.focus();render();raf=requestAnimationFrame(frame);}
 return {start,stop,active:()=>current,snapshot:()=>s&&h?JSON.parse(JSON.stringify({local:s,hero:h})) as {local:FlChaosLandsCombatSnapshot;hero:FlChaosHero}:null};
}
