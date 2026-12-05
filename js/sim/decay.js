// Decay. Dead plants and creatures leave decay on their tile (#23); since #43 it is a pool that
// turns into nutrients at tunables.decay_per_tick, faster when creatures with `decay_mult`
// (worms) are on the tile. Nutrients cap at the tile max; any surplus is lost.
import { tileType } from './world.js';

export function addDecay(world, tile, amount) {
  tile.decay = (tile.decay ?? 0) + amount;
}

// Strongest decay_mult among creatures on the tile (1 when none).
export function decayMultAt(world, x, y) {
  let mult = 1;
  for (const c of world.creatures) {
    if (c.x !== x || c.y !== y) continue;
    const row = world.data.creatures.find(r => r.id === c.id);
    mult = Math.max(mult, row?.decay_mult ?? 1);
  }
  return mult;
}

export function decaySystem(world) {
  const rate = world.data.tunables.decay_per_tick;
  for (const tile of world.grid) {
    if (!(tile.decay > 0)) continue;
    const amount = Math.min(tile.decay, rate * decayMultAt(world, tile.x, tile.y));
    tile.decay -= amount;
    tile.nutrients = Math.min(tileType(world, tile).max.nutrients, tile.nutrients + amount);
  }
}
