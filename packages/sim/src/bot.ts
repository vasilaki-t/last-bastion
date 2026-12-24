// Headless player for the combat simulator. Fights near the Bastion, uses abilities by their `botUse` hint,
// drinks potions, and spends gold like a strategy from strategies.json: it keeps spending in proportion to
// the strategy weights (xp / stats / items / bastion), walking to the shop that sells the next purchase.
import { content, type Content, type StrategyDef } from '@lb/content';
import { Game, KIND, TEAM, ITEM_SLOTS, PACK_SLOTS, type Command, type ShopId, type SkillKey } from '@lb/core';

type Cat = 'xp' | 'stats' | 'items' | 'bastion';
interface Plan { cat: Cat; shop: ShopId; cmd: Command; price: number }
export interface Bot { strat: StrategyDef; spent: Record<Cat, number>; plan: Plan | null; rand: () => number; plazaShopping?:boolean; finaleTargeting?:boolean; currentEquipment?:boolean }

export function newBot(strat: StrategyDef, seed = 1, plazaShopping=false, finaleTargeting=false,currentEquipment=false): Bot {
  let s = seed >>> 0 || 1;
  return { strat, spent: { xp: 0, stats: 0, items: 0, bastion: 0 }, plan: null, plazaShopping, finaleTargeting,currentEquipment, rand: () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; } };
}

