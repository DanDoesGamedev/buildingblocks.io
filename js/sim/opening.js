// #24 Opening state and softlock guard.
import { createWorld, tileType } from './world.js';
import { addBlock, allBlocks, canPlace } from './blocks.js';

// Most fertile tile the block can stand on (moisture + nutrients as shares of max);
// ties go to the tile nearest the centre.
export function bestTile(world, id) {
  const cx = (world.width - 1) / 2;
  const cy = (world.height - 1) / 2;
  let best = null;
  let bestScore = -Infinity;
  for (const tile of world.grid) {
    if (!canPlace(world, id, tile.x, tile.y)) continue;
    const max = tileType(world, tile).max;
    const score = tile.moisture / max.moisture + tile.nutrients / max.nutrients - Math.hypot(tile.x - cx, tile.y - cy) * 1e-6;
    if (score > bestScore) { bestScore = score; best = tile; }
  }
  return best;
}

// A new game: world plus the starter block (tunables.starter_block) on the best tile.
export function newGame(data, seed) {
  const world = createWorld(data, seed);
  const tile = bestTile(world, data.tunables.starter_block);
  addBlock(world, data.tunables.starter_block, tile.x, tile.y);
  world.guardUsed = false;
  return world;
}

export const countCategory = (world, category) => allBlocks(world).filter(b => b.category === category).length;

// Once per game: if nothing is alive and no seed remains, a fresh starter appears on the best tile.
export function guardSystem(world) {
  if (world.guardUsed || countCategory(world, 'plant') || countCategory(world, 'seed')) return;
  const id = world.data.tunables.starter_block;
  const tile = bestTile(world, id);
  if (!tile) return;
  world.guardUsed = true;
  addBlock(world, id, tile.x, tile.y);
  world.events.push({ type: 'guard', tick: world.tick, id, x: tile.x, y: tile.y });
}
