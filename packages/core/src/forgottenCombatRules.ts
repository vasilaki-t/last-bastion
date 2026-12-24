import {flStaffPowerFactor,flStaffRange,type FlStaffSpecialization} from './forgottenStaffSpecialization';
import {flGridCombatReach,flGridDistance,flGridPath,type FlCombatGrid,type FlGridPoint} from './forgottenRegionalCombat';
export type FlFightActor={id:string;p:FlGridPoint;home:FlGridPoint;hp:number;cd:number;stun?:number;heroCredit?:true};
type WDef<S extends string>={stat:S;power:number;range:number;interval:number;kind:'fast'|'area'|'stun'|'magic'|'pull'};
export type FlWeaponUser<K extends string>={slots:(K|null)[];unlockedSlots:number;weaponLevels:Record<K,number>;weaponCd:number[];weaponCrit?:Record<K,number>;staffSpecialization?:FlStaffSpecialization};
/** Shared per-weapon phase: old saves start uncharged and only real attacks advance.
 * It belongs to the travelling hero, never a slot or the local region clock. */
export function flAdvanceWeaponCrit<K extends string>(user:{weaponCrit?:Record<K,number>},id:K,defs:Record<K,unknown>):1|5{
 const counters=user.weaponCrit??(user.weaponCrit=Object.fromEntries(Object.keys(defs).map(k=>[k,0])) as Record<K,number>);
 const phase=(counters[id]+1)%5;counters[id]=phase;return phase===0?5:1;
}
export function flWeaponCritValid<K extends string>(raw:unknown,defs:Record<K,unknown>):boolean{
 if(raw===undefined)return true;
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
 const r=raw as Record<string,unknown>,ids=Object.keys(defs);return Object.keys(r).length===ids.length&&ids.every(id=>Object.hasOwn(r,id)&&Number.isInteger(r[id])&&Number(r[id])>=0&&Number(r[id])<=4);
}
/** Shared arithmetic for regional combat and truthful shop previews. */
export function flWeaponHitPower(power:number,weaponLevel:number,effective:number,heroLevel:number,crit:number,hitPhase:number,powerFactor=1){
 return (power+(weaponLevel-1)*4+effective*1.25+heroLevel)*powerFactor+(hitPhase%5===0?crit*.75:0);
}
export function flWeaponCooldownTicks(interval:number,speed:number){
 return Math.max(1,interval-Math.min(interval-1,Math.floor(speed/(speed+14)*interval)));
}
export function flWeaponPhase<K extends string,S extends string,M extends FlFightActor>(grid:FlCombatGrid,hero:FlGridPoint,user:FlWeaponUser<K>,live:M[],defs:Record<K,WDef<S>>,tick:number,level:()=>number,effective:(stat:S)=>number,crit:()=>number,speed:()=>number,kill:(m:M)=>void,target?:string,attackGrid?:(m:M)=>FlCombatGrid,canStun?:(m:M)=>boolean,onDamage?:(m:M,actualDamage:number)=>void,heroFactor=1){
 const ordered=live.slice().sort((a,b)=>Number(b.id===target)-Number(a.id===target)||flGridDistance(hero,a.p)-flGridDistance(hero,b.p));
 for(let i=0;i<user.unlockedSlots;i++){
  const id=user.slots[i];if(!id||user.weaponCd[i])continue;const w=defs[id],m=ordered.find(x=>x.hp>0&&flGridCombatReach(attackGrid?.(x)??grid,hero,x.p,flStaffRange(id,user.weaponLevels[id],user.staffSpecialization,w.range)));if(!m)continue;
  const damage=flWeaponHitPower(w.power,user.weaponLevels[id],effective(w.stat),level(),crit(),flAdvanceWeaponCrit(user,id,defs),flStaffPowerFactor(id,user.weaponLevels[id],user.staffSpecialization))*heroFactor;
  const hit=(x:M,power:number)=>{if(x.hp<=0||!(power>0))return;x.heroCredit=true;const before=x.hp;x.hp=Math.max(0,x.hp-power);onDamage?.(x,before-x.hp);if(!x.hp)kill(x);};
  hit(m,damage);if(w.kind==='area')for(const x of ordered)if(x!==m&&x.hp>0&&flGridDistance(x.p,m.p)<=1&&(!attackGrid||attackGrid(x).walkable(hero)))hit(x,damage*.65);
  if(w.kind==='stun'&&m.hp>0&&(!canStun||canStun(m)))m.stun=3;
  if(w.kind==='pull'&&m.hp>0&&flGridDistance(hero,m.p)>1){const next=flGridPath(attackGrid?.(m)??grid,m.p,hero,1)[0];if(next)m.p=next;}
  user.weaponCd[i]=flWeaponCooldownTicks(w.interval,speed());
 }
}
export function flEnemyPlan(grid:FlCombatGrid,m:FlFightActor,hero:FlGridPoint,range:number,tick:number){
 const dist=flGridDistance(hero,m.p),inReach=flGridCombatReach(grid,m.p,hero,range);
 if(!inReach&&dist<=5&&flGridDistance(m.p,m.home)<6&&tick%3===0)return {kind:'move' as const,p:flGridPath(grid,m.p,hero,range,true)[0]};
 if(inReach&&!m.cd)return {kind:'attack' as const};
 if(dist>7&&flGridDistance(m.p,m.home)>0&&tick%3===0)return {kind:'move' as const,p:flGridPath(grid,m.p,m.home)[0]};
 return {kind:'idle' as const};
}
export function flHeroAbility<M extends FlFightActor>(grid:FlCombatGrid,p:FlGridPoint,h:{hp:number;abilityCd:number;abilityUnlocked:boolean;shards:number},live:M[],level:()=>number,maxHp:()=>number,kill:(m:M)=>void,attackGrid?:(m:M)=>FlCombatGrid,heroFactor=1){
 if(h.abilityCd>0||!h.abilityUnlocked&&h.shards<1)return false;if(!h.abilityUnlocked){h.shards--;h.abilityUnlocked=true;}h.abilityCd=18;
 for(const m of live)if(flGridCombatReach(attackGrid?.(m)??grid,p,m.p,3)){m.heroCredit=true;m.hp=Math.max(0,heroFactor===1?m.hp-20-level()*3:m.hp-(20+level()*3)*heroFactor);if(!m.hp)kill(m);}
 h.hp=Math.min(maxHp(),h.hp+18);return true;
}

/** Actual weapon HP loss only; callers apply once per tick, after milestone verification. */
export function flLifestealHeal(actualDamage:number,stat:number,maxHp:number){if(!Number.isFinite(actualDamage)||actualDamage<=0||!Number.isFinite(stat)||stat<=0||!Number.isFinite(maxHp)||maxHp<=0)return 0;return Math.min(maxHp*.06,actualDamage*Math.min(.20,stat*.02));}

/** A canonical final Marsh claim grants rank one; no purchase may exceed effective cap. */
export const FL_LIFESTEAL_MAX_STAT=10;
export function flCanSpendLifesteal(stat:number,unlocked:boolean){return unlocked===true&&Number.isInteger(stat)&&stat>=1&&stat<FL_LIFESTEAL_MAX_STAT;}
