import {flCanSpendSpeedSoul} from './forgottenSpeedEconomy';
import {flChooseStaffSpecialization,type FlStaffChoice} from './forgottenStaffSpecialization';
import {flFrostRecallInteract,flFrostRecallReady,flFrostRecallReward,flFrostRecallValid,type FrostRecallStage} from './forgottenFrostRecallTrial';
import {flCompleteRegionalRaid} from './forgottenRaidCompletion';
import {flRebirthCombatFactors} from './forgottenRebirthCombat';
import {flIsStandardGear} from './forgottenLegendaryGear';
import {flFrostDiscover,flFrostValidateLandmarks,type FlFrostLandmarkId} from './forgottenFrostMountainsLandmarks';
import {newFrostContractBook,frostContractValidate,frostContractPreserves,type FrostContractBook} from './forgottenFrostMountainsContracts';
import {FROST_MOUNTAINS_MAP,type FrostMountainsSpecies,type FrostMountainsGate,type FrostMountainsObjectId} from './forgottenFrostMountainsMap';
import {FL_WEAPONS,FL_GEAR,flGearHasBenefit,flLevel,flEffective,flMaxHp,type FlStat,type FlPoint,type FlWeaponId,type FlGear} from './forgottenLands';
import {flGridDistance as dist,flGridPath,flResolveKillReward,type FlMobRewardPolicy} from './forgottenRegionalCombat';
import {flWeaponPhase,flEnemyPlan,flHeroAbility,flWeaponCooldownTicks,flLifestealHeal,flCanSpendLifesteal} from './forgottenCombatRules';
import {flFrostMissionGates,flFrostMissionMobAllowed,flFrostMissionValid,flFrostApplyMission,flFrostIsMissionId,flFrostMissionPreserved,flFrostMissionPlan} from './forgottenFrostMountainsMissions';
import type {FlWorldHero} from './forgottenWorldSave';
import {flPetValid,flPetTick,flPetWard,flPetPotionRequest,flPetPotionResult,type FlPet} from './forgottenPetEquipment';
export type FlFrostHero=FlWorldHero&{pet:FlPet|null};
import {planFrostDragonStrike,tickFrostDragonStrike,validateFrostDragonPending,dragonArena,type DragonPending} from './forgottenFrostMountainsBoss';

