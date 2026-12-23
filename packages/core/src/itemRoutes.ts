import {content, type ItemDef, type StatKey} from '@lb/content';
import {heroStats,newHero,type Stats} from './progression';

export const EQUIPMENT_STYLES=['balanced','assault','guardian'] as const;
export type EquipmentStyle=typeof EQUIPMENT_STYLES[number];
export function readEquipmentStyle(raw:unknown):EquipmentStyle|undefined{return EQUIPMENT_STYLES.find(s=>s===raw);}

/** Nine distinct equipment goals for each hero, in order. Boots never stack. */
const builds: Readonly<Record<string, readonly string[]>> = {
  warrior: ['tempest_boots','storm_herald','titan_plate','vampire_maw','thunder_maul','fortress_wall','reaper_blade','troll_crown','garrison_horn'],
  archer: ['tempest_boots','storm_herald','shadow_veil','hawk_crown','vampire_maw','scout_clasp','blast_quiver','titan_plate','dragon_lance'],
  mage: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','bastion_crown','glacier_scepter','titan_plate','frost_orb','storm_censer'],
  assassin: ['tempest_boots','shadow_veil','hawk_crown','storm_herald','vampire_maw','reaper_blade','scout_clasp','plague_fang','titan_plate'],
  paladin: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','bastion_crown','dragon_lance','sage_crown','vampire_maw','ravna_buckle'],
  necromancer: ['pilgrim_boots','sage_crown','eternity_staff','moon_scepter','bastion_crown','glacier_scepter','storm_censer','titan_plate','frost_orb'],
  berserk: ['tempest_boots','vampire_maw','thunder_maul','storm_herald','titan_plate','reaper_blade','dragon_lance','troll_crown','rally_banner'],
  shaman: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','storm_censer','bastion_crown','frost_orb','glacier_scepter','titan_plate'],
  engineer: ['pilgrim_boots','sage_crown','moon_scepter','fortress_wall','eternity_staff','storm_censer','bastion_crown','titan_plate','glacier_scepter'],
  druid: ['pilgrim_boots','sage_crown','eternity_staff','titan_plate','bastion_crown','moon_scepter','troll_crown','storm_censer','glacier_scepter'],
  huntress: ['tempest_boots','storm_herald','hawk_crown','shadow_veil','dragon_lance','scout_clasp','blast_quiver','vampire_maw','titan_plate'],
  chronist: ['pilgrim_boots','sage_crown','eternity_staff','moon_scepter','bastion_crown','mirra_prism','glacier_scepter','storm_censer','titan_plate'],
  lancer: ['tempest_boots','storm_herald','dragon_lance','hawk_crown','shadow_veil','vampire_maw','scout_clasp','thunder_maul','titan_plate'],
  frostwitch: ['pilgrim_boots','eternity_staff','sage_crown','glacier_scepter','moon_scepter','frost_orb','bastion_crown','storm_censer','titan_plate'],
  stoneguard: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','thunder_maul','skull_crusher','ravna_buckle','vampire_maw','garrison_horn'],
  roma: ['tempest_boots','titan_plate','skull_crusher','vampire_maw','fortress_wall','thunder_maul','troll_crown','winter_maul','rally_banner'],
  lera: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','storm_censer','glacier_scepter','bastion_crown','titan_plate','mirra_prism'],
  ravna: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','ravna_buckle','skull_crusher','dragon_lance','garrison_horn','vampire_maw'],
  mirra: ['pilgrim_boots','eternity_staff','sage_crown','moon_scepter','mirra_prism','storm_censer','glacier_scepter','bastion_crown','frost_orb'],
  vera: ['pilgrim_boots','fortress_wall','titan_plate','troll_crown','ravna_buckle','bastion_crown','garrison_horn','vampire_maw','thunder_maul'],
  sokol: ['tempest_boots','hawk_crown','storm_herald','shadow_veil','scout_clasp','blast_quiver','dragon_lance','vampire_maw','titan_plate'],
  saira: ['tempest_boots','storm_herald','shadow_veil','vampire_maw','titan_plate','hawk_crown','dragon_lance','thunder_maul','scout_clasp'],
  alchemist: ['pilgrim_boots','sage_crown','eternity_staff','moon_scepter','storm_censer','bastion_crown','glacier_scepter','titan_plate','frost_orb'],
  niva: ['pilgrim_boots','sage_crown','eternity_staff','moon_scepter','bastion_crown','frost_orb','glacier_scepter','titan_plate','mirra_prism'],
};

