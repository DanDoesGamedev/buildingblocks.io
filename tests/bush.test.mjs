import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld } from '../js/sim/world.js';
import { addBlock, blockAt, allBlocks, canPlace, canDrag, isPassable } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';

function mature(world, x, y) {
  const s = addBlock(world, 'shrub', x, y);
  s.tier = world.data.blocks.find(r => r.id === 'shrub').growth.tiers.length - 1;
  return s;
}

test('#35 two adjacent reproducing shrubs merge into a bush', () => {
  const data = loadData();
  data.tunables.day_phases = [{ id: 'day', share: 1, light: 1 }];
  const world = createWorld(data, 4);
  for (const t of world.grid) Object.assign(t, { moisture: 80, nutrients: 80 });
  mature(world, 5, 5); mature(world, 6, 5);
  for (let i = 0; i < 3000 && !allBlocks(world).some(b => b.id === 'bush'); i++) step(world);
  const bush = allBlocks(world).find(b => b.id === 'bush');
  assert.ok(bush, 'merged');
  assert.ok([5, 6].includes(bush.x) && bush.y === 5);
});

test('#35 a lone shrub never merges', () => {
  const world = createWorld(loadData(), 4);
  for (const t of world.grid) Object.assign(t, { moisture: 0, nutrients: 0 });
  mature(world, 5, 5);
  for (let i = 0; i < 1500; i++) step(world);
  assert.ok(!allBlocks(world).some(b => b.id === 'bush'));
});

test('#35 a bush blocks drops, pathing and dragging', () => {
  const world = createWorld(loadData(), 4);
  const bush = addBlock(world, 'bush', 3, 3);
  assert.equal(canPlace(world, 'shrub_seed', 3, 3), false);
  assert.equal(isPassable(world, 3, 3), false);
  assert.equal(isPassable(world, 4, 3), true);
  assert.equal(canDrag(world, bush), false);
  assert.equal(canDrag(world, addBlock(world, 'shrub', 4, 4)), true);
  assert.equal(blockAt(world, 3, 3), bush);
});
