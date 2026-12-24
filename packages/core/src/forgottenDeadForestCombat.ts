import {flCanSpendSpeedSoul} from './forgottenSpeedEconomy';
import {flChooseStaffSpecialization,type FlStaffChoice} from './forgottenStaffSpecialization';
import {flCompleteRegionalRaid} from './forgottenRaidCompletion';
import {flDfRemembranceInteract,flDfRemembranceValid,type DfRemembranceStage} from './forgottenDeadForestRemembrance';
import {flRebirthCombatFactors} from './forgottenRebirthCombat';
import {flIsStandardGear} from './forgottenLegendaryGear';
import {flDfDiscoverLandmarks,validateFlDfLandmarks,type FlDfLandmarkId} from './forgottenDeadForestLandmarks';
import {newDfContractBook,dfContractValidate,dfContractPreserves,type DfContractBook} from './forgottenDeadForestContracts';
import {DEAD_FOREST_MAP,type DeadForestSpecies,type DeadForestGate,type DeadForestObjectId} from './forgottenDeadForestMap';
import {FL_WEAPONS,FL_GEAR,flGearHasBenefit,flLevel,flEffective,flMaxHp,type FlStat,type FlPoint,type FlWeaponId,type FlGear} from './forgottenLands';
import {flGridDistance as dist,flGridPath,flResolveKillReward,type FlMobRewardPolicy} from './forgottenRegionalCombat';
import {flWeaponPhase,flEnemyPlan,flHeroAbility,flWeaponCooldownTicks,flLifestealHeal,flCanSpendLifesteal} from './forgottenCombatRules';
import {flDfMissionMobAllowed,flDfMissionValid,flDfApplyMission,flDfIsMissionId,flDfMissionPreserved,flDfMissionPlan} from './forgottenDeadForestMissions';
import type {FlWorldHero} from './forgottenWorldSave';
import {flPetUnlock,flPetValid,flPetTick,flPetWard,flPetPotionRequest,flPetPotionResult,type FlPet} from './forgottenPetEquipment';
export type FlDfHero=FlWorldHero&{pet:FlPet|null};
import {planDeadForestEntStrike,tickDeadForestEntStrike,validateDeadForestEntPending,entArena,type EntPending} from './forgottenDeadForestBoss';

