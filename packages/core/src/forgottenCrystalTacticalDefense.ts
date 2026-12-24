// Optional private Crystal defense challenge. No persistent schema, rewards,
// ordinary patrol counters, contracts, or world-state write APIs are exposed.
import {CM_MOBS,cmId,flReadCrystalMines,FL_CM_COMBAT_ADAPTER,flCmGrid,type FlCmHero,type FlCrystalMinesCombatSnapshot} from './forgottenCrystalMinesCombat';
import {CRYSTAL_MINES_MAP as map,type CrystalMinesSpecies} from './forgottenCrystalMinesMap';
import {FL_WEAPONS,flEquippedRange,flEffective,flLevel,flMaxHp,flMoveInterval,type FlStat,type FlPoint,type FlWeaponId} from './forgottenLands';
import {flHeroAbility,flWeaponPhase,flLifestealHeal,type FlFightActor} from './forgottenCombatRules';
import {flGridCombatReach,flGridDistance as dist,flGridPath,type FlCombatGrid} from './forgottenRegionalCombat';
export const CRYSTAL_DEFENSE_TICK=135;
export const CRYSTAL_DEFENSE_BOUNDS={x0:17,x1:42,y0:14,y1:23} as const;
export const CRYSTAL_DEFENSE_LIMIT=2200;
type Target='bastion'|'relay';
const targets=['bastion','relay'] as const;
const targetPoint=(id:Target)=>map.objects.find(o=>o.id===cmId(id))!.p;
const objective=(id:Target,max:number)=>({id,p:{...targetPoint(id)},hp:max,max});
type Spawn={id:string;kind:CrystalMinesSpecies;p:FlPoint;target:Target;at:number};
type Raider=FlFightActor&{kind:CrystalMinesSpecies;target:Target};
const spawn=(phase:number,index:number,kind:CrystalMinesSpecies,x:number,y:number,target:Target,at:number):Spawn=>({id:'tactical:'+phase+':'+index,kind,p:{x,y},target,at});
const phases=[
 [spawn(1,0,'oreBandit',17,18,'bastion',18),spawn(1,1,'stoneBoar',19,14,'bastion',24),spawn(1,2,'prismWisp',42,18,'relay',58),spawn(1,3,'oreBandit',35,23,'relay',64)],
 [spawn(2,0,'oreBandit',37,15,'relay',18),spawn(2,1,'stoneBoar',40,20,'relay',25),spawn(2,2,'prismWisp',22,23,'bastion',56),spawn(2,3,'oreBandit',21,15,'bastion',62)],
 [spawn(3,0,'geodeBeast',17,18,'bastion',18),spawn(3,1,'crystalCrawler',20,20,'bastion',24),spawn(3,2,'oreBandit',42,18,'relay',57),spawn(3,3,'geodeBeast',35,23,'relay',72),spawn(3,4,'prismWisp',37,15,'relay',80)]
] as const;
const CAPS:Record<FlStat,number>={health:12,physical:8,magic:8,crush:8,armor:4,regen:2,attackSpeed:8,moveSpeed:12,critDamage:4,lifesteal:1};
type Status='playing'|'won'|'lost'|'time';
export type CrystalDefenseAction={kind:'route';target:Target}|{kind:'tile';p:FlPoint}|{kind:'focus';id:string}|{kind:'move'|'dash';dx:number;dy:number}|{kind:'potion'|'ability'|'hold'};
export type CrystalDefenseSnapshot={status:Status;tick:number;phase:number;phaseTick:number;hero:FlPoint;hp:number;maxHp:number;pots:number;abilityUnlocked:boolean;abilityCd:number;dodgeCd:number;slots:FlWeaponId[];level:number;objectives:ReturnType<typeof objective>[];mobs:{id:string;kind:CrystalMinesSpecies;p:FlPoint;target:Target;hp:number;maxHp:number}[];incoming:{id:string;kind:CrystalMinesSpecies;p:FlPoint;target:Target;inTicks:number}[];walkable:FlPoint[];route:FlPoint[];focus:string|null;moveReady:boolean};
const equal=(a:FlPoint,b:FlPoint)=>a.x===b.x&&a.y===b.y;
export function crystalDefenseAvailable(s:FlCrystalMinesCombatSnapshot){
 const valid=flReadCrystalMines(s);return !!valid&&valid.completed&&!valid.raidActive&&FL_CM_COMBAT_ADAPTER.titanClaimed(valid)&&dist(valid.hero,map.objects.find(o=>o.id===cmId('keeper'))!.p)<=1;
}
export function createCrystalTacticalDefense(original:FlCrystalMinesCombatSnapshot,traveller:FlCmHero,onWin?:()=>void){
 if(!crystalDefenseAvailable(original)||traveller.unlockedSlots<3||!traveller.slots[0])return null;
 const local=flReadCrystalMines(original)!,h=structuredClone(traveller),base=flCmGrid(local),z=CRYSTAL_DEFENSE_BOUNDS;
 const grid:FlCombatGrid={...base,walkable:p=>p.x>=z.x0&&p.x<=z.x1&&p.y>=z.y0&&p.y<=z.y1&&base.walkable(p)};
 const walkable:FlPoint[]=[];for(let y=z.y0;y<=z.y1;y++)for(let x=z.x0;x<=z.x1;x++)if(grid.walkable({x,y}))walkable.push({x,y});
 for(const phase of phases)for(const r of phase)if(!grid.walkable(r.p)||!flGridPath(grid,r.p,targetPoint(r.target),1).length)return null;
 for(const k of Object.keys(CAPS) as FlStat[])h.stats[k]=Math.min(h.stats[k],CAPS[k]);
 for(const id of Object.keys(FL_WEAPONS) as FlWeaponId[])h.weaponLevels[id]=Math.min(h.weaponLevels[id],2);delete h.staffSpecialization;
 h.xp=Math.min(h.xp,35*7*7);h.hp=flMaxHp(h);h.pots=2;h.weaponCd=[0,0,0,0,0];h.weaponCrit=undefined;h.abilityCd=0;h.dodgeCd=0;h.returnCd=0;h.pet=null;
 h.gold=h.ore=h.wood=h.crystals=h.souls=h.shards=0;
 const objectives=[objective('bastion',420),objective('relay',480)],hero={...map.home},mobs:Raider[]=[];
 let status:Status='playing',tick=0,phaseIndex=0,phaseStart=0,moveAt=0,focus:string|null=null,destination:{p:FlPoint;range:number}|null=null,route:FlPoint[]=[];
 const queued=new Set<string>();
 function updateRoute(){
  const target=focus?mobs.find(m=>m.id===focus&&m.hp>0):null;
  if(focus&&!target)focus=null;
  if(target){const range=flEquippedRange(h);route=flGridCombatReach(grid,hero,target.p,range)?[]:flGridPath(grid,hero,target.p,range,true);return;}
  route=destination?flGridPath(grid,hero,destination.p,destination.range):[];
  if(destination&&dist(hero,destination.p)<=destination.range)destination=null;
 }
 function snapshot():CrystalDefenseSnapshot{
  return structuredClone({status,tick,phase:phaseIndex+1,phaseTick:tick-phaseStart,hero,hp:h.hp,maxHp:flMaxHp(h),pots:h.pots,abilityUnlocked:h.abilityUnlocked,abilityCd:h.abilityCd,dodgeCd:h.dodgeCd,slots:h.slots.filter((k):k is FlWeaponId=>!!k),level:flLevel(h),objectives,mobs:mobs.filter(m=>m.hp>0).map(m=>({id:m.id,kind:m.kind,p:m.p,target:m.target,hp:m.hp,maxHp:CM_MOBS[m.kind].hp})),incoming:phases[phaseIndex].filter(r=>!queued.has(r.id)).map(r=>({id:r.id,kind:r.kind,p:r.p,target:r.target,inTicks:Math.max(0,r.at-(tick-phaseStart))})),walkable,route,focus,moveReady:tick>=moveAt});
 }
 function move(dx:number,dy:number){
  const p={x:hero.x+dx,y:hero.y+dy};if(!grid.walkable(p))return false;
  hero.x=p.x;hero.y=p.y;return true;
 }
 function step(a?:CrystalDefenseAction):CrystalDefenseSnapshot{
  if(status!=='playing')return snapshot();
  tick++;h.abilityCd=Math.max(0,h.abilityCd-1);h.dodgeCd=Math.max(0,h.dodgeCd-1);for(let i=0;i<h.weaponCd.length;i++)h.weaponCd[i]=Math.max(0,h.weaponCd[i]-1);
  for(const r of phases[phaseIndex])if(!queued.has(r.id)&&tick-phaseStart>=r.at){queued.add(r.id);mobs.push({id:r.id,kind:r.kind,p:{...r.p},home:{...r.p},target:r.target,hp:CM_MOBS[r.kind].hp,cd:0});}
  if(a?.kind==='route'&&targets.includes(a.target)){focus=null;destination={p:{...targetPoint(a.target)},range:1};}
  if(a?.kind==='tile'&&grid.walkable(a.p)){focus=null;destination={p:{...a.p},range:0};}
  if(a?.kind==='focus'&&mobs.some(m=>m.id===a.id&&m.hp>0)){focus=a.id;destination=null;}
  if(a?.kind==='hold'){focus=null;destination=null;route=[];}
  if(a?.kind==='move'&&tick>=moveAt&&Number.isInteger(a.dx)&&Number.isInteger(a.dy)&&Math.abs(a.dx)+Math.abs(a.dy)===1){focus=null;destination=null;if(move(a.dx,a.dy))moveAt=tick+flMoveInterval(h);}
  else if(a?.kind==='dash'&&!h.dodgeCd&&Number.isInteger(a.dx)&&Number.isInteger(a.dy)&&Math.abs(a.dx)+Math.abs(a.dy)===1){focus=null;destination=null;if(move(a.dx,a.dy)){move(a.dx,a.dy);h.dodgeCd=12;moveAt=tick+flMoveInterval(h);}}
  else if(a?.kind==='potion'&&h.pots>0&&h.hp<flMaxHp(h)){h.pots--;h.hp=Math.min(flMaxHp(h),h.hp+65);}
  const kill=(m:Raider)=>{m.hp=0;};
  if(a?.kind==='ability'&&h.abilityUnlocked)flHeroAbility(grid,hero,h,mobs,()=>flLevel(h),()=>flMaxHp(h),kill);
  updateRoute();if(tick>=moveAt&&route.length){const p=route[0];if(dist(hero,p)===1&&grid.walkable(p)){hero.x=p.x;hero.y=p.y;moveAt=tick+flMoveInterval(h);}}
  let weaponDamage=0;
  const live=mobs.filter(m=>m.hp>0);
  flWeaponPhase(grid,hero,h,live,FL_WEAPONS,tick,()=>flLevel(h),k=>flEffective(h,k),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),kill,focus??undefined,undefined,undefined,(_m,loss)=>weaponDamage+=loss);
  if(h.stats.lifesteal>0)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(weaponDamage,h.stats.lifesteal,flMaxHp(h)));
  for(const m of live){
   if(!m.hp)continue;if(m.stun){m.stun--;continue;}m.cd=Math.max(0,m.cd-1);
   const target=objectives.find(t=>t.id===m.target)!,d=CM_MOBS[m.kind];
   // No attacks through walls: blocked Bastion footprint is approached to
   // a legal orthogonal neighbor. Interceptors can be attacked only by
   // actual terrain-bounded reach; otherwise pursue the assigned objective.
   if(dist(m.p,target.p)<=1){if(!m.cd){target.hp=Math.max(0,target.hp-d.atk);m.cd=5;}}
   else if(flGridCombatReach(grid,m.p,hero,d.range)){if(!m.cd){h.hp=Math.max(0,h.hp-Math.max(1,d.atk/(1+flEffective(h,'armor')/12)));m.cd=5;}}
   else if(tick%3===0){const p=flGridPath(grid,m.p,target.p,1)[0];if(p)m.p={...p};}
  }
  if(!h.hp||objectives.some(o=>!o.hp))status='lost';
  else if(phases[phaseIndex].every(r=>queued.has(r.id))&&!mobs.some(m=>m.hp>0)){
   if(phaseIndex===phases.length-1){status='won';onWin?.();}
   else{phaseIndex++;phaseStart=tick;focus=null;mobs.length=0;}
  }else if(tick>=CRYSTAL_DEFENSE_LIMIT)status='time';
  if(status==='playing'&&tick%3===0)h.hp=Math.min(flMaxHp(h),h.hp+flEffective(h,'regen')*.35);
  updateRoute();return snapshot();
 }
 return {snapshot,step};
}
