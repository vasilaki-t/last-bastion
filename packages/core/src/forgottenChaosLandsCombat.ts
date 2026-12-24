import {newChaosShardOrder,flChaosShardValid,flChaosShardPreserves,type ChaosShardOrder} from './forgottenChaosShardOrder';
import {flCanSpendSpeedSoul} from './forgottenSpeedEconomy';
import {flChooseStaffSpecialization,type FlStaffChoice} from './forgottenStaffSpecialization';
import {flChaosArmsInteract,flChaosArmsRecord,flChaosArmsValid,type ChaosArmsStage} from './forgottenChaosArmsTrial';
import {flCompleteRegionalRaid} from './forgottenRaidCompletion';
import {flChaosDiscover,flChaosValidateLandmarks,type FlChaosLandmarkId} from './forgottenChaosLandsLandmarks';
import {newChaosContractBook,chaosContractValidate,chaosContractPreserves,type ChaosContractBook} from './forgottenChaosLandsContracts';
import {flRebirthCombatFactors} from './forgottenRebirthCombat';
import {flLegendaryGearValid,flIsStandardGear} from './forgottenLegendaryGear';
import {CHAOS_LANDS_MAP,type ChaosLandsSpecies,type ChaosLandsGate,type ChaosLandsObjectId} from './forgottenChaosLandsMap';
import {FL_WEAPONS,FL_GEAR,flWeaponReach,flGearHasBenefit,flLevel,flEffective,flMaxHp,type FlStat,type FlPoint,type FlWeaponId,type FlGear} from './forgottenLands';
import {flGridDistance as dist,flGridCombatReach,flGridPath,flResolveKillReward,type FlMobRewardPolicy} from './forgottenRegionalCombat';
import {flWeaponPhase,flEnemyPlan,flHeroAbility,flWeaponCooldownTicks,flLifestealHeal,flCanSpendLifesteal} from './forgottenCombatRules';
import {flChaosMissionGates,flChaosMissionMobAllowed,flChaosMissionValid,flChaosApplyMission,flChaosIsMissionId,flChaosMissionPreserved,flChaosMissionPlan} from './forgottenChaosLandsMissions';
import type {FlWorldHero} from './forgottenWorldSave';
import {flPetValid,flPetTick,flPetWard,flPetPotionRequest,flPetPotionResult,type FlPet} from './forgottenPetEquipment';
export type FlChaosHero=FlWorldHero&{pet:FlPet|null};
import {planChaosGodStrike,tickChaosGodStrike,validateChaosGodPending,godArena,type GodPending} from './forgottenChaosLandsBoss';