type Def={hp:number;atk:number;stat:FlStat;xp:number;gold:number;respawn:number;range:number;reward:FlMobRewardPolicy};
const standard={crystals:1,souls:1,shards:0};
export const DF_MOBS:Record<DeadForestSpecies,Def>={
 ashWolf:{hp:105,atk:9,stat:'moveSpeed',xp:20,gold:12,respawn:75,range:1,reward:standard},
 briarBoar:{hp:140,atk:11,stat:'physical',xp:24,gold:15,respawn:85,range:1,reward:standard},
 ashWisp:{hp:85,atk:11,stat:'magic',xp:24,gold:16,respawn:85,range:3,reward:standard},
 rootBandit:{hp:150,atk:13,stat:'armor',xp:28,gold:19,respawn:100,range:1,reward:standard},
 silverShade:{hp:330,atk:15,stat:'critDamage',xp:65,gold:55,respawn:360,range:1,reward:{crystals:3,souls:1,shards:0}},
 cryptWarden:{hp:380,atk:17,stat:'crush',xp:100,gold:85,respawn:0,range:2,reward:{crystals:5,souls:1,shards:1}},
 groveGuardian:{hp:460,atk:19,stat:'regen',xp:120,gold:100,respawn:0,range:1,reward:{crystals:5,souls:1,shards:1}},
 ancientEnt:{hp:650,atk:22,stat:'health',xp:190,gold:160,respawn:0,range:3,reward:{crystals:5,souls:5,shards:1}}
};
export type DfMob={id:DeadForestObjectId;kind:DeadForestSpecies;p:FlPoint;home:FlPoint;hp:number;cd:number;respawnAt:number;stun?:number;heroCredit?:true;raid?:true;cycle?:number;pending?:EntPending};
export type FlDeadForestCombatSnapshot={schema:1;remembrance:DfRemembranceStage;contracts:DfContractBook;tick:number;hero:FlPoint;mobs:DfMob[];kills:Record<DeadForestSpecies,number>;stage:number;landmarks:FlDfLandmarkId[];claimed:DeadForestObjectId[];nodes:Partial<Record<DeadForestObjectId,number>>;raidActive:boolean;raidKills:number;patrolRaids:number;bastionHp:number;bastionMax:number;fort:{hp:number;armor:number;towers:number;guards:number;autoRepair:boolean};completed:boolean;log:string[]};
const map=DEAD_FOREST_MAP;
export const dfId=(key:string):DeadForestObjectId=>('deadforest:'+key) as DeadForestObjectId;
const mk=(id:DeadForestObjectId,kind:DeadForestSpecies,p:FlPoint,raid=false):DfMob=>({id,kind,p:{...p},home:{...p},hp:DF_MOBS[kind].hp,cd:0,respawnAt:0,...(raid?{raid:true as const}:{}),...(kind==='ancientEnt'?{cycle:0}:{})});
export const flDfGates=(s:FlDeadForestCombatSnapshot):ReadonlySet<DeadForestGate>=>new Set<DeadForestGate>([...(s.claimed.includes(dfId('cryptGate'))?['crypt' as const]:[]),...(s.claimed.includes(dfId('bossGate'))?['ent' as const]:[])]);
export const flDfGrid=(s:FlDeadForestCombatSnapshot)=>{const gs=flDfGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)};};
const arena=(s:FlDeadForestCombatSnapshot)=>{const gs=flDfGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)&&entArena(p)};};
const msg=(s:FlDeadForestCombatSnapshot,v:string)=>{s.log.push(v);s.log=s.log.slice(-8);};
const species=Object.keys(DF_MOBS) as DeadForestSpecies[];
export function flCreateDeadForest():FlDeadForestCombatSnapshot{return {schema:1,remembrance:0,contracts:newDfContractBook(),tick:0,hero:{...map.home},mobs:map.spawns.map(m=>mk(m.id,m.species,m.p)),kills:Object.fromEntries(species.map(k=>[k,0])) as Record<DeadForestSpecies,number>,stage:0,landmarks:flDfDiscoverLandmarks([],map.home,new Set()),claimed:[],nodes:{},raidActive:false,raidKills:0,patrolRaids:0,bastionHp:340,bastionMax:340,fort:{hp:0,armor:0,towers:0,guards:0,autoRepair:false},completed:false,log:[]};}
export const flDfPath=(s:FlDeadForestCombatSnapshot,to:FlPoint,range=0,combat=false)=>{const ent=s.mobs.find(m=>m.kind==='ancientEnt'&&m.hp>0&&m.p.x===to.x&&m.p.y===to.y);if(combat&&ent&&flDfGates(s).has('ent')){const a=arena(s);if(!a.walkable(s.hero))return flGridPath(flDfGrid(s),s.hero,{x:39,y:8});return flGridPath(a,s.hero,to,range,true);}return flGridPath(flDfGrid(s),s.hero,to,range,combat);};
export function flDfMove(s:FlDeadForestCombatSnapshot,p:FlPoint){if(dist(s.hero,p)!==1||!flDfGrid(s).walkable(p))return false;s.hero={...p};s.landmarks=flDfDiscoverLandmarks(s.landmarks,s.hero,flDfGates(s));return true;}
export function flDfDash(s:FlDeadForestCombatSnapshot,h:FlDfHero,dx:number,dy:number){if(h.dodgeCd||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;let moved=false;for(let i=0;i<2;i++){if(!flDfMove(s,{x:s.hero.x+dx,y:s.hero.y+dy}))break;moved=true;}if(moved)h.dodgeCd=12;return moved;}
export function flDfAvailable(s:FlDeadForestCombatSnapshot){const g=flDfGates(s);return s.mobs.filter(m=>m.hp>0&&flDfMissionMobAllowed(s,m.id)&&(!map.spawns.find(x=>x.id===m.id)?.gate||g.has(map.spawns.find(x=>x.id===m.id)!.gate!)));}
const kill=(s:FlDeadForestCombatSnapshot,h:FlDfHero,m:DfMob,src:'hero'|'fort'='hero')=>{
 const d=DF_MOBS[m.kind],r=flResolveKillReward(d,d.reward,src==='hero'||m.heroCredit===true);m.hp=0;delete m.pending;m.respawnAt=!m.raid&&d.respawn?s.tick+d.respawn:0;
 if(m.raid)s.raidKills++;else s.kills[m.kind]++;
 h.xp+=r.xp;h.gold+=r.gold;h.crystals+=r.crystals;h.souls+=r.souls;h.shards+=r.shards;
 if(r.stat!==null){h.stats[r.stat]++;if(r.stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);}msg(s,'kill:'+m.kind);
};
const offsets=[{x:8,y:21},{x:13,y:5},{x:36,y:19},{x:30,y:6}];
export function flDfStartRaid(s:FlDeadForestCombatSnapshot){if(s.raidActive||dist(s.hero,map.home)>4||!s.completed)return false;s.raidActive=true;const n=Math.min(15,9+s.patrolRaids);for(let i=0;i<n;i++){const p=offsets[i%4];if(!flDfGrid(s).walkable(p))throw Error('invalid raid spawn');s.mobs.push(mk(dfId('raid:'+s.patrolRaids+':'+i),i%3===2?'briarBoar':'rootBandit',p,true));}return true;}
function applyDamage(h:FlDfHero,amount:number){const res=flPetWard(h.pet,'hero',amount,h.hp,flMaxHp(h));h.pet=res.pet;h.hp-=res.damage;}
export function flDfPotion(h:FlDfHero){if(h.pots<=0||h.hp<=0||h.hp>=flMaxHp(h))return false;h.pots--;h.hp=Math.min(flMaxHp(h),h.hp+65);return true;}
export function flDfStep(s:FlDeadForestCombatSnapshot,h:FlDfHero,target?:string,lifestealUnlocked=false,cycle='0'){
 const scale=flRebirthCombatFactors(cycle);
 s.tick++;h.pet=flPetTick(h.pet);h.abilityCd=Math.max(0,h.abilityCd-1);h.returnCd=Math.max(0,h.returnCd-1);h.dodgeCd=Math.max(0,h.dodgeCd-1);
 for(let i=0;i<h.weaponCd.length;i++)h.weaponCd[i]=Math.max(0,h.weaponCd[i]-1);
 const max=flMaxHp(h),g=flDfGrid(s),ag=arena(s);
 if(s.fort.towers+s.fort.guards>0&&s.tick%40===0)h.gold+=s.fort.towers+s.fort.guards;
 for(const m of s.mobs)if(!m.hp&&m.respawnAt&&m.respawnAt<=s.tick){m.hp=DF_MOBS[m.kind].hp;m.p={...m.home};m.respawnAt=0;m.cd=0;delete m.stun;delete m.heroCredit;delete m.pending;}
 const live=flDfAvailable(s);let weaponDamage=0;
 flWeaponPhase(g,s.hero,h,live,FL_WEAPONS,s.tick,()=>flLevel(h),stat=>flEffective(h,stat),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),m=>kill(s,h,m),target,m=>m.kind==='ancientEnt'?ag:g,m=>m.kind==='ancientEnt'?!!m.pending&&(m.cycle??0)%2===1:m.kind==='cryptWarden'||m.kind==='groveGuardian'?m.stun===undefined:true,(_m,damage)=>weaponDamage+=damage,scale.hero);
 if(lifestealUnlocked&&h.stats.lifesteal>0)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(weaponDamage,h.stats.lifesteal,flMaxHp(h)));
 for(const m of live){
  if(!m.hp)continue;if(m.stun){m.stun--;if(m.pending){delete m.pending;m.cd=Math.max(m.cd,3);}continue;}
  const d=DF_MOBS[m.kind];m.cd=Math.max(0,m.cd-1);
  if(m.raid){const b=map.objects[0].p;if(dist(m.p,b)<=4&&s.tick%4===0){m.hp=Math.max(0,m.hp-s.fort.towers*12-s.fort.guards*7);if(!m.hp){kill(s,h,m,'fort');continue;}}
   if(dist(m.p,b)<=1){if(!m.cd){s.bastionHp=Math.max(0,s.bastionHp-Math.max(1,d.atk*scale.enemy-s.fort.armor*3));m.cd=5;}}
   else if(s.tick%3===0){const p=flGridPath(g,m.p,b,1)[0];if(p)m.p=p;}continue;}
  if(m.kind==='ancientEnt'){
   if(m.pending){const r=tickDeadForestEntStrike(m.pending,s.hero,flEffective(h,'armor'),false);applyDamage(h,r.damage*scale.enemy);if(r.pending)m.pending=r.pending;else{delete m.pending;m.cd=r.cd;}continue;}
   if(!ag.walkable(s.hero))continue;const plan=flEnemyPlan(ag,m,s.hero,d.range,s.tick);
   if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){const p=planDeadForestEntStrike({...m,cycle:m.cycle??0,pending:m.pending??null},s.hero,flDfGates(s));if(p){m.pending=p;m.cycle=(m.cycle??0)+1;}}continue;
  }
  const plan=flEnemyPlan(g,m,s.hero,d.range,s.tick);if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){applyDamage(h,Math.max(1,d.atk/(1+flEffective(h,'armor')/12))*scale.enemy);m.cd=5;if(m.kind==='cryptWarden'||m.kind==='groveGuardian')delete m.stun;}
 }
 if(flPetPotionRequest(h.pet,h.hp,flMaxHp(h),h.pots))h.pet=flPetPotionResult(h.pet,flDfPotion(h));
 if(h.hp<=0){h.deaths++;s.hero={...map.home};h.hp=max;h.gold=Math.floor(h.gold*.9);for(const m of s.mobs)delete m.pending;msg(s,'death');}
 if(s.tick%3===0)h.hp=Math.min(lifestealUnlocked?flMaxHp(h):max,h.hp+flEffective(h,'regen')*.35+(dist(s.hero,map.home)<=3?3:0));
 if(s.raidActive&&s.fort.autoRepair&&s.bastionHp>0&&s.bastionHp<s.bastionMax*.5&&h.gold>=40){h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);}
 if(s.raidActive&&s.bastionHp<=0){s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.bastionHp=s.bastionMax;h.gold=Math.floor(h.gold*.9);msg(s,'raidLost');}
 flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));
 s.landmarks=flDfDiscoverLandmarks(s.landmarks,s.hero,flDfGates(s));
}
export function flDfAbility(s:FlDeadForestCombatSnapshot,h:FlDfHero,cycle='0'){const g=flDfGrid(s),ag=arena(s);const ok=flHeroAbility(g,s.hero,h,flDfAvailable(s),()=>flLevel(h),()=>flMaxHp(h),m=>kill(s,h,m),m=>m.kind==='ancientEnt'?ag:g,flRebirthCombatFactors(cycle).hero);if(ok)flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));return ok;}
export function flDfFortify(s:FlDeadForestCombatSnapshot,h:FlDfHero,k:'hp'|'armor'|'towers'|'guards'|'autoRepair'){if(dist(s.hero,map.objects[0].p)>1)return false;if(k==='autoRepair'){s.fort.autoRepair=!s.fort.autoRepair;return true;}const l=s.fort[k],cost=70+l*35;if(l>=3||h.gold<cost||h.wood<1)return false;h.gold-=cost;h.wood--;s.fort[k]++;if(k==='hp'){s.bastionMax+=80;s.bastionHp+=80;}return true;}
export function flDfRemember(s:FlDeadForestCombatSnapshot,h:FlDfHero,id:DeadForestObjectId){return flDfRemembranceInteract(s,h,id,flDfGates(s));}
export function flDfInteractResource(s:FlDeadForestCombatSnapshot,h:FlDfHero,key:DeadForestObjectId){if(flDfIsMissionId(key)){const plan=flDfMissionPlan(s,key);if(!plan)return false;if(plan.petMilestone){if(s.completed||h.pet!==null||!flDfMissionValid(s))return false;const pet=flPetUnlock(true,null);if(!flPetValid(pet,true))return false;h.pet=pet;s.stage=5;s.completed=true;for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=plan.reward[k];return true;}return flDfApplyMission(s,h,key);}const o=map.objects.find(o=>o.id===key);if(!o||dist(s.hero,o.p)>1||o.gate&&!flDfGates(s).has(o.gate))return false;
 if(o.kind==='ore'||o.kind==='wood'){if((s.nodes[key]??0)>s.tick)return false;s.nodes[key]=s.tick+90;if(o.kind==='ore')h.ore++;else h.wood++;return true;}
 if(o.kind==='fountain'||o.kind==='bastion'){h.hp=flMaxHp(h);return true;}
 if(o.kind==='teleport'){if(!s.claimed.includes(key))s.claimed.push(key);s.hero={...map.home};return true;}
 return false;
}
export function flDeadForestLeaveStatus(s:FlDeadForestCombatSnapshot):'ready'|'raid'|'bastion'{return s.raidActive?'raid':dist(s.hero,map.home)>1?'bastion':'ready';}
const int=(x:unknown,min=0,max=1e9):x is number=>Number.isInteger(x)&&Number(x)>=min&&Number(x)<=max;
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const equalPoint=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
const point=(p:unknown):p is FlPoint=>plain(p)&&Object.keys(p).length===2&&int(p.x,1,map.width-2)&&int(p.y,1,map.height-2);
const allowedClaims=new Set<DeadForestObjectId>(['camp','rescue','shrine','cryptGate','secretChest','ruin','relic','bossGate','portal'].map(dfId));
export function flReadDeadForest(raw:unknown):FlDeadForestCombatSnapshot|null{
 try{
  if(!plain(raw))return null;const json=JSON.stringify(raw);if(json.length>150000)return null;
  const s=JSON.parse(json) as FlDeadForestCombatSnapshot,init=flCreateDeadForest();if(s.contracts===undefined)s.contracts=newDfContractBook();if(s.landmarks===undefined)s.landmarks=[];if(s.remembrance===undefined)s.remembrance=0;
  if(Object.keys(s).length!==Object.keys(init).length||Object.keys(init).some(k=>!Object.hasOwn(s,k))||
   s.schema!==1||!flDfRemembranceValid(s.remembrance,s.completed)||!int(s.tick)||!int(s.stage,0,5)||!int(s.patrolRaids)||!int(s.raidKills)||typeof s.raidActive!=='boolean'||typeof s.completed!=='boolean'||s.completed!==(s.stage===5)||!point(s.hero)||
   !plain(s.kills)||Object.keys(s.kills).length!==species.length||species.some(k=>!int(s.kills[k]))||
   !Array.isArray(s.claimed)||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>!allowedClaims.has(k))||
   !plain(s.nodes)||Object.entries(s.nodes).some(([k,v])=>!map.objects.some(o=>o.id===k&&(o.kind==='wood'||o.kind==='ore'))||!int(v,0,s.tick+90))||
   !plain(s.fort)||Object.keys(s.fort).length!==5||!['hp','armor','towers','guards'].every(k=>int(s.fort[k as 'hp'],0,3))||typeof s.fort.autoRepair!=='boolean'||s.bastionMax!==340+80*s.fort.hp||!Number.isFinite(s.bastionHp)||s.bastionHp<=0||s.bastionHp>s.bastionMax||
   !Array.isArray(s.log)||s.log.length>8||s.log.some(x=>typeof x!=='string'||x.length>80))return null;
  const gs=flDfGates(s);if(!validateFlDfLandmarks(s.landmarks,gs)||!map.walkable(s.hero,gs)||!s.completed&&(s.raidActive||s.patrolRaids!==0||s.raidKills!==0))return null;
  if(!Array.isArray(s.mobs)||s.mobs.length<map.spawns.length||s.mobs.length>map.spawns.length+15||new Set(s.mobs.map(m=>m.id)).size!==s.mobs.length)return null;
  const n=Math.min(15,9+s.patrolRaids);let raids=0;
  const keys=new Set(['id','kind','p','home','hp','cd','respawnAt','stun','heroCredit','raid','cycle','pending']);
  for(const m of s.mobs){
   if(!m||Object.keys(m).some(k=>!keys.has(k))||!Object.hasOwn(DF_MOBS,m.kind)||!point(m.p)||!point(m.home)||!Number.isFinite(m.hp)||m.hp<0||m.hp>DF_MOBS[m.kind].hp||!int(m.cd,0,5)||!int(m.respawnAt,0,s.tick+360)||m.stun!==undefined&&!int(m.stun,0,3)||m.heroCredit!==undefined&&m.heroCredit!==true||m.hp>0&&m.respawnAt!==0)return null;
   const spec=map.spawns.find(x=>x.id===m.id);
   if(m.raid===true){
    if(spec||!s.raidActive||m.respawnAt!==0||m.pending||m.cycle!==undefined||!/^deadforest:raid:\d+:[0-9]{1,2}$/.test(m.id))return null;
    const [wave,index]=m.id.split(':').slice(-2).map(Number);
    if(wave!==s.patrolRaids||index>=n||m.id!==dfId('raid:'+wave+':'+index)||m.kind!==(index%3===2?'briarBoar':'rootBandit')||!equalPoint(m.home,offsets[index%4])||!map.walkable(m.p,gs))return null;
    raids++;
   }else{
    if(m.raid!==undefined||!spec||m.kind!==spec.species||!equalPoint(m.home,spec.p))return null;
    if(!flDfMissionMobAllowed(s,m.id)||spec.gate&&!gs.has(spec.gate)){
     if(!equalPoint(m.p,m.home)||m.hp!==DF_MOBS[m.kind].hp||m.cd||m.respawnAt||m.heroCredit||m.stun||m.pending||m.cycle)return null;
    }else if(!map.walkable(m.p,gs))return null;
    const d=DF_MOBS[m.kind];if(!m.hp&&(d.respawn?m.respawnAt<=s.tick||m.respawnAt>s.tick+d.respawn:m.respawnAt!==0))return null;
    if(m.kind==='ancientEnt'){if(!int(m.cycle)||gs.has('ent')&&!arena(s).walkable(m.p)||m.pending!==undefined&&(!m.hp||m.cd!==0||!validateDeadForestEntPending(m.pending,gs)))return null;}
    else if(m.cycle!==undefined||m.pending!==undefined)return null;
   }
  }
  if(!map.spawns.every(x=>s.mobs.some(m=>m.id===x.id))||raids!==(s.raidActive?n:0)||s.raidActive!==s.mobs.some(m=>m.raid&&m.hp>0)||!flDfMissionValid(s)||!dfContractValidate(s.contracts,s))return null;
  return s;
 }catch{return null;}
}
export function flDeadForestPreservesProgress(a:FlDeadForestCombatSnapshot,b:FlDeadForestCombatSnapshot){return b.remembrance>=a.remembrance&&b.tick>=a.tick&&b.patrolRaids>=a.patrolRaids&&b.raidKills>=a.raidKills&&(!a.completed||b.completed)&&a.landmarks.every(id=>b.landmarks.includes(id))&&flDfMissionPreserved(a,b)&&dfContractPreserves(a,b)&&species.every(k=>b.kills[k]>=a.kills[k])&&(['hp','armor','towers','guards'] as const).every(k=>b.fort[k]>=a.fort[k]);}
export const FL_DF_COMBAT_ADAPTER={ready:map.ready,create:flCreateDeadForest,read:flReadDeadForest,leaveStatus:flDeadForestLeaveStatus,preservesProgress:flDeadForestPreservesProgress,entClaimed:(s:FlDeadForestCombatSnapshot)=>s.completed&&s.stage===5&&s.kills.ancientEnt===1};

