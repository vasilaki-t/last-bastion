import {regionalTier as validRegionalTier,type RegionalTier} from './regionalChallengeBalance';
import {regionalBoss as validRegionalBoss,regionalName,REGIONAL_TRIAL_STATS,isCrystalTrial,regionalTrialScaling,type RegionalBoss} from './regionalAcademy';
import { content, campaignHeroesV4,expeditionHeroesV5,expeditionHeroesV6, sunkenKeep, academyCourt,crystalWardenRoster,HUNT_BOSS_NAMES,HUNT_BOSS_IDS,type HuntBossId, type MapDef } from '@lb/content';
import { FLAG, Game, KIND, learn, killGold, type Carry } from '@lb/core';
import { ACADEMY_LIMIT, academyCheckpoint, academyStage } from './academy';
import { chronicle, type ChronicleMission, type Encounter } from './fifthChronicle';
import {marchDef,marchChoice,marchEnemies,validMarches,type MarchChoices} from './fifthMarches';

export const SUNKEN_STAGE=9;
export const SUNKEN_NAME={ru:'Затопленная крепость',en:'Sunken Keep'};
export const keepEncounters:readonly (Encounter & Required<Pick<Encounter,'at'|'label'>>)[]=[
  {at:[-53,12],label:{ru:'Западная переправа',en:'West Crossing'},enemies:['hound','crossbow','plate','bomber']},
  {at:[-34,44],label:{ru:'Островной дозор',en:'Island Watch'},enemies:['raider','plate','healer','warlock']},
  {at:[11,53],label:{ru:'Крепостная башня',en:'Keep Tower'},enemies:['catapult','plate','warlock'],boss:'siege_breaker'},
];
export const FIFTH_KEY='lb_fifth_strike_v1';
export type Rescue='smith'|'healer';
export type OpeningReward='boots'|'iron_helm';
type Point={x:number;y:number};
export const stages=[
  {ru:'Колокол в лесу',en:'Bell in the Forest'},
  {ru:'Ночь у ворот',en:'Night at the Gates'},
  {ru:'Караван на перевале',en:'Caravan at the Pass'},
  {ru:'Хранитель перевала',en:'Keeper of the Pass'},
] as const;
export const FIFTH_TOTAL=stages.length+chronicle.length, FIFTH_BONUSES=chronicle.filter(m=>m.bonus).length;
export function fifthMission(stage:number):ChronicleMission|undefined{return chronicle[stage-stages.length];}
export const fifthMapChapterId=(stage:number)=>fifthMission(stage)?.map??(stage<2?1:2);
export type FifthCheckpoint={
  version:1; replayOrigin?:'entry'; guided?:true; openingSaved?:true; openingRecap?:{ms:number;kills:number;falls:number}; openingReward?:OpeningReward; hero:string; seed:number; stage:number; smith:boolean; healer:boolean; path?:'short'|'sheltered'; tactic?:'provisions'|'scouts'; bonusRequested?:boolean; sunken?:boolean; stars?:number[]; marches?:MarchChoices; carry?:Carry[];
};
export function readFifth(raw:string|null):FifthCheckpoint|null {
  try{
    const p=JSON.parse(raw??'null') as FifthCheckpoint|null;
    if(!p||p.version!==1||!Object.hasOwn(content.heroes,p.hero)||!Number.isInteger(p.seed)||
      !Number.isInteger(p.stage)||p.stage<0||p.stage>FIFTH_TOTAL||typeof p.smith!=='boolean'||typeof p.healer!=='boolean'||(p.path!==undefined&&p.path!=='short'&&p.path!=='sheltered')||(p.tactic!==undefined&&p.tactic!=='provisions'&&p.tactic!=='scouts'))return null;
    if((p.bonusRequested!==undefined&&typeof p.bonusRequested!=='boolean')||(p.stars!==undefined&&(!Array.isArray(p.stars)||p.stars.length>FIFTH_TOTAL||p.stars.some(i=>!Number.isInteger(i)||i<4||i>=p.stage))))return null;
    if((p.guided!==undefined&&p.guided!==true)||(p.openingReward!==undefined&&(!p.guided||p.openingReward!=='boots'&&p.openingReward!=='iron_helm')))return null;
    if(p.marches!==undefined&&!validMarches(p.marches,p.stage))return null;
    if(p.sunken!==undefined&&(p.sunken!==true||p.stage!==SUNKEN_STAGE||!p.bonusRequested))return null;
    if(p.openingSaved!==undefined&&(p.openingSaved!==true||p.stage!==0||!p.guided||!p.smith||p.healer))return null;
    if(p.openingRecap!==undefined&&(!p.openingSaved||!p.openingRecap||![p.openingRecap.ms,p.openingRecap.kills,p.openingRecap.falls].every(n=>Number.isSafeInteger(n)&&n>=0)))return null;
    if((p.stage>0||p.openingSaved)&&(!p.carry?.[0]||p.carry[0].heroClass!==p.hero||!Array.isArray(p.carry[0].hero?.items)||
      !Array.isArray(p.carry[0].hero?.backpack)))return null;
    return p;
  }catch{return null;}
}
export function fifthReplayCheckpoint(current:FifthCheckpoint|null,stage:number):FifthCheckpoint|null{
  if(!current?.carry?.length||current.sunken||!Number.isInteger(stage)||stage<2||stage>=current.stage||stage>=FIFTH_TOTAL)return null;
  return {...current,stage,tactic:undefined,bonusRequested:undefined,sunken:undefined,
    stars:current.stars?.filter(value=>value<stage),...(current.marches?{marches:Object.fromEntries(Object.entries(current.marches).filter(([key])=>Number(key)<stage))}:{})};
}
export type FifthReplayChoice='same'|'short'|'sheltered'|'provisions'|'scouts'|'flank'|'flank-provisions'|'flank-scouts';
export function fifthReplayChoices(p:FifthCheckpoint):FifthReplayChoice[]{
  if(p.stage===2&&p.smith&&p.healer)return ['short','sheltered'];
  if(marchDef(p.stage))return fifthMission(p.stage)?.choice?['provisions','scouts','flank-provisions','flank-scouts']:['same','flank'];
  if(fifthMission(p.stage)?.choice)return ['provisions','scouts'];
  return ['same'];
}
export function fifthReplayWithChoice(p:FifthCheckpoint,choice:FifthReplayChoice):FifthCheckpoint{
  if(!fifthReplayChoices(p).includes(choice))return p;
  if(marchDef(p.stage)){
    const flank=choice==='flank'||choice==='flank-provisions'||choice==='flank-scouts';
    return {...p,marches:{...p.marches,[p.stage]:flank?'flank':'main'},
      ...(fifthMission(p.stage)?.choice?{tactic:choice==='scouts'||choice==='flank-scouts'?'scouts' as const:'provisions' as const}:{})};
  }
  return choice==='short'||choice==='sheltered'?{...p,path:choice}:
    choice==='provisions'||choice==='scouts'?{...p,tactic:choice}:p;
}
export function fifthReplaySelected(p:FifthCheckpoint):FifthReplayChoice{
  if(marchDef(p.stage)&&marchChoice(p.stage,p.marches)==='flank')return fifthMission(p.stage)?.choice?p.tactic==='scouts'?'flank-scouts':'flank-provisions':'flank';
  return p.stage===2?p.path??'same':p.tactic??'same';
}
export function fifthReplayFollowups(p:FifthCheckpoint):FifthReplayChoice[]{
  const options=fifthReplayChoices(p);
  if(options.length<2)return options;
  const selected=fifthReplaySelected(p);
  return selected&&options.includes(selected)?[selected,...options.filter(choice=>choice!==selected)]:options;
}
type EnemyRef={id:number;gen:number};
type RescueSpot=Point&{key:Rescue;guards:EnemyRef[];rescued:boolean};
const d=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const xy=(p:readonly number[]):Point=>({x:p[0],y:p[1]});
export type FifthRouteName='short'|'sheltered'|'ridge';
export function fifthRouteName(p:Pick<FifthCheckpoint,'smith'|'healer'|'path'>):FifthRouteName{
  return p.smith&&p.healer&&p.path?p.path:p.smith?'short':p.healer?'sheltered':'ridge';
}
/** Actual wagon waypoints; also used by the pre-mission map. */
export function fifthEscortRoute(stage:number,map:MapDef,name:FifthRouteName,marches?:MarchChoices):Point[]{
  if(stage===2){
    const road=map.gates[name==='short'?1:name==='sheltered'?0:2].road;
    return road.slice(name==='short'?3:2,-1).map(xy);
  }
  const mission=fifthMission(stage);
  if(mission?.kind!=='escort')return [];
  const flank=marchChoice(stage,marches)==='flank',def=marchDef(stage);
  const road=map.gates[flank&&def?def.gate:mission.escortGate??1].road;
  const points=road.slice(1,-1).map(xy);
  // The detour begins farther out on the actual road, not in unwalkable terrain.
  if(flank)points.unshift({x:(road[0][0]+road[1][0])/2,y:(road[0][1]+road[1][1])/2});
  return points;
}

