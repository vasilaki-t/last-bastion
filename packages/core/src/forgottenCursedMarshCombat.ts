import {flCanSpendSpeedSoul} from './forgottenSpeedEconomy';
import {flChooseStaffSpecialization,type FlStaffChoice} from './forgottenStaffSpecialization';
import {flMarshFerrymanInteract,flMarshFerrymanValid,type MarshFerrymanStage} from './forgottenMarshFerryman';
import {flCompleteRegionalRaid} from './forgottenRaidCompletion';
import {flMarshRemedyInteract,flMarshRemedyValid,type MarshRemedyStage} from './forgottenMarshRemedy';
import {flRebirthCombatFactors} from './forgottenRebirthCombat';
import {flIsStandardGear} from './forgottenLegendaryGear';
import {newMarshContractBook,marshContractValidate,marshContractPreserves,type MarshContractBook} from './forgottenCursedMarshContracts';
import {flMarshDiscover,flMarshValidateLandmarks,type FlMarshLandmarkId} from './forgottenCursedMarshLandmarks';
import {CURSED_MARSH_MAP,type CursedMarshSpecies,type CursedMarshGate,type CursedMarshObjectId} from './forgottenCursedMarshMap';
import {FL_WEAPONS,FL_GEAR,flGearHasBenefit,flLevel,flEffective,flMaxHp,type FlStat,type FlPoint,type FlWeaponId,type FlGear} from './forgottenLands';
import {flGridDistance as dist,flGridPath,flResolveKillReward,type FlMobRewardPolicy} from './forgottenRegionalCombat';
import {flWeaponPhase,flEnemyPlan,flHeroAbility,flWeaponCooldownTicks,flLifestealHeal,flCanSpendLifesteal} from './forgottenCombatRules';
import {flMarshMissionMobAllowed,flMarshMissionValid,flMarshApplyMission,flMarshIsMissionId,flMarshMissionPreserved,flMarshMissionPlan} from './forgottenCursedMarshMissions';
import type {FlWorldHero} from './forgottenWorldSave';
import {flPetValid,flPetTick,flPetWard,flPetPotionRequest,flPetPotionResult,type FlPet} from './forgottenPetEquipment';
export type FlMarshHero=FlWorldHero&{pet:FlPet|null};
import {planMarshNecromancerStrike,tickMarshNecromancerStrike,validateMarshNecromancerPending,necromancerArena,type NecromancerPending} from './forgottenCursedMarshBoss';

