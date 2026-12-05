import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { stageOf } from '../js/sim/stages.js';
import { check } from '../js/sim/conditions.js';
import { tooltipLines } from '../js/ui/tooltip.js';

test('#38 moisture maps to very dry / dry / wet / very wet', () => {
  const w = createWorld(loadData(), 1);
  const ids = [0, 15, 16, 40, 41, 75, 76, 100].map(v => stageOf(w, 'moisture', v).id);
  assert.deepEqual(ids, ['very_dry', 'very_dry', 'dry', 'dry', 'wet', 'wet', 'very_wet', 'very_wet']);
});

test('#38 rules read the stage, not the raw value', () => {
  const w = createWorld(loadData(), 1);
  const tile = tileAt(w, 1, 1);
  tile.moisture = 10;
  assert.equal(check(w, tile, 'moisture', { stage: ['very_dry'] }), true);
  tile.moisture = 60;
  assert.equal(check(w, tile, 'moisture', { stage: ['very_dry'] }), false);
  assert.deepEqual(w.tileTypes.grass.reverts_when.moisture, { stage: ['very_dry'] }, 'grass uses a stage');
});

test('#38 tooltip shows the moisture stage', () => {
  const w = createWorld(loadData(), 1);
  tileAt(w, 2, 2).moisture = 90;
  assert.ok(tooltipLines(w, tileAt(w, 2, 2)).join(' ').includes('Very wet'));
});
