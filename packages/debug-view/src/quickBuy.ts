import type { ItemDef } from '@lb/content';
import { applyBoons, heroStats, ITEM_SLOTS, type Game, type Stats } from '@lb/core';
import {purchasePreview,purchaseStatDelta} from './purchasePreview';

export type QuickBuyChoice = { item: ItemDef; cost: number; kind: 'buy' | 'craft' | 'upgrade'; consumed: string[]; delta: Partial<Stats>; keep?:string[] };
type Shop = 'forge' | 'arcane';
const EPSILON = 1e-7;
/** Offensive/role-defining stats; pure armor and max HP remain sensible fallbacks. */
export function fitsStoryRole(item:ItemDef,primary:'str'|'agi'|'int'){
  const m=item.mods;
  return !!m&&((m[primary]??0)>0||(primary==='int'?
    (m.spellPower??0)>0||(m.spellVamp??0)>0||(m.cdr??0)>0||(m.manaRegen??0)>0:
    primary==='agi'?(m.attackSpeed??0)>0||(m.crit??0)>0:
    (m.damage??0)>0||(m.lifesteal??0)>0));
}

/** One deliberate purchase; does not mutate the game or choose anything that goes into the backpack. */
export function pickQuickBuy(g: Game, shop: Shop, plaza = true, accept?: (item: ItemDef)=>boolean, future=false): QuickBuyChoice | null {
  if (!g.atShop(shop, plaza)) return null;
  const hero = g.hero;
  const itemDefs = new Map(g.c.items.map(i => [i.id, i]));
  const goals=new Set(g.equipmentRoute().map(i=>i.id)), components=new Set<string>();
  const keep=g.equipmentStyle==='balanced'?undefined:[...goals];
  const walk=(id:string)=>{
    for(const part of itemDefs.get(id)?.recipe?.components??[]){
      if(components.has(part))continue;
      components.add(part);walk(part);
    }
  };
  for(const id of goals)if(!hero.items.includes(id)&&!hero.backpack.includes(id))walk(id);
  const calculate = (items: string[], itemLevels: typeof hero.itemLevels) => applyBoons(
    heroStats({ ...hero, items, itemLevels }, g.c, g.tick <= g.mobilityThroughTick), hero.boons, g.c.stats.critCap,
  );
  const baseline = calculate(hero.items, hero.itemLevels);
  const equipped = new Set(hero.items), owned = new Set([...hero.items, ...hero.backpack]);
  const primary = hero.def.primary;
  const weights: Partial<Record<keyof Stats, [unit: number, weight: number]>> = {
    str: [6, primary === 'str' ? 1 : 0.25],
    agi: [6, primary === 'agi' ? 1 : 0.25],
    int: [6, primary === 'int' ? 1 : 0.25],
    hp: [100, 1], damage: [10, primary === 'int' ? 0.7 : 1.4],
    armor: [3, 1.1], hpRegen: [2, 0.8], maxMana: [40, 0.5], manaRegen: [2, 0.65],
    attackSpeed: [0.15, primary === 'agi' ? 1.5 : 0.9], crit: [0.1, 0.8], critMult: [0.25, 0.45],
    lifesteal: [0.1, 1.4], spellVamp: [0.1, primary === 'int' ? 1.4 : 0.75],
    spellPower: [0.15, primary === 'int' ? 1.8 : 0.7], cdr: [0.1, primary === 'int' ? 1.3 : 0.7],
    moveSpeed: [1, 1.1], bastionArmorAura: [3, 0.8], splash: [0.15, 1.1], bash: [0.1, 0.7],
  };
  let best: QuickBuyChoice | null = null, bestScore = 0;
  for (const item of g.c.items) {
    if (item.shop !== shop || item.consumable || (item.chapter ?? 1) > g.shopChapter || accept&&!accept(item)) continue;
    if(keep&&!goals.has(item.id)&&!components.has(item.id)&&!equipped.has(item.id))continue;
    // The recommendation must respect the same inventory restrictions as the
    // actual shop, especially mutually exclusive expedition footwear.
    if(purchasePreview(g,item,keep).block)continue;
    const items = [...hero.items], itemLevels = { ...hero.itemLevels };
    let cost: number, consumed: string[] = [], kind: QuickBuyChoice['kind'] = 'buy';
    if (owned.has(item.id)) {
      // Skip duplicates even if the regular shop allows buying them.
      const lv = itemLevels[item.id] ?? 1;
      if (!item.levels || !equipped.has(item.id) || lv >= item.levels.max) continue;
      cost = item.levels.upgradeCost[lv - 1];
      itemLevels[item.id] = lv + 1;
      kind = 'upgrade';
    } else {
      const plan = g.recipePlan(item,keep);
      cost = plan.cost;
      consumed = plan.use;
      kind = item.recipe ? 'craft' : 'buy';
      // Don't sacrifice an existing active skill, paid upgrades or consumable charges.
      if (consumed.some(id => itemDefs.get(id)?.active || itemDefs.get(id)?.consumable || (itemLevels[id] ?? 1) > 1)) continue;
      // A helpful sidegrade must not consume another piece in the nine-piece build.
      if(consumed.some(id=>equipped.has(id)&&goals.has(id)))continue;
      for (const id of consumed) {
        const slot = items.indexOf(id);
        if (slot >= 0) items.splice(slot, 1);
      }
      if (items.length >= ITEM_SLOTS) continue;
      items.push(item.id);
      if (g.tick > g.itemTradeThroughTick) delete itemLevels[item.id];
    }
    if (!Number.isFinite(cost) || cost <= 0 || (future?cost<=g.gold:cost>g.gold)) continue;
    const next = calculate(items, itemLevels);
    const keys = Object.keys(next) as (keyof Stats)[];
    // Baseline estimate uses effective stats (caps, boot stacking and primary scaling), not tooltip sums.
    if (keys.some(key => next[key] < baseline[key] - EPSILON)) continue;
    let gain = 0;
    for (const key of keys) {
      const entry = weights[key];
      if (entry) gain += (next[key] - baseline[key]) * entry[1] / entry[0];
    }
    if (kind !== 'upgrade' && item.active) gain += 1;
    if (gain <= EPSILON) continue;
    const towardsBuild=goals.has(item.id)?1.55:components.has(item.id)?1.24:1;
    const styleWeight=g.equipmentStyle==='balanced'?1:g.equipmentStyle==='assault'?
      1+Math.min(1,((next.damage-baseline.damage)/20+(next.attackSpeed-baseline.attackSpeed)*2+(next.spellPower-baseline.spellPower)*2+(next.cdr-baseline.cdr)*2)):
      1+Math.min(1,((next.hp-baseline.hp)/200+(next.armor-baseline.armor)/6+(next.hpRegen-baseline.hpRegen)/5+(next.bastionArmorAura-baseline.bastionArmorAura)/3));
    const score = gain / Math.sqrt(cost) * (consumed.length ? 1.12 : 1) * towardsBuild * styleWeight;
    const betterScore=!!best&&(score > bestScore + EPSILON || (Math.abs(score - bestScore) <= EPSILON && (cost < best.cost
      || (cost === best.cost && item.id < best.item.id))));
    // Future target: choose the closest attainable useful purchase; never bypass the real purchase check.
    if (!best || (future?(cost<best.cost||(cost===best.cost&&betterScore)):betterScore)) {
      const delta:Partial<Stats>={};
      for(const key of keys)if(Math.abs(next[key]-baseline[key])>EPSILON)delta[key]=next[key]-baseline[key];
      best = { item, cost, kind, consumed, delta, ...(keep?{keep}:{}) }; bestScore = score;
    }
  }
  return best;
}

