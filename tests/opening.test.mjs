import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { tileAt } from '../js/sim/world.js';
import { allBlocks, blockAt } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { newGame, bestTile, countCategory } from '../js/sim/opening.js';
import { kill } from '../js/sim/plants.js';

test('#24 a new game starts with one shrub on the most fertile tile', () => {
  const world = newGame(loadData(), 11);
  const blocks = allBlocks(world);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].id, 'shrub');
  const fert = t => t.moisture + t.nutrients;
  const here = fert(tileAt(world, blocks[0].x, blocks[0].y));
  for (const tile of world.grid) assert.ok(fert(tile) <= here + 1e-9);
});

test('#24 a new game with no input is playable for at least one day (50 seeds)', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const world = newGame(loadData(), seed);
    for (let i = 0; i < world.data.tunables.ticks_per_day; i++) step(world);
    assert.ok(countCategory(world, 'plant') > 0, `seed ${seed}: no plants after a day`);
  }
});

test('#24 total loss spawns one guaranteed starter, once', () => {
  const world = newGame(loadData(), 3);
  for (const b of allBlocks(world)) kill(world, b);
  step(world);
  assert.equal(countCategory(world, 'plant'), 1, 'guard fired');
  assert.ok(world.events.some(e => e.type === 'guard'));
  for (const b of allBlocks(world)) kill(world, b);
  step(world);
  assert.equal(countCategory(world, 'plant'), 0, 'not a second time');
});
