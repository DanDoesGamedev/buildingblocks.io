// #42 Creatures (rudimentary). Rows in data/creatures.json; no per-creature code.
//   schedule        diurnal | nocturnal | crepuscular (phases in tunables.schedules): when it spawns and moves
//   spawn_needs     conditions a tile must meet to spawn on      (js/sim/conditions.js format)
//   stay_needs      conditions it needs where it stands; unmet for despawn_ticks (net) -> it leaves
//   cap             { per_tiles: n } or { per_block: id, count: n }: how many may exist
//   spawn_mtth      mean ticks between spawns while under the cap
//   move_ticks      ticks between steps (one tile, 4 directions, passable tiles only)
//   seeks           a tile attribute it walks towards (e.g. decay), else it wanders
//   nest_block      block id it stays near (walks towards the nearest one)
//   lifespan_ticks  dies of age; death adds decay_nutrients to its tile
// Creatures are not blocks: the player cannot click or drag them; several can share a tile.
import { tileAt } from './world.js';
import { phaseAt } from './daynight.js';
import { allMet } from './conditions.js';
import { isPassable } from './blocks.js';
import { addDecay } from './decay.js';

export const creatureRow = (world, id) => world.data.creatures.find(r => r.id === id);

export function isActive(world, row) {
  const phase = phaseAt(world.tick, world.data.tunables).id;
  return world.data.tunables.schedules[row.schedule].includes(phase);
}

export function capOf(world, row) {
  if (row.cap.per_tiles) return Math.floor(world.grid.length / row.cap.per_tiles);
  const n = [...world.blocks.values()].filter(b => b.id === row.cap.per_block).length;
  return Math.floor(n / row.cap.count);
}

export function spawnCreature(world, id, x, y) {
  const c = { uid: world.nextUid++, id, x, y, age: 0, unhappy: 0, moveT: 0 };
  world.creatures.push(c);
  world.events.push({ type: 'spawn', tick: world.tick, id, x, y });
  return c;
}

const nearestBlockDistance = (world, id, x, y) => {
  let best = Infinity;
  for (const b of world.blocks.values()) if (b.id === id) best = Math.min(best, Math.abs(b.x - x) + Math.abs(b.y - y));
  return best;
};

function trySpawn(world, row) {
  if (world.creatures.filter(c => c.id === row.id).length >= capOf(world, row)) return;
  if (world.rng() >= 1 / row.spawn_mtth) return;
  const spots = world.grid.filter(t => isPassable(world, t.x, t.y) && allMet(world, t, row.spawn_needs)
    && (!row.nest_block || nearestBlockDistance(world, row.nest_block, t.x, t.y) <= 1));
  if (!spots.length) return;
  const t = spots[Math.floor(world.rng() * spots.length)];
  spawnCreature(world, row.id, t.x, t.y);
}

// Best neighbouring tile: meets stay_needs first, then nearer the nest, then more of `seeks`, then random.
function move(world, c, row) {
  const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dy]) => tileAt(world, c.x + dx, c.y + dy))
    .filter(t => t && isPassable(world, t.x, t.y));
  if (!options.length) return;
  const score = t => (allMet(world, t, row.stay_needs) ? 1000 : 0)
    - (row.nest_block ? nearestBlockDistance(world, row.nest_block, t.x, t.y) * 10 : 0)
    + (row.seeks ? Math.min(t[row.seeks] ?? 0, 99) : 0)
    + world.rng();
  const best = options.reduce((a, b) => (score(b) > score(a) ? b : a));
  c.x = best.x;
  c.y = best.y;
}

export function creatureSystem(world) {
  for (const row of world.data.creatures ?? []) if (isActive(world, row)) trySpawn(world, row);
  const gone = new Set();
  for (const c of world.creatures) {
    const row = creatureRow(world, c.id);
    c.age++;
    const tile = tileAt(world, c.x, c.y);
    if (row.lifespan_ticks && c.age >= row.lifespan_ticks) {
      addDecay(world, tile, row.decay_nutrients ?? 0);
      world.events.push({ type: 'creature_death', tick: world.tick, id: c.id, x: c.x, y: c.y });
      gone.add(c);
      continue;
    }
    c.unhappy = allMet(world, tile, row.stay_needs) ? Math.max(0, c.unhappy - 1) : c.unhappy + 1;
    if (c.unhappy >= row.despawn_ticks) {
      world.events.push({ type: 'despawn', tick: world.tick, id: c.id, x: c.x, y: c.y });
      gone.add(c);
      continue;
    }
    if (isActive(world, row) && ++c.moveT >= row.move_ticks) {
      c.moveT = 0;
      move(world, c, row);
    }
  }
  if (gone.size) world.creatures = world.creatures.filter(c => !gone.has(c));
}