/** Read-only upcoming purchase, even when current gold is too low. */
export function nextQuickBuy(g:Game,shop:Shop){return pickQuickBuy(g,shop,true,undefined,true);}

/** A role purchase offered across the plaza, only if this shop has no legal role option. */
export function pickStoryCrossShop(g:Game,shop:Shop){
  const other:Shop=shop==='forge'?'arcane':'forge';
  const matches=(item:ItemDef)=>fitsStoryRole(item,g.hero.def.primary);
  if(!g.atShop(shop,true)||pickQuickBuy(g,shop,true,matches))return null;
  const choice=pickQuickBuy(g,other,true,matches);
  return choice?{...choice,shop:other}:null;
}

/** An affordable level on currently worn equipment; never swaps a slot or consumes recipe parts. */
export function pickStoryWornUpgrade(g:Game,shop:Shop){
  if(!g.atShop(shop,true))return null;
  const worn=(item:ItemDef)=>!!item.levels&&g.hero.items.includes(item.id);
  const other:Shop=shop==='forge'?'arcane':'forge';
  return pickQuickBuy(g,shop,true,worn)??pickQuickBuy(g,other,true,worn);
}

/** A deliberate chapter upgrade may consume exactly one authored earlier item in
 * its own single-component chain. It must never quietly sacrifice another
 * route item, an unrelated active skill, or paid levels. */
