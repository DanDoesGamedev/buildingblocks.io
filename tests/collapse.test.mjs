import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { allBlocks, addBlock } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { newGame } from '../js/sim/opening.js';
import { isCollapsed } from '../js/sim/collapse.js';

function starvedWorld() {
  const data = loadData();
  data.tunables.day_phases = [{ id: 'night', share: 1, light: 0 }];
  const world = newGame(data, 8);
  for (const tile of world.grid) Object.assign(tile, { moisture: 0, nutrients: 0 });
  data.tunables.tile_regen_per_tick = {};
  world.guardUsed = true;
  return world;
}

test('#29 starving every plant ends the game within one day', () => {
  const world = starvedWorld();
  for (const b of allBlocks(world)) for (const k in b.res) b.res[k] = 0;
  const start = world.tick;
  while (!world.collapsed && world.tick - start <= world.data.tunables.ticks_per_day) step(world);
  assert.ok(world.collapsed, 'collapsed');
  assert.ok(world.collapsed.tick - start <= world.data.tunables.ticks_per_day);
  assert.equal(world.collapsed.peak, 1);
  const tick = world.tick;
  step(world);
  assert.equal(world.tick, tick, 'a collapsed world stops ticking');
});

test('#29 not collapsed while a seed could still be dragged to a good tile', () => {
  const world = starvedWorld();
  for (const b of allBlocks(world)) b.health = 0;
  for (const b of allBlocks(world)) world.blocks.delete(`${b.x},${b.y}`);
  addBlock(world, 'shrub_seed', 0, 0);
  Object.assign(world.grid[50], { moisture: 90, nutrients: 90 });
  assert.equal(isCollapsed(world), false);
  Object.assign(world.grid[50], { moisture: 0, nutrients: 0 });
  assert.equal(isCollapsed(world), true);
});

test('#29 not collapsed before the softlock guard is spent', () => {
  const world = starvedWorld();
  world.guardUsed = false;
  world.blocks.clear();
  assert.equal(isCollapsed(world), false);
});
