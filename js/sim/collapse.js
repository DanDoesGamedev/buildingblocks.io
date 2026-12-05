// #29 Collapse: no plants, the softlock guard already spent, and no seed that could still sprout.
// A seed "could sprout" if its own tile, or any free tile it could be dragged to, meets its
// non-light sprout needs (light comes back every morning).
import { allBlocks, blockRow, canPlace } from './blocks.js';
import { sproutNeedsMet } from './seeds.js';
import { countCategory } from './opening.js';
import { daysSurvived } from './score.js';

export function seedCanSprout(world, seed) {
  return world.grid.some(tile => canPlace(world, seed.id, tile.x, tile.y, seed) && sproutNeedsMet(world, seed, tile, true));
}

export function isCollapsed(world) {
  if (!world.guardUsed || countCategory(world, 'plant')) return false;
  return !allBlocks(world).some(b => blockRow(world, b.id).sprouts_into && seedCanSprout(world, b));
}

export function collapseSystem(world) {
  if (world.collapsed || !isCollapsed(world)) return;
  world.collapsed = {
    tick: world.tick,
    days: daysSurvived(world),
    peak: world.peakPlants ?? 0,
    goalReached: world.goalTick !== undefined,
  };
  world.events.push({ type: 'collapse', tick: world.tick });
}
