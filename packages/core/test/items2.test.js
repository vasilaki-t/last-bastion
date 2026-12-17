// 07-C: 57 items, recipe trees in three tiers, actives (spec 07 §2).
import { describe, expect, it } from 'vitest';
import { content, validateContent } from '@lb/content';
import { Game, KIND } from '../src/index';
const goTo = (g, shop) => { const s = content.map.shops.find(x => x.id === shop); g.w.x[g.heroId] = s.x; g.w.y[g.heroId] = s.y; };
/** Buys an item the way a player would: components first (recursively), then the recipe. */
function craft(g, id) {
    const it = g.item(id);
    for (const c of it.recipe?.components ?? [])
        if (!craft(g, c))
            return false;
    goTo(g, it.shop);
    return g.buy(id);
}
describe('07-C items', () => {
    it('there are at least 55 items in 3 tiers and the content is valid', () => {
        expect(content.items.length).toBeGreaterThanOrEqual(55);
        for (const t of [1, 2, 3])
            expect(content.items.some(i => i.tier === t)).toBe(true);
        expect(validateContent()).toEqual([]);
    });
    it('every recipe item can be built from its tree, ending as a single item', () => {
        for (const it of content.items.filter(i => i.recipe)) {
            const g = new Game(1, 'warrior', undefined, { chapter: it.chapter ?? 1 });
            g.gold = 1e7;
            expect(craft(g, it.id), it.id).toBe(true);
            expect(g.hero.items, it.id).toEqual([it.id]);
        }
    });
    it('every active item works and then waits for its cooldown', () => {
        for (const it of content.items.filter(i => i.active && !i.consumable)) {
            const g = new Game(1, 'mage', undefined, { chapter: it.chapter ?? 1 });
            g.gold = 1e7;
            craft(g, it.id);
            const e = g.spawnEnemyAt('raider', g.w.x[g.heroId] + 3, g.w.y[g.heroId]);
            g.w.hp[e] = g.w.maxHp[e] = 1e6;
            g.refreshGrid();
            expect(g.use(g.hero.items.indexOf(it.id)), it.id).toBe(true);
            expect(g.itemCds[it.id], it.id).toBeGreaterThan(0);
            expect(g.use(g.hero.items.indexOf(it.id)), it.id).toBe(false);
        }
    });
    it('chapter-2 items are not sold on the first map', () => {
        const g = new Game(1, 'warrior');
        g.gold = 1e7;
        expect(craft(g, 'frost_blade')).toBe(false);
    });
    it('the fire bomb hits the cluster and uses up a charge', () => {
        const g = new Game(1, 'warrior');
        g.gold = 1e5;
        goTo(g, 'arcane');
        g.buy('fire_bomb');
        g.buy('fire_bomb');
        const e = g.spawnEnemyAt('raider', g.w.x[g.heroId] + 4, g.w.y[g.heroId]);
        g.w.hp[e] = g.w.maxHp[e] = 1e5;
        g.refreshGrid();
        g.use(0);
        expect(g.w.hp[e]).toBeLessThan(1e5);
        expect(g.hero.stacks.fire_bomb).toBe(1);
        expect(g.w.kind[e]).toBe(KIND.enemy);
    });
});