const lateAttackSites=[[-20,0],[0,20],[21,0],[0,-21]];
const safeDefense=[{x:-16,y:0},{x:0,y:16},{x:17,y:0}];
export function lastConvoyAid(p:FifthCheckpoint):Rescue|null{
  if(p.stage!==19)return null;
  return p.smith&&(!p.healer||p.path!=='sheltered')?'smith':p.healer?'healer':null;
}
export const FOURTH_BEACON_STAGE=7;
export const FERRYMAN_STAGE=8;
export const FERRY_AMBUSH_PULL_RADIUS=12;
export const hasFourthBeacon=(p:FifthCheckpoint)=>p.stage===FERRYMAN_STAGE&&!!p.stars?.includes(FOURTH_BEACON_STAGE);
export const FORGE_ARMORY_STAGE=4;
export const LAST_INGOT_STAGE=5;
export const ARMORY_ARMOR_REDUCTION=6;
export const forgeArmoryAid=(p:FifthCheckpoint)=>p.stage===LAST_INGOT_STAGE&&!!p.stars?.includes(FORGE_ARMORY_STAGE);
export const RESERVE_WATER_STAGE=10;
export const OASIS_REFUGE_STAGE=11;
export const REFUGE_HEAL_SHARE=.25;
export const RESERVE_WATER_HEAL_EXTRA=.10;
export const oasisWaterAid=(p:FifthCheckpoint)=>p.stage===OASIS_REFUGE_STAGE&&!!p.stars?.includes(RESERVE_WATER_STAGE);
export const BROKEN_AMBUSH_STAGE=13;
export const ROAD_HOME_STAGE=15;
export const roadHomeScouts=(p:FifthCheckpoint)=>p.stage===ROAD_HOME_STAGE&&!!p.stars?.includes(BROKEN_AMBUSH_STAGE);
export const SIEGE_RESERVE_STAGE=17;
export const FINALE_SIEGE_WAVE=2;
export const brokeSiegeReserve=(p:FifthCheckpoint)=>p.stage===FIFTH_TOTAL-1&&!!p.stars?.includes(SIEGE_RESERVE_STAGE);
export const HIDDEN_ANCHOR_STAGE=18;
export const openedCaptainWard=(p:FifthCheckpoint)=>p.stage===FIFTH_TOTAL-1&&!!p.stars?.includes(HIDDEN_ANCHOR_STAGE);
export const BOSS_WARD_HOLD=1.6;
export const BOSS_WARD_RADIUS=4;
export const CAPTURE_RADIUS=4;
export const CAPTURE_SECONDS=3;
export const suppliesGold=(m:ChronicleMission)=>Math.round(m.reward*0.18);
export const INTERCEPT_GOLD=75;
export const INTERCEPT_RADIUS=9;
export const ESCORT_SHORT_SPEED=4.1,ESCORT_SHELTER_SPEED=3.3,ESCORT_HEAL=.025,ESCORT_SHELTER_HEAL=.05;
const defenseNames=[{ru:'Западная дорога',en:'West road'},{ru:'Южная дорога',en:'South road'}];
export type Marker=Point&{label:'smith'|'healer'|'wagon'|'boss'|'site'|'ward'|'attack'|'siege';color:string;name?:{ru:string;en:string}};
export class FifthBattle {
  readonly g:Game;
  readonly chapter:number;
  readonly spots:RescueSpot[]=[];
  readonly route:Point[]=[];
  readonly wagon:Point={x:0,y:0};
  readonly routeName:'short'|'sheltered'|'ridge';
  smith:boolean; healer:boolean; result:'won'|'lost'|null=null;
  wave=0; wait=0; clock=125;
  intercepts=0; interceptBreached=false;
  private interceptResolved=0;
  private defenseCatapult:EnemyRef|null=null;
  get defenseSiege(){
    if(this.result)return null;
    const g=this.g,w=g.w,base=g.bastionId;
    let e=this.defenseCatapult;
    if(this.mission?.kind==='defense'||this.mission?.kind==='finale'){
      let closest=Infinity;e=null;
      for(const ref of this.waveGuards)if(this.alive(ref)&&g.enemyTypes[w.type[ref.id]]==='catapult'){
        const distance=w.dist(ref.id,base);
        if(distance<closest){e=ref;closest=distance;}
      }
    }
    if(!e||!this.alive(e))return null;
    return {id:e.id,x:w.x[e.id],y:w.y[e.id]};
  }
  get incomingAttack(){
    const m=this.mission;
    if(!m||(m.kind!=='defense'&&m.kind!=='finale')||this.bonusActive||this.result||
      !this.g.w.alive[this.g.heroId]||this.wait<=0||this.remaining())return null;
    const spec=m.encounters[this.wave];if(!spec)return null;
    return {...xy(spec.at??lateAttackSites[this.wave%4]),label:spec.label??m.title,
      siege:brokeSiegeReserve(this.checkpoint)&&this.wave+1===FINALE_SIEGE_WAVE?0:marchEnemies(this.checkpoint.stage,this.wave+1,this.checkpoint.marches,spec.enemies).filter(id=>id==='catapult').length,boss:spec.boss};
  }
  callIncomingAttack(){
    if(!this.incomingAttack)return false;
    this.startMissionEncounter();this.wait=4;
    return true;
  }
  get firstDefenseTarget(){
    const {g}=this,w=g.w,h=g.heroId;
    if(this.checkpoint.stage!==1||this.result||!w.alive[h])return null;
    const siege=this.defenseSiege;
    if(siege)return this.waveGuards.find(e=>e.id===siege.id&&this.alive(e))??null;
    let target:EnemyRef|null=null,closest=Infinity;
    for(const e of this.waveGuards)if(this.alive(e)){
      const distance=w.dist(e.id,g.bastionId);
      if(distance<closest){target=e;closest=distance;}
    }
    return target;
  }
  get defenseWarning(){
    return this.checkpoint.stage===1 && !this.remaining() && this.wave<2
      ? {...safeDefense[this.wave],name:defenseNames[this.wave],siege:this.wave===1}:null;
  }
  get passPreparing(){return this.checkpoint.stage===3&&!this.practice&&!this.result&&this.wave===0&&!this.remaining()&&!!this.g.w.alive[this.g.heroId];}
  startPassAttack(){if(!this.passPreparing)return false;this.wait=0;return true;}
  get passWarning(){
    if(this.checkpoint.stage!==3||this.practice||this.result||this.remaining()||this.wave>=3||!this.g.w.alive[this.g.heroId])return null;
    return this.wave===2?{x:12,y:9,boss:true}:{...safeDefense[this.wave],boss:false};
  }
  get passTarget(){
    const g=this.g,w=g.w;
    if(this.checkpoint.stage!==3||this.practice||this.result||!w.alive[g.heroId])return null;
    let target:EnemyRef|null=null,closest=Infinity;
    // Clear the guards first, then explicitly select the surviving Titan.
    for(const e of this.waveGuards)if(this.alive(e)&&e.id!==this.boss?.id){
      const distance=w.dist(e.id,g.heroId);
      if(distance<closest){target=e;closest=distance;}
    }
    return target??(this.boss&&this.alive(this.boss)?this.boss:null);
  }
   wagonLeg=0; waveGuards:EnemyRef[]=[];
  boss:EnemyRef|null=null;
  private startedEscort=false;
  private pulledFerryLeg=-1;
  get ferryAmbush(){
    if(!hasFourthBeacon(this.checkpoint)||this.result||this.bonusActive||this.wave!==1||
        this.wagonLeg!==0||this.remaining()||this.pulledFerryLeg!==-1||!this.route[1])return null;
    const point=this.route[1],g=this.g,w=g.w,h=g.heroId;
    return {...point,ready:!!w.alive[h]&&Math.hypot(w.x[h]-point.x,w.y[h]-point.y)<=FERRY_AMBUSH_PULL_RADIUS};
  }
  pullFerryAmbush(){
    const mark=this.ferryAmbush,encounter=this.mission?.encounters[1];
    if(!mark?.ready||!encounter)return false;
    this.pulledFerryLeg=this.wagonLeg+1;
    this.startMissionEncounter({...encounter,at:[mark.x,mark.y]});
    return true;
  }
  get escortStatus(){
    if(this.bonusActive||(this.checkpoint.stage!==2&&this.mission?.kind!=='escort')||this.route.length<2)return null;
    const h=this.g.heroId,w=this.g.w;
    const distance=Math.hypot(w.x[h]-this.wagon.x,w.y[h]-this.wagon.y);
    const enemies=this.remaining();
    const limit=this.checkpoint.stage===2?(this.startedEscort?8:7):8;
    return {distance,enemies,far:distance>=limit,leg:this.wagonLeg,total:this.route.length-1,
      finaleAid:lastConvoyAid(this.checkpoint),
      fieldAid:(this.checkpoint.stage===2&&this.routeName==='sheltered'||lastConvoyAid(this.checkpoint)==='healer')&&
        distance<8&&!!enemies&&!!w.alive[h],
      state:!w.alive[h]?'fallen':enemies?'ambush':distance>=limit?'waiting':'moving'} as const;
  }
  get escortAmbushTarget(){
    if(this.escortStatus?.state!=='ambush'||this.result)return null;
    const {g}=this,w=g.w,h=g.heroId;
    let target:EnemyRef|null=null,best=Infinity;
    for(const e of this.waveGuards)if(this.alive(e)){
      const distance=Math.hypot(w.x[e.id]-w.x[h],w.y[e.id]-w.y[h]);
      if(distance<best){best=distance;target=e;}
    }
    return target?{target,point:{x:w.x[target.id],y:w.y[target.id]},distant:best>Math.max(12,w.range[h]+4)}:null;
  }
  get escortAmbushPoint():Point|null{
    const ambush=this.escortAmbushTarget;
    return ambush?.distant?ambush.point:null;
  }
  openingGuided=false;
  openingMoved=false;
  private openingOrigin:Point={x:0,y:0};
  get openingGuard(){
    if(!this.openingGuided||!this.g.w.alive[this.g.heroId])return null;
    return this.spots[0]?.guards.find(e=>this.alive(e))??null;
  }
  get openingGuardAlive(){return this.spots[0]?.guards.some(e=>this.alive(e))??false;}
  get openingSmith(){
    const s=this.spots[0];
    return this.checkpoint.stage===0&&this.openingGuided&&s&&!s.rescued&&!this.openingGuardAlive&&this.g.w.alive[this.g.heroId]?
      {x:s.x,y:s.y}:null;
  }
  get healerRescue(){
    const w=this.g.w,h=this.g.heroId,s=this.spots[1];
    if(this.checkpoint.stage!==0||this.openingGuided||!this.smith||this.healer||!w.alive[h]||!s||this.result)return null;
    const distance=Math.hypot(w.x[h]-s.x,w.y[h]-s.y);
    const guards=s.guards.filter(e=>this.alive(e)).sort((a,b)=>w.gap(h,a.id)-w.gap(h,b.id));
    return {point:{x:s.x,y:s.y},distance,remaining:guards.length,target:distance<=12?guards[0]??null:null};
  }
  get optionalHealer(){
    const w=this.g.w,h=this.g.heroId,s=this.spots[1];
    if(this.checkpoint.stage!==0||this.openingGuided||!this.smith||this.healer||!w.alive[h]||!s)return null;
    const x=w.x[h],y=w.y[h];
    if(Math.hypot(x-s.x,y-s.y)<=7)return null;
    const b=this.g.bastionId,bx=w.x[b],by=w.y[b];
    const dx=s.x-x,dy=s.y-y;
    const t=Math.max(0,Math.min(1,((bx-x)*dx+(by-y)*dy)/(dx*dx+dy*dy)));
    const crosses=Math.hypot(x+t*dx-bx,y+t*dy-by)<w.r[b]+4;
    const side=y>=by?1:-1,sameSide=x>=bx?1:-1;
    return crosses?[{x:bx+sameSide*8,y:by+side*8},{x:bx-sameSide*8,y:by+side*8},{x:s.x,y:s.y}]:[{x:s.x,y:s.y}];
  }
  startOpeningCountdown(){
    if(!this.openingGuided)return;
    this.openingGuided=false;this.g.storyIntroWait=undefined;
    const healer=this.spots[1];
    healer.guards=this.encounter(healer,['raider','hound'],0.76);
  }
  readonly mission:ChronicleMission|undefined;
  site:Point|null=null;
  hold=0;
  ward:Point|null=null;
  wardGuards:EnemyRef[]=[];
  bonusActive=false;bonusDone=false;detourReady=false;
  private primaryCheckpoint:FifthCheckpoint|null=null;
  takePrimaryCheckpoint(){
    const p=this.primaryCheckpoint;this.primaryCheckpoint=null;return p;
  }
  private spawned=new Map<number,number>();
  private bossWardOff=false;
  private lightningOpenedUntil=0;
  get stormOpenedWard(){return this.lightningOpenedUntil>this.g.tick;}
  get stormTargetsWard(){
    const mark=this.g.storyStormMark();
    return !!mark&&!!this.ward&&d(mark,this.ward)<=mark.r;
  }
  get readySite(){
    const site=this.site,m=this.mission;
    if(!site||!m||this.practice||this.result||this.detourReady||this.remaining()||
      (!this.bonusActive&&m.kind!=='capture'&&m.kind!=='assault'&&m.kind!=='refuge'))return null;
    const g=this.g,w=g.w,h=g.heroId;
    const distance=Math.hypot(w.x[h]-site.x,w.y[h]-site.y);
    return w.alive[h]&&(this.bonusActive?distance>=4:distance>CAPTURE_RADIUS)?site:null;
  }
  get captureStatus(){
    if(this.mission?.kind!=='capture'||this.bonusActive||!this.site)return null;
    const g=this.g,w=g.w,h=g.heroId;
    return {point:this.site,step:this.wave,total:this.mission.encounters.length,guards:this.remaining(),
      eligible:!!w.alive[h],nearby:!!w.alive[h]&&Math.hypot(w.x[h]-this.site.x,w.y[h]-this.site.y)<=CAPTURE_RADIUS,
      progress:Math.min(1,this.hold/CAPTURE_SECONDS)};
  }
  get wardStatus(){
    if(!this.ward)return null;
    const g=this.g,h=g.heroId,w=g.w;
    return {point:this.ward,eligible:!!w.alive[h],guards:this.wardGuards.filter(e=>this.alive(e)).length,
      nearby:!!w.alive[h]&&Math.hypot(w.x[h]-this.ward.x,w.y[h]-this.ward.y)<=BOSS_WARD_RADIUS,
      progress:Math.min(1,this.hold/BOSS_WARD_HOLD)};
  }
  get practiceBoss(){return !this.practice?null:this.regionalBoss??this.titanBoss??(this.checkpoint.stage===3?'frost_titan':this.checkpoint.stage===6?'rift_lord':'siege_breaker');}
  constructor(readonly checkpoint:FifthCheckpoint,readonly practice=false,readonly academy=false,readonly titanBoss?:HuntBossId,readonly regionalBoss?:RegionalBoss,readonly regionalTier:RegionalTier='practice'){
    if(practice&&![3,6,9].includes(checkpoint.stage))throw new Error('Unsupported story practice');
    if(academy&&!practice)throw new Error('Academy requires a practice fight');
    if(titanBoss&&(!academy||!HUNT_BOSS_IDS.includes(titanBoss)))throw new Error('Invalid titan trial');
    if(regionalBoss&&(!academy||titanBoss||!validRegionalBoss(regionalBoss)||!validRegionalTier(regionalTier)||REGIONAL_TRIAL_STATS[regionalBoss].stage!==checkpoint.stage)||!regionalBoss&&regionalTier!=='practice')throw new Error('Invalid regional trial');
    const {stage,hero,seed,carry}=academy?academyCheckpoint(checkpoint.hero,academyStage(checkpoint.stage)!):checkpoint;
    this.smith=checkpoint.smith;this.healer=checkpoint.healer;
    this.mission=fifthMission(stage);
    this.chapter=fifthMapChapterId(stage);
    this.routeName=fifthRouteName(checkpoint);
    this.g=new Game(seed+stage*104729,hero,academy?{...content,heroes:regionalBoss?expeditionHeroesV6:titanBoss?expeditionHeroesV5:campaignHeroesV4,...(regionalBoss&&isCrystalTrial(regionalBoss)?{enemies:{...content.enemies,...crystalWardenRoster(content.enemies)}}:{})}:undefined,{academy,titanPractice:!!(titanBoss||regionalBoss),chapter:this.chapter,carry,endless:false,adaptive:false,waves:5,difficulty:'easy',storyMap:academy?academyCourt(stage):checkpoint.sunken?sunkenKeep:undefined});
    const g=this.g;
    g.storyShopChapter=Math.min(5,this.mission?.chapter??this.chapter);
    g.nextWaveIn=3600; // handcrafted encounters only, independent of the campaign wave schedule.
    if(this.practice){
      this.wave=g.wave=3;
      if(titanBoss||regionalBoss){
        this.boss=this.spawn((regionalBoss??titanBoss)!,3,0,.2);this.waveGuards=[this.boss];
      }else if(stage===3)this.spawnPassBoss(false);
      else{
        const rift=stage===6;
        this.boss=this.spawn(rift?'rift_lord':'siege_breaker',12,9,.2);
        const w=g.w,e=this.boss.id;
        if(rift){
          g.storyRift={id:e,gen:w.gen[e],windup:1.35};
          w.dmg[e]=w.maxHp[g.heroId]*.047;
          w.armor[e]=Math.min(w.armor[e],16);
        }
        else g.storySiege={id:e,gen:w.gen[e],dx:1,dy:0};
        w.hp[e]=w.maxHp[e]=rift?720:920;w.xp[e]=0;w.gold[e]=0;
        this.waveGuards=[this.boss];
      }
      if(academy&&this.boss){
        const w=g.w,b=this.boss.id,h=g.heroId;
        w.hp[b]=w.maxHp[b]=regionalBoss?REGIONAL_TRIAL_STATS[regionalBoss].hp:titanBoss?{iron_colossus:2700,venom_broodmother:2200,ember_judge:2400,rime_hunter:2250,void_oracle:2300}[titanBoss]:stage===3?2300:stage===6?2300:2600;
        w.dmg[b]=regionalBoss?REGIONAL_TRIAL_STATS[regionalBoss].dmg:titanBoss?{iron_colossus:75,venom_broodmother:55,ember_judge:65,rime_hunter:60,void_oracle:60}[titanBoss]:stage===3?65:stage===6?55:85;
        if(regionalBoss){const scale=regionalTrialScaling(hero,regionalBoss,regionalTier);w.hp[b]*=scale.hp;w.maxHp[b]=w.hp[b];w.dmg[b]*=scale.damage;}
        w.armor[b]=regionalBoss?REGIONAL_TRIAL_STATS[regionalBoss].armor:titanBoss?(titanBoss==='iron_colossus'?16:12):stage===9?16:12;
        g.storyEnemyAbilityScale=1;
        // Begin within aggro distance of the boss, not in the fountain or behind a building.
        w.x[b]=3;w.y[b]=0;w.x[h]=-3;w.y[h]=0;g.gold=0;
        w.xp[b]=w.gold[b]=0;
      }
    } else if(this.mission){
      g.storyEnemyAbilityScale=1+(this.mission.chapter-3)*.12;
      if(checkpoint.tactic==='provisions'&&this.mission.choice&&!checkpoint.sunken)g.gold+=suppliesGold(this.mission);
      if(checkpoint.sunken){
        this.bonusActive=true;
        this.startMissionEncounter(keepEncounters[0]);
      } else if(this.mission.kind==='escort'){
        this.route.push(...fifthEscortRoute(stage,g.c.map,this.routeName,checkpoint.marches));
        Object.assign(this.wagon,this.route[0]);
        g.w.x[g.heroId]=this.wagon.x+(this.wagon.x>0?-2:2);
        g.w.y[g.heroId]=this.wagon.y;
      }else{
        this.wait=this.mission.kind==='defense'||this.mission.kind==='finale'?6:0;
        if(this.wait===0)this.startMissionEncounter();
      }
    } else if (stage===0) {
      this.openingGuided=!!checkpoint.guided&&!checkpoint.openingSaved;
      this.openingOrigin={x:g.w.x[g.heroId],y:g.w.y[g.heroId]};
      if(this.openingGuided)learn(g.hero,'Q',g.c);
      this.spots.push({key:'smith',...xy(g.c.map.gates[1].road[3]),guards:[],rescued:false},
        {key:'healer',...xy(g.c.map.gates[3].road[3]),guards:[],rescued:false});
      if(checkpoint.openingSaved){
        this.spots[0].rescued=true;this.openingMoved=true;
        const s=this.spots[0],h=g.heroId;g.w.x[h]=s.x;g.w.y[h]=s.y;
        this.spots[1].guards=this.encounter(this.spots[1],['raider','hound'],0.76);
      }else if(this.openingGuided){this.spots[0].guards=this.encounter(this.spots[0],['raider'],0.52);g.storyIntroWait={...this.spots[0].guards[0]};}
      else for(const spot of this.spots) spot.guards=this.encounter(spot,['raider',spot.key==='smith'?'crossbow':'hound'],0.76);
    } else if(stage===1){
      this.wait=7;
      if(this.smith)g.gold+=350;
      if(checkpoint.guided&&checkpoint.openingReward&&this.supports()>0){
        g.gold+=300;
        if(!g.hero.items.includes(checkpoint.openingReward)&&!g.hero.backpack.includes(checkpoint.openingReward))g.buy(checkpoint.openingReward,true);
      }
    } else if(stage===2){
      this.route.push(...fifthEscortRoute(stage,g.c.map,this.routeName,checkpoint.marches));
      Object.assign(this.wagon,this.route[0]);
      const h=g.heroId;
      g.w.x[h]=this.wagon.x>0?this.wagon.x-3:this.wagon.x+3;g.w.y[h]=this.wagon.y;
      if(this.smith)g.gold+=250;
    } else this.wait=stage===3&&checkpoint.guided?20:7;
  }
  private spawn(type:string,x:number,y:number,scale:number):EnemyRef {
    const g=this.g,id=g.spawnEnemyAt(type,x,y),w=g.w;
    w.hp[id]=w.maxHp[id]=Math.max(10,Math.round(w.maxHp[id]*scale));
    w.dmg[id]*=Math.min(1,scale+0.12);
    this.spawned.set(id,w.gen[id]);
    return {id,gen:w.gen[id]};
  }
  private encounter(p:Point,types:string[],scale:number){
    return types.map((type,i)=>this.spawn(type,p.x+((i&1)?1:-1)*(2+i),p.y+(i%3)-1,scale));
  }
  alive(e:EnemyRef){return this.g.w.alive[e.id]===1&&this.g.w.gen[e.id]===e.gen;}
  remaining(){return this.waveGuards.filter(e=>this.alive(e)).length+this.wardGuards.filter(e=>this.alive(e)).length;}
  supports(){return Number(this.smith)+Number(this.healer);}
  skipBonus(){if(this.bonusActive&&!this.result)this.result='won';}
  evacuate(){if(this.checkpoint.stage===0&&(this.supports()>0||this.clock<=105)&&!this.result)this.result='won';}
  update(){
    if(this.result)return this.result;
    const g=this.g,dt=g.dt,w=g.w,h=g.heroId,hero={x:w.x[h],y:w.y[h]},stage=this.checkpoint.stage;
    if(g.state==='lost'){this.result=this.bonusActive?'won':'lost';return this.result;}
    if(this.practice){
      if(this.academy&&(!w.alive[h]||g.tick*g.dt>ACADEMY_LIMIT)){this.result='lost';return this.result;}
      if(this.academy||this.practiceBoss==='rift_lord')this.normalizeReinforcements();
      if(!this.remaining())this.result='won';
      else if(this.practiceBoss==='rift_lord'&&!w.alive[h])this.result='lost';
      return this.result;
    }
    if(this.mission)return this.advanceMission(hero,!!w.alive[h],dt);
    if(stage===0){
      if(!this.openingMoved&&d(hero,this.openingOrigin)>=1.25){this.openingMoved=true;g.storyIntroWait=undefined;}
      for(const s of this.spots)if((!this.openingGuided||s.key==='smith')&&!s.rescued&&w.alive[h]&&d(s,hero)<=3&&!s.guards.some(e=>this.alive(e))){
        s.rescued=true;this[s.key]=true;
        if(s.key==='smith'){
          const guided=this.openingGuided;
          this.startOpeningCountdown();
          if(guided){
            const carry=g.carryOut();
            // The rescued smith and earned gear/XP survive an early exit or reload.
            // Optional healer combat starts afresh, so replaying it cannot accumulate loot.
            this.primaryCheckpoint={...this.checkpoint,openingSaved:true,openingRecap:{ms:Math.round(g.tick*g.dt*1000),kills:g.kills,falls:0},smith:true,healer:false,carry};
          }
        }
      }
      if(!this.openingGuided)this.clock=Math.max(0,this.clock-dt);
      if(this.supports()===2)this.result='won';
      else if(this.clock===0)this.result='won';
    }else if(stage===2){
      if(!w.alive[h])return null;
      if(this.healer&&d(this.wagon,hero)<8){
        const aid=this.routeName==='sheltered'&&this.remaining()>0?ESCORT_SHELTER_HEAL:ESCORT_HEAL;
        w.hp[h]=Math.min(w.maxHp[h],w.hp[h]+w.maxHp[h]*aid*dt);
      }
      if(!this.startedEscort&&d(this.wagon,hero)<7){
        this.startedEscort=true;
        this.waveGuards=this.encounter(this.wagon,['hound','raider'],0.27);
      }
      if(this.startedEscort&&!this.remaining()&&d(this.wagon,hero)<8){
        const next=this.route[this.wagonLeg+1];
        if(!next){this.result='won';return this.result;}
        const length=d(this.wagon,next),step=(this.routeName==='short'?ESCORT_SHORT_SPEED:ESCORT_SHELTER_SPEED)*dt;
        if(length<=step){
          Object.assign(this.wagon,next);this.wagonLeg++;
          this.waveGuards=this.routeName==='short'?this.encounter(next,['crossbow','plate'],0.36):
            this.encounter(next,['hound','raider','crossbow'],this.routeName==='sheltered'?0.26:0.31);
          if(this.routeName==='short'){
            const shield=this.waveGuards[1].id;
            w.hp[shield]=w.maxHp[shield]=Math.min(w.maxHp[shield],w.maxHp[h]*0.24);
            w.armor[shield]=Math.min(w.armor[shield],12);
            w.gold[shield]=Math.round(killGold(Math.max(1,g.wave),g.c.enemies.raider.rewardMult,false,g.c.economy)*g.diff.gold*(g.chapter.goldMult??1));
          }
        }else{
          this.wagon.x+=(next.x-this.wagon.x)*step/length;
          this.wagon.y+=(next.y-this.wagon.y)*step/length;
        }
      }
    }else{
      if(this.healer&&w.alive[h]&&d(hero,{x:w.x[g.bastionId],y:w.y[g.bastionId]})<15)
        w.hp[h]=Math.min(w.maxHp[h],w.hp[h]+w.maxHp[h]*0.018*dt);
      if(stage===1&&this.wave>this.interceptResolved){
        const bx=w.x[g.bastionId],by=w.y[g.bastionId];
        if(this.waveGuards.some(e=>this.alive(e)&&Math.hypot(w.x[e.id]-bx,w.y[e.id]-by)<=INTERCEPT_RADIUS))this.interceptBreached=true;
        if(!this.remaining()){
          this.interceptResolved=this.wave;
          if(!this.interceptBreached){this.intercepts++;g.gold+=INTERCEPT_GOLD;}
        }
      }
      if(this.remaining())return null;
      const count=stage===1?2:3;
      if(this.wave===count){this.result='won';return this.result;}
      this.wait=Math.max(0,this.wait-dt);
      if(this.wait===0){
        this.wave++;g.wave=this.wave;
        this.interceptBreached=false;
        this.wait=5;
        if(stage===3&&this.wave===count){
          this.spawnPassBoss(true);
        }else if(stage===1&&this.wave===2){
          this.waveGuards=this.encounter(safeDefense[1],['raider','raider','hound'],0.85);
          const siege=this.defenseCatapult=this.spawn('catapult',3,19,0.18), w=g.w;
          // A vulnerable engine that attacks the fortress, not a wave-10 tank or a gold windfall.
          w.dmg[siege.id]=Math.max(w.dmg[siege.id],w.maxHp[g.bastionId]*0.038);
          w.gold[siege.id]=Math.round(killGold(g.wave,g.c.enemies.crossbow.rewardMult,false,g.c.economy)*g.diff.gold*(g.chapter.goldMult??1));
          this.waveGuards.push(siege);
        }else this.waveGuards=this.encounter(safeDefense[this.wave-1],this.wave===1?['raider','hound','crossbow']:['raider','raider','hound','crossbow'],stage===1?0.85:0.37);
      }
    }
    return this.result;
  }
  private spawnPassBoss(withGuards:boolean){
    const w=this.g.w;
    this.boss=this.spawn('frost_titan',12,9,0.12);
    const boss=this.boss.id;
    this.g.storyTitan={id:boss,gen:this.boss.gen,windup:1.15,until:0};
    w.hp[boss]=w.maxHp[boss]=Math.max(700,w.maxHp[boss]*0.68);
    w.xp[boss]=this.practice?0:350;w.gold[boss]=this.practice?0:450;
    this.waveGuards=[this.boss,...(withGuards?this.encounter({x:15,y:9},['hound','crossbow'],0.32):[])];
  }
  private startMissionEncounter(override?:Encounter){
    const spec=override??this.mission?.encounters[this.wave];if(!spec){this.endMainMission();return;}
    const g=this.g, hero=g.heroId, w=g.w;
    const [x,y]=spec.at??(override?g.c.map.gates[(this.wave+2)%4].road.at(-2)!.map((a,i)=>a+(i?-8:5)):this.mission?.kind==='escort'?[this.wagon.x,this.wagon.y]:
      this.mission?.kind==='defense'||this.mission?.kind==='finale'?lateAttackSites[this.wave%4]:
      g.c.map.gates[(this.wave+1)%4].road.at(-2)!);
    this.wave++;g.wave=Math.min(4,this.wave);
    this.hold=0;
    this.site={x,y};
    const tier=(this.mission?.chapter??3)-3;
    const dps=Math.max(1,Math.min(65+tier*28,w.dmg[hero]/Math.max(0.25,w.atkInt[hero])));
    const scouts=this.checkpoint.tactic==='scouts'&&!!this.mission?.choice&&this.wave===1;
    this.boss=null;this.ward=null;this.wardGuards=[];this.bossWardOff=false;g.storyWard=undefined;g.storyStorm=undefined;g.storyRift=undefined;g.storyBog=undefined;g.storyCaptainEcho=undefined;this.lightningOpenedUntil=0;
    const suppressSiege=!override&&(roadHomeScouts(this.checkpoint)&&this.wave===3||
      brokeSiegeReserve(this.checkpoint)&&this.wave===FINALE_SIEGE_WAVE);
    const original=suppressSiege?spec.enemies.map(id=>id==='catapult'?'crossbow':id):spec.enemies;
    const enemies=this.bonusActive||this.checkpoint.sunken?original:marchEnemies(this.checkpoint.stage,this.wave,this.checkpoint.marches,original);
    this.waveGuards=enemies.filter(id=>g.enemyTypes.includes(id)).map((id,i)=>{
      const a=i*2.399, r=3+i*.5;
      const ref=this.spawn(id,x+Math.cos(a)*r,y+Math.sin(a)*r,0.38), e=ref.id;
      const strength=(scouts ? 0.75 : 1)*(1+tier*.11);
      w.hp[e]=w.maxHp[e]=Math.round(Math.max(35,dps*(2.2+(i%3)*.5)*strength));
      w.dmg[e]=Math.min(w.dmg[e],w.maxHp[hero]*(.024+tier*.003));
      w.armor[e]=Math.min(w.armor[e],12+tier*2);
      if(this.wave===2&&id==='plate'&&forgeArmoryAid(this.checkpoint))w.armor[e]=Math.max(0,w.armor[e]-ARMORY_ARMOR_REDUCTION);
      w.xp[e]=Math.floor(30*(1+tier*.45));w.gold[e]=Math.floor((this.mission?.reward??500)*.025);
      return ref;
    });
    if(spec.boss&&g.enemyTypes.includes(spec.boss)){
      this.boss=this.spawn(spec.boss,x,y,0.2);
      const e=this.boss.id;
      if(spec.boss==='siege_breaker')g.storySiege={id:e,gen:w.gen[e],dx:1,dy:0};
      if(spec.boss==='storm_regent')g.storyStorm={id:e,gen:w.gen[e]};
      if(spec.boss==='rift_lord')g.storyRift={id:e,gen:w.gen[e],windup:1.35};
      if(spec.boss==='bog_matron')g.storyBog={id:e,gen:w.gen[e],snareUntil:0};
      w.hp[e]=w.maxHp[e]=Math.round(Math.max(430,dps*(13+tier*3)*(scouts ? 0.82 : 1)));
      w.dmg[e]=w.maxHp[hero]*(.047+tier*.006);
      w.armor[e]=Math.min(w.armor[e],16+tier*3);
      w.xp[e]=250+tier*95;w.gold[e]=Math.floor((this.mission?.reward??500)*.17);
      this.waveGuards.push(this.boss);
      if((this.mission?.chapter??0)>=5)g.storyWard={id:e,gen:w.gen[e],hpFloor:Math.round(w.maxHp[e]*0.52)};
    }
  }
  private normalizeReinforcements(){
    const g=this.g,w=g.w,h=g.heroId;
    for(let i=0;i<w.n;i++){
      if(!w.alive[i]||w.kind[i]!==KIND.enemy||(w.flags[i]&FLAG.neutral)||this.spawned.get(i)===w.gen[i])continue;
      this.spawned.set(i,w.gen[i]);
      const base=Math.max(35,Math.min(250,w.dmg[h]*1.5));
      w.hp[i]=Math.min(w.hp[i],base);w.maxHp[i]=base;
      w.dmg[i]=Math.min(w.dmg[i],w.maxHp[h]*.022);w.armor[i]=Math.min(w.armor[i],14);
      w.gold[i]=this.practice?0:8;w.xp[i]=this.practice?0:15;
    }
  }
  private bossPhase(hero:Point,alive:boolean,dt:number){
    const g=this.g,w=g.w,h=g.heroId,ward=g.storyWard;
    if(!ward||!this.boss||!this.alive(this.boss)||this.bossWardOff)return;
    if(!this.ward&&w.hp[ward.id]<=ward.hpFloor+.01){
      const ex=w.x[ward.id],ey=w.y[ward.id], east=ex<0, road=g.c.map.gates[east?1:3].road;
      this.ward=xy(road.at(-2)!);
      if(Math.hypot(ex-this.ward.x,ey-this.ward.y)<7)this.ward=xy(g.c.map.gates[0].road.at(-2)!);
      this.hold=0;
      this.wardGuards=this.encounter(this.ward,openedCaptainWard(this.checkpoint)&&g.enemyTypes[w.type[ward.id]]==='void_herald'?['plate']:['crossbow','plate'],.2);
      for(const e of this.wardGuards){
        w.hp[e.id]=w.maxHp[e.id]=Math.max(50,Math.min(420,w.dmg[h]*2.1));
        w.dmg[e.id]=Math.min(w.dmg[e.id],w.maxHp[h]*.026);w.armor[e.id]=Math.min(w.armor[e.id],14);
        w.gold[e.id]=15;w.xp[e.id]=25;
      }
    }
    if(!this.ward)return;
    const cleared=!this.wardGuards.some(e=>this.alive(e));
    const strike=g.storyStorm?.strike;
    const lightning=alive&&cleared&&!!strike&&strike.tick===g.tick&&
      d(strike,this.ward)<=strike.r&&d(strike,hero)>strike.r+w.r[h];
    if(!lightning){
      if(!alive||!cleared||d(hero,this.ward)>BOSS_WARD_RADIUS){this.hold=0;return;}
      this.hold+=dt;
      if(this.hold<BOSS_WARD_HOLD)return;
    }else this.lightningOpenedUntil=g.tick+Math.ceil(3/g.dt);
    this.ward=null;this.bossWardOff=true;g.storyWard=undefined;
    if(g.enemyTypes[w.type[ward.id]]==='frost_titan')g.storyTitan={id:ward.id,gen:w.gen[ward.id],windup:1.15,until:0};
    w.hp[h]=Math.min(w.maxHp[h],w.hp[h]+w.maxHp[h]*.22);
    if(this.mission?.kind==='finale'&&g.enemyTypes[w.type[ward.id]]==='void_herald'&&alive){
      const duration=Math.ceil(1.65/g.dt);
      g.storyCaptainEcho={id:ward.id,gen:w.gen[ward.id],mark:{...hero,r:4.5,duration,until:g.tick+duration},openingUntil:0};
    }
  }
  private resolveCaptainEcho(hero:Point,alive:boolean){
    const g=this.g,w=g.w,h=g.heroId,echo=g.storyCaptainEcho;
    if(!echo)return;
    if(!w.alive[echo.id]||w.gen[echo.id]!==echo.gen){g.storyCaptainEcho=undefined;return;}
    const mark=echo.mark;
    if(!mark||g.tick<mark.until)return;
    echo.mark=undefined;
    g.events.push({t:'enemyAbility',id:echo.id,ability:'marked_strike',x:mark.x,y:mark.y,r:mark.r});
    if(!alive)return;
    if(d(mark,hero)<=mark.r+w.r[h])g.damage(h,w.maxHp[h]*.09,echo.id);
    else echo.openingUntil=g.tick+Math.ceil(4/g.dt);
  }
  private endMainMission(){
    const bonus=this.mission?.bonus;
    if(bonus&&this.checkpoint.bonusRequested&&!this.bonusActive){
      if(this.checkpoint.stage===SUNKEN_STAGE){this.detourReady=true;return null;}
      this.primaryCheckpoint=this.checkpointAfterVictory(false);
      this.bonusActive=true;this.startMissionEncounter(bonus.encounter);return this.result;
    }
    this.result='won';return this.result;
  }
  private advanceMission(hero:Point,alive:boolean,dt:number){
    const m=this.mission!, g=this.g, w=g.w,h=g.heroId;
    this.normalizeReinforcements();this.bossPhase(hero,alive,dt);this.resolveCaptainEcho(hero,alive);
    const aid=lastConvoyAid(this.checkpoint);
    if(this.healer&&alive&&(m.kind==='escort'?d(hero,this.wagon)<8:Math.hypot(hero.x,hero.y)<12)){
      const heal=aid==='healer'&&this.remaining()>0?.026:.013;
      w.hp[h]=Math.min(w.maxHp[h],w.hp[h]+w.maxHp[h]*heal*dt);
    }
    if(this.bonusActive){
      if(!this.remaining()&&alive&&this.site&&d(hero,this.site)<4){
        if(this.checkpoint.sunken&&this.wave<keepEncounters.length){this.startMissionEncounter(keepEncounters[this.wave]);return null;}
        this.bonusDone=true;this.result='won';
      }
      return this.result;
    }
    const defense=m.kind==='defense'||m.kind==='finale';
    if(m.kind==='escort'){
      if(!alive||d(hero,this.wagon)>8||this.remaining())return null;
      if(!this.wave){this.startMissionEncounter();return null;}
      const next=this.route[this.wagonLeg+1];
      if(!next){
        if(this.wave<m.encounters.length){this.startMissionEncounter();return null;}
        return this.endMainMission();
      }
      const length=d(this.wagon,next),step=(aid==='smith'?4.8:4)*dt;
      if(length<=step){
        Object.assign(this.wagon,next);this.wagonLeg++;
        if(this.wave<m.encounters.length&&this.pulledFerryLeg!==this.wagonLeg)this.startMissionEncounter();
      }else{
        this.wagon.x+=(next.x-this.wagon.x)*step/length;this.wagon.y+=(next.y-this.wagon.y)*step/length;
      }
    }else if(!this.remaining()){
      const claims=!defense&&m.kind!=='boss';
      if(this.wave&&claims&&this.site){
        if(!alive||d(hero,this.site)>CAPTURE_RADIUS){this.hold=0;return null;}
        this.hold+=dt;
        if(this.hold<(m.kind==='capture'?CAPTURE_SECONDS:1))return null;
        if(m.kind==='refuge')w.hp[h]=Math.min(w.maxHp[h],w.hp[h]+w.maxHp[h]*(REFUGE_HEAL_SHARE+(oasisWaterAid(this.checkpoint)?RESERVE_WATER_HEAL_EXTRA:0)));
      }
      if(this.wave>=m.encounters.length)return this.endMainMission();
      this.wait=Math.max(0,this.wait-dt);
      if(this.wait===0){this.startMissionEncounter();this.wait=defense?4:0;}
    }
    return this.result;
  }
  markers():Marker[]{
    const escortMarkers=():Marker[]=>{
      const ambush=this.escortAmbushPoint;
      const warning=this.ferryAmbush;
      return [...(ambush?[{...ambush,label:'attack' as const,color:'#ff9e78',name:{ru:'Засада',en:'Ambush'}}]:[]),
        ...(warning?[{x:warning.x,y:warning.y,label:'attack' as const,color:'#a4e0fb',name:{ru:'Будущая засада',en:'Upcoming ambush'}}]:[]),
        {...this.wagon,label:'wagon',color:'#f4da89'}];
    };
    if(this.practice)return this.boss&&this.alive(this.boss)?[{
      x:this.g.w.x[this.boss.id],y:this.g.w.y[this.boss.id],label:'boss',color:'#f398e6',
      name:this.regionalBoss?regionalName(this.regionalBoss):this.titanBoss?HUNT_BOSS_NAMES[this.titanBoss]:this.practiceBoss==='siege_breaker'?{ru:'Осадный сокрушитель',en:'Siege Breaker'}:
        this.practiceBoss==='rift_lord'?{ru:'Владыка разлома',en:'Rift Lord'}:{ru:'Ледяной титан',en:'Frost Titan'}
    }]:[];
    if(this.mission){
      if(this.ward)return [{...this.ward,label:'ward',color:'#89e5ff'}];
      if(this.bonusActive&&this.site)return [{...this.site,label:'site',color:'#9be5a4',name:this.checkpoint.sunken?keepEncounters[this.wave-1]?.label:this.mission.bonus?.title}];
      if(this.mission.kind==='escort')return escortMarkers();
      const siege=this.defenseSiege;
      if(siege)return [{x:siege.x,y:siege.y,label:'siege',color:'#ff876e'}];
      if(this.boss&&this.alive(this.boss))return [{x:this.g.w.x[this.boss.id],y:this.g.w.y[this.boss.id],label:'boss',color:'#f398e6',name:this.mission.encounters[this.wave-1]?.label}];
      const incoming=this.incomingAttack;
      if(incoming)return [{x:incoming.x,y:incoming.y,label:'attack',color:incoming.siege?'#ff876d':'#ffd07d',name:incoming.label}];
      if(this.site)return [{...this.site,label:'site',color:'#ffcc69',name:this.mission.encounters[this.wave-1]?.label}];
      return [];
    }
    if(this.checkpoint.stage===0)return this.spots.filter(s=>!s.rescued&&(!this.openingGuided||s.key==='smith')).map(({x,y,key})=>({x,y,label:key,color:'#ffcc69'}));
    const warning=this.defenseWarning??this.passWarning;
    if(warning)return [{...warning,label:'attack',color:'#ff9e78'}];
    const siege=this.defenseSiege;
    if(siege)return [{x:siege.x,y:siege.y,label:'siege',color:'#ff876e'}];
    if(this.checkpoint.stage===2)return escortMarkers();
    if(this.boss&&this.alive(this.boss))return [{x:this.g.w.x[this.boss.id],y:this.g.w.y[this.boss.id],label:'boss',color:'#f398e6'}];
    return [];
  }
  detourCheckpoint():FifthCheckpoint|null{
    if(!this.detourReady)return null;
    const carry=this.g.carryOut();for(const s of carry)s.bastionDamage=0;
    return {...this.checkpoint,sunken:true,carry};
  }
  nextCheckpoint():FifthCheckpoint|null{
    return this.result==='won'&&!this.practice?this.checkpointAfterVictory(this.bonusDone):null;
  }
  private checkpointAfterVictory(bonusDone:boolean):FifthCheckpoint{
    const carry=this.g.carryOut();
    if(this.mission)for(const s of carry)s.gold+=this.mission.reward+(bonusDone?this.mission.bonus?.reward??0:0);
    const stars=bonusDone?[...new Set([...(this.checkpoint.stars??[]),this.checkpoint.stage])]:this.checkpoint.stars;
    // Gear and attributes carry; a fallen fortress does not poison the next checkpoint.
    for(const s of carry) s.bastionDamage=0;
    return {...this.checkpoint,openingSaved:undefined,openingRecap:undefined,stage:this.checkpoint.stage+1,smith:this.smith,healer:this.healer,tactic:undefined,bonusRequested:undefined,sunken:undefined,stars,carry};
  }
}