const substitute:Record<string,string>={ravna_buckle:'guardian_armor',scout_clasp:'falcon_eye',mirra_prism:'tome_power'};
const BOOT_IDS=new Set(['boots','wind_boots','pilgrim_boots','tempest_boots']);
const styleCache=new WeakMap<readonly ItemDef[],Map<string,string[]>>();
function score(i:ItemDef,primary:StatKey){
 const m=i.mods??{},stat=m[primary]??0;
 const off=primary==='int'?(m.spellPower??0)*24+(m.cdr??0)*14+stat*.14+(m.manaRegen??0)*.3+(m.damage??0)*.035:
  stat*.17+(m.damage??0)*.09+(m.attackSpeed??0)*13+(m.crit??0)*12+(m.critMultSet??0)*1.2+(m.splash??0)*4+(m.bash??0)*3;
 const guard=(m.str??0)*.11+(m.armor??0)*.26+(m.hpRegen??0)*.32+(m.lifesteal??0)*12+(m.spellVamp??0)*17+(m.bastionArmorAura??0)*.65;
 return {assault:off,guardian:guard};
}
/** The default nine items are unmodified. Styles swap real equipment, never grant hidden buffs.
 * Each swap gains in the selected role at the cost of the other and stays within the original economy. */
function styledBase(items:readonly ItemDef[],hero:string,style:EquipmentStyle):string[]{
 const base=builds[hero]??[];
 if(style==='balanced')return [...base];
 const key=hero+':'+style,cache=styleCache.get(items)??new Map<string,string[]>();styleCache.set(items,cache);
 const saved=cache.get(key);if(saved)return [...saved];
 const primary=content.heroes[hero]?.primary;if(!primary)return [...base];
 const byId=new Map(items.map(i=>[i.id,i])),result=base.map(id=>byId.has(id)?id:substitute[id]??id);
 const costCache=new Map<string,number>();
 const fullCost=(id:string):number=>{const found=costCache.get(id);if(found!==undefined)return found;const i=byId.get(id),cost=i?.recipe?i.recipe.cost+i.recipe.components.reduce((sum,c)=>sum+fullCost(c),0):i?.price??0;costCache.set(id,cost);return cost;};
 const heroState=newHero(content.heroes[hero],content,false),world={...content,items:[...items]};
 const upgrades=new Map(items.filter(i=>(i.chapter??1)>1&&i.recipe?.components.length===1).map(i=>[i.recipe!.components[0],i]));
 const atChapter=(id:string,ch:number)=>{let next=upgrades.get(id);while(next&&(next.chapter??1)<=ch){id=next.id;next=upgrades.get(id);}return id;};
 const evaluate=(ids:string[])=>[1,2,3,4,5].map(ch=>{
  const equipped=ids.map(id=>atChapter(id,ch)),s=heroStats({...heroState,items:equipped},world);
  const utility=equipped.filter(id=>byId.get(id)?.active?.effects?.some(e=>['slow_area','heal_self','heal_bastion','stealth','invulnerable','stun_area'].includes(e.type))).length;
  return {s,assault:primary==='int'?s.spellPower/Math.max(.15,1-s.cdr):s.damage*(1+s.attackSpeed)/Math.max(.1,s.interval)*(1+s.crit*(s.critMult-1)),
   guardian:s.hp*(1+s.armor*.025)+s.hpRegen*15+s.bastionArmorAura*75+(s.lifesteal+s.spellVamp)*300+utility*s.hp*.045};
 });
 const start=evaluate(result);
 const budget=result.reduce((n,id)=>n+fullCost(id),0)*1.08;
 const opposite=style==='assault'?'guardian':'assault';
 const candidates=items.filter(i=>(i.chapter??1)===1&&(i.tier??1)>=2&&!i.consumable&&!BOOT_IDS.has(i.id));
 const changed=new Set<number>(),removed=new Set<string>();
 for(let swap=0;swap<2;swap++){
  let best:{index:number;id:string;gain:number}|undefined;
  const before=evaluate(result);
  for(let index=0;index<result.length;index++){
   const old=byId.get(result[index]);if(!old||changed.has(index)||BOOT_IDS.has(old.id))continue;
   const prev=score(old,primary);
   for(const item of candidates){
    if(result.includes(item.id)||removed.has(item.id))continue;
    const next=score(item,primary),delta=next[style]-prev[style];
    if(delta<=.15)continue;
    const copy=result.map((v,i)=>i===index?item.id:v);
    if(copy.filter(id=>(byId.get(id)?.mods?.[primary]??0)>0).length<2||copy.reduce((n,id)=>n+fullCost(id),0)>budget)continue;
    const after=evaluate(copy);
    // A style has to work through every tier, not just offer attractive early numbers.
    if(after.some((m,j)=>m.s.hp<start[j].s.hp*.70||m.s.armor<Math.min(8,start[j].s.armor*.5)||m.assault<start[j].assault*.60||
        m[style]<=before[j][style]*1.00001||m[opposite]>=before[j][opposite]))continue;
    const gain=after.reduce((n,m,j)=>n+(m[style]/before[j][style]-1),0)/Math.sqrt(Math.max(.7,fullCost(item.id)/Math.max(1,fullCost(old.id))));
    if(!best||gain>best.gain)best={index,id:item.id,gain};
   }
  }
  if(!best)break;
  removed.add(result[best.index]);changed.add(best.index);result[best.index]=best.id;
 }
 // Put the two new defining items near the front, after boots. Keep the remaining order.
 const styled=[result[0],...result.slice(1).filter((_,i)=>changed.has(i+1)),...result.slice(1).filter((_,i)=>!changed.has(i+1))];
 cache.set(key,styled);return [...styled];
}

