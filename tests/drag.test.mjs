import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld } from '../js/sim/world.js';
import { addBlock, blockAt, moveBlock, canPlace, removeBlock } from '../js/sim/blocks.js';

test('#18 move validates occupancy and keeps stats', () => {
  const world = createWorld(loadData(), 1);
  const a = addBlock(world, 'shrub', 1, 1);
  addBlock(world, 'shrub', 2, 1);
  a.res.water = 12.5;
  assert.equal(moveBlock(world, a, 2, 1), false, 'occupied');
  assert.deepEqual([a.x, a.y], [1, 1]);
  assert.equal(moveBlock(world, a, 1, 1), true, 'dropping where it was is fine');
  assert.equal(moveBlock(world, a, 5, 5), true);
  assert.equal(blockAt(world, 1, 1), null);
  assert.equal(blockAt(world, 5, 5), a);
  assert.equal(a.res.water, 12.5);
  removeBlock(world, a);
  assert.equal(blockAt(world, 5, 5), null);
});

test('#18 cannot drop on a tile type the block is not placeable on', () => {
  const data = loadData();
  data.tiles.push({ ...data.tiles[0], id: 'rock', placeable: false });
  const world = createWorld(data, 1);
  world.grid[0].type = 'rock';
  assert.equal(canPlace(world, 'shrub', 0, 0), false);
});
