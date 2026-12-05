// Blocks: plants, seeds and anything else that sits on a tile. Built only from data/blocks.json rows.
// A block's state comes from the sections its row has (max_health, resources, growth, sprouts_into),
// so a new row needs no code unless it needs a new rule.
import { tileAt, tileType } from './world.js';

const key = (x, y) => `${x},${y}`;

export const blockRow = (world, id) => world.data.blocks.find(r => r.id === id);

export const blockAt = (world, x, y) => world.blocks.get(key(x, y)) ?? null;

// Factory: a fresh block from its row. Does not place it.
export function createBlock(world, id, x, y) {
  const row = blockRow(world, id);
  if (!row) throw new Error(`No block row "${id}" in data/blocks.json`);
  const block = { uid: world.nextUid++, id, category: row.category, x, y, age: 0 };
  if (row.max_health) block.health = row.max_health;
  if (row.resources) {
    block.res = Object.fromEntries(Object.entries(row.resources).map(([k, r]) => [k, r.start]));
  }
  if (row.growth) {
    block.tier = 0;
    block.progress = 0;
  }
  if (row.sprouts_into) block.sprout = 0;
  return block;
}

// Can block `id` stand on (x, y)? `ignore` lets a block being moved ignore itself.
export function canPlace(world, id, x, y, ignore = null) {
  const tile = tileAt(world, x, y);
  if (!tile) return false;
  const row = blockRow(world, id);
  if (!row.placeable_on.includes(tile.type) || !tileType(world, tile).placeable) return false;
  const there = blockAt(world, x, y);
  return !there || there === ignore;
}

// Create and place; returns the block, or null when the tile is invalid or taken.
export function addBlock(world, id, x, y) {
  if (!canPlace(world, id, x, y)) return null;
  const block = createBlock(world, id, x, y);
  world.blocks.set(key(x, y), block);
  return block;
}

export function removeBlock(world, block) {
  if (world.blocks.get(key(block.x, block.y)) === block) world.blocks.delete(key(block.x, block.y));
}

// Move keeps the same object, so all stats travel with it. Returns false (and leaves it) if invalid.
export function moveBlock(world, block, x, y) {
  if (!canPlace(world, block.id, x, y, block)) return false;
  world.blocks.delete(key(block.x, block.y));
  // #43 Creatures whose row rides_blocks (worms) travel with the block they are under.
  for (const c of world.creatures ?? []) {
    if (c.x === block.x && c.y === block.y && world.data.creatures.find(r => r.id === c.id)?.rides_blocks) {
      c.x = x;
      c.y = y;
    }
  }
  block.x = x;
  block.y = y;
  world.blocks.set(key(x, y), block);
  return true;
}

// Stable iteration order (by uid) keeps the sim deterministic when systems add or remove blocks.
export const allBlocks = world => [...world.blocks.values()].sort((a, b) => a.uid - b.uid);

// Place block `id` on a random free, valid tile within `radius` of (x, y) (square ring, not the centre).
// Returns the new block, or null if there was no room.
export function dropNear(world, id, x, y, radius) {
  const spots = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if ((dx || dy) && canPlace(world, id, x + dx, y + dy)) spots.push([x + dx, y + dy]);
    }
  }
  if (!spots.length) return null;
  const [px, py] = spots[Math.floor(world.rng() * spots.length)];
  return addBlock(world, id, px, py);
}

// Every block gets one tick older per tick (lifecycle, seeds and tick hooks read age).
export function ageSystem(world) {
  for (const block of world.blocks.values()) block.age++;
}

// #35 Rows can be `impassable` (creatures cannot enter; nothing can be dropped there anyway) and
// `draggable: false` (rooted: the player cannot pick it up).
export const canDrag = (world, block) => blockRow(world, block.id).draggable !== false;

export function isPassable(world, x, y) {
  const b = blockAt(world, x, y);
  return !b || !blockRow(world, b.id).impassable;
}