type Def={hp:number;atk:number;stat:FlStat;xp:number;gold:number;respawn:number;range:number;reward:FlMobRewardPolicy};
const standard={crystals:2,souls:1,shards:0};
export const MARSH_MOBS:Record<CursedMarshSpecies,Def>={
 swampHound:{hp:235,atk:16,stat:'moveSpeed',xp:35,gold:22,respawn:95,range:1,reward:standard},
 bogBoar:{hp:300,atk:18,stat:'physical',xp:42,gold:27,respawn:105,range:1,reward:standard},
 mireWisp:{hp:205,atk:20,stat:'magic',xp:45,gold:29,respawn:110,range:3,reward:standard},
 boneBandit:{hp:320,atk:22,stat:'armor',xp:50,gold:34,respawn:120,range:1,reward:standard},
 swampRare:{hp:670,atk:25,stat:'critDamage',xp:110,gold:100,respawn:440,range:1,reward:{crystals:5,souls:1,shards:0}},
 cryptWarden:{hp:790,atk:28,stat:'crush',xp:170,gold:145,respawn:0,range:2,reward:{crystals:7,souls:3,shards:1}},
 graveGuardian:{hp:970,atk:30,stat:'regen',xp:200,gold:165,respawn:0,range:1,reward:{crystals:7,souls:3,shards:1}},
 necromancer:{hp:1600,atk:36,stat:'health',xp:300,gold:275,respawn:0,range:3,reward:{crystals:8,souls:6,shards:1}}
};
export type MarshMob={id:CursedMarshObjectId;kind:CursedMarshSpecies;p:FlPoint;home:FlPoint;hp:number;cd:number;respawnAt:number;stun?:number;heroCredit?:true;raid?:true;cycle?:number;pending?:NecromancerPending};
export type FlCursedMarshCombatSnapshot={schema:1;ferryman:MarshFerrymanStage;remedy:MarshRemedyStage;contracts:MarshContractBook;tick:number;hero:FlPoint;mobs:MarshMob[];kills:Record<CursedMarshSpecies,number>;stage:number;landmarks:FlMarshLandmarkId[];claimed:CursedMarshObjectId[];nodes:Partial<Record<CursedMarshObjectId,number>>;raidActive:boolean;raidKills:number;patrolRaids:number;bastionHp:number;bastionMax:number;fort:{hp:number;armor:number;towers:number;guards:number;autoRepair:boolean};completed:boolean;log:string[]};
const map=CURSED_MARSH_MAP;
export const marshId=(key:string):CursedMarshObjectId=>('marsh:'+key) as CursedMarshObjectId;
const mk=(id:CursedMarshObjectId,kind:CursedMarshSpecies,p:FlPoint,raid=false):MarshMob=>({id,kind,p:{...p},home:{...p},hp:MARSH_MOBS[kind].hp,cd:0,respawnAt:0,...(raid?{raid:true as const}:{}),...(kind==='necromancer'?{cycle:0}:{})});
export const flMarshGates=(s:FlCursedMarshCombatSnapshot):ReadonlySet<CursedMarshGate>=>new Set<CursedMarshGate>([...(s.claimed.includes(marshId('cryptGate'))?['crypt' as const]:[]),...(s.claimed.includes(marshId('bossGate'))?['necromancer' as const]:[])]);
export const flMarshGrid=(s:FlCursedMarshCombatSnapshot)=>{const gs=flMarshGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)};};
const arena=(s:FlCursedMarshCombatSnapshot)=>{const gs=flMarshGates(s);return {width:map.width,height:map.height,walkable:(p:FlPoint)=>map.walkable(p,gs)&&necromancerArena(p)};};
const msg=(s:FlCursedMarshCombatSnapshot,v:string)=>{s.log.push(v);s.log=s.log.slice(-8);};
const species=Object.keys(MARSH_MOBS) as CursedMarshSpecies[];
export function flCreateCursedMarsh():FlCursedMarshCombatSnapshot{return {schema:1,ferryman:0,remedy:0,contracts:newMarshContractBook(),tick:0,hero:{...map.home},mobs:map.spawns.map(m=>mk(m.id,m.species,m.p)),kills:Object.fromEntries(species.map(k=>[k,0])) as Record<CursedMarshSpecies,number>,stage:0,landmarks:[],claimed:[],nodes:{},raidActive:false,raidKills:0,patrolRaids:0,bastionHp:500,bastionMax:500,fort:{hp:0,armor:0,towers:0,guards:0,autoRepair:false},completed:false,log:[]};}
export const flMarshPath=(s:FlCursedMarshCombatSnapshot,to:FlPoint,range=0,combat=false)=>{const ent=s.mobs.find(m=>m.kind==='necromancer'&&m.hp>0&&m.p.x===to.x&&m.p.y===to.y);if(combat&&ent&&flMarshGates(s).has('necromancer')){const a=arena(s);if(!a.walkable(s.hero))return flGridPath(flMarshGrid(s),s.hero,{x:36,y:27});return flGridPath(a,s.hero,to,range,true);}return flGridPath(flMarshGrid(s),s.hero,to,range,combat);};
export function flMarshMove(s:FlCursedMarshCombatSnapshot,p:FlPoint){if(dist(s.hero,p)!==1||!flMarshGrid(s).walkable(p))return false;s.hero={...p};s.landmarks=flMarshDiscover(s.landmarks,s.hero,flMarshGates(s));return true;}
export function flMarshDash(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,dx:number,dy:number){if(h.dodgeCd||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;let moved=false;for(let i=0;i<2;i++){if(!flMarshMove(s,{x:s.hero.x+dx,y:s.hero.y+dy}))break;moved=true;}if(moved)h.dodgeCd=12;return moved;}
export function flMarshAvailable(s:FlCursedMarshCombatSnapshot){const g=flMarshGates(s);return s.mobs.filter(m=>m.hp>0&&flMarshMissionMobAllowed(s,m.id)&&(!map.spawns.find(x=>x.id===m.id)?.gate||g.has(map.spawns.find(x=>x.id===m.id)!.gate!)));}
const kill=(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,m:MarshMob,src:'hero'|'fort'='hero')=>{
 const d=MARSH_MOBS[m.kind],r=flResolveKillReward(d,d.reward,src==='hero'||m.heroCredit===true);m.hp=0;delete m.pending;m.respawnAt=!m.raid&&d.respawn?s.tick+d.respawn:0;
 if(m.raid)s.raidKills++;else s.kills[m.kind]++;
 h.xp+=r.xp;h.gold+=r.gold;h.crystals+=r.crystals;h.souls+=r.souls;h.shards+=r.shards;
 if(r.stat!==null){h.stats[r.stat]++;if(r.stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);}msg(s,'kill:'+m.kind);
};
const offsets=[{x:7,y:6},{x:34,y:8},{x:10,y:24},{x:34,y:27}];
export function flMarshStartRaid(s:FlCursedMarshCombatSnapshot){if(s.raidActive||dist(s.hero,map.home)>4||!s.completed)return false;s.raidActive=true;const n=Math.min(15,9+s.patrolRaids);for(let i=0;i<n;i++){const p=offsets[i%4];if(!flMarshGrid(s).walkable(p))throw Error('invalid raid spawn');s.mobs.push(mk(marshId('raid:'+s.patrolRaids+':'+i),i%3===2?'bogBoar':'boneBandit',p,true));}return true;}
function applyDamage(h:FlMarshHero,amount:number){const res=flPetWard(h.pet,'hero',amount,h.hp,flMaxHp(h));h.pet=res.pet;h.hp-=res.damage;}
export function flMarshPotion(h:FlMarshHero){if(h.pots<=0||h.hp<=0||h.hp>=flMaxHp(h))return false;h.pots--;h.hp=Math.min(flMaxHp(h),h.hp+65);return true;}
export function flMarshStep(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,target?:string,cycle='0'){
 const scale=flRebirthCombatFactors(cycle);
 s.tick++;h.pet=flPetTick(h.pet);h.abilityCd=Math.max(0,h.abilityCd-1);h.returnCd=Math.max(0,h.returnCd-1);h.dodgeCd=Math.max(0,h.dodgeCd-1);
 for(let i=0;i<h.weaponCd.length;i++)h.weaponCd[i]=Math.max(0,h.weaponCd[i]-1);
 const max=flMaxHp(h),g=flMarshGrid(s),ag=arena(s);
 if(s.fort.towers+s.fort.guards>0&&s.tick%40===0)h.gold+=s.fort.towers+s.fort.guards;
 for(const m of s.mobs)if(!m.hp&&m.respawnAt&&m.respawnAt<=s.tick){m.hp=MARSH_MOBS[m.kind].hp;m.p={...m.home};m.respawnAt=0;m.cd=0;delete m.stun;delete m.heroCredit;delete m.pending;}
 const live=flMarshAvailable(s);let weaponDamage=0;
 flWeaponPhase(g,s.hero,h,live,FL_WEAPONS,s.tick,()=>flLevel(h),stat=>flEffective(h,stat),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),m=>kill(s,h,m),target,m=>m.kind==='necromancer'?ag:g,m=>m.kind==='necromancer'?!!m.pending&&(m.cycle??0)%2===1:m.kind==='cryptWarden'||m.kind==='graveGuardian'?m.stun===undefined:true,(_m,damage)=>weaponDamage+=damage,scale.hero);
 if(s.completed&&h.stats.lifesteal>0)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(weaponDamage,h.stats.lifesteal,flMaxHp(h)));
 for(const m of live){
  if(!m.hp)continue;if(m.stun){m.stun--;if(m.pending){delete m.pending;m.cd=Math.max(m.cd,3);}continue;}
  const d=MARSH_MOBS[m.kind];m.cd=Math.max(0,m.cd-1);
  if(m.raid){const b=map.objects[0].p;if(dist(m.p,b)<=4&&s.tick%4===0){m.hp=Math.max(0,m.hp-s.fort.towers*12-s.fort.guards*7);if(!m.hp){kill(s,h,m,'fort');continue;}}
   if(dist(m.p,b)<=1){if(!m.cd){s.bastionHp=Math.max(0,s.bastionHp-Math.max(1,d.atk*scale.enemy-s.fort.armor*3));m.cd=5;}}
   else if(s.tick%3===0){const p=flGridPath(g,m.p,b,1)[0];if(p)m.p=p;}continue;}
  if(m.kind==='necromancer'){
   if(m.pending){const r=tickMarshNecromancerStrike(m.pending,s.hero,flEffective(h,'armor'),false,m.cycle??0);applyDamage(h,r.damage*scale.enemy);if(r.pending)m.pending=r.pending;else{delete m.pending;m.cd=r.cd;}continue;}
   if(!ag.walkable(s.hero))continue;const plan=flEnemyPlan(ag,m,s.hero,d.range,s.tick);
   if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){const p=planMarshNecromancerStrike({...m,cycle:m.cycle??0,pending:m.pending??null},s.hero,flMarshGates(s));if(p){m.pending=p;m.cycle=(m.cycle??0)+1;}}continue;
  }
  const plan=flEnemyPlan(g,m,s.hero,d.range,s.tick);if(plan.kind==='move'&&plan.p)m.p=plan.p;else if(plan.kind==='attack'){applyDamage(h,Math.max(1,d.atk/(1+flEffective(h,'armor')/12))*scale.enemy);m.cd=5;if(m.kind==='cryptWarden'||m.kind==='graveGuardian')delete m.stun;}
 }
 if(flPetPotionRequest(h.pet,h.hp,flMaxHp(h),h.pots))h.pet=flPetPotionResult(h.pet,flMarshPotion(h));
 if(h.hp<=0){h.deaths++;s.hero={...map.home};h.hp=max;h.gold=Math.floor(h.gold*.9);for(const m of s.mobs)delete m.pending;msg(s,'death');}
 if(s.tick%3===0)h.hp=Math.min(max,h.hp+flEffective(h,'regen')*.35+(dist(s.hero,map.home)<=3?3:0));
 if(s.raidActive&&s.fort.autoRepair&&s.bastionHp>0&&s.bastionHp<s.bastionMax*.5&&h.gold>=40){h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);}
 if(s.raidActive&&s.bastionHp<=0){s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.bastionHp=s.bastionMax;h.gold=Math.floor(h.gold*.9);msg(s,'raidLost');}
 flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));
 s.landmarks=flMarshDiscover(s.landmarks,s.hero,flMarshGates(s));
}
export function flMarshAbility(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,cycle='0'){const g=flMarshGrid(s),ag=arena(s);const ok=flHeroAbility(g,s.hero,h,flMarshAvailable(s),()=>flLevel(h),()=>flMaxHp(h),m=>kill(s,h,m),m=>m.kind==='necromancer'?ag:g,flRebirthCombatFactors(cycle).hero);if(ok)flCompleteRegionalRaid(s,h,()=>msg(s,'raidWin'));return ok;}
export function flMarshFortify(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,k:'hp'|'armor'|'towers'|'guards'|'autoRepair'){if(dist(s.hero,map.objects[0].p)>1)return false;if(k==='autoRepair'){s.fort.autoRepair=!s.fort.autoRepair;return true;}const l=s.fort[k],cost=70+l*35;if(l>=3||h.gold<cost||h.wood<1)return false;h.gold-=cost;h.wood--;s.fort[k]++;if(k==='hp'){s.bastionMax+=80;s.bastionHp+=80;}return true;}
export function flMarshFerryman(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,id:CursedMarshObjectId){return flMarshFerrymanInteract(s,h,id,flMarshGates(s));}
export function flMarshRemedy(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,id:CursedMarshObjectId){return flMarshRemedyInteract(s,h,id,flMarshGates(s),()=>flMarshInteractResource(s,h,id));}
export function flMarshInteractResource(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,key:CursedMarshObjectId){if(flMarshIsMissionId(key)){const plan=flMarshMissionPlan(s,key);if(!plan)return false;if(plan.lifestealMilestone===1){if(s.completed||h.unlockedSlots!==3||h.stats.lifesteal!==0||!flPetValid(h.pet,true)||!flMarshMissionValid(s))return false;h.stats.lifesteal=1;s.stage=5;s.completed=true;for(const k of ['gold','xp','crystals','souls'] as const)h[k]+=plan.reward[k];return true;}return flMarshApplyMission(s,h,key);}const o=map.objects.find(o=>o.id===key);if(!o||dist(s.hero,o.p)>1||o.gate&&!flMarshGates(s).has(o.gate))return false;
 if(o.kind==='ore'||o.kind==='wood'){if((s.nodes[key]??0)>s.tick)return false;s.nodes[key]=s.tick+90;if(o.kind==='ore')h.ore++;else h.wood++;return true;}
 if(o.kind==='fountain'||o.kind==='bastion'){h.hp=flMaxHp(h);return true;}
 if(o.kind==='teleport'){if(!s.claimed.includes(key))s.claimed.push(key);s.hero={...map.home};return true;}
 return false;
}
export function flCursedMarshLeaveStatus(s:FlCursedMarshCombatSnapshot):'ready'|'raid'|'bastion'{return s.raidActive?'raid':dist(s.hero,map.home)>1?'bastion':'ready';}
const int=(x:unknown,min=0,max=1e9):x is number=>Number.isInteger(x)&&Number(x)>=min&&Number(x)<=max;
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const equalPoint=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
const point=(p:unknown):p is FlPoint=>plain(p)&&Object.keys(p).length===2&&int(p.x,1,map.width-2)&&int(p.y,1,map.height-2);
const allowedClaims=new Set<CursedMarshObjectId>(['village','lostScout','herbalist','herb','villageChest','witchShrine','ward1','ward2','ward3','cryptRuins','cryptGate','secretChest','graveyard','swampRelic','bossGate','portal'].map(marshId));
export function flReadCursedMarsh(raw:unknown):FlCursedMarshCombatSnapshot|null{
 try{
  if(!plain(raw))return null;const json=JSON.stringify(raw);if(json.length>150000)return null;
  const s=JSON.parse(json) as FlCursedMarshCombatSnapshot,init=flCreateCursedMarsh();if(!Object.hasOwn(s,'contracts'))s.contracts=newMarshContractBook();if(!Object.hasOwn(s,'landmarks'))s.landmarks=[];if(!Object.hasOwn(s,'remedy'))s.remedy=0;if(!Object.hasOwn(s,'ferryman'))s.ferryman=0;
  if(Object.keys(s).length!==Object.keys(init).length||Object.keys(init).some(k=>!Object.hasOwn(s,k))||
   s.schema!==1||!flMarshFerrymanValid(s.ferryman,s.completed)||!flMarshRemedyValid(s.remedy,s.completed)||!int(s.tick)||!int(s.stage,0,5)||!int(s.patrolRaids)||!int(s.raidKills)||typeof s.raidActive!=='boolean'||typeof s.completed!=='boolean'||s.completed!==(s.stage===5)||!point(s.hero)||
   !plain(s.kills)||Object.keys(s.kills).length!==species.length||species.some(k=>!int(s.kills[k]))||
   !Array.isArray(s.claimed)||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(k=>!allowedClaims.has(k))||
   !plain(s.nodes)||Object.entries(s.nodes).some(([k,v])=>!map.objects.some(o=>o.id===k&&(o.kind==='ore'||o.kind==='wood'))||!int(v,0,s.tick+90))||
   !plain(s.fort)||Object.keys(s.fort).length!==5||!['hp','armor','towers','guards'].every(k=>int(s.fort[k as 'hp'],0,3))||typeof s.fort.autoRepair!=='boolean'||s.bastionMax!==500+80*s.fort.hp||!Number.isFinite(s.bastionHp)||s.bastionHp<=0||s.bastionHp>s.bastionMax||
   !Array.isArray(s.log)||s.log.length>8||s.log.some(x=>typeof x!=='string'||x.length>80))return null;
  const gs=flMarshGates(s);if(!flMarshValidateLandmarks(s.landmarks,gs)||!map.walkable(s.hero,gs)||!s.completed&&(s.raidActive||s.patrolRaids!==0||s.raidKills!==0))return null;
  if(!Array.isArray(s.mobs)||s.mobs.length<map.spawns.length||s.mobs.length>map.spawns.length+15||new Set(s.mobs.map(m=>m.id)).size!==s.mobs.length)return null;
  const n=Math.min(15,9+s.patrolRaids);let raids=0;
  const keys=new Set(['id','kind','p','home','hp','cd','respawnAt','stun','heroCredit','raid','cycle','pending']);
  for(const m of s.mobs){
   if(!m||Object.keys(m).some(k=>!keys.has(k))||!Object.hasOwn(MARSH_MOBS,m.kind)||!point(m.p)||!point(m.home)||!Number.isFinite(m.hp)||m.hp<0||m.hp>MARSH_MOBS[m.kind].hp||!int(m.cd,0,5)||!int(m.respawnAt,0,s.tick+440)||m.stun!==undefined&&!int(m.stun,0,3)||m.heroCredit!==undefined&&m.heroCredit!==true||m.hp>0&&m.respawnAt!==0)return null;
   const spec=map.spawns.find(x=>x.id===m.id);
   if(m.raid===true){
    if(spec||!s.raidActive||m.respawnAt!==0||m.pending||m.cycle!==undefined||!/^marsh:raid:\d+:[0-9]{1,2}$/.test(m.id))return null;
    const [wave,index]=m.id.split(':').slice(-2).map(Number);
    if(wave!==s.patrolRaids||index>=n||m.id!==marshId('raid:'+wave+':'+index)||m.kind!==(index%3===2?'bogBoar':'boneBandit')||!equalPoint(m.home,offsets[index%4])||!map.walkable(m.p,gs))return null;
    raids++;
   }else{
    if(m.raid!==undefined||!spec||m.kind!==spec.species||!equalPoint(m.home,spec.p))return null;
    if(!flMarshMissionMobAllowed(s,m.id)||spec.gate&&!gs.has(spec.gate)){
     if(!equalPoint(m.p,m.home)||m.hp!==MARSH_MOBS[m.kind].hp||m.cd||m.respawnAt||m.heroCredit||m.stun||m.pending||m.cycle)return null;
    }else if(!map.walkable(m.p,gs))return null;
    const d=MARSH_MOBS[m.kind];if(!m.hp&&(d.respawn?m.respawnAt<=s.tick||m.respawnAt>s.tick+d.respawn:m.respawnAt!==0))return null;
    if(m.kind==='necromancer'){if(!int(m.cycle)||gs.has('necromancer')&&!arena(s).walkable(m.p)||m.pending!==undefined&&(!m.hp||!m.cycle||!!m.stun||m.cd!==0||!validateMarshNecromancerPending(m.pending,gs,m.cycle??0)))return null;}
    else if(m.cycle!==undefined||m.pending!==undefined)return null;
   }
  }
  if(!map.spawns.every(x=>s.mobs.some(m=>m.id===x.id))||raids!==(s.raidActive?n:0)||s.raidActive!==s.mobs.some(m=>m.raid&&m.hp>0)||!flMarshMissionValid(s)||!marshContractValidate(s.contracts,s))return null;
  return s;
 }catch{return null;}
}
export function flCursedMarshPreservesProgress(a:FlCursedMarshCombatSnapshot,b:FlCursedMarshCombatSnapshot){return b.ferryman>=a.ferryman&&b.remedy>=a.remedy&&b.tick>=a.tick&&b.patrolRaids>=a.patrolRaids&&b.raidKills>=a.raidKills&&(!a.completed||b.completed)&&a.landmarks.every(id=>b.landmarks.includes(id))&&flMarshMissionPreserved(a,b)&&marshContractPreserves(a,a.contracts,b.contracts)&&species.every(k=>b.kills[k]>=a.kills[k])&&(['hp','armor','towers','guards'] as const).every(k=>b.fort[k]>=a.fort[k]);}
export const FL_MARSH_COMBAT_ADAPTER={ready:true,create:flCreateCursedMarsh,read:flReadCursedMarsh,leaveStatus:flCursedMarshLeaveStatus,preservesProgress:flCursedMarshPreservesProgress,necromancerClaimed:(s:FlCursedMarshCombatSnapshot)=>s.completed&&s.stage===5&&s.kills.necromancer===1&&flMarshMissionValid(s)};

