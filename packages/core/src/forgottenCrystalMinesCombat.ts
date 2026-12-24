import {flCanSpendSpeedSoul} from './forgottenSpeedEconomy';
import {flChooseStaffSpecialization,type FlStaffChoice} from './forgottenStaffSpecialization';
import {flCompleteRegionalRaid} from './forgottenRaidCompletion';
import {flCmRelaySurveyValid,flCmRelaySurveyInteract,type CmRelaySurveyStage} from './forgottenCrystalRelaySurvey';
import {flCmDiscover,flCmValidateLandmarks,type FlCmLandmarkId} from './forgottenCrystalMinesLandmarks';
import {flRebirthCombatFactors} from './forgottenRebirthCombat';
import {flIsStandardGear} from './forgottenLegendaryGear';
import {newCmContractBook,cmContractValidate,cmContractPreserves,type CmContractBook} from './forgottenCrystalMinesContracts';
import {CRYSTAL_MINES_MAP,type CrystalMinesSpecies,type CrystalMinesGate,type CrystalMinesObjectId} from './forgottenCrystalMinesMap';
import {FL_WEAPONS,FL_GEAR,flGearHasBenefit,flLevel,flEffective,flMaxHp,type FlStat,type FlPoint,type FlWeaponId,type FlGear} from './forgottenLands';
import {flGridDistance as dist,flGridPath,flResolveKillReward,type FlMobRewardPolicy} from './forgottenRegionalCombat';
import {flWeaponPhase,flEnemyPlan,flHeroAbility,flWeaponCooldownTicks,flLifestealHeal,flCanSpendLifesteal} from './forgottenCombatRules';
import {flCmMissionMobAllowed,flCmMissionValid,flCmApplyMission,flCmIsMissionId,flCmMissionPreserved,flCmMissionPlan} from './forgottenCrystalMinesMissions';
import type {FlWorldHero} from './forgottenWorldSave';
import {flPetValid,flPetTick,flPetWard,flPetPotionRequest,flPetPotionResult,type FlPet} from './forgottenPetEquipment';
export type FlCmHero=FlWorldHero&{pet:FlPet|null};
import {planCrystalTitanStrike,tickCrystalTitanStrike,validateCrystalTitanPending,titanArena,type TitanPending} from './forgottenCrystalMinesBoss';

