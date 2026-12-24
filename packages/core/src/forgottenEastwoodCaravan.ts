// A private, voluntarily started expedition. The host Green save is read only.
// It never calls Green reward, raid, contract, NPC, resource, or persistence APIs.
import {FL_WIDTH,FL_HEIGHT,FL_OBJECTS,FL_MOBS,FL_WEAPONS,flWalkable,flEffective,flLevel,flMaxHp,flMoveInterval,flPotion,type FlState,type FlPoint,type FlMobKind,type FlStat,type FlWeaponId} from './forgottenLands';
import {flWeaponPhase,flHeroAbility,flLifestealHeal} from './forgottenCombatRules';
import {flGridPath,flGridCombatReach,flGridDistance,type FlCombatGrid} from './forgottenRegionalCombat';
export const EASTWOOD_TICK=135;
const CROWD=3,CART_INTERVAL=4;
const site=(id:'scout'|'eastSpring'|'eastOre'|'eastWood'|'eastCache')=>({...FL_OBJECTS.find(o=>o.id===id)!.p});
const SCOUT=site('scout'),SPRING=site('eastSpring'),ORE=site('eastOre'),WOOD=site('eastWood'),CACHE=site('eastCache');
const northBridge={x:51,y:9};
const MAX_CART_HP=180;
export type EastwoodBranch='ore'|'refuge';
export type EastwoodEnding='return'|'aid';
export type EastwoodWin={branch:EastwoodBranch;ending:EastwoodEnding};
type Phase='spring'|'choice'|'oreBridge'|'oreWinch'|'ore'|'refuge'|'wood'|'cache'|'lever'|'finalChoice'|'return'|'aid'|'won'|'lost'|'abandoned';
type Actor={id:string;kind:FlMobKind;p:FlPoint;home:FlPoint;hp:number;maxHp:number;cd:number;stun?:number;heroCredit?:true;target:'hero'|'cart'};
type Status='playing'|'won'|'lost'|'abandoned';
type Action={kind:'move'|'dash';dx:number;dy:number}|{kind:'branch';branch:EastwoodBranch}|{kind:'finish';ending:EastwoodEnding}|{kind:'interact'|'potion'|'ability'|'abandon'};
export type EastwoodAction=Action;
const eq=(a:FlPoint,b:FlPoint)=>flGridDistance(a,b)===0;
const CAP:Record<FlStat,number>={health:12,physical:6,magic:6,crush:6,armor:4,regen:1,attackSpeed:4,moveSpeed:8,critDamage:4,lifesteal:1};
const ENCOUNTERS={
 ore:[{kind:'sprite',p:{x:55,y:6}},{kind:'sprite',p:{x:56,y:8}},{kind:'goblin',p:{x:55,y:11}}],
 refuge:[{kind:'boar',p:{x:48,y:21}},{kind:'raider',p:{x:50,y:20}},{kind:'boar',p:{x:51,y:22}}],
 cache:[{kind:'goblin',p:{x:55,y:19}},{kind:'raider',p:{x:54,y:22}},{kind:'sprite',p:{x:56,y:20}}],
 lever:[{kind:'brute',p:{x:56,y:21}},{kind:'sprite',p:{x:54,y:20}}],
} as const;
export function eastwoodAvailable(s:FlState){return s.completed&&s.quest===6&&s.defense===3&&s.kills.king===1&&s.mobs.some(m=>m.id==='king'&&m.kind==='king'&&m.hp===0)&&!s.raidActive&&flGridDistance(s.hero,SCOUT)<=1&&flWalkable(SCOUT,s);}
export function createEastwoodCaravan(original:FlState,onWin?:(win:EastwoodWin)=>void){
 if(!eastwoodAvailable(original)||!original.slots[0])return null;
 const terrain=structuredClone(original),h=structuredClone(original);
 // Bounded adventure for a newly liberated hero and for returning veterans.
 // It retains loadout identity, but caps rank and stats, no pet/legendary wallet.
 for(const k of Object.keys(CAP) as FlStat[])h.stats[k]=Math.min(h.stats[k],CAP[k]);
 for(const id of Object.keys(FL_WEAPONS) as FlWeaponId[])h.weaponLevels[id]=Math.min(h.weaponLevels[id],2);delete h.staffSpecialization;
 h.xp=Math.min(h.xp,35*7*7);h.gear=h.gear.filter(id=>id!=='emberMantle');
 h.hp=flMaxHp(h);h.pots=2;h.weaponCd=[0,0,0,0,0];h.weaponCrit=undefined;h.dodgeCd=0;h.abilityCd=0;
 h.gold=h.ore=h.wood=h.crystals=h.souls=h.shards=0;
 const grid:FlCombatGrid={width:FL_WIDTH,height:FL_HEIGHT,walkable:p=>flWalkable(p,terrain)};
 let phase:Phase='spring',branch:EastwoodBranch|null=null,ending:EastwoodEnding|null=null,status:Status='playing',tick=0,moveAt=0,cartAt=0;
 let cart={p:{...SCOUT},hp:MAX_CART_HP},goal={...SPRING},actors:Actor[]=[],encounter=0,clearance=false,winchRepaired=false;
 // Friendly cart and hero may share one tile at a narrow bridge. Terrain and
 // hostile occupancy still block their movement. Start at the exact real point.
 const pointOpen=(p:FlPoint,except?:Actor)=>grid.walkable(p)&&!actors.some(a=>a!==except&&a.hp>0&&eq(a.p,p));
 const cartGrid:FlCombatGrid={...grid,walkable:p=>grid.walkable(p)&&!actors.some(a=>a.hp>0&&eq(a.p,p))};
 const nearCart=()=>flGridCombatReach(grid,h.hero,cart.p,2);
 const nearOre=()=>flGridCombatReach(grid,h.hero,ORE,1);
 function spawn(name:keyof typeof ENCOUNTERS){
  if(actors.some(a=>a.hp>0))return false;
  const seeds=ENCOUNTERS[name];if(seeds.some(a=>!grid.walkable(a.p)))throw new Error('Eastwood encounter has illegal authored cell');
  encounter++;
  actors=[];
  for(const [i,a] of seeds.entries()){const d=FL_MOBS[a.kind],hp=Math.round(d.hp*1.45);const spots=[a.p,...[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}].map(v=>({x:a.p.x+v.x,y:a.p.y+v.y}))];const p=spots.find(p=>pointOpen(p)&&!eq(p,h.hero)&&!eq(p,cart.p));if(!p)throw new Error('Eastwood encounter blocked');actors.push({id:'caravan:'+encounter+':'+i,kind:a.kind,p:{...p},home:{...p},hp,maxHp:hp,cd:2,target:'cart'});}
  return true;
 }
 const alive=()=>actors.some(a=>a.hp>0);
 const arrive=()=>{
  if(phase==='spring'){phase='choice';goal={...SPRING};}
  else if(phase==='oreBridge'){phase='oreWinch';goal={...ORE};spawn('ore');clearance=true;}
  else if(phase==='refuge'){phase='wood';goal={...WOOD};}
  else if(phase==='ore'){if(!winchRepaired)throw new Error('Unrepaired winch');phase='cache';goal={...CACHE};clearance=false;}
  else if(phase==='wood'){if(!clearance){spawn('refuge');clearance=true;}}
  else if(phase==='cache'){if(!clearance){spawn('cache');clearance=true;}}
  else if((phase==='return'||phase==='aid')&&branch&&ending===phase){status='won';phase='won';try{onWin?.({branch,ending});}catch{/* Cosmetic record failure cannot invalidate the delivered caravan. */}}
 };
 function snapshot(){return structuredClone({status,phase,branch,ending,tick,hero:h.hero,hp:Math.max(0,h.hp),maxHp:flMaxHp(h),cart:cart.p,cartHp:Math.max(0,cart.hp),cartMax:MAX_CART_HP,goal,actors:actors.filter(a=>a.hp>0),pots:h.pots,abilityUnlocked:h.abilityUnlocked,abilityCd:h.abilityCd,dodgeCd:h.dodgeCd,moveReady:tick>=moveAt,nearCart:nearCart(),ready:phase==='oreWinch'?nearOre()&&!alive():nearCart()&&eq(cart.p,goal)&&!alive(),encounter,slots:h.slots.filter((id):id is FlWeaponId=>!!id),level:flLevel(h),clearance,winchRepaired});}
 function interact(){
  if(phase==='oreWinch'){if(!clearance||alive()||!nearOre()||winchRepaired)return false;winchRepaired=true;cart.hp=Math.min(MAX_CART_HP,cart.hp+35);phase='ore';goal={...ORE};return true;}
  if(!nearCart()||!eq(cart.p,goal)||alive())return false;
  if(phase==='wood'){if(!clearance)return false;cart.hp=Math.min(MAX_CART_HP,cart.hp+35);phase='cache';goal={...CACHE};clearance=false;return true;}
  if(phase==='cache'){if(!clearance)return false;phase='lever';spawn('lever');return true;}
  if(phase==='lever'){phase='finalChoice';return true;}
  return false;
 }
 function step(a?:Action){
  if(status!=='playing')return snapshot();
  if(a?.kind==='abandon'){status='abandoned';phase='abandoned';return snapshot();}
  if(a?.kind==='branch'&&phase==='choice'&&nearCart()&&eq(cart.p,SPRING)&&(a.branch==='ore'||a.branch==='refuge')){branch=a.branch;phase=branch==='ore'?'oreBridge':'refuge';goal=branch==='ore'?{...northBridge}:{x:50,y:19};}
  if(a?.kind==='finish'&&phase==='finalChoice'&&nearCart()&&eq(cart.p,CACHE)&&(a.ending==='return'||a.ending==='aid')){ending=a.ending;phase=ending;goal=ending==='return'?{...SCOUT}:{...WOOD};}
  if(a?.kind==='interact')interact();
  if(a?.kind==='potion')flPotion(h);
  if(a?.kind==='ability'&&h.abilityUnlocked)flHeroAbility(grid,h.hero,h,actors,()=>flLevel(h),()=>flMaxHp(h),()=>{});
  if(a&&(a.kind==='move'||a.kind==='dash')&&Number.isInteger(a.dx)&&Number.isInteger(a.dy)&&Math.abs(a.dx)+Math.abs(a.dy)===1){
   const p={x:h.hero.x+a.dx,y:h.hero.y+a.dy};
   if(a.kind==='move'&&tick>=moveAt&&pointOpen(p)){h.hero=p;moveAt=tick+flMoveInterval(h);}
   if(a.kind==='dash'&&!h.dodgeCd&&pointOpen(p)){const p2={x:p.x+a.dx,y:p.y+a.dy};h.hero=pointOpen(p2)?p2:p;h.dodgeCd=12;moveAt=tick+flMoveInterval(h);}
  }
  tick++;h.dodgeCd=Math.max(0,h.dodgeCd-1);h.abilityCd=Math.max(0,h.abilityCd-1);
  h.weaponCd=h.weaponCd.map(v=>Math.max(0,v-1));
  let actual=0;
  const previous=new Map(actors.map(m=>[m.id,{...m.p}]));
  flWeaponPhase(grid,h.hero,h,actors,FL_WEAPONS,tick,()=>flLevel(h),stat=>flEffective(h,stat),()=>flEffective(h,'critDamage'),()=>flEffective(h,'attackSpeed'),()=>{},undefined,undefined,undefined,(_,n)=>actual+=n);
  // Shared hook pull remains real but cannot create an enemy/cart or enemy/enemy overlap.
  for(const m of actors)if(m.hp>0&&!eq(m.p,previous.get(m.id)!)&&(eq(m.p,cart.p)||actors.some(q=>q!==m&&q.hp>0&&eq(q.p,m.p))))m.p=previous.get(m.id)!;
  if(h.stats.lifesteal)h.hp=Math.min(flMaxHp(h),h.hp+flLifestealHeal(actual,h.stats.lifesteal,flMaxHp(h)));
  for(const m of actors){if(m.hp<=0)continue;if(m.stun){m.stun--;continue;}
   m.cd=Math.max(0,m.cd-1);const d=FL_MOBS[m.kind],heroReach=flGridCombatReach(grid,m.p,h.hero,d.range),cartReach=flGridCombatReach(grid,m.p,cart.p,d.range);
   // Engage the actual hero when reachable; otherwise guard the cart.
   m.target=heroReach?'hero':'cart';const target=m.target==='hero'?h.hero:cart.p;
   if(heroReach||cartReach){if(!m.cd){if(m.target==='hero')h.hp-=Math.max(1,d.atk/(1+flEffective(h,'armor')/12));else cart.hp-=d.atk;m.cd=5;}continue;}
   if(tick%CROWD===0){const chase:FlCombatGrid={...grid,walkable:p=>grid.walkable(p)&&!eq(p,h.hero)&&!eq(p,cart.p)&&!actors.some(q=>q!==m&&q.hp>0&&eq(q.p,p))};const p=flGridPath(chase,m.p,target,1)[0];if(p)m.p=p;}
  }
  if(h.hp<=0||cart.hp<=0){status='lost';phase='lost';return snapshot();}
  if(tick%3===0)h.hp=Math.min(flMaxHp(h),h.hp+flEffective(h,'regen')*.35);
  if(phase!=='oreWinch'&&!alive()&&tick>=cartAt&&nearCart()&&!eq(cart.p,goal)){const p=flGridPath(cartGrid,cart.p,goal)[0];if(p){cart.p=p;cartAt=tick+CART_INTERVAL;}}
  if(eq(cart.p,goal)&&nearCart())arrive();
  return snapshot();
 }
 function path(to:FlPoint,range=0){return structuredClone(flGridPath({...grid,walkable:p=>pointOpen(p)},h.hero,to,range));}
 return {snapshot,step,path,walkable:grid.walkable};
}