type Def={hp:number;atk:number;stat:FlStat;xp:number;gold:number;respawn:number;range:number;reward:FlMobRewardPolicy};
const standard={crystals:2,souls:1,shards:0};
export const FROST_MOBS:Record<FrostMountainsSpecies,Def>={
 frostWolf:{hp:330,atk:22,stat:'moveSpeed',xp:45,gold:28,respawn:105,range:1,reward:standard},
 iceBoar:{hp:430,atk:25,stat:'physical',xp:53,gold:34,respawn:115,range:1,reward:standard},
 snowWisp:{hp:295,atk:27,stat:'magic',xp:58,gold:37,respawn:120,range:3,reward:standard},
 frostBandit:{hp:470,atk:28,stat:'armor',xp:65,gold:43,respawn:130,range:1,reward:standard},
 frostRare:{hp:950,atk:33,stat:'critDamage',xp:145,gold:125,respawn:480,range:1,reward:{crystals:6,souls:1,shards:0}},
 cavernWarden:{hp:1200,atk:36,stat:'crush',xp:215,gold:180,respawn:0,range:2,reward:{crystals:8,souls:3,shards:1}},
 summitGuardian:{hp:1450,atk:39,stat:'regen',xp:255,gold:210,respawn:0,range:1,reward:{crystals:8,souls:3,shards:1}},
 frostDragon:{hp:2400,atk:43,stat:'health',xp:380,gold:340,respawn:0,range:3,reward:{crystals:10,souls:7,shards:1}}
};
export type FrostMob={id:FrostMountainsObjectId;kind:FrostMountainsSpecies;p:FlPoint;home:FlPoint;hp:number;cd:number;respawnAt:number;stun?:number;heroCredit?:true;raid?:true;cycle?:number;pending?:DragonPending};
export type FlFrostMountainsCombatSnapshot={schema:1;recallTrial:FrostRecallStage;landmarks:FlFrostLandmarkId[];contracts:FrostContractBook;tick:number;hero:FlPoint;mobs:FrostMob[];kills:Record<FrostMountainsSpecies,number>;stage:number;claimed:FrostMountainsObjectId[];nodes:Partial<Record<FrostMountainsObjectId,number>>;raidActive:boolean;raidKills:number;patrolRaids:number;bastionHp:number;bastionMax:number;fort:{hp:number;armor:number;towers:number;guards:number;autoRepair:boolean};completed:boolean;log:string[]};
const map=FROST_MOUNTAINS_MAP;
export const frostId=(key:string):FrostMountainsObjectId=>('frost:'+key) as FrostMountainsObjectId;
const mk=(id:FrostMountainsObjectId,kind:FrostMountainsSpecies,p:FlPoint,raid=false):FrostMob=>({id,kind,p:{...p},home:{...p},hp:FROST_MOBS[kind].hp,cd:0,respawnAt:0,...(raid?{raid:true as const}:{}),...(kind==='frostDragon'?{cycle:0}:{})});
export const flFrostGates=(s:FlFrostMountainsCombatSnapshot):ReadonlySet<FrostMountainsGate>=>flFrostMissionGates(s);
export const flFrostGrid=(s:FlFrostMountainsCombatSnapshot)=>{const gs=flFrostGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)};};
const arena=(s:FlFrostMountainsCombatSnapshot)=>{const gs=flFrostGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)&&dragonArena(p)};};
const msg=(s:FlFrostMountainsCombatSnapshot,v:string)=>{s.log.push(v);s.log=s.log.slice(-8);};
const species=Object.keys(FROST_MOBS) as FrostMountainsSpecies[];
export function flCreateFrostMountains():FlFrostMountainsCombatSnapshot{return {schema:1,recallTrial:0,landmarks:[],contracts:newFrostContractBook(),tick:0,hero:{...map.home},mobs:map.spawns.map(m=>mk(m.id,m.species,m.p)),kills:Object.fromEntries(species.map(k=>[k,0])) as Record<FrostMountainsSpecies,number>,stage:0,claimed:[],nodes:{},raidActive:false,raidKills:0,patrolRaids:0,bastionHp:600,bastionMax:600,fort:{hp:0,armor:0,towers:0,guards:0,autoRepair:false},completed:false,log:[]};}
export const flFrostPath=(s:FlFrostMountainsCombatSnapshot,to:FlPoint,range=0,combat=false)=>{const ent=s.mobs.find(m=>m.kind==='frostDragon'&&m.hp>0&&m.p.x===to.x&&m.p.y===to.y);if(combat&&ent&&flFrostGates(s).has('boss')){const a=arena(s);if(!a.walkable(s.hero))return flGridPath(flFrostGrid(s),s.hero,{x:41,y:7});return flGridPath(a,s.hero,to,range,true);}return flGridPath(flFrostGrid(s),s.hero,to,range,combat);};
export function flFrostMove(s:FlFrostMountainsCombatSnapshot,p:FlPoint){if(dist(s.hero,p)!==1||!flFrostGrid(s).walkable(p))return false;s.hero={...p};s.landmarks=flFrostDiscover(s.landmarks,s.hero,flFrostGates(s));return true;}
export function flFrostDash(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,dx:number,dy:number){if(h.dodgeCd||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;let moved=false;for(let i=0;i<2;i++){if(!flFrostMove(s,{x:s.hero.x+dx,y:s.hero.y+dy}))break;moved=true;}if(moved)h.dodgeCd=12;return moved;}
export function flFrostAvailable(s:FlFrostMountainsCombatSnapshot){const g=flFrostGates(s);return s.mobs.filter(m=>m.hp>0&&flFrostMissionMobAllowed(s,m.id)&&(!map.spawns.find(x=>x.id===m.id)?.gate||g.has(map.spawns.find(x=>x.id===m.id)!.gate!)));}
const kill=(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,m:FrostMob,src:'hero'|'fort'='hero')=>{
 const d=FROST_MOBS[m.kind],r=flResolveKillReward(d,d.reward,src==='hero'||m.heroCredit===true);m.hp=0;delete m.pending;m.respawnAt=!m.raid&&d.respawn?s.tick+d.respawn:0;
 if(m.raid)s.raidKills++;else s.kills[m.kind]++;
 h.xp+=r.xp;h.gold+=r.gold;h.crystals+=r.crystals;h.souls+=r.souls;h.shards+=r.shards;
 if(r.stat!==null){h.stats[r.stat]++;if(r.stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);}msg(s,'kill:'+m.kind);
};
const offsets=[{x:15,y:29},{x:23,y:30},{x:35,y:29},{x:17,y:33}];
export function flFrostStartRaid(s:FlFrostMountainsCombatSnapshot){if(s.raidActive||dist(s.hero,map.home)>4||!s.completed)return false;s.raidActive=true;const n=Math.min(15,9+s.patrolRaids);for(let i=0;i<n;i++){const p=offsets[i%4];if(!flFrostGrid(s).walkable(p))throw Error('invalid raid spawn');s.mobs.push(mk(frostId('raid:'+s.patrolRaids+':'+i),i%3===2?'iceBoar':'frostBandit',p,true));}return true;}
function applyDamage(h:FlFrostHero,amount:number){const res=flPetWard(h.pet,'hero',amount,h.hp,flMaxHp(h));h.pet=res.pet;h.hp-=res.damage;}
export function flFrostPotion(h:FlFrostHero){if(h.pots<=0||h.hp<=0||h.hp>=flMaxHp(h))return false;h.pots--;h.hp=Math.min(flMaxHp(h),h.hp+65);return true;}
export function flFrostStep(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,target?:string,lifestealUnlocked=false,cycle='0'){
 const scale=flRebirthCombatFactors(cycle);
 s.tick++;h.pet=flPetTick(h.pet);h.abilityCd=Math.max(0,h.abilityCd-1);h.returnCd=Math.max(0,h.returnCd-1);h.dodgeCd=Math.max(0,h.dodgeCd-1);
 for(let i=0;i<h.weaponCd.length;i++)h.weaponCd[i]=Math.max(0,h.weaponCd[i]-1);
 const max=flMaxHp(h),g=flFrostGrid(s),ag=arena(s);
 if(s.fort.towers+s.fort.guards>0&&s.tick%40===0)h.gold+=s.fort.towers+s.fort.guards;
 for(const m of s.mobs)if(!m.hp&&m.respawnAt&&m.respawnAt<=s.tick){m.hp=FROST_MOBS[m.kind].hp;m.p={...m.home};m.respawnAt=0;m.cd=0;delete m.stun;delete m.heroCredit;delete m.pending;}
 const live=flFrostAvailable(s);let weaponDamage=0;
 flWeaponPhase(g,s.hero,h,live,FL_WEAPONS,s.tick,()=>flLevel(h),stat=>flEffective(h,stat),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),m=>kill(s,h,m),target,m=>m.kind==='frostDragon'?ag:g,m=>m.kind==='frostDragon'?!!m.pending&&(m.cycle??0)%2===1:m.kind==='cavernWarden'||m.kind==='summitGuardian'?m.stun===undefined:true,(_m,damage)=>weaponDamage+=damage,scale.hero);
 if(lifestealUnlocked&&h.stats.lifesteal>0)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(weaponDamage,h.stats.lifesteal,flMaxHp(h)));
 for(const m of live){
  if(!m.hp)continue;if(m.stun){m.stun--;if(m.pending){delete m.pending;m.cd=Math.max(m.cd,3);}continue;}
  const d=FROST_MOBS[m.kind];m.cd=Math.max(0,m.cd-1);
  if(m.raid){const b=map.objects[0].p;if(dist(m.p,b)<=4&&s.tick%4===0){m.hp=Math.max(0,m.hp-s.fort.towers*12-s.fort.guards*7);if(!m.hp){kill(s,h,m,'fort');continue;}}
   if(dist(m.p,b)<=1){if(!m.cd){s.bastionHp=Math.max(0,s.bastionHp-Math.max(1,d.atk*scale.enemy-s.fort.armor*3));m.cd=5;}}
   else if(s.tick%3===0){const p=flGridPath(g,m.p,b,1)[0];if(p)m.p=p;}continue;}
  if(m.kind==='frostDragon'){
   if(m.pending){const r=tickFrostDragonStrike(m.pending,s.hero,flEffective(h,'armor'),false,m.cycle??0);applyDamage(h,r.damage*scale.enemy);if(r.pending)m.pending=r.pending;else{delete m.pending;m.cd=r.cd;}continue;}
   if(!ag.walkable(s.hero))continue;const plan=flEnemyPlan(ag,m,s.hero,d.range,s.tick);
   if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){const p=planFrostDragonStrike({...m,cycle:m.cycle??0,pending:m.pending??null},s.hero,flFrostGates(s));if(p){m.pending=p;m.cycle=(m.cycle??0)+1;}}continue;
  }
  const plan=flEnemyPlan(g,m,s.hero,d.range,s.tick);if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){applyDamage(h,Math.max(1,d.atk/(1+flEffective(h,'armor')/12))*scale.enemy);m.cd=5;if(m.kind==='cavernWarden'||m.kind==='summitGuardian')delete m.stun;}
 }
 if(flPetPotionRequest(h.pet,h.hp,flMaxHp(h),h.pots))h.pet=flPetPotionResult(h.pet,flFrostPotion(h));
 if(h.hp<=0){h.deaths++;s.hero={...map.home};h.hp=max;h.gold=Math.floor(h.gold*.9);for(const m of s.mobs)delete m.pending;msg(s,'death');}
 if(s.tick%3===0)h.hp=Math.min(flMaxHp(h),h.hp+flEffective(h,'regen')*.35+(dist(s.hero,map.home)<=3?3:0));
 if(s.raidActive&&s.fort.autoRepair&&s.bastionHp>0&&s.bastionHp<s.bastionMax*.5&&h.gold>=40){h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);}
 if(s.raidActive&&s.bastionHp<=0){s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.bastionHp=s.bastionMax;h.gold=Math.floor(h.gold*.9);msg(s,'raidLost');}
 s.landmarks=flFrostDiscover(s.landmarks,s.hero,flFrostGates(s));
 flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));
}
export function flFrostAbility(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,cycle='0'){const g=flFrostGrid(s),ag=arena(s);const ok=flHeroAbility(g,s.hero,h,flFrostAvailable(s),()=>flLevel(h),()=>flMaxHp(h),m=>kill(s,h,m),m=>m.kind==='frostDragon'?ag:g,flRebirthCombatFactors(cycle).hero);if(ok)flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));return ok;}
export function flFrostFortify(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,k:'hp'|'armor'|'towers'|'guards'|'autoRepair'){if(dist(s.hero,map.objects[0].p)>1)return false;if(k==='autoRepair'){s.fort.autoRepair=!s.fort.autoRepair;return true;}const l=s.fort[k],cost=70+l*35;if(l>=3||h.gold<cost||h.wood<1)return false;h.gold-=cost;h.wood--;s.fort[k]++;if(k==='hp'){s.bastionMax+=80;s.bastionHp+=80;}return true;}
export function flFrostRecallTrial(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,id:FrostMountainsObjectId){return flFrostRecallInteract(s,id,flFrostGates(s),()=>flFrostInteractResource(s,h,id));}
export function flFrostInteractResource(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,key:FrostMountainsObjectId,lifestealUnlocked=false){if(flFrostIsMissionId(key)){const plan=flFrostMissionPlan(s,key);if(!plan)return false;if(plan.slotMilestone===4){if(s.completed||h.unlockedSlots!==3||h.slots[3]!==null||lifestealUnlocked!==true||!Number.isInteger(h.stats.lifesteal)||h.stats.lifesteal<1||!flPetValid(h.pet,true)||!flFrostMissionValid(s)||!flReadFrostMountains(s))return false;h.unlockedSlots=4;s.stage=5;s.completed=true;for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=plan.reward[k];return true;}return flFrostApplyMission(s,h,key);}const o=map.objects.find(o=>o.id===key);if(!o||dist(s.hero,o.p)>1||o.gate&&!flFrostGates(s).has(o.gate))return false;
 if(o.kind==='ore'||o.kind==='wood'){if((s.nodes[key]??0)>s.tick)return false;s.nodes[key]=s.tick+90;if(o.kind==='ore')h.ore++;else h.wood++;return true;}
 if(o.kind==='fountain'||o.kind==='bastion'){h.hp=flMaxHp(h);return true;}
 if(o.kind==='teleport'){if(!s.claimed.includes(key))s.claimed.push(key);s.hero={...map.home};return true;}
 return false;
}
export function flFrostMountainsLeaveStatus(s:FlFrostMountainsCombatSnapshot):'ready'|'raid'|'bastion'{return s.raidActive?'raid':dist(s.hero,map.home)>1?'bastion':'ready';}
const int=(x:unknown,min=0,max=1e9):x is number=>Number.isInteger(x)&&Number(x)>=min&&Number(x)<=max;
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const equalPoint=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
const point=(p:unknown):p is FlPoint=>plain(p)&&Object.keys(p).length===2&&int(p.x,1,map.width-2)&&int(p.y,1,map.height-2);
const allowedClaims=new Set<FrostMountainsObjectId>(['valleyCamp','supplyToken','frozenCache','mountainScout','climber','secretGate','secretChest','iceSeal','summitKeeper','bossGate','portal'].map(frostId));
export function flReadFrostMountains(raw:unknown):FlFrostMountainsCombatSnapshot|null{
 try{
  if(!plain(raw))return null;const json=JSON.stringify(raw);if(json.length>150000)return null;
  const s=JSON.parse(json) as FlFrostMountainsCombatSnapshot,init=flCreateFrostMountains();if(!Object.hasOwn(s,'contracts'))s.contracts=newFrostContractBook();if(!Object.hasOwn(s,'landmarks'))s.landmarks=[];if(!Object.hasOwn(s,'recallTrial'))s.recallTrial=0;
  if(Object.keys(s).length!==Object.keys(init).length||Object.keys(init).some(k=>!Object.hasOwn(s,k))||
   s.schema!==1||!int(s.tick)||!int(s.stage,0,5)||!int(s.patrolRaids)||!int(s.raidKills)||typeof s.raidActive!=='boolean'||typeof s.completed!=='boolean'||s.completed!==(s.stage===5)||!point(s.hero)||
   !plain(s.kills)||Object.keys(s.kills).length!==species.length||species.some(k=>!int(s.kills[k]))||
   !Array.isArray(s.claimed)||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>!allowedClaims.has(k))||
   !plain(s.nodes)||Object.entries(s.nodes).some(([k,v])=>!map.objects.some(o=>o.id===k&&(o.kind==='ore'||o.kind==='wood'))||!int(v,0,s.tick+90))||
   !plain(s.fort)||Object.keys(s.fort).length!==5||!['hp','armor','towers','guards'].every(k=>int(s.fort[k as 'hp'],0,3))||typeof s.fort.autoRepair!=='boolean'||s.bastionMax!==600+80*s.fort.hp||!Number.isFinite(s.bastionHp)||s.bastionHp<=0||s.bastionHp>s.bastionMax||
   !Array.isArray(s.log)||s.log.length>8||s.log.some(x=>typeof x!=='string'||x.length>80))return null;
  const gs=flFrostGates(s);if(!flFrostValidateLandmarks(s.landmarks,gs)||!flFrostRecallValid(s)||!map.walkable(s.hero,gs)||!s.completed&&(s.raidActive||s.patrolRaids!==0||s.raidKills!==0))return null;
  if(!Array.isArray(s.mobs)||s.mobs.length<map.spawns.length||s.mobs.length>map.spawns.length+15||new Set(s.mobs.map(m=>m.id)).size!==s.mobs.length)return null;
  const n=Math.min(15,9+s.patrolRaids);let raids=0;
  const keys=new Set(['id','kind','p','home','hp','cd','respawnAt','stun','heroCredit','raid','cycle','pending']);
  for(const m of s.mobs){
   if(!m||Object.keys(m).some(k=>!keys.has(k))||!Object.hasOwn(FROST_MOBS,m.kind)||!point(m.p)||!point(m.home)||!Number.isFinite(m.hp)||m.hp<0||m.hp>FROST_MOBS[m.kind].hp||!int(m.cd,0,5)||!int(m.respawnAt,0,s.tick+480)||m.stun!==undefined&&!int(m.stun,0,3)||m.heroCredit!==undefined&&m.heroCredit!==true||m.hp>0&&m.respawnAt!==0)return null;
   const spec=map.spawns.find(x=>x.id===m.id);
   if(m.raid===true){
    if(spec||!s.raidActive||m.respawnAt!==0||m.pending||m.cycle!==undefined||!/^frost:raid:\d+:[0-9]{1,2}$/.test(m.id))return null;
    const [wave,index]=m.id.split(':').slice(-2).map(Number);
    if(wave!==s.patrolRaids||index>=n||m.id!==frostId('raid:'+wave+':'+index)||m.kind!==(index%3===2?'iceBoar':'frostBandit')||!equalPoint(m.home,offsets[index%4])||!map.walkable(m.p,gs))return null;
    raids++;
   }else{
    if(m.raid!==undefined||!spec||m.kind!==spec.species||!equalPoint(m.home,spec.p))return null;
    if(!flFrostMissionMobAllowed(s,m.id)||spec.gate&&!gs.has(spec.gate)){
     if(!equalPoint(m.p,m.home)||m.hp!==FROST_MOBS[m.kind].hp||m.cd||m.respawnAt||m.heroCredit||m.stun||m.pending||m.cycle)return null;
    }else if(!map.walkable(m.p,gs))return null;
    const d=FROST_MOBS[m.kind];if(!m.hp&&(d.respawn?m.respawnAt<=s.tick||m.respawnAt>s.tick+d.respawn:m.respawnAt!==0))return null;
    if(m.kind==='frostDragon'){if(!int(m.cycle)||gs.has('boss')&&!arena(s).walkable(m.p)||m.pending!==undefined&&(!m.hp||!m.cycle||!!m.stun||m.cd!==0||!validateFrostDragonPending(m.pending,gs,m.cycle??0)))return null;}
    else if(m.cycle!==undefined||m.pending!==undefined)return null;
   }
  }
  if(!map.spawns.every(x=>s.mobs.some(m=>m.id===x.id))||raids!==(s.raidActive?n:0)||s.raidActive!==s.mobs.some(m=>m.raid&&m.hp>0)||!flFrostMissionValid(s)||!frostContractValidate(s.contracts,s))return null;
  return s;
 }catch{return null;}
}
export function flFrostMountainsPreservesProgress(a:FlFrostMountainsCombatSnapshot,b:FlFrostMountainsCombatSnapshot){return b.recallTrial>=a.recallTrial&&b.tick>=a.tick&&b.patrolRaids>=a.patrolRaids&&b.raidKills>=a.raidKills&&(!a.completed||b.completed)&&a.landmarks.every(id=>b.landmarks.includes(id))&&flFrostMissionPreserved(a,b)&&frostContractPreserves(a,a.contracts,b.contracts)&&species.every(k=>b.kills[k]>=a.kills[k])&&(['hp','armor','towers','guards'] as const).every(k=>b.fort[k]>=a.fort[k]);}
export const FL_FROST_COMBAT_ADAPTER={ready:true,create:flCreateFrostMountains,read:flReadFrostMountains,leaveStatus:flFrostMountainsLeaveStatus,preservesProgress:flFrostMountainsPreservesProgress,dragonClaimed:(s:FlFrostMountainsCombatSnapshot)=>s.completed&&s.stage===5&&s.kills.frostDragon===1&&flFrostMissionValid(s)};