type Def={hp:number;atk:number;stat:FlStat;xp:number;gold:number;respawn:number;range:number;reward:FlMobRewardPolicy};
const standard={crystals:2,souls:1,shards:0};
export const CM_MOBS:Record<CrystalMinesSpecies,Def>={
 crystalCrawler:{hp:170,atk:13,stat:'moveSpeed',xp:28,gold:18,respawn:85,range:1,reward:standard},
 stoneBoar:{hp:215,atk:15,stat:'physical',xp:33,gold:21,respawn:95,range:1,reward:standard},
 prismWisp:{hp:145,atk:16,stat:'magic',xp:35,gold:23,respawn:95,range:3,reward:standard},
 oreBandit:{hp:235,atk:17,stat:'armor',xp:40,gold:26,respawn:110,range:1,reward:standard},
 geodeBeast:{hp:480,atk:20,stat:'critDamage',xp:85,gold:75,respawn:400,range:1,reward:{crystals:4,souls:1,shards:0}},
 shaftWarden:{hp:560,atk:22,stat:'crush',xp:135,gold:115,respawn:0,range:2,reward:{crystals:6,souls:3,shards:1}},
 titanGuardian:{hp:720,atk:24,stat:'regen',xp:165,gold:135,respawn:0,range:1,reward:{crystals:6,souls:3,shards:1}},
 stoneTitan:{hp:950,atk:29,stat:'health',xp:240,gold:220,respawn:0,range:3,reward:{crystals:6,souls:5,shards:1}}
};
export type CmMob={id:CrystalMinesObjectId;kind:CrystalMinesSpecies;p:FlPoint;home:FlPoint;hp:number;cd:number;respawnAt:number;stun?:number;heroCredit?:true;raid?:true;cycle?:number;pending?:TitanPending};
export type FlCrystalMinesCombatSnapshot={schema:1;relaySurvey:CmRelaySurveyStage;landmarks:FlCmLandmarkId[];contracts:CmContractBook;tick:number;hero:FlPoint;mobs:CmMob[];kills:Record<CrystalMinesSpecies,number>;stage:number;claimed:CrystalMinesObjectId[];nodes:Partial<Record<CrystalMinesObjectId,number>>;raidActive:boolean;raidKills:number;patrolRaids:number;bastionHp:number;bastionMax:number;fort:{hp:number;armor:number;towers:number;guards:number;autoRepair:boolean};completed:boolean;log:string[]};
const map=CRYSTAL_MINES_MAP;
export const cmId=(key:string):CrystalMinesObjectId=>('crystal:'+key) as CrystalMinesObjectId;
const mk=(id:CrystalMinesObjectId,kind:CrystalMinesSpecies,p:FlPoint,raid=false):CmMob=>({id,kind,p:{...p},home:{...p},hp:CM_MOBS[kind].hp,cd:0,respawnAt:0,...(raid?{raid:true as const}:{}),...(kind==='stoneTitan'?{cycle:0}:{})});
export const flCmGates=(s:FlCrystalMinesCombatSnapshot):ReadonlySet<CrystalMinesGate>=>new Set<CrystalMinesGate>([...(s.claimed.includes(cmId('secretGate'))?['grotto' as const]:[]),...(s.claimed.includes(cmId('bossGate'))?['titan' as const]:[])]);
export const flCmGrid=(s:FlCrystalMinesCombatSnapshot)=>{const gs=flCmGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)};};
const arena=(s:FlCrystalMinesCombatSnapshot)=>{const gs=flCmGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)&&titanArena(p)};};
const msg=(s:FlCrystalMinesCombatSnapshot,v:string)=>{s.log.push(v);s.log=s.log.slice(-8);};
const species=Object.keys(CM_MOBS) as CrystalMinesSpecies[];
export function flCreateCrystalMines():FlCrystalMinesCombatSnapshot{return {schema:1,relaySurvey:0,landmarks:[],contracts:newCmContractBook(),tick:0,hero:{...map.home},mobs:map.spawns.map(m=>mk(m.id,m.species,m.p)),kills:Object.fromEntries(species.map(k=>[k,0])) as Record<CrystalMinesSpecies,number>,stage:0,claimed:[],nodes:{},raidActive:false,raidKills:0,patrolRaids:0,bastionHp:420,bastionMax:420,fort:{hp:0,armor:0,towers:0,guards:0,autoRepair:false},completed:false,log:[]};}
export const flCmPath=(s:FlCrystalMinesCombatSnapshot,to:FlPoint,range=0,combat=false)=>{const ent=s.mobs.find(m=>m.kind==='stoneTitan'&&m.hp>0&&m.p.x===to.x&&m.p.y===to.y);if(combat&&ent&&flCmGates(s).has('titan')){const a=arena(s);if(!a.walkable(s.hero))return flGridPath(flCmGrid(s),s.hero,{x:40,y:9});return flGridPath(a,s.hero,to,range,true);}return flGridPath(flCmGrid(s),s.hero,to,range,combat);};
export function flCmMove(s:FlCrystalMinesCombatSnapshot,p:FlPoint){if(dist(s.hero,p)!==1||!flCmGrid(s).walkable(p))return false;s.hero={...p};s.landmarks=flCmDiscover(s.landmarks,s.hero,flCmGates(s));return true;}
export function flCmDash(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,dx:number,dy:number){if(h.dodgeCd||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;let moved=false;for(let i=0;i<2;i++){if(!flCmMove(s,{x:s.hero.x+dx,y:s.hero.y+dy}))break;moved=true;}if(moved)h.dodgeCd=12;return moved;}
export function flCmAvailable(s:FlCrystalMinesCombatSnapshot){const g=flCmGates(s);return s.mobs.filter(m=>m.hp>0&&flCmMissionMobAllowed(s,m.id)&&(!map.spawns.find(x=>x.id===m.id)?.gate||g.has(map.spawns.find(x=>x.id===m.id)!.gate!)));}
const kill=(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,m:CmMob,src:'hero'|'fort'='hero')=>{
 const d=CM_MOBS[m.kind],r=flResolveKillReward(d,d.reward,src==='hero'||m.heroCredit===true);m.hp=0;delete m.pending;m.respawnAt=!m.raid&&d.respawn?s.tick+d.respawn:0;
 if(m.raid)s.raidKills++;else s.kills[m.kind]++;
 h.xp+=r.xp;h.gold+=r.gold;h.crystals+=r.crystals;h.souls+=r.souls;h.shards+=r.shards;
 if(r.stat!==null){h.stats[r.stat]++;if(r.stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);}msg(s,'kill:'+m.kind);
};
const offsets=[{x:8,y:21},{x:13,y:6},{x:36,y:19},{x:30,y:6}];
export function flCmStartRaid(s:FlCrystalMinesCombatSnapshot){if(s.raidActive||dist(s.hero,map.home)>4||!s.completed)return false;s.raidActive=true;const n=Math.min(15,9+s.patrolRaids);for(let i=0;i<n;i++){const p=offsets[i%4];if(!flCmGrid(s).walkable(p))throw Error('invalid raid spawn');s.mobs.push(mk(cmId('raid:'+s.patrolRaids+':'+i),i%3===2?'stoneBoar':'oreBandit',p,true));}return true;}
function applyDamage(h:FlCmHero,amount:number){const res=flPetWard(h.pet,'hero',amount,h.hp,flMaxHp(h));h.pet=res.pet;h.hp-=res.damage;}
export function flCmPotion(h:FlCmHero){if(h.pots<=0||h.hp<=0||h.hp>=flMaxHp(h))return false;h.pots--;h.hp=Math.min(flMaxHp(h),h.hp+65);return true;}
export function flCmStep(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,target?:string,lifestealUnlocked=false,cycle='0'){
 const scale=flRebirthCombatFactors(cycle);
 s.tick++;h.pet=flPetTick(h.pet);h.abilityCd=Math.max(0,h.abilityCd-1);h.returnCd=Math.max(0,h.returnCd-1);h.dodgeCd=Math.max(0,h.dodgeCd-1);
 for(let i=0;i<h.weaponCd.length;i++)h.weaponCd[i]=Math.max(0,h.weaponCd[i]-1);
 const max=flMaxHp(h),g=flCmGrid(s),ag=arena(s);
 if(s.fort.towers+s.fort.guards>0&&s.tick%40===0)h.gold+=s.fort.towers+s.fort.guards;
 for(const m of s.mobs)if(!m.hp&&m.respawnAt&&m.respawnAt<=s.tick){m.hp=CM_MOBS[m.kind].hp;m.p={...m.home};m.respawnAt=0;m.cd=0;delete m.stun;delete m.heroCredit;delete m.pending;}
 const live=flCmAvailable(s);let weaponDamage=0;
 flWeaponPhase(g,s.hero,h,live,FL_WEAPONS,s.tick,()=>flLevel(h),stat=>flEffective(h,stat),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),m=>kill(s,h,m),target,m=>m.kind==='stoneTitan'?ag:g,m=>m.kind==='stoneTitan'?!!m.pending&&(m.cycle??0)%2===1:m.kind==='shaftWarden'||m.kind==='titanGuardian'?m.stun===undefined:true,(_m,damage)=>weaponDamage+=damage,scale.hero);
 if(lifestealUnlocked&&h.stats.lifesteal>0)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(weaponDamage,h.stats.lifesteal,flMaxHp(h)));
 for(const m of live){
  if(!m.hp)continue;if(m.stun){m.stun--;if(m.pending){delete m.pending;m.cd=Math.max(m.cd,3);}continue;}
  const d=CM_MOBS[m.kind];m.cd=Math.max(0,m.cd-1);
  if(m.raid){const b=map.objects[0].p;if(dist(m.p,b)<=4&&s.tick%4===0){m.hp=Math.max(0,m.hp-s.fort.towers*12-s.fort.guards*7);if(!m.hp){kill(s,h,m,'fort');continue;}}
   if(dist(m.p,b)<=1){if(!m.cd){s.bastionHp=Math.max(0,s.bastionHp-Math.max(1,d.atk*scale.enemy-s.fort.armor*3));m.cd=5;}}
   else if(s.tick%3===0){const p=flGridPath(g,m.p,b,1)[0];if(p)m.p=p;}continue;}
  if(m.kind==='stoneTitan'){
   if(m.pending){const r=tickCrystalTitanStrike(m.pending,s.hero,flEffective(h,'armor'),false,m.cycle??0);applyDamage(h,r.damage*scale.enemy);if(r.pending)m.pending=r.pending;else{delete m.pending;m.cd=r.cd;}continue;}
   if(!ag.walkable(s.hero))continue;const plan=flEnemyPlan(ag,m,s.hero,d.range,s.tick);
   if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){const p=planCrystalTitanStrike({...m,cycle:m.cycle??0,pending:m.pending??null},s.hero,flCmGates(s));if(p){m.pending=p;m.cycle=(m.cycle??0)+1;}}continue;
  }
  const plan=flEnemyPlan(g,m,s.hero,d.range,s.tick);if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){applyDamage(h,Math.max(1,d.atk/(1+flEffective(h,'armor')/12))*scale.enemy);m.cd=5;if(m.kind==='shaftWarden'||m.kind==='titanGuardian')delete m.stun;}
 }
 if(flPetPotionRequest(h.pet,h.hp,flMaxHp(h),h.pots))h.pet=flPetPotionResult(h.pet,flCmPotion(h));
 if(h.hp<=0){h.deaths++;s.hero={...map.home};h.hp=max;h.gold=Math.floor(h.gold*.9);for(const m of s.mobs)delete m.pending;msg(s,'death');}
 if(s.tick%3===0)h.hp=Math.min(lifestealUnlocked?flMaxHp(h):max,h.hp+flEffective(h,'regen')*.35+(dist(s.hero,map.home)<=3?3:0));
 if(s.raidActive&&s.fort.autoRepair&&s.bastionHp>0&&s.bastionHp<s.bastionMax*.5&&h.gold>=40){h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);}
 if(s.raidActive&&s.bastionHp<=0){s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.bastionHp=s.bastionMax;h.gold=Math.floor(h.gold*.9);msg(s,'raidLost');}
 flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));
 s.landmarks=flCmDiscover(s.landmarks,s.hero,flCmGates(s));
}
export function flCmAbility(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,cycle='0'){const g=flCmGrid(s),ag=arena(s);const ok=flHeroAbility(g,s.hero,h,flCmAvailable(s),()=>flLevel(h),()=>flMaxHp(h),m=>kill(s,h,m),m=>m.kind==='stoneTitan'?ag:g,flRebirthCombatFactors(cycle).hero);if(ok)flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));return ok;}
export function flCmFortify(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,k:'hp'|'armor'|'towers'|'guards'|'autoRepair'){if(dist(s.hero,map.objects[0].p)>1)return false;if(k==='autoRepair'){s.fort.autoRepair=!s.fort.autoRepair;return true;}const l=s.fort[k],cost=70+l*35;if(l>=3||h.gold<cost||h.ore<1)return false;h.gold-=cost;h.ore--;s.fort[k]++;if(k==='hp'){s.bastionMax+=80;s.bastionHp+=80;}return true;}
export function flCmInteractResource(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,key:CrystalMinesObjectId){if(flCmIsMissionId(key)){const plan=flCmMissionPlan(s,key);if(!plan)return false;if(plan.slotMilestone===3){if(s.completed||h.unlockedSlots!==2||h.slots[2]!==null||!flPetValid(h.pet,true)||!flCmMissionValid(s))return false;h.unlockedSlots=3;s.stage=5;s.completed=true;for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=plan.reward[k];return true;}return flCmApplyMission(s,h,key);}const o=map.objects.find(o=>o.id===key);if(!o||dist(s.hero,o.p)>1||o.gate&&!flCmGates(s).has(o.gate))return false;
 if(o.kind==='ore'){if((s.nodes[key]??0)>s.tick)return false;s.nodes[key]=s.tick+90;h.ore++;return true;}
 if(o.kind==='fountain'||o.kind==='bastion'){h.hp=flMaxHp(h);return true;}
 if(o.kind==='teleport'){if(!s.claimed.includes(key))s.claimed.push(key);s.hero={...map.home};return true;}
 return false;
}
export function flCrystalMinesLeaveStatus(s:FlCrystalMinesCombatSnapshot):'ready'|'raid'|'bastion'{return s.raidActive?'raid':dist(s.hero,map.home)>1?'bastion':'ready';}
const int=(x:unknown,min=0,max=1e9):x is number=>Number.isInteger(x)&&Number(x)>=min&&Number(x)<=max;
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const equalPoint=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
const point=(p:unknown):p is FlPoint=>plain(p)&&Object.keys(p).length===2&&int(p.x,1,map.width-2)&&int(p.y,1,map.height-2);
const allowedClaims=new Set<CrystalMinesObjectId>(['collapsedShaft','minerRescue','westVein','eastVein','relay','crystalRelic','secretGate','secretChest','bossGate','portal'].map(cmId));
export function flReadCrystalMines(raw:unknown):FlCrystalMinesCombatSnapshot|null{
 try{
  if(!plain(raw))return null;const json=JSON.stringify(raw);if(json.length>150000)return null;
  const s=JSON.parse(json) as FlCrystalMinesCombatSnapshot,init=flCreateCrystalMines();if(s.contracts===undefined)s.contracts=newCmContractBook();if(!Object.hasOwn(s,'landmarks'))s.landmarks=[];if(!Object.hasOwn(s,'relaySurvey'))s.relaySurvey=0;
  if(Object.keys(s).length!==Object.keys(init).length||Object.keys(init).some(k=>!Object.hasOwn(s,k))||
   s.schema!==1||!int(s.tick)||!int(s.stage,0,5)||!int(s.patrolRaids)||!int(s.raidKills)||typeof s.raidActive!=='boolean'||typeof s.completed!=='boolean'||s.completed!==(s.stage===5)||!flCmRelaySurveyValid(s.relaySurvey,s.completed)||!point(s.hero)||
   !plain(s.kills)||Object.keys(s.kills).length!==species.length||species.some(k=>!int(s.kills[k]))||
   !Array.isArray(s.claimed)||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>!allowedClaims.has(k))||
   !plain(s.nodes)||Object.entries(s.nodes).some(([k,v])=>!map.objects.some(o=>o.id===k&&o.kind==='ore')||!int(v,0,s.tick+90))||
   !plain(s.fort)||Object.keys(s.fort).length!==5||!['hp','armor','towers','guards'].every(k=>int(s.fort[k as 'hp'],0,3))||typeof s.fort.autoRepair!=='boolean'||s.bastionMax!==420+80*s.fort.hp||!Number.isFinite(s.bastionHp)||s.bastionHp<=0||s.bastionHp>s.bastionMax||
   !Array.isArray(s.log)||s.log.length>8||s.log.some(x=>typeof x!=='string'||x.length>80))return null;
  const gs=flCmGates(s);if(!flCmValidateLandmarks(s.landmarks,gs)||!map.walkable(s.hero,gs)||!s.completed&&(s.raidActive||s.patrolRaids!==0||s.raidKills!==0))return null;
  if(!Array.isArray(s.mobs)||s.mobs.length<map.spawns.length||s.mobs.length>map.spawns.length+15||new Set(s.mobs.map(m=>m.id)).size!==s.mobs.length)return null;
  const n=Math.min(15,9+s.patrolRaids);let raids=0;
  const keys=new Set(['id','kind','p','home','hp','cd','respawnAt','stun','heroCredit','raid','cycle','pending']);
  for(const m of s.mobs){
   if(!m||Object.keys(m).some(k=>!keys.has(k))||!Object.hasOwn(CM_MOBS,m.kind)||!point(m.p)||!point(m.home)||!Number.isFinite(m.hp)||m.hp<0||m.hp>CM_MOBS[m.kind].hp||!int(m.cd,0,5)||!int(m.respawnAt,0,s.tick+400)||m.stun!==undefined&&!int(m.stun,0,3)||m.heroCredit!==undefined&&m.heroCredit!==true||m.hp>0&&m.respawnAt!==0)return null;
   const spec=map.spawns.find(x=>x.id===m.id);
   if(m.raid===true){
    if(spec||!s.raidActive||m.respawnAt!==0||m.pending||m.cycle!==undefined||!/^crystal:raid:\d+:[0-9]{1,2}$/.test(m.id))return null;
    const [wave,index]=m.id.split(':').slice(-2).map(Number);
    if(wave!==s.patrolRaids||index>=n||m.id!==cmId('raid:'+wave+':'+index)||m.kind!==(index%3===2?'stoneBoar':'oreBandit')||!equalPoint(m.home,offsets[index%4])||!map.walkable(m.p,gs))return null;
    raids++;
   }else{
    if(m.raid!==undefined||!spec||m.kind!==spec.species||!equalPoint(m.home,spec.p))return null;
    if(!flCmMissionMobAllowed(s,m.id)||spec.gate&&!gs.has(spec.gate)){
     if(!equalPoint(m.p,m.home)||m.hp!==CM_MOBS[m.kind].hp||m.cd||m.respawnAt||m.heroCredit||m.stun||m.pending||m.cycle)return null;
    }else if(!map.walkable(m.p,gs))return null;
    const d=CM_MOBS[m.kind];if(!m.hp&&(d.respawn?m.respawnAt<=s.tick||m.respawnAt>s.tick+d.respawn:m.respawnAt!==0))return null;
    if(m.kind==='stoneTitan'){if(!int(m.cycle)||gs.has('titan')&&!arena(s).walkable(m.p)||m.pending!==undefined&&(!m.hp||!m.cycle||!!m.stun||m.cd!==0||!validateCrystalTitanPending(m.pending,gs)))return null;}
    else if(m.cycle!==undefined||m.pending!==undefined)return null;
   }
  }
  if(!map.spawns.every(x=>s.mobs.some(m=>m.id===x.id))||raids!==(s.raidActive?n:0)||s.raidActive!==s.mobs.some(m=>m.raid&&m.hp>0)||!flCmMissionValid(s)||!cmContractValidate(s.contracts,s))return null;
  return s;
 }catch{return null;}
}
export function flCrystalMinesPreservesProgress(a:FlCrystalMinesCombatSnapshot,b:FlCrystalMinesCombatSnapshot){return b.tick>=a.tick&&b.patrolRaids>=a.patrolRaids&&b.raidKills>=a.raidKills&&(!a.completed||b.completed)&&b.relaySurvey>=a.relaySurvey&&a.landmarks.every(id=>b.landmarks.includes(id))&&flCmMissionPreserved(a,b)&&cmContractPreserves(a,a.contracts,b.contracts)&&species.every(k=>b.kills[k]>=a.kills[k])&&(['hp','armor','towers','guards'] as const).every(k=>b.fort[k]>=a.fort[k]);}
export const FL_CM_COMBAT_ADAPTER={ready:true,create:flCreateCrystalMines,read:flReadCrystalMines,leaveStatus:flCrystalMinesLeaveStatus,preservesProgress:flCrystalMinesPreservesProgress,titanClaimed:(s:FlCrystalMinesCombatSnapshot)=>s.completed&&s.stage===5&&s.kills.stoneTitan===1};

