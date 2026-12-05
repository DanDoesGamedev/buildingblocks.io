import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock } from '../js/sim/blocks.js';
import { previewNeeds } from '../js/sim/preview.js';

test('#40 preview judges a target tile before dropping: plant needs', () => {
  const w = createWorld(loadData(), 1);
  const shrub = addBlock(w, 'shrub', 0, 0);
  Object.assign(tileAt(w, 3, 3), { moisture: 80, nutrients: 5 });
  const pv = previewNeeds(w, shrub, 3, 3);
  assert.deepEqual(pv.needs, [{ resource: 'energy', ok: true }, { resource: 'water', ok: true }, { resource: 'food', ok: false }]);
  assert.equal(pv.bonus, 1);
  tileAt(w, 3, 3).type = 'grass';
  assert.equal(previewNeeds(w, shrub, 3, 3).bonus, w.tileTypes.grass.growth_mult);
});

test('#40 seeds preview their sprout needs; invalid targets give no preview', () => {
  const w = createWorld(loadData(), 1);
  const seed = addBlock(w, 'shrub_seed', 0, 0);
  Object.assign(tileAt(w, 4, 4), { moisture: 10, nutrients: 90 });
  const pv = previewNeeds(w, seed, 4, 4).needs;
  assert.deepEqual(pv.find(n => n.resource === 'water'), { resource: 'water', ok: false });
  assert.deepEqual(pv.find(n => n.resource === 'food'), { resource: 'food', ok: true });
  assert.deepEqual(pv.find(n => n.resource === 'energy'), { resource: 'energy', ok: true }, 'light comes by day');
  addBlock(w, 'shrub', 5, 5);
  assert.equal(previewNeeds(w, seed, 5, 5), null, 'occupied');
  assert.equal(previewNeeds(w, seed, 99, 0), null, 'off grid');
});
