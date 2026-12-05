import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld } from '../js/sim/world.js';
import { step } from '../js/sim/step.js';
import { phaseAt, dayOf } from '../js/sim/daynight.js';

const data = loadData();
const t = data.tunables;

test('#16 a full day cycles through every phase in ticks_per_day', () => {
  const seen = [];
  for (let tick = 0; tick < t.ticks_per_day; tick++) {
    const id = phaseAt(tick, t).id;
    if (seen.at(-1) !== id) seen.push(id);
  }
  assert.deepEqual(seen, t.day_phases.map(p => p.id));
  assert.equal(phaseAt(t.ticks_per_day, t).id, t.day_phases[0].id);
  assert.equal(dayOf(0, t), 1);
  assert.equal(dayOf(t.ticks_per_day, t), 2);
});

test('#16 tile light follows the phase; night light is 0', () => {
  const world = createWorld(data, 3);
  assert.equal(world.grid[0].light, t.day_phases[0].light, 'light is set at tick 0');
  const nightStart = Math.ceil(t.ticks_per_day * (1 - t.day_phases.at(-1).share));
  while (world.tick < nightStart) step(world);
  assert.equal(phaseAt(world.tick, t).id, 'night');
  for (const tile of world.grid) assert.equal(tile.light, 0);
});
