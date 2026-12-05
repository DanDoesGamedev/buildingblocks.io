import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { step } from '../js/sim/step.js';
import { newGame } from '../js/sim/opening.js';
import { infoFields } from '../js/ui/infobar.js';
import { phaseAt } from '../js/sim/daynight.js';

test('#28 info bar matches sim state', () => {
  const world = newGame(loadData(), 4);
  const t = world.data.tunables;
  for (let i = 0; i < 100; i++) step(world);
  const f = infoFields(world, 2);
  assert.equal(f.phase, phaseAt(world.tick, t).id);
  assert.equal(f.day, `Day 1 / ${t.target_days}`);
  assert.equal(f.speed, '2×');
  assert.equal(infoFields(world, 0).speed, 'Paused');
  assert.equal(f.plants, [...world.blocks.values()].filter(b => b.category === 'plant').length);
});

test('#28 reaching target_days fires one goal event, then the day shows sandbox', () => {
  const data = loadData();
  data.tunables.target_days = 2;
  const world = newGame(data, 4);
  while (world.tick < 2 * data.tunables.ticks_per_day + 5) step(world);
  assert.equal(world.events.filter(e => e.type === 'goal').length, 1);
  assert.equal(world.goalTick, 2 * data.tunables.ticks_per_day);
  assert.equal(infoFields(world, 1).day, 'Day 3 · sandbox');
  assert.ok(world.peakPlants >= 1);
});
