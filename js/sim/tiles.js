// #23 Tile regeneration. Each attribute in tunables.tile_regen_per_tick recovers by that much per tick,
// but only up to the tile type's start value. Above that, only decay (or later, other blocks) can raise it.
import { tileType } from './world.js';

export function regenSystem(world) {
  const rates = world.data.tunables.tile_regen_per_tick;
  for (const tile of world.grid) {
    const base = tileType(world, tile).start;
    for (const [k, rate] of Object.entries(rates)) {
      if (tile[k] < base[k]) tile[k] = Math.min(base[k], tile[k] + rate);
    }
  }
}