function authoredChapterSuccessor(g:Game,item:ItemDef,id:string):boolean{
 const source=g.item(id);if(!source||!g.hero.items.includes(id)||(item.chapter??1)<=(source.chapter??1))return false;
 let step:ItemDef|undefined=item;const seen=new Set<string>();
 while(step&&(step.chapter??1)>1&&step.recipe?.components.length===1&&!seen.has(step.id)){
  seen.add(step.id);const parent=g.item(step.recipe.components[0]);if(!parent||(parent.chapter??1)>=(step.chapter??1))return false;
  if(parent.id===id)return true;step=parent;
 }
 return false;
}
export type LoadoutReplacement={id:string;level:number;activeChange:'none'|'lost'|'replaced'};
/** One deliberate purchase of a missing final set goal. Protect other finished slots, including recipe ingredients. */
export function pickLoadoutBuy(g:Game,shop:Shop){
 if(!g.atShop(shop,true))return null;
 const route=g.equipmentRoute(),keep=route.map(i=>i.id);
 const missing=route.filter(i=>!g.hero.items.includes(i.id)&&!g.hero.backpack.includes(i.id));
 const candidates=missing.flatMap(item=>{
  if(!g.atShop(item.shop,true))return [];
  const preview=purchasePreview(g,item,keep);if(preview.block)return [];
  const plan=g.recipePlan(item,keep),freed=plan.use.filter(id=>g.hero.items.includes(id)).length;
  if(g.hero.items.length-freed>=ITEM_SLOTS||plan.use.some(id=>keep.includes(id)||g.item(id)?.consumable))return [];
  const successor=plan.use.length===1&&authoredChapterSuccessor(g,item,plan.use[0]);
  if(!successor&&plan.use.some(id=>g.item(id)?.active&&!item.active||(g.hero.itemLevels[id]??1)>1))return [];
  const old=successor?g.item(plan.use[0]):undefined;
  const activeChange:LoadoutReplacement['activeChange']=old?.active&&JSON.stringify(old.active)!==JSON.stringify(item.active)?(item.active?'replaced':'lost'):'none';
  const replacement:LoadoutReplacement|undefined=old?{id:old.id,level:g.hero.itemLevels[old.id]??1,activeChange}:undefined;
  const signature=plan.use.map(id=>id+'@'+(g.hero.itemLevels[id]??1)).join(',')||'none';
  return [{item,cost:plan.cost,consumed:plan.use,keep,replacement,signature,delta:purchaseStatDelta(g,item,preview)??{}}];
 });
 return candidates.find(c=>c.cost<=g.gold)??candidates.sort((a,b)=>a.cost-b.cost)[0]??null;
}

/** First-Titan preparation: buy actual equipment only at an available shop.
 * Start with survivability, then develop the hero's primary combat role. */
export function pickPassPrep(g:Game):QuickBuyChoice|null {
  const defense=(item:ItemDef)=>!!item.mods&&((item.mods.armor??0)>0||
    (item.mods.str??0)>0||(item.mods.lifesteal??0)>0||(item.mods.spellVamp??0)>0);
  const role=(item:ItemDef)=>fitsStoryRole(item,g.hero.def.primary);
  const prefer=g.hero.items.length<3?defense:role;
  const candidates=(accept?:typeof defense)=>['forge','arcane'].map(shop=>pickQuickBuy(g,shop as Shop,true,accept)).filter((c):c is QuickBuyChoice=>!!c);
  const score=(q:QuickBuyChoice)=>{
    const d=q.delta;
    const survival=(d.hp??0)/100+(d.armor??0)/3+(d.hpRegen??0)/2+(d.lifesteal??0)*10+(d.spellVamp??0)*10;
    const attack=(d.damage??0)/10+(d.attackSpeed??0)*7+(d.spellPower??0)*7+(d.crit??0)*10;
    return (g.hero.items.length<3?2*survival+attack:survival+2*attack)/Math.sqrt(q.cost);
  };
  const choices=candidates(prefer);return (choices.length?choices:candidates()).sort((a,b)=>score(b)-score(a)||a.cost-b.cost||a.item.id.localeCompare(b.item.id))[0]??null;
}