type Def={hp:number;atk:number;stat:FlStat;xp:number;gold:number;respawn:number;range:number;reward:FlMobRewardPolicy};
const standard={crystals:2,souls:1,shards:0};
export const CHAOS_MOBS:Record<ChaosLandsSpecies,Def>={
 riftHound:{hp:670,atk:36,stat:'moveSpeed',xp:75,gold:46,respawn:125,range:1,reward:standard},
 voidBoar:{hp:890,atk:40,stat:'physical',xp:88,gold:56,respawn:135,range:1,reward:standard},
 chaosWisp:{hp:610,atk:43,stat:'magic',xp:95,gold:62,respawn:145,range:3,reward:standard},
 chaosBandit:{hp:950,atk:45,stat:'armor',xp:105,gold:70,respawn:155,range:1,reward:standard},
 chaosRare:{hp:2000,atk:52,stat:'critDamage',xp:240,gold:205,respawn:560,range:1,reward:{crystals:8,souls:1,shards:0}},
 riftWarden:{hp:2500,atk:56,stat:'crush',xp:350,gold:290,respawn:0,range:2,reward:{crystals:12,souls:3,shards:1}},
 chaosGuardian:{hp:3000,atk:60,stat:'regen',xp:420,gold:335,respawn:0,range:1,reward:{crystals:12,souls:3,shards:1}},
 chaosGod:{hp:5000,atk:65,stat:'health',xp:620,gold:540,respawn:0,range:3,reward:{crystals:15,souls:10,shards:1}}
};
export type ChaosMob={id:ChaosLandsObjectId;kind:ChaosLandsSpecies;p:FlPoint;home:FlPoint;hp:number;cd:number;respawnAt:number;stun?:number;heroCredit?:true;raid?:true;cycle?:number;pending?:GodPending};
export type FlChaosLandsCombatSnapshot={schema:1;shardOrder:ChaosShardOrder;armsTrial:ChaosArmsStage;armsProof:FlWeaponId[];landmarks:FlChaosLandmarkId[];contracts:ChaosContractBook;tick:number;hero:FlPoint;mobs:ChaosMob[];kills:Record<ChaosLandsSpecies,number>;stage:number;claimed:ChaosLandsObjectId[];nodes:Partial<Record<ChaosLandsObjectId,number>>;raidActive:boolean;raidKills:number;patrolRaids:number;bastionHp:number;bastionMax:number;fort:{hp:number;armor:number;towers:number;guards:number;autoRepair:boolean};completed:boolean;log:string[]};
const map=CHAOS_LANDS_MAP;
export const chaosId=(key:string):ChaosLandsObjectId=>('chaos:'+key) as ChaosLandsObjectId;
const mk=(id:ChaosLandsObjectId,kind:ChaosLandsSpecies,p:FlPoint,raid=false):ChaosMob=>({id,kind,p:{...p},home:{...p},hp:CHAOS_MOBS[kind].hp,cd:0,respawnAt:0,...(raid?{raid:true as const}:{}),...(kind==='chaosGod'?{cycle:0}:{})});
export const flChaosGates=(s:FlChaosLandsCombatSnapshot):ReadonlySet<ChaosLandsGate>=>flChaosMissionGates(s);
export const flChaosGrid=(s:FlChaosLandsCombatSnapshot)=>{const gs=flChaosGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)};};
const arena=(s:FlChaosLandsCombatSnapshot)=>{const gs=flChaosGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)&&godArena(p)};};
const msg=(s:FlChaosLandsCombatSnapshot,v:string)=>{s.log.push(v);s.log=s.log.slice(-8);};
const species=Object.keys(CHAOS_MOBS) as ChaosLandsSpecies[];
export function flCreateChaosLands():FlChaosLandsCombatSnapshot{return {schema:1,shardOrder:newChaosShardOrder(),armsTrial:0,armsProof:[],landmarks:[],contracts:newChaosContractBook(),tick:0,hero:{...map.home},mobs:map.spawns.map(m=>mk(m.id,m.species,m.p)),kills:Object.fromEntries(species.map(k=>[k,0])) as Record<ChaosLandsSpecies,number>,stage:0,claimed:[],nodes:{},raidActive:false,raidKills:0,patrolRaids:0,bastionHp:950,bastionMax:950,fort:{hp:0,armor:0,towers:0,guards:0,autoRepair:false},completed:false,log:[]};}
export const flChaosPath=(s:FlChaosLandsCombatSnapshot,to:FlPoint,range=0,combat=false)=>{const ent=s.mobs.find(m=>m.kind==='chaosGod'&&m.hp>0&&m.p.x===to.x&&m.p.y===to.y);if(combat&&ent&&flChaosGates(s).has('god')){const a=arena(s);if(!a.walkable(s.hero))return flGridPath(flChaosGrid(s),s.hero,{x:45,y:13});return flGridPath(a,s.hero,to,range,true);}return flGridPath(flChaosGrid(s),s.hero,to,range,combat);};
export function flChaosMove(s:FlChaosLandsCombatSnapshot,p:FlPoint){if(dist(s.hero,p)!==1||!flChaosGrid(s).walkable(p))return false;s.hero={...p};s.landmarks=flChaosDiscover(s.landmarks,s.hero,flChaosGates(s));return true;}
export function flChaosDash(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,dx:number,dy:number){if(h.dodgeCd||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;let moved=false;for(let i=0;i<2;i++){if(!flChaosMove(s,{x:s.hero.x+dx,y:s.hero.y+dy}))break;moved=true;}if(moved)h.dodgeCd=12;return moved;}
export function flChaosAvailable(s:FlChaosLandsCombatSnapshot){const g=flChaosGates(s);return s.mobs.filter(m=>m.hp>0&&flChaosMissionMobAllowed(s,m.id)&&(!map.spawns.find(x=>x.id===m.id)?.gate||g.has(map.spawns.find(x=>x.id===m.id)!.gate!)));}
/** Exact selectable stationary targets. Same equipped reach and actor-specific
 * grid as flWeaponPhase; selection never changes simulation or save state. */
export function flChaosHoldTargets(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,only?:string):ChaosMob[]{
 const slots=h.slots.slice(0,h.unlockedSlots).filter((id):id is FlWeaponId=>!!id);
 if(!slots.length)return [];
 const range=Math.max(...slots.map(id=>flWeaponReach(h,id))),g=flChaosGrid(s),ag=arena(s);
 return flChaosAvailable(s).filter(m=>(only===undefined||m.id===only)&&flGridCombatReach(m.kind==='chaosGod'?ag:g,s.hero,m.p,range))
  .sort((a,b)=>dist(s.hero,a.p)-dist(s.hero,b.p)||(a.id<b.id?-1:a.id>b.id?1:0));
}
export function flChaosNextHoldTarget(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,current:string|null){
 const list=flChaosHoldTargets(s,h);if(!list.length)return null;
 return list[(list.findIndex(m=>m.id===current)+1)%list.length].id;
}
const kill=(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,m:ChaosMob,src:'hero'|'fort'='hero')=>{
 const d=CHAOS_MOBS[m.kind],r=flResolveKillReward(d,d.reward,src==='hero'||m.heroCredit===true);m.hp=0;delete m.pending;m.respawnAt=!m.raid&&d.respawn?s.tick+d.respawn:0;
 if(m.raid)s.raidKills++;else s.kills[m.kind]++;
 h.xp+=r.xp;h.gold+=r.gold;h.crystals+=r.crystals;h.souls+=r.souls;h.shards+=r.shards;
 if(r.stat!==null){h.stats[r.stat]++;if(r.stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);}msg(s,'kill:'+m.kind);
};
const offsets=[{x:25,y:20},{x:29,y:20},{x:27,y:22},{x:26,y:21}];
export function flChaosStartRaid(s:FlChaosLandsCombatSnapshot){if(s.raidActive||dist(s.hero,map.home)>4||!s.completed)return false;s.raidActive=true;const n=Math.min(15,9+s.patrolRaids);for(let i=0;i<n;i++){const p=offsets[i%4];if(!flChaosGrid(s).walkable(p))throw Error('invalid raid spawn');s.mobs.push(mk(chaosId('raid:'+s.patrolRaids+':'+i),i%3===2?'voidBoar':'chaosBandit',p,true));}return true;}
function applyDamage(h:FlChaosHero,amount:number){const res=flPetWard(h.pet,'hero',amount,h.hp,flMaxHp(h));h.pet=res.pet;h.hp-=res.damage;}
export function flChaosPotion(h:FlChaosHero){if(h.pots<=0||h.hp<=0||h.hp>=flMaxHp(h))return false;h.pots--;h.hp=Math.min(flMaxHp(h),h.hp+65);return true;}
export function flChaosStep(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,target?:string,lifestealUnlocked=false,cycle='0'){
 const scale=flRebirthCombatFactors(cycle);
 s.tick++;h.pet=flPetTick(h.pet);h.abilityCd=Math.max(0,h.abilityCd-1);h.returnCd=Math.max(0,h.returnCd-1);h.dodgeCd=Math.max(0,h.dodgeCd-1);
 for(let i=0;i<h.weaponCd.length;i++)h.weaponCd[i]=Math.max(0,h.weaponCd[i]-1);
 const max=flMaxHp(h),g=flChaosGrid(s),ag=arena(s);
 if(s.fort.towers+s.fort.guards>0&&s.tick%40===0)h.gold+=s.fort.towers+s.fort.guards;
 for(const m of s.mobs)if(!m.hp&&m.respawnAt&&m.respawnAt<=s.tick){m.hp=CHAOS_MOBS[m.kind].hp;m.p={...m.home};m.respawnAt=0;m.cd=0;delete m.stun;delete m.heroCredit;delete m.pending;}
 const live=flChaosAvailable(s);let weaponDamage=0;const proofBefore=s.armsTrial===1&&s.armsProof.length<5?{...h.weaponCrit}:null;
 flWeaponPhase(g,s.hero,h,live,FL_WEAPONS,s.tick,()=>flLevel(h),stat=>flEffective(h,stat),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),m=>kill(s,h,m),target,m=>m.kind==='chaosGod'?ag:g,m=>m.kind==='chaosGod'?!!m.pending&&(m.cycle??0)%2===1:m.kind==='riftWarden'||m.kind==='chaosGuardian'?m.stun===undefined:true,(_m,damage)=>weaponDamage+=damage,scale.hero);
 if(proofBefore)flChaosArmsRecord(s,proofBefore,h);
 if(lifestealUnlocked&&h.stats.lifesteal>0)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(weaponDamage,h.stats.lifesteal,flMaxHp(h)));
 for(const m of live){
  if(!m.hp)continue;if(m.stun){m.stun--;if(m.pending){delete m.pending;m.cd=Math.max(m.cd,3);}continue;}
  const d=CHAOS_MOBS[m.kind];m.cd=Math.max(0,m.cd-1);
  if(m.raid){const b=map.objects[0].p;if(dist(m.p,b)<=4&&s.tick%4===0){m.hp=Math.max(0,m.hp-s.fort.towers*12-s.fort.guards*7);if(!m.hp){kill(s,h,m,'fort');continue;}}
   if(dist(m.p,b)<=1){if(!m.cd){s.bastionHp=Math.max(0,s.bastionHp-Math.max(1,d.atk*scale.enemy-s.fort.armor*3));m.cd=5;}}
   else if(s.tick%3===0){const p=flGridPath(g,m.p,b,1)[0];if(p)m.p=p;}continue;}
  if(m.kind==='chaosGod'){
   if(m.pending){const r=tickChaosGodStrike(m.pending,s.hero,flEffective(h,'armor'),false,m.cycle??0);applyDamage(h,r.damage*scale.enemy);if(r.pending)m.pending=r.pending;else{delete m.pending;m.cd=r.cd;}continue;}
   if(!ag.walkable(s.hero))continue;const plan=flEnemyPlan(ag,m,s.hero,d.range,s.tick);
   if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){const p=planChaosGodStrike({...m,cycle:m.cycle??0,pending:m.pending??null},s.hero,flChaosGates(s));if(p){m.pending=p;m.cycle=(m.cycle??0)+1;}}continue;
  }
  const plan=flEnemyPlan(g,m,s.hero,d.range,s.tick);if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){applyDamage(h,Math.max(1,d.atk/(1+flEffective(h,'armor')/12))*scale.enemy);m.cd=5;if(m.kind==='riftWarden'||m.kind==='chaosGuardian')delete m.stun;}
 }
 if(flPetPotionRequest(h.pet,h.hp,flMaxHp(h),h.pots))h.pet=flPetPotionResult(h.pet,flChaosPotion(h));
 if(h.hp<=0){h.deaths++;s.hero={...map.home};h.hp=max;h.gold=Math.floor(h.gold*.9);for(const m of s.mobs)delete m.pending;msg(s,'death');}
 if(s.tick%3===0)h.hp=Math.min(flMaxHp(h),h.hp+flEffective(h,'regen')*.35+(dist(s.hero,map.home)<=3?3:0));
 if(s.raidActive&&s.fort.autoRepair&&s.bastionHp>0&&s.bastionHp<s.bastionMax*.5&&h.gold>=40){h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);}
 if(s.raidActive&&s.bastionHp<=0){s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.bastionHp=s.bastionMax;h.gold=Math.floor(h.gold*.9);msg(s,'raidLost');}
 
 
 flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));
 s.landmarks=flChaosDiscover(s.landmarks,s.hero,flChaosGates(s));
}
export function flChaosAbility(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,cycle='0'){const g=flChaosGrid(s),ag=arena(s);const ok=flHeroAbility(g,s.hero,h,flChaosAvailable(s),()=>flLevel(h),()=>flMaxHp(h),m=>kill(s,h,m),m=>m.kind==='chaosGod'?ag:g,flRebirthCombatFactors(cycle).hero);if(ok)flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));return ok;}
export function flChaosFortify(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,k:'hp'|'armor'|'towers'|'guards'|'autoRepair'){if(dist(s.hero,map.objects[0].p)>1)return false;if(k==='autoRepair'){s.fort.autoRepair=!s.fort.autoRepair;return true;}const l=s.fort[k],cost=70+l*35;if(l>=3||h.gold<cost||h.wood<1)return false;h.gold-=cost;h.wood--;s.fort[k]++;if(k==='hp'){s.bastionMax+=80;s.bastionHp+=80;}return true;}
export function flChaosArmsTrial(s:FlChaosLandsCombatSnapshot,h:FlChaosHero){return flChaosArmsInteract(s,h,flChaosGates(s));}
export function flChaosInteractResource(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,key:ChaosLandsObjectId,lifestealUnlocked=false){if(flChaosIsMissionId(key)){const plan=flChaosMissionPlan(s,key);if(!plan)return false;if(plan.slotMilestone===5&&plan.rebirthMilestone===true){if(s.completed||h.unlockedSlots!==4||h.slots[4]!==null||lifestealUnlocked!==true||!Number.isInteger(h.stats.lifesteal)||h.stats.lifesteal<1||h.stats.lifesteal>10||!flPetValid(h.pet,true)||!flChaosMissionValid(s)||!flReadChaosLands(s)||!flLegendaryGearValid(h.gear,true))return false;h.unlockedSlots=5;s.stage=5;s.completed=true;for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=plan.reward[k];return true;}return flChaosApplyMission(s,h,key);}const o=map.objects.find(o=>o.id===key);if(!o||dist(s.hero,o.p)>1||o.gate&&!flChaosGates(s).has(o.gate))return false;
 if(o.kind==='ore'||o.kind==='wood'){if((s.nodes[key]??0)>s.tick)return false;s.nodes[key]=s.tick+90;if(o.kind==='ore')h.ore++;else h.wood++;return true;}
 if(o.kind==='fountain'||o.kind==='bastion'){h.hp=flMaxHp(h);return true;}
 if(o.kind==='teleport'){if(!s.claimed.includes(key))s.claimed.push(key);s.hero={...map.home};return true;}
 return false;
}
export function flChaosLandsLeaveStatus(s:FlChaosLandsCombatSnapshot):'ready'|'raid'|'bastion'{return s.raidActive?'raid':dist(s.hero,map.home)>1?'bastion':'ready';}
const int=(x:unknown,min=0,max=1e9):x is number=>Number.isInteger(x)&&Number(x)>=min&&Number(x)<=max;
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const equalPoint=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
const point=(p:unknown):p is FlPoint=>plain(p)&&Object.keys(p).length===2&&int(p.x,1,map.width-2)&&int(p.y,1,map.height-2);
const allowedClaims=new Set<ChaosLandsObjectId>(['shatteredCamp','lostArchivist','memoryRuins','riftAnchor1','timeSpire','riftAnchor2','matterFracture','riftAnchor3','chaosRelic','chaosSanctum','riftRuins','secretGate','secretChest','bossGate','portal'].map(chaosId));
export function flReadChaosLands(raw:unknown):FlChaosLandsCombatSnapshot|null{
 try{
  if(!plain(raw))return null;const json=JSON.stringify(raw);if(json.length>150000)return null;
  const s=JSON.parse(json) as FlChaosLandsCombatSnapshot,init=flCreateChaosLands();if(!Object.hasOwn(s,'shardOrder'))s.shardOrder=newChaosShardOrder();if(!Object.hasOwn(s,'landmarks'))s.landmarks=[];if(s.contracts===undefined)s.contracts=newChaosContractBook();if(!Object.hasOwn(s,'armsTrial')&&!Object.hasOwn(s,'armsProof')){s.armsTrial=0;s.armsProof=[];}
  if(Object.keys(s).length!==Object.keys(init).length||Object.keys(init).some(k=>!Object.hasOwn(s,k))||
   s.schema!==1||!int(s.tick)||!int(s.stage,0,5)||!int(s.patrolRaids)||!int(s.raidKills)||typeof s.raidActive!=='boolean'||typeof s.completed!=='boolean'||s.completed!==(s.stage===5)||!point(s.hero)||
   !plain(s.kills)||Object.keys(s.kills).length!==species.length||species.some(k=>!int(s.kills[k]))||
   !Array.isArray(s.claimed)||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>!allowedClaims.has(k))||
   !plain(s.nodes)||Object.entries(s.nodes).some(([k,v])=>!map.objects.some(o=>o.id===k&&(o.kind==='ore'||o.kind==='wood'))||!int(v,0,s.tick+90))||
   !plain(s.fort)||Object.keys(s.fort).length!==5||!['hp','armor','towers','guards'].every(k=>int(s.fort[k as 'hp'],0,3))||typeof s.fort.autoRepair!=='boolean'||s.bastionMax!==950+80*s.fort.hp||!Number.isFinite(s.bastionHp)||s.bastionHp<=0||s.bastionHp>s.bastionMax||
   !Array.isArray(s.log)||s.log.length>8||s.log.some(x=>typeof x!=='string'||x.length>80))return null;
  const gs=flChaosGates(s);if(!flChaosValidateLandmarks(s.landmarks,gs)||!flChaosArmsValid(s)||!flChaosShardValid(s)||!map.walkable(s.hero,gs)||!s.completed&&(s.raidActive||s.patrolRaids!==0||s.raidKills!==0))return null;
  if(!Array.isArray(s.mobs)||s.mobs.length<map.spawns.length||s.mobs.length>map.spawns.length+15||new Set(s.mobs.map(m=>m.id)).size!==s.mobs.length)return null;
  const n=Math.min(15,9+s.patrolRaids);let raids=0;
  const keys=new Set(['id','kind','p','home','hp','cd','respawnAt','stun','heroCredit','raid','cycle','pending']);
  for(const m of s.mobs){
   if(!m||Object.keys(m).some(k=>!keys.has(k))||!Object.hasOwn(CHAOS_MOBS,m.kind)||!point(m.p)||!point(m.home)||!Number.isFinite(m.hp)||m.hp<0||m.hp>CHAOS_MOBS[m.kind].hp||!int(m.cd,0,5)||!int(m.respawnAt,0,s.tick+560)||m.stun!==undefined&&!int(m.stun,0,3)||m.heroCredit!==undefined&&m.heroCredit!==true||m.hp>0&&m.respawnAt!==0)return null;
   const spec=map.spawns.find(x=>x.id===m.id);
   if(m.raid===true){
    if(spec||!s.raidActive||m.respawnAt!==0||m.pending||m.cycle!==undefined||!/^chaos:raid:\d+:[0-9]{1,2}$/.test(m.id))return null;
    const [wave,index]=m.id.split(':').slice(-2).map(Number);
    if(wave!==s.patrolRaids||index>=n||m.id!==chaosId('raid:'+wave+':'+index)||m.kind!==(index%3===2?'voidBoar':'chaosBandit')||!equalPoint(m.home,offsets[index%4])||!map.walkable(m.p,gs))return null;
    raids++;
   }else{
    if(m.raid!==undefined||!spec||m.kind!==spec.species||!equalPoint(m.home,spec.p))return null;
    if(!flChaosMissionMobAllowed(s,m.id)||spec.gate&&!gs.has(spec.gate)){
     if(!equalPoint(m.p,m.home)||m.hp!==CHAOS_MOBS[m.kind].hp||m.cd||m.respawnAt||m.heroCredit||m.stun||m.pending||m.cycle)return null;
    }else if(!map.walkable(m.p,gs))return null;
    const d=CHAOS_MOBS[m.kind];if(!m.hp&&(d.respawn?m.respawnAt<=s.tick||m.respawnAt>s.tick+d.respawn:m.respawnAt!==0))return null;
    if(m.kind==='chaosGod'){if(!int(m.cycle)||gs.has('god')&&!arena(s).walkable(m.p)||m.pending!==undefined&&(!m.hp||!m.cycle||!!m.stun||m.cd!==0||!validateChaosGodPending(m.pending,gs,m.cycle??0)))return null;}
    else if(m.cycle!==undefined||m.pending!==undefined)return null;
   }
  }
  if(!map.spawns.every(x=>s.mobs.some(m=>m.id===x.id))||raids!==(s.raidActive?n:0)||s.raidActive!==s.mobs.some(m=>m.raid&&m.hp>0)||!flChaosMissionValid(s)||!chaosContractValidate(s.contracts,s))return null;
  return s;
 }catch{return null;}
}
export function flChaosLandsPreservesProgress(a:FlChaosLandsCombatSnapshot,b:FlChaosLandsCombatSnapshot){return flChaosShardPreserves(a.shardOrder,b.shardOrder)&&b.armsTrial>=a.armsTrial&&a.armsProof.every(id=>b.armsProof.includes(id))&&b.tick>=a.tick&&b.patrolRaids>=a.patrolRaids&&b.raidKills>=a.raidKills&&(!a.completed||b.completed)&&a.landmarks.every(id=>b.landmarks.includes(id))&&flChaosMissionPreserved(a,b)&&chaosContractPreserves(a,a.contracts,b.contracts)&&species.every(k=>b.kills[k]>=a.kills[k])&&(['hp','armor','towers','guards'] as const).every(k=>b.fort[k]>=a.fort[k]);}
export const FL_CHAOS_COMBAT_ADAPTER={ready:true,create:flCreateChaosLands,read:flReadChaosLands,leaveStatus:flChaosLandsLeaveStatus,preservesProgress:flChaosLandsPreservesProgress,chaosClaimed:(s:FlChaosLandsCombatSnapshot)=>s.completed&&s.stage===5&&s.kills.chaosGod===1&&flChaosMissionValid(s)};

