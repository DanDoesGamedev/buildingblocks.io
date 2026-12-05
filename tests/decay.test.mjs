import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock, blockAt } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { kill } from '../js/sim/plants.js';
import { regenSystem } from '../js/sim/tiles.js';
import { decaySystem } from '../js/sim/decay.js';

test('#23 a depleted tile under a dead shrub becomes fertile again', () => {
  const world = createWorld(loadData(), 2);
  const t = world.data.tunables;
  const tile = tileAt(world, 6, 6);
  Object.assign(tile, { moisture: 0, nutrients: 0 });
  const shrub = addBlock(world, 'shrub', 6, 6);
  for (const k in shrub.res) shrub.res[k] = 0;
  shrub.health = t.health_loss_per_tick;
  step(world);
  assert.equal(blockAt(world, 6, 6), null, 'death removes the block');
  assert.ok(tile.decay > t.decay_nutrients_on_death - 1, 'decay waiting to feed the tile (#43)');
  const seed = world.data.blocks.find(r => r.id === 'shrub_seed').sprout_needs;
  for (let i = 0; i < 2000; i++) step(world);
  assert.ok(tile.nutrients >= seed['tile.nutrients'] && tile.moisture >= seed['tile.moisture'], 'a seed could sprout here');
});

test('#23 regen raises a tile only up to its type start value', () => {
  const world = createWorld(loadData(), 2);
  const start = world.tileTypes.soil.start;
  const low = tileAt(world, 0, 0);
  const high = tileAt(world, 1, 0);
  Object.assign(low, { moisture: 0, nutrients: 0 });
  Object.assign(high, { moisture: 95, nutrients: 95 });
  for (let i = 0; i < 10000; i++) regenSystem(world);
  assert.equal(low.moisture, start.moisture);
  assert.equal(low.nutrients, start.nutrients);
  assert.equal(high.moisture, 95, 'no regen above start');
});

test('#23 decay is capped at the tile max', () => {
  const world = createWorld(loadData(), 2);
  const tile = tileAt(world, 3, 3);
  tile.nutrients = 90;
  kill(world, addBlock(world, 'shrub', 3, 3));
  for (let i = 0; i < 1000; i++) decaySystem(world);
  assert.equal(tile.nutrients, world.tileTypes.soil.max.nutrients);
  assert.equal(tile.decay, 0);
});