export function chapterEquipment(items: readonly ItemDef[], hero: string, chapter: number, style:EquipmentStyle='balanced'): ItemDef[] {
  const byId = new Map(items.map(i => [i.id, i]));
  const upgrade = new Map<string, ItemDef>();
  for (const i of items) {
    if ((i.chapter ?? 1) <= chapter && (i.chapter ?? 1) > 1 && i.recipe?.components.length === 1)
      upgrade.set(i.recipe.components[0], i);
  }
  // Pre-expedition campaign saves lack the three later equipment additions.
  return styledBase(items,hero,style).flatMap(id => {
    let item = byId.get(id) ?? byId.get(substitute[id]);
    const seen = new Set<string>();
    while (item && !seen.has(item.id)) {
      const next = upgrade.get(item.id);
      if (!next) break;
      seen.add(item.id);
      item = next;
    }
    return item ? [item] : [];
  });
}


/** A ten-wave expedition cannot afford nine late-game recipes before the
 * finale. Build each slot from an inexpensive real item, then upgrade exactly
 * that slot through its existing recipe tree. Paths are globally disjoint. */
export type ExpeditionGearPath=readonly ItemDef[];
const raidPathCache=new WeakMap<readonly ItemDef[],Map<string,ExpeditionGearPath[]>>();
export function expeditionGearPaths(items:readonly ItemDef[],hero:string,style:EquipmentStyle='balanced'):ExpeditionGearPath[]{
 const cache=raidPathCache.get(items)??new Map<string,ExpeditionGearPath[]>();raidPathCache.set(items,cache);
 const key=hero+':'+style,found=cache.get(key);if(found)return found;
 const byId=new Map(items.map(i=>[i.id,i])),primary=content.heroes[hero]?.primary??'str';
 let goals=chapterEquipment(items,hero,1,style);
 const walk=(item:ItemDef,boot:boolean,seen:Set<string>):ItemDef[][]=>{
  if(seen.has(item.id)||item.consumable||(item.chapter??1)>1)return [];
  if(!item.recipe)return (item.price??Infinity)<=500&&!!item.mods&&(!BOOT_IDS.has(item.id)||boot)?[[item]]:[];
  const next=new Set(seen).add(item.id);
  return item.recipe.components.flatMap(id=>{
   const part=byId.get(id);if(!part||part.active&&!item.active)return [];
   // A boot path stays in the boot family; no second boot occupies another slot.
   if(boot&&!BOOT_IDS.has(part.id)||!boot&&BOOT_IDS.has(part.id))return [];
   return walk(part,boot,next).map(p=>[...p,item]);
  });
 };
 const utility=(i:ItemDef)=>{const a=score(i,primary);return style==='assault'?a.assault:style==='guardian'?a.guardian:a.assault+a.guardian;};
 // Some attack-focused casters share too many identical recipe leaves.
 // Pick a genuinely offensive alternative ninth set with a disjoint path.
 if(style==='assault'&&['mage','necromancer','shaman','frostwitch','mirra','alchemist'].includes(hero)){
  goals=['pilgrim_boots','storm_staff','eternity_staff','sage_crown','moon_scepter','glacier_scepter','mirra_prism','bastion_crown','frost_orb'].map(id=>byId.get(id)!).filter(Boolean);
 }
 const candidates=goals.map(goal=>walk(goal,BOOT_IDS.has(goal.id),new Set()).sort((a,b)=>{
   const rating=(p:ItemDef[])=>p[0].price!-.65*utility(p[0])*20;
   return rating(a)-rating(b)||a.length-b.length||(a[0].id<b[0].id?-1:1);
 }));
 const order=candidates.map((paths,i)=>({i,n:paths.length})).sort((a,b)=>a.n-b.n||a.i-b.i),picked:ItemDef[][]=Array(goals.length),used=new Set<string>();
 const choose=(i:number):boolean=>{
  if(i===order.length)return true;
  const slot=order[i].i;
  for(const path of candidates[slot]){
   if(path.some(p=>used.has(p.id)))continue;
   picked[slot]=path;for(const p of path)used.add(p.id);
   if(choose(i+1))return true;
   for(const p of path)used.delete(p.id);
  }
  return false;
 };
 const result=goals.length===9&&choose(0)?picked:[];cache.set(key,result);return result;
}