const cmNear=(s:FlCrystalMinesCombatSnapshot,id:CrystalMinesObjectId,range=1)=>{const o=map.objects.find(o=>o.id===id);return !!o&&dist(s.hero,o.p)<=range;};
export function flCmEquip(h:FlCmHero,slot:number,id:FlWeaponId|null){if(!Number.isInteger(slot)||slot<0||slot>=h.unlockedSlots||id===null&&slot===0||id!==null&&(!h.owned.includes(id)||h.slots.some((x,i)=>x===id&&i!==slot)))return false;const floor=h.unlockedSlots>=3&&id!==null&&h.slots[slot]!==id?flWeaponCooldownTicks(FL_WEAPONS[id].interval,flEffective(h,'attackSpeed')):1;h.slots[slot]=id;h.weaponCd[slot]=Math.max(h.weaponCd[slot],floor);return true;}
export function flCmBuy(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,id:FlWeaponId|FlGear|'potion'|'repair'){
 if(!cmNear(s,cmId('merchant'),2))return false;
 if(id==='potion'){if(h.gold<18||h.pots>=9)return false;h.gold-=18;h.pots++;return true;}
 if(id==='repair'){if(h.gold<40||s.bastionHp===s.bastionMax)return false;h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);return true;}
 if(flIsStandardGear(id)){const k=id;if(h.gear.includes(k)||!flGearHasBenefit(h,k)||h.gold<FL_GEAR[k].price)return false;h.gold-=FL_GEAR[k].price;h.gear.push(k);return true;}
 const wid=id as FlWeaponId;if(!Object.hasOwn(FL_WEAPONS,wid)||h.owned.includes(wid))return false;const w=FL_WEAPONS[wid];if(h.gold<w.price||h.ore<w.ore)return false;h.gold-=w.price;h.ore-=w.ore;h.owned.push(wid);return true;
}
export function flCmSpecializeStaff(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,mode:FlStaffChoice){return flChooseStaffSpecialization(h,mode,cmNear(s,cmId('merchant'),2),s.raidActive);}
export function flCmUpgrade(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,id:FlWeaponId){if(!h.owned.includes(id)||h.weaponLevels[id]>=5||!cmNear(s,cmId('merchant'),2))return false;const price=h.weaponLevels[id]*4;if(h.crystals<price)return false;h.crystals-=price;h.weaponLevels[id]++;return true;}
export function flCmSpendSoul(h:FlCmHero,stat:FlStat,lifestealUnlocked=false){if(!Object.hasOwn(h.stats,stat)||!flCanSpendSpeedSoul(h.stats,stat)||stat==='lifesteal'&&!flCanSpendLifesteal(h.stats.lifesteal,lifestealUnlocked)||h.souls<5)return false;h.souls-=5;h.stats[stat]++;if(stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);return true;}
export function flCmReturn(s:FlCrystalMinesCombatSnapshot,h:FlCmHero){if(!s.claimed.includes(cmId('portal'))||h.returnCd>0)return false;s.hero={...map.home};h.returnCd=45;return true;}

/** Explicit side-quest action; generic interact and discovery never call it. */
export function flCmRelayInteract(s:FlCrystalMinesCombatSnapshot,h:FlCmHero,key:CrystalMinesObjectId){return flCmRelaySurveyInteract(s,h,key,flCmGates(s));}
