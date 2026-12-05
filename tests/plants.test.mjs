import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock, blockAt } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { resourceSystem } from '../js/sim/plants.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

// A world with no other blocks; tile attributes set by hand.
function setup(attrs = { moisture: 80, nutrients: 80, light: 1 }) {
  const world = createWorld(loadData(), 5);
  const tile = tileAt(world, 4, 4);
  Object.assign(tile, attrs);
  const shrub = addBlock(world, 'shrub', 4, 4);
  const row = world.data.blocks.find(r => r.id === 'shrub');
  return { world, tile, shrub, row };
}

test('#19 one tick: each resource gains then drains at its blocks.json rate', () => {
  const { world, tile, shrub, row } = setup();
  const R = row.resources;
  resourceSystem(world);
  close(shrub.res.energy, R.energy.start + R.energy.gain * 1 - R.energy.drain);
  close(shrub.res.water, R.water.start + R.water.gain - R.water.drain);
  close(shrub.res.food, R.food.start + R.food.gain - R.food.drain);
  close(tile.moisture, 80 - R.water.tile_cost);
  close(tile.nutrients, 80 - R.food.tile_cost);
});

test('#19 no light: energy only drains', () => {
  const { world, shrub, row } = setup({ moisture: 80, nutrients: 80, light: 0 });
  resourceSystem(world);
  close(shrub.res.energy, row.resources.energy.start - row.resources.energy.drain);
});

test('#19 a shrub left on one tile slowly depletes it', () => {
  const { world, tile } = setup({ moisture: 60, nutrients: 50 });
  for (let i = 0; i < 2000; i++) step(world);
  assert.ok(tile.moisture < 60 - 5, `moisture ${tile.moisture}`);
  assert.ok(tile.nutrients < 50 - 5, `nutrients ${tile.nutrients}`);
  assert.ok(blockAt(world, 4, 4), 'still there');
});