const dfNear=(s:FlDeadForestCombatSnapshot,id:DeadForestObjectId,range=1)=>{const o=map.objects.find(o=>o.id===id);return !!o&&dist(s.hero,o.p)<=range;};
export function flDfEquip(h:FlDfHero,slot:number,id:FlWeaponId|null){if(!Number.isInteger(slot)||slot<0||slot>=h.unlockedSlots||id===null&&slot===0||id!==null&&(!h.owned.includes(id)||h.slots.some((x,i)=>x===id&&i!==slot)))return false;const floor=h.unlockedSlots>=3&&id!==null&&h.slots[slot]!==id?flWeaponCooldownTicks(FL_WEAPONS[id].interval,flEffective(h,'attackSpeed')):1;h.slots[slot]=id;h.weaponCd[slot]=Math.max(h.weaponCd[slot],floor);return true;}
export function flDfBuy(s:FlDeadForestCombatSnapshot,h:FlDfHero,id:FlWeaponId|FlGear|'potion'|'repair'){
 if(!dfNear(s,dfId('merchant'),2))return false;
 if(id==='potion'){if(h.gold<18||h.pots>=9)return false;h.gold-=18;h.pots++;return true;}
 if(id==='repair'){if(h.gold<40||s.bastionHp===s.bastionMax)return false;h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);return true;}
 if(flIsStandardGear(id)){const k=id;if(h.gear.includes(k)||!flGearHasBenefit(h,k)||h.gold<FL_GEAR[k].price)return false;h.gold-=FL_GEAR[k].price;h.gear.push(k);return true;}
 const wid=id as FlWeaponId;if(!Object.hasOwn(FL_WEAPONS,wid)||h.owned.includes(wid))return false;const w=FL_WEAPONS[wid];if(h.gold<w.price||h.ore<w.ore)return false;h.gold-=w.price;h.ore-=w.ore;h.owned.push(wid);return true;
}
export function flDfSpecializeStaff(s:FlDeadForestCombatSnapshot,h:FlDfHero,mode:FlStaffChoice){return flChooseStaffSpecialization(h,mode,dfNear(s,dfId('merchant'),2),s.raidActive);}
export function flDfUpgrade(s:FlDeadForestCombatSnapshot,h:FlDfHero,id:FlWeaponId){if(!h.owned.includes(id)||h.weaponLevels[id]>=5||!dfNear(s,dfId('merchant'),2))return false;const price=h.weaponLevels[id]*4;if(h.crystals<price)return false;h.crystals-=price;h.weaponLevels[id]++;return true;}
export function flDfSpendSoul(h:FlDfHero,stat:FlStat,lifestealUnlocked=false){if(!Object.hasOwn(h.stats,stat)||!flCanSpendSpeedSoul(h.stats,stat)||stat==='lifesteal'&&!flCanSpendLifesteal(h.stats.lifesteal,lifestealUnlocked)||h.souls<5)return false;h.souls-=5;h.stats[stat]++;if(stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);return true;}
export function flDfReturn(s:FlDeadForestCombatSnapshot,h:FlDfHero){if(!s.claimed.includes(dfId('portal'))||h.returnCd>0)return false;s.hero={...map.home};h.returnCd=45;return true;}