const frostNear=(s:FlFrostMountainsCombatSnapshot,id:FrostMountainsObjectId,range=1)=>{const o=map.objects.find(o=>o.id===id);return !!o&&dist(s.hero,o.p)<=range;};
export function flFrostEquip(h:FlFrostHero,slot:number,id:FlWeaponId|null){if(!Number.isInteger(slot)||slot<0||slot>=h.unlockedSlots||id===null&&slot===0||id!==null&&(!h.owned.includes(id)||h.slots.some((x,i)=>x===id&&i!==slot)))return false;const floor=h.unlockedSlots>=3&&id!==null&&h.slots[slot]!==id?flWeaponCooldownTicks(FL_WEAPONS[id].interval,flEffective(h,'attackSpeed')):1;h.slots[slot]=id;h.weaponCd[slot]=Math.max(h.weaponCd[slot],floor);return true;}
export function flFrostBuy(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,id:FlWeaponId|FlGear|'potion'|'repair'){
 if(!frostNear(s,frostId('merchant'),2))return false;
 if(id==='potion'){if(h.gold<18||h.pots>=9)return false;h.gold-=18;h.pots++;return true;}
 if(id==='repair'){if(h.gold<40||s.bastionHp===s.bastionMax)return false;h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);return true;}
 if(flIsStandardGear(id)){const k=id;if(h.gear.includes(k)||!flGearHasBenefit(h,k)||h.gold<FL_GEAR[k].price)return false;h.gold-=FL_GEAR[k].price;h.gear.push(k);return true;}
 const wid=id as FlWeaponId;if(!Object.hasOwn(FL_WEAPONS,wid)||h.owned.includes(wid))return false;const w=FL_WEAPONS[wid];if(h.gold<w.price||h.ore<w.ore)return false;h.gold-=w.price;h.ore-=w.ore;h.owned.push(wid);return true;
}
export function flFrostSpecializeStaff(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,mode:FlStaffChoice){return flChooseStaffSpecialization(h,mode,frostNear(s,frostId('merchant'),2),s.raidActive);}
export function flFrostUpgrade(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,id:FlWeaponId){if(!h.owned.includes(id)||h.weaponLevels[id]>=5||!frostNear(s,frostId('merchant'),2))return false;const price=h.weaponLevels[id]*4;if(h.crystals<price)return false;h.crystals-=price;h.weaponLevels[id]++;return true;}
export function flFrostSpendSoul(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero,stat:FlStat,lifestealUnlocked=false){if(!Object.hasOwn(h.stats,stat)||!flCanSpendSpeedSoul(h.stats,stat)||stat==='lifesteal'&&!flCanSpendLifesteal(h.stats.lifesteal,lifestealUnlocked)||h.souls<5)return false;h.souls-=5;h.stats[stat]++;if(stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);return true;}
export function flFrostReturn(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero){if(!s.claimed.includes(frostId('portal'))||h.returnCd>0)return false;const trial=flFrostRecallReady(s,flFrostGates(s));s.hero={...map.home};h.returnCd=45;if(trial)flFrostRecallReward(s,h);return true;}
