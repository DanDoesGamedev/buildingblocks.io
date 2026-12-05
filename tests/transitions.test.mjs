import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { transitionSystem } from '../js/sim/tiles.js';
import { allMet, anyMet } from '../js/sim/conditions.js';
import { addBlock } from '../js/sim/blocks.js';

// Scripted rows: soil -> mud when wet; mud -> soil when dry.
function world() {
  const data = loadData();
  Object.assign(data.tiles[0], { flip_to: 'mud', flip_needs: { moisture: { min: 80 } }, flip_ticks: 10, flip_spend: { moisture: 20 } });
  data.tiles.push({ id: 'mud', name: 'Mud', colour: '#3b2a20', start: { moisture: 70, nutrients: 50 }, max: { moisture: 100, nutrients: 100 },
    growth_mult: 0.5, placeable: true, reverts_to: 'soil', reverts_when: { moisture: { max: 30 } }, revert_ticks: 5 });
  data.tunables.tile_flip_cooldown = 7;
  return createWorld(data, 1);
}

test('#36 soil flips after flip_ticks of its condition, pays flip_spend, then cools down', () => {
  const w = world();
  const tile = tileAt(w, 0, 0);
  tile.moisture = 90;
  for (let i = 0; i < 9; i++) transitionSystem(w);
  assert.equal(tile.type, 'soil');
  transitionSystem(w);
  assert.equal(tile.type, 'mud');
  assert.equal(tile.moisture, 70);
  assert.equal(tile.cooldown, 7);
  tile.moisture = 10;
  for (let i = 0; i < 7; i++) transitionSystem(w);
  assert.equal(tile.type, 'mud', 'cooling down');
  for (let i = 0; i < 5; i++) transitionSystem(w);
  assert.equal(tile.type, 'soil', 'reverted');
  assert.ok(w.events.some(e => e.type === 'flip' && e.to === 'soil'));
});

test('#36 the counter falls when the condition lapses, so flickers do not flip', () => {
  const w = world();
  const tile = tileAt(w, 1, 1);
  for (let i = 0; i < 100; i++) { tile.moisture = i % 2 ? 90 : 50; transitionSystem(w); }
  assert.equal(tile.type, 'soil');
});

test('#36 conditions: min/max, near_plant, shaded, any vs all', () => {
  const w = createWorld(loadData(), 1);
  const tile = tileAt(w, 4, 4);
  Object.assign(tile, { moisture: 50, nutrients: 10 });
  assert.equal(allMet(w, tile, { moisture: { min: 40, max: 60 }, nutrients: { min: 20 } }), false);
  assert.equal(anyMet(w, tile, { moisture: { min: 40, max: 60 }, nutrients: { min: 20 } }), true);
  assert.equal(allMet(w, tile, { near_plant: true }), false);
  addBlock(w, 'shrub', 5, 5);
  assert.equal(allMet(w, tile, { near_plant: true }), true);
  addBlock(w, 'bush', 4, 4);
  assert.equal(allMet(w, tile, { shaded: true }), true);
  assert.throws(() => allMet(w, tile, { wibble: { min: 1 } }), /Unknown condition/);
});
