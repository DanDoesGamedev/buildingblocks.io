// #23 Tile regeneration. Each attribute in tunables.tile_regen_per_tick recovers by that much per tick,
// but only up to the tile type's start value. Above that, only decay (or later, other blocks) can raise it.
import { tileType } from './world.js';
import { allMet, anyMet } from './conditions.js';

export function regenSystem(world) {
  const rates = world.data.tunables.tile_regen_per_tick;
  for (const tile of world.grid) {
    const base = tileType(world, tile).start;
    for (const [k, rate] of Object.entries(rates)) {
      if (tile[k] < base[k]) tile[k] = Math.min(base[k], tile[k] + rate);
    }
  }
}

// #36 Tile transitions. A tile type row may have:
//   flip_to, flip_needs (all must hold), flip_ticks, flip_spend { attr: amount }
//   reverts_to, reverts_when (any one is enough), revert_ticks
// Each tick a tile's counter rises by 1 while its condition holds and falls by 1 (to 0) while not,
// so conditions must hold more often than not (e.g. across day and night). When it reaches the
// threshold the tile becomes the new type, pays flip_spend, resets its counters, and cannot
// change again for tunables.tile_flip_cooldown ticks.
export function transitionSystem(world) {
  const cooldown = world.data.tunables.tile_flip_cooldown;
  for (const tile of world.grid) {
    if (tile.cooldown > 0) { tile.cooldown--; continue; }
    const type = tileType(world, tile);
    if (type.flip_to) {
      tile.flipAcc = Math.max(0, (tile.flipAcc ?? 0) + (allMet(world, tile, type.flip_needs) ? 1 : -1));
      if (tile.flipAcc >= type.flip_ticks) { flip(world, tile, type.flip_to, type.flip_spend, cooldown); continue; }
    }
    if (type.reverts_to) {
      tile.revertAcc = Math.max(0, (tile.revertAcc ?? 0) + (anyMet(world, tile, type.reverts_when) ? 1 : -1));
      if (tile.revertAcc >= type.revert_ticks) flip(world, tile, type.reverts_to, null, cooldown);
    }
  }
}

function flip(world, tile, to, spend, cooldown) {
  const from = tile.type;
  tile.type = to;
  const max = tileType(world, tile).max;
  for (const [k, amount] of Object.entries(spend ?? {})) tile[k] -= amount;
  for (const k of Object.keys(max)) tile[k] = Math.max(0, Math.min(max[k], tile[k]));
  tile.flipAcc = 0;
  tile.revertAcc = 0;
  tile.cooldown = cooldown;
  world.events.push({ type: 'flip', tick: world.tick, from, to, x: tile.x, y: tile.y });
}