function shopPos(g: Game, id: ShopId) {
  if (id === 'bastion') return { x: 0, y: g.c.map.bastion.radius + 1.5 };
  const s = g.c.map.shops.find(x => x.id === id)!; return { x: s.x, y: s.y };
}
/** Owned directly or as a component of an owned recipe item. */
function owns(g: Game, id: string): boolean {
  return g.hero.items.includes(id) || g.hero.items.some(x => g.item(x)?.recipe?.components.includes(id) ?? false);
}
function nextPurchase(g: Game, cat: Cat, bot?:Bot): Plan | null {
  const h = g.hero, w = g.w;
  if (cat === 'xp') {
    if (h.level >= g.c.stats.maxLevel) return null;
    if (g.tomesThisWave >= g.c.economy.shops.tome.maxPerWave) { const b = g.books().find(x => x.levels); return b ? { cat, shop: 'xp_altar', cmd: { t: 'buyBook', id: b.id }, price: g.bookPrice(b.id) } : null; }
    return { cat, shop: 'xp_altar', cmd: { t: 'buyTome' }, price: g.tomePrice() };
  }
  if (cat === 'stats') { const st = h.def.primary, b = g.books().find(x => x.stats && Object.keys(x.stats).length === 1 && st in x.stats);
    if (b && g.bookPrice(b.id) < g.statPrice(st) * 12) return { cat, shop: 'training', cmd: { t: 'buyBook', id: b.id }, price: g.bookPrice(b.id) };
    return { cat, shop: 'training', cmd: { t: 'buyStat', stat: st }, price: g.statPrice(st) }; }
  if (cat === 'bastion') {
    if (w.hp[g.bastionId] < w.maxHp[g.bastionId] * 0.6) return { cat, shop: 'bastion', cmd: { t: 'bastion', upgrade: 'repair' }, price: g.bastionPrice('repair')! };
    const u = (['armor', 'hp', 'dps'] as const).filter(k => g.bastionLevels[k] < 5).sort((a, b) => g.bastionLevels[a] - g.bastionLevels[b])[0];
    return u ? { cat, shop: 'bastion', cmd: { t: 'bastion', upgrade: u }, price: g.bastionPrice(u)! } : null;
  }
  // Later chapters: turn owned legendaries into their mythic versions first.
  for (const it of g.c.items) if ((it.chapter ?? 1) <= g.chapter.id && (it.tier ?? 1) >= 4 && !h.items.includes(it.id) && it.recipe?.components.every(c => h.items.includes(c)))
    return { cat, shop: it.shop as ShopId, cmd: { t: 'buy', item: it.id }, price: g.itemPrice(it) };
  // Goal items: walk each recipe tree against what the hero holds and buy the next missing step.
  const goals=bot?.currentEquipment?g.equipmentRoute().map(item=>item.id):h.def.botGoals;
  if (goals) {
    const pool = [...h.items, ...h.backpack];
    const take = (id: string) => { const i = pool.indexOf(id); if (i < 0) return false; pool.splice(i, 1); return true; };
    const step = (id: string): string | null => {
      if (take(id)) return null;
      const it = g.item(id)!;
      for (const c of it.recipe?.components ?? []) { const s2 = step(c); if (s2) return s2; }
      return id;
    };
    for (const goal of goals) {
      const next = step(goal);
      if (!next) continue;
      const it = g.item(next)!;
      // Current-route reference can buy a complete recipe directly when an
      // intermediate cannot be equipped. The real shop consumes owned parts
      // and charges missing parts; never bypass slot or purchase rules.
      if(bot?.currentEquipment&&next!==goal&&h.items.length>=ITEM_SLOTS){
        const final=g.item(goal),keep=goals.filter(x=>x!==goal),direct=final?.recipe?g.recipePlan(final,keep):null;
        if(final&&direct&&h.items.length-direct.use.filter(x=>h.items.includes(x)).length<ITEM_SLOTS){
          return {cat,shop:final.shop as ShopId,cmd:{t:'buy',item:goal,keep},price:direct.cost};
        }
      }
      if (!it.recipe && h.items.length >= ITEM_SLOTS && h.backpack.length >= PACK_SLOTS) return null;
      const plan = g.recipePlan(it);
      const equipped = [...h.items];
      for (const part of plan.use) { const k = equipped.indexOf(part); if (k >= 0) equipped.splice(k, 1); }
      if (it.recipe && equipped.length >= ITEM_SLOTS) return null;
      return { cat, shop: it.shop as ShopId, cmd: { t: 'buy', item: next }, price: plan.cost };
    }
  }
  for (const id of goals ? [] : h.def.botBuild ?? []) {
    if (owns(g, id)) continue;
    const it = g.item(id)!;
    if (it.recipe && !it.recipe.components.every(c => h.items.includes(c))) continue;
    if (h.items.length >= ITEM_SLOTS) return null;
    return { cat, shop: it.shop as ShopId, cmd: { t: 'buy', item: id }, price: g.itemPrice(it) };
  }
  // Build done: upgrade owned upgradable items (spec 07 §2).
  for (const id of h.items) {
    const it = g.item(id)!, lv = h.itemLevels[id] ?? 1;
    if (it.levels && lv < it.levels.max) return { cat, shop: it.shop as ShopId, cmd: { t: 'buy', item: id }, price: it.levels.upgradeCost[lv - 1] };
  }
  return null;
}
function choosePlan(g: Game, bot: Bot): Plan | null {
  const wts = bot.strat.weights;
  if (bot.strat.random) {
    const cats: Cat[] = ['xp', 'stats', 'items', 'bastion'];
    const p = nextPurchase(g, cats[Math.floor(bot.rand() * 4)],bot);
    return p && p.price <= g.gold ? p : null;
  }
  if (!wts) return null;
  if (bot.strat.shopEvery && (g.wave - 1) % bot.strat.shopEvery !== 0) return null;
  // Repairs first when the strategy invests in the Bastion and it is hurt.
  const cats = (Object.keys(wts) as Cat[]).filter(c => wts[c] > 0).sort((a, b) => bot.spent[a] / wts[a] - bot.spent[b] / wts[b]);
  for (const c of cats) { const p = nextPurchase(g, c,bot); if (p) return p.price <= g.gold ? p : null; }
  return null;
}

