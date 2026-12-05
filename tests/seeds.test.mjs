import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock, blockAt, allBlocks } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';

function dayWorld() {
  const data = loadData();
  data.tunables.day_phases = [{ id: 'day', share: 1, light: 1 }];
  const world = createWorld(data, 9);
  for (const tile of world.grid) Object.assign(tile, { moisture: 90, nutrients: 90 });
  return world;
}

test('#22 a healthy mature shrub spreads: seeds drop nearby and sprout into shrubs', () => {
  const world = dayWorld();
  const shrub = addBlock(world, 'shrub', 8, 6);
  shrub.tier = 1;
  const row = world.data.blocks.find(r => r.id === 'shrub');
  const every = row.growth.tiers[1].produces.every_ticks;
  for (let i = 0; i < every; i++) step(world);
  const seeds = allBlocks(world).filter(b => b.id === 'shrub_seed');
  assert.equal(seeds.length, 1);
  assert.ok(Math.abs(seeds[0].x - 8) <= 1 && Math.abs(seeds[0].y - 6) <= 1);
  for (let i = 0; i < 2000; i++) step(world);
  const shrubs = allBlocks(world).filter(b => b.id === 'shrub');
  assert.ok(shrubs.length >= 3, `only ${shrubs.length} shrubs`);
});

test('#22 a seed on a poor tile expires', () => {
  const world = dayWorld();
  Object.assign(tileAt(world, 2, 2), { moisture: 0, nutrients: 0 });
  addBlock(world, 'shrub_seed', 2, 2);
  const row = world.data.blocks.find(r => r.id === 'shrub_seed');
  for (let i = 0; i < row.expires_ticks - 1; i++) step(world);
  assert.ok(blockAt(world, 2, 2), 'still waiting');
  step(world);
  assert.equal(blockAt(world, 2, 2), null);
  assert.ok(world.events.some(e => e.type === 'expire'));
});

test('#22 a seed on a good tile sprouts after sprout_ticks of met needs', () => {
  const world = dayWorld();
  addBlock(world, 'shrub_seed', 3, 3);
  const row = world.data.blocks.find(r => r.id === 'shrub_seed');
  for (let i = 0; i < row.sprout_ticks; i++) step(world);
  assert.equal(blockAt(world, 3, 3).id, 'shrub');
});
