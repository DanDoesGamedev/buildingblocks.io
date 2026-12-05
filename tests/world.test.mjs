import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';

test('#13 grid is 16x12 soil with moisture, nutrients and light', () => {
  const world = createWorld(loadData(), 7);
  assert.equal(world.width, 16);
  assert.equal(world.height, 12);
  assert.equal(world.grid.length, 16 * 12);
  for (const tile of world.grid) {
    assert.equal(tile.type, 'soil');
    for (const k of ['moisture', 'nutrients', 'light']) assert.equal(typeof tile[k], 'number');
    assert.ok(tile.moisture >= 0 && tile.moisture <= 100);
  }
});

test('#13 tile values readable by coordinate; out of bounds is null', () => {
  const world = createWorld(loadData(), 7);
  const tile = tileAt(world, 3, 4);
  assert.deepEqual([tile.x, tile.y], [3, 4]);
  assert.equal(tileAt(world, -1, 0), null);
  assert.equal(tileAt(world, 16, 0), null);
});

test('#13 same seed gives the same world; tiles vary', () => {
  const a = createWorld(loadData(), 42);
  const b = createWorld(loadData(), 42);
  assert.deepEqual(a.grid, b.grid);
  const values = new Set(a.grid.map(t => Math.round(t.nutrients)));
  assert.ok(values.size > 5, 'tiles should not all be identical');
});