export function botCommands(g: Game, bot?: Bot): Command[] {
  if (g.tick % 10 !== 0) return [];
  const w = g.w, h = g.heroId, b = g.bastionId, out: Command[] = [];
  if (!w.alive[h]) return out;
  // Target: close to the hero and to the Bastion. Chasing only the enemy nearest the Bastion makes melee
  // heroes run around while the Bastion finishes those enemies first.
  let best = -1, bd = Infinity, score = Infinity;
  // Break catapults only while the Bastion is not swarmed (a player would not leave the wall to a crowd).
  let crowd = 0; for (let i = 0; i < w.n; i++) if (w.alive[i] && w.kind[i] === KIND.enemy && !(w.flags[i] & 8) && w.gap(i, b) < 8) crowd++;
  const huntSiege = process.env.CATAPULT !== 'nochase' && crowd <= 2;
  for (let i = 0; i < w.n; i++) {
    if (!w.alive[i] || w.kind[i] !== KIND.enemy || (w.flags[i] & 8)) continue; // camp guards are optional
    const siege = huntSiege && g.enemyTypes[w.type[i]] === 'catapult'; // a catapult outranges the Bastion: go and break it first
    const db = w.dist(i, b), sc = w.dist(i, h) + 0.5 * db - (siege && db < 24 ? 40 : 0);
    if (db < bd) bd = db;
    if (sc < score) { score = sc; best = i; }
  }
  const near = (r: number) => { let k = 0; for (let i = 0; i < w.n; i++) if (w.alive[i] && w.team[i] === TEAM.enemies && w.gap(h, i) <= r) k++; return k; };
  for (const key of ['R', 'Q', 'W', 'E'] as SkillKey[]) {
    const a = g.ability(key);
    if (!a?.effects || !g.canCast(key)) continue;
    // Keep mana for the ultimate when it is learned and almost ready.
    const ult = g.ability('R');
    if (key !== 'R' && ult?.effects && (g.hero.skills.R ?? 0) > 0 && g.cds.R < 5 && g.mana - g.manaCost(key) < g.manaCost('R')) continue;
    const r = a.botRadius ?? 5;
    // Like a player: an area ability goes off on 2+ enemies, or on one when mana is plentiful.
    const manaRich = g.mana > g.manaCost(key) * 2.5;
    if (a.botUse === 'aoe' && (near(r) >= 2 || (manaRich && near(r) >= 1) || (a.target === 'cluster' && near(12) >= 2))) out.push({ t: 'cast', key });
    else if (a.botUse === 'target' && near(r) >= 1) out.push({ t: 'cast', key });
    else if (a.botUse === 'escape' && w.hp[h] < w.maxHp[h] * 0.35 && near(r) >= 1) out.push({ t: 'cast', key });
    else if (a.botUse === 'defend' && (w.hp[b] < w.maxHp[b] * 0.5 || (w.hp[h] < w.maxHp[h] * 0.3 && near(5) >= 1))) out.push({ t: 'cast', key });
  }
  if (w.hp[h] < w.maxHp[h] * 0.4) { const s = g.hero.items.indexOf('potion_health'); if (s >= 0) out.push({ t: 'use', slot: s }); }

  // Optional reference policy mirrors the numbered final boss buttons.
  // It commits to the selected living portal boss and does not abandon a
  // remote fight for shopping. Historical benchmarks keep their policy.
  if(bot?.finaleTargeting&&g.finalBossTotal){
    const living=g.finalBossMarkers().filter(m=>m.alive);
    const focus=g.focusedEnemy();
    const target=living.find(m=>m.id===focus)??living.sort((a,b)=>Number(g.waitingBosses.has(a.id))-Number(g.waitingBosses.has(b.id))||w.gap(h,a.id)-w.gap(h,b.id)||a.number-b.number)[0];
    if(target){
      bot.plan=null;
      if(focus!==target.id)out.push({t:'attack',target:target.id});
      // A cast with a dash can replace movement; explicit focus is retained.
      return out;
    }
  }
  // Shopping: only while no enemy is close to the Bastion.
  if (bot) {
    // Shop when the Bastion is not under attack, or anyway when gold piles up (a player would run to the shop).
    const rich = (p: Plan | null) => !!p && g.gold > 1500 + 3 * p.price;
    const safe = bd > 18;
    // The current UI trades across the central plaza. A reference player
    // using this feature should not march through the Bastion to a shop
    // unnecessarily, or stay stuck shopping while the wall is attacked.
    const reachable=(p:Plan)=>bot.plazaShopping?g.atShop(p.shop,true):g.nearShop()===p.shop;
    if (!bot.plan) { const p = choosePlan(g, bot); if (p && (safe || rich(p)&&(!bot.plazaShopping||reachable(p)))) bot.plan = p; }
    if(bot.plazaShopping&&bot.plan&&!safe&&!reachable(bot.plan))bot.plan=null;
    if (bot.plan && ((!safe && !rich(bot.plan) && g.gold < 1500 + bot.plan.price) || g.gold < bot.plan.price)) bot.plan = null;
    if (bot.plan) {
      if (reachable(bot.plan)) {
        out.push(bot.plazaShopping?{...bot.plan.cmd,plaza:true} as Command:bot.plan.cmd); bot.spent[bot.plan.cat] += bot.plan.price; bot.plan = null;
      } else { const p = shopPos(g, bot.plan.shop); out.push({ t: 'moveTo', x: p.x, y: p.y }); return out; }
    }
  }
  if (best < 0) out.push({ t: 'moveTo', x: g.c.map.fountain.x, y: g.c.map.fountain.y });
  else if (g.waitingBosses.has(best)) out.push({ t: 'moveTo', x: w.x[best], y: w.y[best] });
  else if (huntSiege && g.enemyTypes[w.type[best]] === 'catapult') out.push({ t: 'attack', target: best });
  else out.push(w.gap(h, best) > w.range[h] + 4 ? { t: 'moveTo', x: w.x[best], y: w.y[best] } : { t: 'move', dx: 0, dy: 0 });
  return out;
}
export const botCommand = (g: Game): Command | null => botCommands(g)[0] ?? null;

