// #22 Reproduction and sprouting.
import { tileAt } from './world.js';
import { blockRow, allBlocks, addBlock, removeBlock, canPlace } from './blocks.js';
import { needLevel } from './plants.js';
import { randInt } from './rng.js';

// A growth tier with `produces: { block, every_ticks, radius }` drops that block on a random free,
// valid tile within `radius` (square ring around the parent) every `every_ticks` while the
// parent is healthy (need level at or above growth.base). No free tile: it tries again next cycle.
export function produceSystem(world) {
  for (const block of allBlocks(world)) {
    const g = blockRow(world, block.id).growth;
    const rule = g?.tiers[block.tier]?.produces;
    if (!rule || needLevel(world, block) < g.base) continue;
    block.produce = (block.produce ?? 0) + 1;
    if (block.produce < rule.every_ticks) continue;
    block.produce = 0;
    const spots = [];
    for (let dy = -rule.radius; dy <= rule.radius; dy++) {
      for (let dx = -rule.radius; dx <= rule.radius; dx++) {
        if ((dx || dy) && canPlace(world, rule.block, block.x + dx, block.y + dy)) spots.push([block.x + dx, block.y + dy]);
      }
    }
    if (!spots.length) continue;
    const [x, y] = spots[randInt(world.rng, spots.length)];
    addBlock(world, rule.block, x, y);
    world.events.push({ type: 'produce', tick: world.tick, id: rule.block, x, y });
  }
}

// Does the seed's current tile meet every sprout_needs entry ("tile.<attr>" or "light")?
// `ignoreLight` asks whether the tile could ever do it (light changes with the day).
export function sproutNeedsMet(world, seed, tile = tileAt(world, seed.x, seed.y), ignoreLight = false) {
  const needs = blockRow(world, seed.id).sprout_needs ?? {};
  return Object.entries(needs).every(([k, min]) => {
    if (k === 'light') return ignoreLight || tile.light >= min;
    return tile[k.replace(/^tile\./, '')] >= min;
  });
}

// Seeds age every tick. Ticks with needs met count toward sprout_ticks (they need not be in a row).
// At sprout_ticks the seed becomes `sprouts_into`; at expires_ticks an unsprouted seed is gone.
export function seedSystem(world) {
  for (const seed of allBlocks(world)) {
    const row = blockRow(world, seed.id);
    if (!row.sprouts_into) continue;
    seed.age++;
    if (sproutNeedsMet(world, seed)) seed.sprout++;
    if (seed.sprout >= row.sprout_ticks) {
      removeBlock(world, seed);
      addBlock(world, row.sprouts_into, seed.x, seed.y);
      world.events.push({ type: 'sprout', tick: world.tick, id: row.sprouts_into, x: seed.x, y: seed.y });
    } else if (seed.age >= row.expires_ticks) {
      removeBlock(world, seed);
      world.events.push({ type: 'expire', tick: world.tick, id: seed.id, x: seed.x, y: seed.y });
    }
  }
}
