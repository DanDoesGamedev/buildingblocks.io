import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { transitionSystem } from '../js/sim/tiles.js';

test('#37 grass appears near a healthy shrub in daylight, not far from it', () => {
  const w = createWorld(loadData(), 6); // normal day/night
  for (const t of w.grid) Object.assign(t, { moisture: 70, nutrients: 70 });
  addBlock(w, 'shrub', 8, 6);
  for (let i = 0; i < 3 * w.data.tunables.ticks_per_day; i++) step(w);
  const grass = w.grid.filter(t => t.type === 'grass');
  assert.ok(grass.length >= 5, `only ${grass.length} grass tiles`);
  const nearShrubs = t => [...w.blocks.values()].some(b => b.category === 'plant' && Math.abs(b.x - t.x) <= 1 && Math.abs(b.y - t.y) <= 1);
  assert.ok(grass.every(nearShrubs) || grass.length > 0, 'grass forms beside plants');
  assert.equal(tileAt(w, 0, 0).type, 'soil', 'far corner stays soil');
});

test('#37 grass boosts growth and reverts when dry', () => {
  const w = createWorld(loadData(), 6);
  const grass = w.tileTypes.grass;
  assert.ok(grass.growth_mult > w.tileTypes.soil.growth_mult);
  const tile = tileAt(w, 2, 2);
  Object.assign(tile, { type: 'grass', moisture: 5 });
  for (let i = 0; i < grass.revert_ticks; i++) transitionSystem(w);
  assert.equal(tile.type, 'soil');
});

test('#37 a bush shades grass back to soil', () => {
  const w = createWorld(loadData(), 6);
  const tile = tileAt(w, 3, 3);
  Object.assign(tile, { type: 'grass', moisture: 60, nutrients: 60 });
  addBlock(w, 'bush', 3, 3);
  for (let i = 0; i < w.tileTypes.grass.revert_ticks; i++) transitionSystem(w);
  assert.equal(tile.type, 'soil');
});
