import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { capOf, spawnCreature, creatureSystem } from '../js/sim/creatures.js';

const beetle = {
  id: 'test_beetle', name: 'Beetle', colour: '#222222', size: 0.3, schedule: 'diurnal',
  spawn_needs: { moisture: { min: 20 } }, stay_needs: { moisture: { min: 20 } },
  cap: { per_tiles: 48 }, spawn_mtth: 20, despawn_ticks: 30, move_ticks: 5, lifespan_ticks: 5000, decay_nutrients: 4,
};

function world(rows = [beetle]) {
  const data = loadData();
  data.creatures = rows;
  data.tunables.day_phases = [{ id: 'day', share: 1, light: 1, temperature: 20 }];
  const w = createWorld(data, 12);
  for (const t of w.grid) Object.assign(t, { moisture: 60, nutrients: 60 });
  return w;
}

test('#42 a creature row with no code spawns (up to its cap) and wanders', () => {
  const w = world();
  for (let i = 0; i < 2000; i++) step(w);
  assert.equal(w.creatures.length, capOf(w, beetle), 'filled to cap');
  assert.equal(capOf(w, beetle), 4);
  const c = w.creatures[0];
  const path = new Set();
  for (let i = 0; i < 200; i++) { step(w); path.add(`${c.x},${c.y}`); }
  assert.ok(path.size >= 4, `visited ${path.size} tiles`);
});

test('#42 schedule: a nocturnal row never spawns in permanent day', () => {
  const w = world([{ ...beetle, schedule: 'nocturnal' }]);
  for (let i = 0; i < 2000; i++) step(w);
  assert.equal(w.creatures.length, 0);
});

test('#42 slow despawn when needs lapse; passes only passable tiles', () => {
  const w = world();
  const c = spawnCreature(w, 'test_beetle', 5, 5);
  for (const t of w.grid) t.moisture = 0;
  w.data.creatures[0].spawn_mtth = 1e12;
  for (let i = 0; i < beetle.despawn_ticks - 1; i++) creatureSystem(w);
  assert.ok(w.creatures.includes(c), 'not yet');
  creatureSystem(w);
  assert.ok(!w.creatures.includes(c), 'left');
  const boxed = spawnCreature(w, 'test_beetle', 0, 0);
  for (const t of w.grid) t.moisture = 60;
  addBlock(w, 'bush', 1, 0); addBlock(w, 'bush', 0, 1);
  for (let i = 0; i < 50; i++) creatureSystem(w);
  assert.deepEqual([boxed.x, boxed.y], [0, 0], 'bushes block movement');
});

test('#42 death of age adds decay; cap can be per block', () => {
  const w = world([{ ...beetle, lifespan_ticks: 3, cap: { per_block: 'shrub', count: 2 } }]);
  assert.equal(capOf(w, w.data.creatures[0]), 0);
  addBlock(w, 'shrub', 1, 1); addBlock(w, 'shrub', 2, 1);
  assert.equal(capOf(w, w.data.creatures[0]), 1);
  w.data.creatures[0].spawn_mtth = 1e12;
  spawnCreature(w, 'test_beetle', 8, 8);
  const before = tileAt(w, 8, 8).nutrients;
  for (let i = 0; i < 3; i++) creatureSystem(w);
  assert.equal(w.creatures.length, 0);
  assert.ok(tileAt(w, 8, 8).nutrients > before || tileAt(w, 8, 8).nutrients === 100);
});
