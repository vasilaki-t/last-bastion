// Short-lived boss practice: real Frost engine, no world-envelope or storage API.
// The private clone is deliberately not a valid persistent region while the
// already defeated boss is alive. Never pass it to any save/claim callback.
import {FL_FROST_COMBAT_ADAPTER,FROST_MOBS,flReadFrostMountains,flFrostGrid,flFrostStep,flFrostDash,flFrostMove,flFrostPotion,flFrostAbility,frostId,type FrostMob,type FlFrostHero,type FlFrostMountainsCombatSnapshot} from './forgottenFrostMountainsCombat';
import {dragonArena,DRAGON_PATTERNS} from './forgottenFrostMountainsBoss';
import {flLevel,flMaxHp,flMoveInterval,FL_WEAPONS,type FlPoint,type FlStat,type FlWeaponId} from './forgottenLands';
export const FROST_PRACTICE_TICK=135;
export const FROST_PRACTICE_LIMIT=Math.floor(180000/FROST_PRACTICE_TICK);
// Training has its own bounded difficulty, not the travelling world's cycle.
const CYCLE='20',CAPS:Record<FlStat,number>={health:5,physical:5,magic:5,crush:5,armor:0,regen:0,attackSpeed:5,moveSpeed:8,critDamage:3,lifesteal:1};
type Status='playing'|'won'|'lost'|'time';
export type FrostPracticeSnapshot={status:Status;tick:number;hero:FlPoint;boss:FlPoint;hp:number;maxHp:number;bossHp:number;bossMax:number;pending:{cells:FlPoint[];ru:string;en:string;left:number;interruptible:boolean}|null;walkable:FlPoint[];pots:number;dodgeCd:number;abilityCd:number;abilityUnlocked:boolean;slots:FlWeaponId[];level:number;moveReady:boolean};
export type FrostPracticeAction={kind:'move'|'dash';dx:number;dy:number}|{kind:'potion'|'ability'};
export function frostPracticeAvailable(s:FlFrostMountainsCombatSnapshot){
 const valid=flReadFrostMountains(s);return !!valid&&!valid.raidActive&&FL_FROST_COMBAT_ADAPTER.dragonClaimed(valid);
}
export function createFrostPractice(original:FlFrostMountainsCombatSnapshot,traveller:FlFrostHero,onWin?:()=>void){
 if(!frostPracticeAvailable(original)||!traveller.slots[0]||traveller.unlockedSlots<4)return null;
 const s=flReadFrostMountains(original)!;const h=structuredClone(traveller);
 const earned=s.mobs.find(m=>m.id===frostId('frostDragon'))!;
 // Use actual authored spawn and arena, not a synthetic training monster.
 const boss:FrostMob={id:earned.id,kind:earned.kind,p:{...earned.home},home:{...earned.home},hp:FROST_MOBS.frostDragon.hp,cd:0,respawnAt:0,cycle:0};
 s.mobs=[boss];s.tick=0;s.hero={x:boss.p.x-1,y:boss.p.y};s.raidActive=false;s.fort={hp:0,armor:0,towers:0,guards:0,autoRepair:false};
 const grid=flFrostGrid(s);const walkable:FlPoint[]=[];
 for(let y=2;y<=6;y++)for(let x=37;x<=46;x++){const p={x,y};if(dragonArena(p)&&grid.walkable(p))walkable.push(p);}
 if(!walkable.some(p=>p.x===s.hero.x&&p.y===s.hero.y))return null;
 // Retain equipped/owned identities and gear. Normalize all combat ranks and
 // cooldowns; consumables are a separate fixed training allowance.
 for(const k of Object.keys(CAPS) as FlStat[])h.stats[k]=Math.min(h.stats[k],CAPS[k]);
 for(const id of Object.keys(FL_WEAPONS) as FlWeaponId[])h.weaponLevels[id]=Math.min(h.weaponLevels[id],2);
 h.xp=Math.min(h.xp,35*7*7);h.hp=flMaxHp(h);h.pots=2;h.weaponCd=[0,0,0,0,0];h.weaponCrit=undefined;delete h.staffSpecialization;h.abilityCd=0;h.dodgeCd=0;h.returnCd=0;h.pet=null;
 h.gold=h.ore=h.wood=h.crystals=h.souls=h.shards=0;
 const fixed=structuredClone(h),initialDeaths=h.deaths;
 let status:Status='playing',moveAt=0;
 function snapshot():FrostPracticeSnapshot{
  const p=boss.pending;
  return structuredClone({status,tick:s.tick,hero:s.hero,boss:boss.p,hp:status==='lost'?0:h.hp,maxHp:flMaxHp(fixed),bossHp:boss.hp,bossMax:FROST_MOBS.frostDragon.hp,pending:p?{cells:p.cells,...DRAGON_PATTERNS[p.id],left:p.left,interruptible:(boss.cycle??0)%2===1}:null,walkable,pots:h.pots,dodgeCd:h.dodgeCd,abilityCd:h.abilityCd,abilityUnlocked:h.abilityUnlocked,slots:h.slots.filter((id):id is FlWeaponId=>!!id),level:flLevel(h),moveReady:s.tick>=moveAt});
 }
 function resolve(){
  if(h.deaths!==initialDeaths){status='lost';return;}
  if(status!=='playing')return;
  if(boss.hp<=0){status='won';onWin?.();return;}
  if(s.tick>=FROST_PRACTICE_LIMIT)status='time';
 }
 function step(action?:FrostPracticeAction){
  if(status!=='playing')return snapshot();
  if(action?.kind==='move'&&s.tick>=moveAt&&Math.abs(action.dx)+Math.abs(action.dy)===1&&Number.isInteger(action.dx)&&Number.isInteger(action.dy)){
   const p={x:s.hero.x+action.dx,y:s.hero.y+action.dy};if(walkable.some(q=>q.x===p.x&&q.y===p.y)&&flFrostMove(s,p))moveAt=s.tick+flMoveInterval(h);
  }else if(action?.kind==='dash'&&Math.abs(action.dx)+Math.abs(action.dy)===1&&Number.isInteger(action.dx)&&Number.isInteger(action.dy)){
   // The real dash advances up to two tiles; fence its entire path to the
   // practice arena (never enter the gateway corridor).
   const p={x:s.hero.x+action.dx,y:s.hero.y+action.dy},p2={x:p.x+action.dx,y:p.y+action.dy};
   if(walkable.some(q=>q.x===p.x&&q.y===p.y)&&(!grid.walkable(p2)||walkable.some(q=>q.x===p2.x&&q.y===p2.y))&&flFrostDash(s,h,action.dx,action.dy))moveAt=s.tick+flMoveInterval(h);
  }else if(action?.kind==='potion')flFrostPotion(h);
  else if(action?.kind==='ability'&&h.abilityUnlocked)flFrostAbility(s,h,CYCLE);
  // Ability may have killed before the next step; don't run extra combat.
  resolve();if(status==='playing')flFrostStep(s,h, boss.id,h.stats.lifesteal>0,CYCLE);resolve();
  // The real engine's kill reward is confined to this clone, not even shown
  // in practice. Freeze XP/stats/currencies independently of its kill path.
  if(boss.hp<=0&&h.deaths===initialDeaths){h.stats={...fixed.stats};h.xp=fixed.xp;h.gold=h.ore=h.wood=h.crystals=h.souls=h.shards=0;h.hp=Math.min(h.hp,flMaxHp(h));}
  return snapshot();
 }
 return {snapshot,step};
}
