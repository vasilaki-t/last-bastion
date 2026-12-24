import {flCanSpendSpeedSoul} from './forgottenSpeedEconomy';
import {flChooseStaffSpecialization,type FlStaffChoice} from './forgottenStaffSpecialization';
import {flFireBridgeInteract,flFireBridgeMoved,flFireBridgeDisplaced,flFireBridgeValid,type FireBridgeSurveyStage} from './forgottenFireBridgeSurvey';
import {flCompleteRegionalRaid} from './forgottenRaidCompletion';
import {flRebirthCombatFactors} from './forgottenRebirthCombat';
import {flFireDiscover,flFireValidateLandmarks,type FlFireLandmarkId} from './forgottenFireLandsLandmarks';
import {newFireContractBook,fireContractValidate,fireContractPreserves,type FireContractBook} from './forgottenFireLandsContracts';
import {flClaimEmberMantle,flIsStandardGear} from './forgottenLegendaryGear';
import {FIRE_LANDS_MAP,type FireLandsSpecies,type FireLandsGate,type FireLandsObjectId} from './forgottenFireLandsMap';
import {FL_WEAPONS,FL_GEAR,flGearHasBenefit,flLevel,flEffective,flMaxHp,type FlStat,type FlPoint,type FlWeaponId,type FlGear} from './forgottenLands';
import {flGridDistance as dist,flGridPath,flResolveKillReward,type FlMobRewardPolicy} from './forgottenRegionalCombat';
import {flWeaponPhase,flEnemyPlan,flHeroAbility,flWeaponCooldownTicks,flLifestealHeal,flCanSpendLifesteal} from './forgottenCombatRules';
import {flFireMissionGates,flFireMissionMobAllowed,flFireMissionValid,flFireApplyMission,flFireIsMissionId,flFireMissionPreserved,flFireMissionPlan} from './forgottenFireLandsMissions';
import type {FlWorldHero} from './forgottenWorldSave';
import {flPetValid,flPetTick,flPetWard,flPetPotionRequest,flPetPotionResult,type FlPet} from './forgottenPetEquipment';
export type FlFireHero=FlWorldHero&{pet:FlPet|null};
import {planFireDemonStrike,tickFireDemonStrike,validateFireDemonPending,demonArena,type DemonPending} from './forgottenFireLandsBoss';

