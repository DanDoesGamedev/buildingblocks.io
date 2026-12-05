// #41 Save and load. serialize() gives plain JSON; deserialize() rebuilds a world against the
// current data files. Rows that no longer exist are dropped (unknown blocks) or fall back
// (unknown tile types become the first placeable type), so old saves survive data edits.
import { createWorld } from './world.js';
import { blockRow } from './blocks.js';

export const SAVE_VERSION = 1;

const WORLD_FIELDS = ['tick', 'nextUid', 'guardUsed', 'goalTick', 'peakPlants', 'collapsed'];

export function serialize(world) {
  const out = { v: SAVE_VERSION, seed: world.seed, rng: world.rng.getState(), width: world.width, height: world.height };
  for (const k of WORLD_FIELDS) out[k] = world[k];
  out.grid = world.grid;
  out.blocks = [...world.blocks.values()];
  out.creatures = world.creatures;
  return JSON.parse(JSON.stringify(out));
}

// Returns a world, or null when the save cannot be used (other version or grid size).
export function deserialize(data, saved) {
  if (!saved || saved.v !== SAVE_VERSION) return null;
  const world = createWorld(data, saved.seed);
  if (saved.width !== world.width || saved.height !== world.height) return null;
  world.rng.setState(saved.rng);
  for (const k of WORLD_FIELDS) if (saved[k] !== undefined) world[k] = saved[k];
  const fallback = (data.tiles.find(r => r.placeable) ?? data.tiles[0]).id;
  world.grid = saved.grid.map(t => ({ ...t, type: world.tileTypes[t.type] ? t.type : fallback }));
  world.blocks = new Map();
  for (const b of saved.blocks) if (blockRow(world, b.id)) world.blocks.set(`${b.x},${b.y}`, b);
  world.creatures = (saved.creatures ?? []).filter(c => world.data.creatures.some(r => r.id === c.id));
  world.events = [];
  return world;
}
