import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { mix, share } from '../js/ui/views.js';

test('#27 every view row is complete and has a unique hotkey', () => {
  const t = loadData().tunables;
  const keys = new Set(t.views.map(v => v.key));
  assert.equal(keys.size, t.views.length);
  assert.ok(!keys.has(t.numbers_key));
  for (const v of t.views.filter(v => v.tile)) for (const f of ['resource', 'low', 'high']) assert.ok(v[f], `${v.id}.${f}`);
  assert.deepEqual(t.views.map(v => v.id), ['standard', 'water', 'food', 'light']);
});

test('#27 heat-map runs low to high across an attribute range', () => {
  const type = { max: { moisture: 100 } };
  assert.equal(share({ moisture: 0 }, 'moisture', type), 0);
  assert.equal(share({ moisture: 100 }, 'moisture', type), 1);
  assert.equal(share({ light: 0.5 }, 'light', type), 0.5);
  assert.equal(mix('#000000', '#ffffff', 0), 'rgb(0,0,0)');
  assert.equal(mix('#000000', '#ffffff', 1), 'rgb(255,255,255)');
});