type Def={hp:number;atk:number;stat:FlStat;xp:number;gold:number;respawn:number;range:number;reward:FlMobRewardPolicy};
const standard={crystals:2,souls:1,shards:0};
export const FIRE_MOBS:Record<FireLandsSpecies,Def>={
 emberHound:{hp:460,atk:27,stat:'moveSpeed',xp:56,gold:35,respawn:115,range:1,reward:standard},
 magmaBoar:{hp:620,atk:31,stat:'physical',xp:68,gold:43,respawn:125,range:1,reward:standard},
 flameWisp:{hp:415,atk:34,stat:'magic',xp:74,gold:47,respawn:135,range:3,reward:standard},
 ashBandit:{hp:670,atk:36,stat:'armor',xp:82,gold:55,respawn:145,range:1,reward:standard},
 infernalRare:{hp:1400,atk:42,stat:'critDamage',xp:185,gold:160,respawn:520,range:1,reward:{crystals:7,souls:1,shards:0}},
 cinderWarden:{hp:1750,atk:45,stat:'crush',xp:270,gold:225,respawn:0,range:2,reward:{crystals:10,souls:3,shards:1}},
 forgeGuardian:{hp:2100,atk:48,stat:'regen',xp:325,gold:260,respawn:0,range:1,reward:{crystals:10,souls:3,shards:1}},
 demonLord:{hp:3500,atk:52,stat:'health',xp:480,gold:420,respawn:0,range:3,reward:{crystals:12,souls:8,shards:1}}
};
export type FireMob={id:FireLandsObjectId;kind:FireLandsSpecies;p:FlPoint;home:FlPoint;hp:number;cd:number;respawnAt:number;stun?:number;heroCredit?:true;raid?:true;cycle?:number;pending?:DemonPending};
export type FlFireLandsCombatSnapshot={schema:1;bridgeSurvey:FireBridgeSurveyStage;bridgeProgress:number;landmarks:FlFireLandmarkId[];contracts:FireContractBook;tick:number;hero:FlPoint;mobs:FireMob[];kills:Record<FireLandsSpecies,number>;stage:number;claimed:FireLandsObjectId[];nodes:Partial<Record<FireLandsObjectId,number>>;raidActive:boolean;raidKills:number;patrolRaids:number;bastionHp:number;bastionMax:number;fort:{hp:number;armor:number;towers:number;guards:number;autoRepair:boolean};completed:boolean;log:string[]};
const map=FIRE_LANDS_MAP;
export const fireId=(key:string):FireLandsObjectId=>('fire:'+key) as FireLandsObjectId;
const mk=(id:FireLandsObjectId,kind:FireLandsSpecies,p:FlPoint,raid=false):FireMob=>({id,kind,p:{...p},home:{...p},hp:FIRE_MOBS[kind].hp,cd:0,respawnAt:0,...(raid?{raid:true as const}:{}),...(kind==='demonLord'?{cycle:0}:{})});
export const flFireGates=(s:FlFireLandsCombatSnapshot):ReadonlySet<FireLandsGate>=>flFireMissionGates(s);
export const flFireGrid=(s:FlFireLandsCombatSnapshot)=>{const gs=flFireGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)};};
const arena=(s:FlFireLandsCombatSnapshot)=>{const gs=flFireGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)&&demonArena(p)};};
const msg=(s:FlFireLandsCombatSnapshot,v:string)=>{s.log.push(v);s.log=s.log.slice(-8);};
const species=Object.keys(FIRE_MOBS) as FireLandsSpecies[];
export function flCreateFireLands():FlFireLandsCombatSnapshot{return {schema:1,bridgeSurvey:0,bridgeProgress:0,landmarks:[],contracts:newFireContractBook(),tick:0,hero:{...map.home},mobs:map.spawns.map(m=>mk(m.id,m.species,m.p)),kills:Object.fromEntries(species.map(k=>[k,0])) as Record<FireLandsSpecies,number>,stage:0,claimed:[],nodes:{},raidActive:false,raidKills:0,patrolRaids:0,bastionHp:760,bastionMax:760,fort:{hp:0,armor:0,towers:0,guards:0,autoRepair:false},completed:false,log:[]};}
export const flFirePath=(s:FlFireLandsCombatSnapshot,to:FlPoint,range=0,combat=false)=>{const ent=s.mobs.find(m=>m.kind==='demonLord'&&m.hp>0&&m.p.x===to.x&&m.p.y===to.y);if(combat&&ent&&flFireGates(s).has('demon')){const a=arena(s);if(!a.walkable(s.hero))return flGridPath(flFireGrid(s),s.hero,{x:44,y:11});return flGridPath(a,s.hero,to,range,true);}return flGridPath(flFireGrid(s),s.hero,to,range,combat);};
export function flFireMove(s:FlFireLandsCombatSnapshot,p:FlPoint){if(dist(s.hero,p)!==1||!flFireGrid(s).walkable(p))return false;const from=s.hero;s.hero={...p};flFireBridgeMoved(s,from);s.landmarks=flFireDiscover(s.landmarks,s.hero,flFireGates(s));return true;}
export function flFireDash(s:FlFireLandsCombatSnapshot,h:FlFireHero,dx:number,dy:number){if(h.dodgeCd||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;let moved=false;for(let i=0;i<2;i++){if(!flFireMove(s,{x:s.hero.x+dx,y:s.hero.y+dy}))break;moved=true;}if(moved)h.dodgeCd=12;return moved;}
export function flFireAvailable(s:FlFireLandsCombatSnapshot){const g=flFireGates(s);return s.mobs.filter(m=>m.hp>0&&flFireMissionMobAllowed(s,m.id)&&(!map.spawns.find(x=>x.id===m.id)?.gate||g.has(map.spawns.find(x=>x.id===m.id)!.gate!)));}
const kill=(s:FlFireLandsCombatSnapshot,h:FlFireHero,m:FireMob,src:'hero'|'fort'='hero')=>{
 const d=FIRE_MOBS[m.kind],r=flResolveKillReward(d,d.reward,src==='hero'||m.heroCredit===true);m.hp=0;delete m.pending;m.respawnAt=!m.raid&&d.respawn?s.tick+d.respawn:0;
 if(m.raid)s.raidKills++;else s.kills[m.kind]++;
 h.xp+=r.xp;h.gold+=r.gold;h.crystals+=r.crystals;h.souls+=r.souls;h.shards+=r.shards;
 if(r.stat!==null){h.stats[r.stat]++;if(r.stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);}msg(s,'kill:'+m.kind);
};
const offsets=[{x:23,y:30},{x:27,y:30},{x:25,y:32},{x:24,y:31}];
export function flFireStartRaid(s:FlFireLandsCombatSnapshot){if(s.raidActive||dist(s.hero,map.home)>4||!s.completed)return false;s.raidActive=true;const n=Math.min(15,9+s.patrolRaids);for(let i=0;i<n;i++){const p=offsets[i%4];if(!flFireGrid(s).walkable(p))throw Error('invalid raid spawn');s.mobs.push(mk(fireId('raid:'+s.patrolRaids+':'+i),i%3===2?'magmaBoar':'ashBandit',p,true));}return true;}
function applyDamage(h:FlFireHero,amount:number){const res=flPetWard(h.pet,'hero',amount,h.hp,flMaxHp(h));h.pet=res.pet;h.hp-=res.damage;}
export function flFirePotion(h:FlFireHero){if(h.pots<=0||h.hp<=0||h.hp>=flMaxHp(h))return false;h.pots--;h.hp=Math.min(flMaxHp(h),h.hp+65);return true;}
export function flFireStep(s:FlFireLandsCombatSnapshot,h:FlFireHero,target?:string,lifestealUnlocked=false,cycle='0'){
 const scale=flRebirthCombatFactors(cycle);
 s.tick++;h.pet=flPetTick(h.pet);h.abilityCd=Math.max(0,h.abilityCd-1);h.returnCd=Math.max(0,h.returnCd-1);h.dodgeCd=Math.max(0,h.dodgeCd-1);
 for(let i=0;i<h.weaponCd.length;i++)h.weaponCd[i]=Math.max(0,h.weaponCd[i]-1);
 const max=flMaxHp(h),g=flFireGrid(s),ag=arena(s);
 if(s.fort.towers+s.fort.guards>0&&s.tick%40===0)h.gold+=s.fort.towers+s.fort.guards;
 for(const m of s.mobs)if(!m.hp&&m.respawnAt&&m.respawnAt<=s.tick){m.hp=FIRE_MOBS[m.kind].hp;m.p={...m.home};m.respawnAt=0;m.cd=0;delete m.stun;delete m.heroCredit;delete m.pending;}
 const live=flFireAvailable(s);let weaponDamage=0;
 flWeaponPhase(g,s.hero,h,live,FL_WEAPONS,s.tick,()=>flLevel(h),stat=>flEffective(h,stat),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),m=>kill(s,h,m),target,m=>m.kind==='demonLord'?ag:g,m=>m.kind==='demonLord'?!!m.pending&&(m.cycle??0)%2===1:m.kind==='cinderWarden'||m.kind==='forgeGuardian'?m.stun===undefined:true,(_m,damage)=>weaponDamage+=damage,scale.hero);
 if(lifestealUnlocked&&h.stats.lifesteal>0)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(weaponDamage,h.stats.lifesteal,flMaxHp(h)));
 for(const m of live){
  if(!m.hp)continue;if(m.stun){m.stun--;if(m.pending){delete m.pending;m.cd=Math.max(m.cd,3);}continue;}
  const d=FIRE_MOBS[m.kind];m.cd=Math.max(0,m.cd-1);
  if(m.raid){const b=map.objects[0].p;if(dist(m.p,b)<=4&&s.tick%4===0){m.hp=Math.max(0,m.hp-s.fort.towers*12-s.fort.guards*7);if(!m.hp){kill(s,h,m,'fort');continue;}}
   if(dist(m.p,b)<=1){if(!m.cd){s.bastionHp=Math.max(0,s.bastionHp-Math.max(1,d.atk*scale.enemy-s.fort.armor*3));m.cd=5;}}
   else if(s.tick%3===0){const p=flGridPath(g,m.p,b,1)[0];if(p)m.p=p;}continue;}
  if(m.kind==='demonLord'){
   if(m.pending){const r=tickFireDemonStrike(m.pending,s.hero,flEffective(h,'armor'),false,m.cycle??0);applyDamage(h,r.damage*scale.enemy);if(r.pending)m.pending=r.pending;else{delete m.pending;m.cd=r.cd;}continue;}
   if(!ag.walkable(s.hero))continue;const plan=flEnemyPlan(ag,m,s.hero,d.range,s.tick);
   if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){const p=planFireDemonStrike({...m,cycle:m.cycle??0,pending:m.pending??null},s.hero,flFireGates(s));if(p){m.pending=p;m.cycle=(m.cycle??0)+1;}}continue;
  }
  const plan=flEnemyPlan(g,m,s.hero,d.range,s.tick);if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){applyDamage(h,Math.max(1,d.atk/(1+flEffective(h,'armor')/12))*scale.enemy);m.cd=5;if(m.kind==='cinderWarden'||m.kind==='forgeGuardian')delete m.stun;}
 }
 if(flPetPotionRequest(h.pet,h.hp,flMaxHp(h),h.pots))h.pet=flPetPotionResult(h.pet,flFirePotion(h));
 if(h.hp<=0){h.deaths++;s.hero={...map.home};flFireBridgeDisplaced(s);h.hp=max;h.gold=Math.floor(h.gold*.9);for(const m of s.mobs)delete m.pending;msg(s,'death');}
 if(s.tick%3===0)h.hp=Math.min(flMaxHp(h),h.hp+flEffective(h,'regen')*.35+(dist(s.hero,map.home)<=3?3:0));
 if(s.raidActive&&s.fort.autoRepair&&s.bastionHp>0&&s.bastionHp<s.bastionMax*.5&&h.gold>=40){h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);}
 if(s.raidActive&&s.bastionHp<=0){s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.bastionHp=s.bastionMax;h.gold=Math.floor(h.gold*.9);msg(s,'raidLost');}
 
 s.landmarks=flFireDiscover(s.landmarks,s.hero,flFireGates(s));
 flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));
}
export function flFireAbility(s:FlFireLandsCombatSnapshot,h:FlFireHero,cycle='0'){const g=flFireGrid(s),ag=arena(s);const ok=flHeroAbility(g,s.hero,h,flFireAvailable(s),()=>flLevel(h),()=>flMaxHp(h),m=>kill(s,h,m),m=>m.kind==='demonLord'?ag:g,flRebirthCombatFactors(cycle).hero);if(ok)flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));return ok;}
export function flFireFortify(s:FlFireLandsCombatSnapshot,h:FlFireHero,k:'hp'|'armor'|'towers'|'guards'|'autoRepair'){if(dist(s.hero,map.objects[0].p)>1)return false;if(k==='autoRepair'){s.fort.autoRepair=!s.fort.autoRepair;return true;}const l=s.fort[k],cost=70+l*35;if(l>=3||h.gold<cost||h.wood<1)return false;h.gold-=cost;h.wood--;s.fort[k]++;if(k==='hp'){s.bastionMax+=80;s.bastionHp+=80;}return true;}
export function flFireBridgeSurvey(s:FlFireLandsCombatSnapshot,h:FlFireHero){return flFireBridgeInteract(s,h,flFireGates(s));}
export function flFireInteractResource(s:FlFireLandsCombatSnapshot,h:FlFireHero,key:FireLandsObjectId,lifestealUnlocked=false){if(flFireIsMissionId(key)){const plan=flFireMissionPlan(s,key);if(!plan)return false;if(plan.legendaryMilestone===true){if(s.completed||h.unlockedSlots!==4||h.slots[4]!==null||lifestealUnlocked!==true||!Number.isInteger(h.stats.lifesteal)||h.stats.lifesteal<1||!flPetValid(h.pet,true)||!flFireMissionValid(s)||!flReadFireLands(s)||!flClaimEmberMantle(h.gear,true))return false;s.stage=5;s.completed=true;for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=plan.reward[k];return true;}return flFireApplyMission(s,h,key);}const o=map.objects.find(o=>o.id===key);if(!o||dist(s.hero,o.p)>1||o.gate&&!flFireGates(s).has(o.gate))return false;
 if(o.kind==='ore'||o.kind==='wood'){if((s.nodes[key]??0)>s.tick)return false;s.nodes[key]=s.tick+90;if(o.kind==='ore')h.ore++;else h.wood++;return true;}
 if(o.kind==='fountain'||o.kind==='bastion'){h.hp=flMaxHp(h);return true;}
 if(o.kind==='teleport'){if(!s.claimed.includes(key))s.claimed.push(key);s.hero={...map.home};flFireBridgeDisplaced(s);return true;}
 return false;
}
export function flFireLandsLeaveStatus(s:FlFireLandsCombatSnapshot):'ready'|'raid'|'bastion'{return s.raidActive?'raid':dist(s.hero,map.home)>1?'bastion':'ready';}
const int=(x:unknown,min=0,max=1e9):x is number=>Number.isInteger(x)&&Number(x)>=min&&Number(x)<=max;
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const equalPoint=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
const point=(p:unknown):p is FlPoint=>plain(p)&&Object.keys(p).length===2&&int(p.x,1,map.width-2)&&int(p.y,1,map.height-2);
const allowedClaims=new Set<FireLandsObjectId>(['ashCamp','lostSmith','magmaCrossing','ember1','ember2','ember3','vaultRuins','secretGate','secretChest','infernalForge','forgeSeal','summitGate','bossGate','portal'].map(fireId));
export function flReadFireLands(raw:unknown):FlFireLandsCombatSnapshot|null{
 try{
  if(!plain(raw))return null;const json=JSON.stringify(raw);if(json.length>150000)return null;
  const s=JSON.parse(json) as FlFireLandsCombatSnapshot,init=flCreateFireLands();if(!Object.hasOwn(s,'contracts'))s.contracts=newFireContractBook();if(!Object.hasOwn(s,'landmarks'))s.landmarks=[];if(!Object.hasOwn(s,'bridgeSurvey')&&!Object.hasOwn(s,'bridgeProgress')){s.bridgeSurvey=0;s.bridgeProgress=0;}
  if(Object.keys(s).length!==Object.keys(init).length||Object.keys(init).some(k=>!Object.hasOwn(s,k))||
   s.schema!==1||!int(s.tick)||!int(s.stage,0,5)||!int(s.patrolRaids)||!int(s.raidKills)||typeof s.raidActive!=='boolean'||typeof s.completed!=='boolean'||s.completed!==(s.stage===5)||!point(s.hero)||
   !plain(s.kills)||Object.keys(s.kills).length!==species.length||species.some(k=>!int(s.kills[k]))||
   !Array.isArray(s.claimed)||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>!allowedClaims.has(k))||
   !plain(s.nodes)||Object.entries(s.nodes).some(([k,v])=>!map.objects.some(o=>o.id===k&&(o.kind==='ore'||o.kind==='wood'))||!int(v,0,s.tick+90))||
   !plain(s.fort)||Object.keys(s.fort).length!==5||!['hp','armor','towers','guards'].every(k=>int(s.fort[k as 'hp'],0,3))||typeof s.fort.autoRepair!=='boolean'||s.bastionMax!==760+80*s.fort.hp||!Number.isFinite(s.bastionHp)||s.bastionHp<=0||s.bastionHp>s.bastionMax||
   !Array.isArray(s.log)||s.log.length>8||s.log.some(x=>typeof x!=='string'||x.length>80))return null;
  const gs=flFireGates(s);if(!flFireValidateLandmarks(s.landmarks,gs)||!flFireBridgeValid(s)||!map.walkable(s.hero,gs)||!s.completed&&(s.raidActive||s.patrolRaids!==0||s.raidKills!==0))return null;
  if(!Array.isArray(s.mobs)||s.mobs.length<map.spawns.length||s.mobs.length>map.spawns.length+15||new Set(s.mobs.map(m=>m.id)).size!==s.mobs.length)return null;
  const n=Math.min(15,9+s.patrolRaids);let raids=0;
  const keys=new Set(['id','kind','p','home','hp','cd','respawnAt','stun','heroCredit','raid','cycle','pending']);
  for(const m of s.mobs){
   if(!m||Object.keys(m).some(k=>!keys.has(k))||!Object.hasOwn(FIRE_MOBS,m.kind)||!point(m.p)||!point(m.home)||!Number.isFinite(m.hp)||m.hp<0||m.hp>FIRE_MOBS[m.kind].hp||!int(m.cd,0,5)||!int(m.respawnAt,0,s.tick+520)||m.stun!==undefined&&!int(m.stun,0,3)||m.heroCredit!==undefined&&m.heroCredit!==true||m.hp>0&&m.respawnAt!==0)return null;
   const spec=map.spawns.find(x=>x.id===m.id);
   if(m.raid===true){
    if(spec||!s.raidActive||m.respawnAt!==0||m.pending||m.cycle!==undefined||!/^fire:raid:\d+:[0-9]{1,2}$/.test(m.id))return null;
    const [wave,index]=m.id.split(':').slice(-2).map(Number);
    if(wave!==s.patrolRaids||index>=n||m.id!==fireId('raid:'+wave+':'+index)||m.kind!==(index%3===2?'magmaBoar':'ashBandit')||!equalPoint(m.home,offsets[index%4])||!map.walkable(m.p,gs))return null;
    raids++;
   }else{
    if(m.raid!==undefined||!spec||m.kind!==spec.species||!equalPoint(m.home,spec.p))return null;
    if(!flFireMissionMobAllowed(s,m.id)||spec.gate&&!gs.has(spec.gate)){
     if(!equalPoint(m.p,m.home)||m.hp!==FIRE_MOBS[m.kind].hp||m.cd||m.respawnAt||m.heroCredit||m.stun||m.pending||m.cycle)return null;
    }else if(!map.walkable(m.p,gs))return null;
    const d=FIRE_MOBS[m.kind];if(!m.hp&&(d.respawn?m.respawnAt<=s.tick||m.respawnAt>s.tick+d.respawn:m.respawnAt!==0))return null;
    if(m.kind==='demonLord'){if(!int(m.cycle)||gs.has('demon')&&!arena(s).walkable(m.p)||m.pending!==undefined&&(!m.hp||!m.cycle||!!m.stun||m.cd!==0||!validateFireDemonPending(m.pending,gs,m.cycle??0)))return null;}
    else if(m.cycle!==undefined||m.pending!==undefined)return null;
   }
  }
  if(!map.spawns.every(x=>s.mobs.some(m=>m.id===x.id))||raids!==(s.raidActive?n:0)||s.raidActive!==s.mobs.some(m=>m.raid&&m.hp>0)||!flFireMissionValid(s)||!fireContractValidate(s.contracts,s))return null;
  return s;
 }catch{return null;}
}
export function flFireLandsPreservesProgress(a:FlFireLandsCombatSnapshot,b:FlFireLandsCombatSnapshot){return b.bridgeSurvey>=a.bridgeSurvey&&b.tick>=a.tick&&b.patrolRaids>=a.patrolRaids&&b.raidKills>=a.raidKills&&(!a.completed||b.completed)&&a.landmarks.every(id=>b.landmarks.includes(id))&&flFireMissionPreserved(a,b)&&fireContractPreserves(a,a.contracts,b.contracts)&&species.every(k=>b.kills[k]>=a.kills[k])&&(['hp','armor','towers','guards'] as const).every(k=>b.fort[k]>=a.fort[k]);}
export const FL_FIRE_COMBAT_ADAPTER={ready:true,create:flCreateFireLands,read:flReadFireLands,leaveStatus:flFireLandsLeaveStatus,preservesProgress:flFireLandsPreservesProgress,demonClaimed:(s:FlFireLandsCombatSnapshot)=>s.completed&&s.stage===5&&s.kills.demonLord===1&&flFireMissionValid(s)};