const marshNear=(s:FlCursedMarshCombatSnapshot,id:CursedMarshObjectId,range=1)=>{const o=map.objects.find(o=>o.id===id);return !!o&&dist(s.hero,o.p)<=range;};
export function flMarshEquip(h:FlMarshHero,slot:number,id:FlWeaponId|null){if(!Number.isInteger(slot)||slot<0||slot>=h.unlockedSlots||id===null&&slot===0||id!==null&&(!h.owned.includes(id)||h.slots.some((x,i)=>x===id&&i!==slot)))return false;const floor=h.unlockedSlots>=3&&id!==null&&h.slots[slot]!==id?flWeaponCooldownTicks(FL_WEAPONS[id].interval,flEffective(h,'attackSpeed')):1;h.slots[slot]=id;h.weaponCd[slot]=Math.max(h.weaponCd[slot],floor);return true;}
export function flMarshBuy(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,id:FlWeaponId|FlGear|'potion'|'repair'){
 if(!marshNear(s,marshId('merchant'),2))return false;
 if(id==='potion'){if(h.gold<18||h.pots>=9)return false;h.gold-=18;h.pots++;return true;}
 if(id==='repair'){if(h.gold<40||s.bastionHp===s.bastionMax)return false;h.gold-=40;s.bastionHp=Math.min(s.bastionMax,s.bastionHp+90);return true;}
 if(flIsStandardGear(id)){const k=id;if(h.gear.includes(k)||!flGearHasBenefit(h,k)||h.gold<FL_GEAR[k].price)return false;h.gold-=FL_GEAR[k].price;h.gear.push(k);return true;}
 const wid=id as FlWeaponId;if(!Object.hasOwn(FL_WEAPONS,wid)||h.owned.includes(wid))return false;const w=FL_WEAPONS[wid];if(h.gold<w.price||h.ore<w.ore)return false;h.gold-=w.price;h.ore-=w.ore;h.owned.push(wid);return true;
}
export function flMarshSpecializeStaff(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,mode:FlStaffChoice){return flChooseStaffSpecialization(h,mode,marshNear(s,marshId('merchant'),2),s.raidActive);}
export function flMarshUpgrade(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,id:FlWeaponId){if(!h.owned.includes(id)||h.weaponLevels[id]>=5||!marshNear(s,marshId('merchant'),2))return false;const price=h.weaponLevels[id]*4;if(h.crystals<price)return false;h.crystals-=price;h.weaponLevels[id]++;return true;}
export function flMarshSpendSoul(s:FlCursedMarshCombatSnapshot,h:FlMarshHero,stat:FlStat){if(!Object.hasOwn(h.stats,stat)||!flCanSpendSpeedSoul(h.stats,stat)||stat==='lifesteal'&&(!s.completed||s.stage!==5||!flMarshMissionValid(s)||!flReadCursedMarsh(s)||!flCanSpendLifesteal(h.stats.lifesteal,true))||h.souls<5)return false;h.souls-=5;h.stats[stat]++;if(stat==='health')h.hp=Math.min(flMaxHp(h),h.hp+5);return true;}
export function flMarshReturn(s:FlCursedMarshCombatSnapshot,h:FlMarshHero){if(!s.claimed.includes(marshId('portal'))||h.returnCd>0)return false;s.hero={...map.home};h.returnCd=45;return true;}
