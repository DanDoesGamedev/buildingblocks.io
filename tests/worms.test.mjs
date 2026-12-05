import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock, moveBlock } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { kill } from '../js/sim/plants.js';
import { spawnCreature, creatureSystem } from '../js/sim/creatures.js';
import { decaySystem } from '../js/sim/decay.js';

test('#43 dead plants on worm tiles decay faster', () => {
  const data = loadData();
  const w = createWorld(data, 3);
  for (const t of w.grid) Object.assign(t, { nutrients: 0 });
  kill(w, addBlock(w, 'shrub', 2, 2));
  kill(w, addBlock(w, 'shrub', 6, 6));
  spawnCreature(w, 'core_worm', 6, 6);
  for (let i = 0; i < 100; i++) decaySystem(w);
  const plain = tileAt(w, 2, 2).nutrients;
  const wormed = tileAt(w, 6, 6).nutrients;
  const mult = data.creatures.find(r => r.id === 'core_worm').decay_mult;
  assert.ok(Math.abs(wormed - plain * mult) < 1e-6, `plain ${plain}, wormed ${wormed}`);
});

test('#43 worms are nocturnal, spawn on wet tiles and leave dry ones', () => {
  const w = createWorld(loadData(), 3);
  for (const t of w.grid) Object.assign(t, { moisture: 80 });
  for (let i = 0; i < 3 * w.data.tunables.ticks_per_day; i++) step(w);
  const worms = w.creatures.filter(c => c.id === 'core_worm');
  assert.ok(worms.length > 0, 'worms came out');
  for (const t of w.grid) t.moisture = 5;
  w.data.creatures.forEach(r => { r.spawn_mtth = 1e12; });
  for (let i = 0; i < 200; i++) creatureSystem(w);
  assert.equal(w.creatures.length, 0, 'all left the dry garden');
});

test('#43 worms move with a dragged block; star worm is rare and glows', () => {
  const data = loadData();
  const w = createWorld(data, 3);
  const shrub = addBlock(w, 'shrub', 4, 4);
  const worm = spawnCreature(w, 'core_worm', 4, 4);
  const other = spawnCreature(w, 'core_worm', 5, 5);
  assert.ok(moveBlock(w, shrub, 9, 9));
  assert.deepEqual([worm.x, worm.y], [9, 9]);
  assert.deepEqual([other.x, other.y], [5, 5]);
  const star = data.creatures.find(r => r.id === 'star_worm');
  const core = data.creatures.find(r => r.id === 'core_worm');
  assert.ok(star.glow && star.spawn_mtth > core.spawn_mtth * 10 && star.cap.per_tiles > core.cap.per_tiles);
});