const fireNear=(s:FlFireLandsCombatSnapshot,id:FireLandsObjectId,range=1)=>{const o=map.objects.find(o=>o.id===id);return !!o&&dist(s.hero,o.p)<=range;};
export function flFireEquip(h:FlFireHero,slot:number,id:FlWeaponId|null){if(!Number.isInteger(slot)||slot<0||slot>=h.unlockedSlots||id===null&&slot===0||id!==null&&(!h.owned.includes(id)||h.slots.some((x,i)=>x===id&&i!==slot)))return false;const floor=h.unlockedSlots>=3&&id!==null&&h.slots[slot]!==id?flWeaponCooldownTicks(FL_WEAPONS[id].interval,flEffective(h,'attackSpeed')):1;h.slots[slot]=id;h.weaponCd[slot]=Math.max(h.weaponCd[slot],floor);return true;}
export function flFireBuy(s:FlFireLandsCombatSnapshot,h:FlFireHero,id:FlWeaponId|FlGear|'potion'|'repair'){
 if(!fireNear(s,fireId('merchant'),2))return false;
 if(id==='potion'){if(h.gold<18||h.pots>=9)return false;h.gold-=18;h.pots++;return true;}
 if(id==='repair'){if(h.gold<40||s.bastionHp===s.bastionMax)return false;h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);return true;}
 if(flIsStandardGear(id)){const k=id;if(h.gear.includes(k)||!flGearHasBenefit(h,k)||h.gold<FL_GEAR[k].price)return false;h.gold-=FL_GEAR[k].price;h.gear.push(k);return true;}
 const wid=id as FlWeaponId;if(!Object.hasOwn(FL_WEAPONS,wid)||h.owned.includes(wid))return false;const w=FL_WEAPONS[wid];if(h.gold<w.price||h.ore<w.ore)return false;h.gold-=w.price;h.ore-=w.ore;h.owned.push(wid);return true;
}
export function flFireSpecializeStaff(s:FlFireLandsCombatSnapshot,h:FlFireHero,mode:FlStaffChoice){return flChooseStaffSpecialization(h,mode,fireNear(s,fireId('merchant'),2),s.raidActive);}
export function flFireUpgrade(s:FlFireLandsCombatSnapshot,h:FlFireHero,id:FlWeaponId){if(!h.owned.includes(id)||h.weaponLevels[id]>=5||!fireNear(s,fireId('merchant'),2))return false;const price=h.weaponLevels[id]*4;if(h.crystals<price)return false;h.crystals-=price;h.weaponLevels[id]++;return true;}
export function flFireSpendSoul(s:FlFireLandsCombatSnapshot,h:FlFireHero,stat:FlStat,lifestealUnlocked=false){if(!Object.hasOwn(h.stats,stat)||!flCanSpendSpeedSoul(h.stats,stat)||stat==='lifesteal'&&!flCanSpendLifesteal(h.stats.lifesteal,lifestealUnlocked)||h.souls<5)return false;h.souls-=5;h.stats[stat]++;if(stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);return true;}
export function flFireReturn(s:FlFireLandsCombatSnapshot,h:FlFireHero){if(!s.claimed.includes(fireId('portal'))||h.returnCd>0)return false;s.hero={...map.home};flFireBridgeDisplaced(s);h.returnCd=45;return true;}