/** Plays a whole game headless with a strategy (default: no purchases). */
export function playHeadless(seed: number, hero: string, strategy = 'none', maxTicks = 200_000, c: Content = content) {
  const g = new Game(seed, hero, c, { autoLearn: true, adaptive: process.env.ADAPT === '1' });
  const strat = c.strategies.find(s => s.id === strategy)!;
  const bot = newBot(strat, seed);
  let casts = 0;
  while (g.state === 'playing' && g.tick < maxTicks) {
    for (const c of botCommands(g, bot)) g.push(c);
    g.step();
    for (const e of g.events) if (e.t === 'cast') casts++;
    g.events.length = 0;
  }
  return { state: g.state, wave: g.wave, level: g.hero.level, kills: g.kills, ticks: g.tick, bastionHp: g.w.hp[g.bastionId], casts, spent: bot.spent, items: [...g.hero.items], adapt: Math.round(g.adapt * 100) / 100 };
}

/** Plays chapter 1, then (if won) chapter 2 with the hero carried over. */
export function playCampaign(seed: number, hero: string, strategy = 'balanced', c: Content = content) {
  const strat = c.strategies.find(s => s.id === strategy)!;
  const out: { state: string; wave: number; level: number; items: string[] }[] = [];
  let carry: ReturnType<Game['carryOut']> | undefined;
  for (const chapter of [1, 2, 3, 4, 5]) {
    const g = new Game(seed + chapter * 1000, hero, c, { autoLearn: true, chapter, carry, adaptive: process.env.ADAPT === '1' });
    const bot = newBot(strat, seed + chapter);
    while (g.state === 'playing' && g.tick < 260_000) { for (const cm of botCommands(g, bot)) g.push(cm); g.step(); g.events.length = 0; }
    out.push({ state: g.state, wave: g.wave, level: g.hero.level, items: [...g.hero.items], gold: Math.round(g.gold), bastion: Math.round(g.w.hp[g.bastionId]), bl: JSON.stringify(g.bastionLevels), adapt: Math.round(g.adapt * 100) / 100 } as never);
    if (g.state !== 'won') break;
    carry = g.carryOut();
  }
  return out;
}
