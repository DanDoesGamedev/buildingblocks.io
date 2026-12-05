import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld } from '../js/sim/world.js';
import { addBlock, blockAt, canPlace } from '../js/sim/blocks.js';

test('#17 factory builds a shrub from its row', () => {
  const world = createWorld(loadData(), 1);
  const shrub = addBlock(world, 'shrub', 2, 3);
  const row = world.data.blocks.find(r => r.id === 'shrub');
  assert.equal(blockAt(world, 2, 3), shrub);
  assert.equal(shrub.health, row.max_health);
  assert.equal(shrub.res.water, row.resources.water.start);
  assert.equal(shrub.tier, 0);
});

test('#17 a new blocks.json row can be placed with no new code', () => {
  const data = loadData();
  data.blocks.push({ id: 'stone', name: 'Stone', category: 'rock', colour: '#888888', size: 0.7, placeable_on: ['soil'] });
  const world = createWorld(data, 1);
  const stone = addBlock(world, 'stone', 0, 0);
  assert.ok(stone);
  assert.equal(stone.category, 'rock');
  assert.equal(stone.health, undefined);
});

test('#17 one block per tile; off-grid is invalid', () => {
  const world = createWorld(loadData(), 1);
  assert.ok(addBlock(world, 'shrub', 1, 1));
  assert.equal(addBlock(world, 'shrub_seed', 1, 1), null);
  assert.equal(canPlace(world, 'shrub', 99, 0), false);
});