const chaosNear=(s:FlChaosLandsCombatSnapshot,id:ChaosLandsObjectId,range=1)=>{const o=map.objects.find(o=>o.id===id);return !!o&&dist(s.hero,o.p)<=range;};
export function flChaosEquip(h:FlChaosHero,slot:number,id:FlWeaponId|null){if(!Number.isInteger(slot)||slot<0||slot>=h.unlockedSlots||id===null&&slot===0||id!==null&&(!h.owned.includes(id)||h.slots.some((x,i)=>x===id&&i!==slot)))return false;const floor=h.unlockedSlots>=3&&id!==null&&h.slots[slot]!==id?flWeaponCooldownTicks(FL_WEAPONS[id].interval,flEffective(h,'attackSpeed')):1;h.slots[slot]=id;h.weaponCd[slot]=Math.max(h.weaponCd[slot],floor);return true;}
export function flChaosBuy(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,id:FlWeaponId|FlGear|'potion'|'repair'){
 if(!chaosNear(s,chaosId('merchant'),2))return false;
 if(id==='potion'){if(h.gold<18||h.pots>=9)return false;h.gold-=18;h.pots++;return true;}
 if(id==='repair'){if(h.gold<40||s.bastionHp===s.bastionMax)return false;h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);return true;}
 if(flIsStandardGear(id)){const k=id;if(h.gear.includes(k)||!flGearHasBenefit(h,k)||h.gold<FL_GEAR[k].price)return false;h.gold-=FL_GEAR[k].price;h.gear.push(k);return true;}
 const wid=id as FlWeaponId;if(!Object.hasOwn(FL_WEAPONS,wid)||h.owned.includes(wid))return false;const w=FL_WEAPONS[wid];if(h.gold<w.price||h.ore<w.ore)return false;h.gold-=w.price;h.ore-=w.ore;h.owned.push(wid);return true;
}
export function flChaosSpecializeStaff(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,mode:FlStaffChoice){return flChooseStaffSpecialization(h,mode,chaosNear(s,chaosId('merchant'),2),s.raidActive);}
export function flChaosUpgrade(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,id:FlWeaponId){if(!h.owned.includes(id)||h.weaponLevels[id]>=5||!chaosNear(s,chaosId('merchant'),2))return false;const price=h.weaponLevels[id]*4;if(h.crystals<price)return false;h.crystals-=price;h.weaponLevels[id]++;return true;}
export function flChaosSpendSoul(s:FlChaosLandsCombatSnapshot,h:FlChaosHero,stat:FlStat,lifestealUnlocked=false){if(!Object.hasOwn(h.stats,stat)||!flCanSpendSpeedSoul(h.stats,stat)||stat==='lifesteal'&&!flCanSpendLifesteal(h.stats.lifesteal,lifestealUnlocked)||h.souls<5)return false;h.souls-=5;h.stats[stat]++;if(stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);return true;}
export function flChaosReturn(s:FlChaosLandsCombatSnapshot,h:FlChaosHero){if(!s.claimed.includes(chaosId('portal'))||h.returnCd>0)return false;s.hero={...map.home};h.returnCd=45;return true;}
