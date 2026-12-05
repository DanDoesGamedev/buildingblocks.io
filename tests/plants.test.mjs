import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock, blockAt } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { resourceSystem, healthSystem, needLevel, criticalNeeds } from '../js/sim/plants.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

// A world with no other blocks; tile attributes set by hand.
function setup(attrs = { moisture: 80, nutrients: 80, light: 1 }) {
  const world = createWorld(loadData(), 5);
  const tile = tileAt(world, 4, 4);
  Object.assign(tile, attrs);
  const shrub = addBlock(world, 'shrub', 4, 4);
  const row = world.data.blocks.find(r => r.id === 'shrub');
  return { world, tile, shrub, row };
}

test('#19 one tick: each resource gains then drains at its blocks.json rate', () => {
  const { world, tile, shrub, row } = setup();
  const R = row.resources;
  resourceSystem(world);
  close(shrub.res.energy, R.energy.start + R.energy.gain * 1 - R.energy.drain);
  close(shrub.res.water, R.water.start + R.water.gain - R.water.drain);
  close(shrub.res.food, R.food.start + R.food.gain - R.food.drain);
  close(tile.moisture, 80 - R.water.tile_cost);
  close(tile.nutrients, 80 - R.food.tile_cost);
});

test('#19 no light: energy only drains', () => {
  const { world, shrub, row } = setup({ moisture: 80, nutrients: 80, light: 0 });
  resourceSystem(world);
  close(shrub.res.energy, row.resources.energy.start - row.resources.energy.drain);
});

test('#19 a shrub left on one tile slowly depletes it', () => {
  const { world, tile, row } = setup({ moisture: 60, nutrients: 50 });
  delete row.growth.lifecycle; // resources only: no old-age death (#33) during the run
  for (let i = 0; i < 2000; i++) step(world);
  assert.ok(tile.moisture < 60 - 5, `moisture ${tile.moisture}`);
  assert.ok(tile.nutrients < 50 - 5, `nutrients ${tile.nutrients}`);
  assert.ok(blockAt(world, 4, 4), 'still there');
});

// Data with a single always-on phase, e.g. permanent night (light 0) or permanent day (light 1).
function oneLightData(light) {
  const data = loadData();
  data.tunables.day_phases = [{ id: light ? 'day' : 'night', share: 1, light }];
  return data;
}

test('#20 a shrub in permanent night dies and is removed', () => {
  const world = createWorld(oneLightData(0), 5);
  Object.assign(tileAt(world, 4, 4), { moisture: 90, nutrients: 90 });
  addBlock(world, 'shrub', 4, 4);
  let ticks = 0;
  while (blockAt(world, 4, 4) && ticks < 5000) { step(world); ticks++; }
  assert.equal(blockAt(world, 4, 4), null, 'dead and gone');
  assert.ok(world.events.some(e => e.type === 'death' && e.x === 4 && e.y === 4));
});

test('#20 a hurt shrub on a rich tile in daylight recovers', () => {
  const world = createWorld(oneLightData(1), 5);
  Object.assign(tileAt(world, 4, 4), { moisture: 90, nutrients: 90 });
  const shrub = addBlock(world, 'shrub', 4, 4);
  shrub.health = 40;
  for (let i = 0; i < 100; i++) step(world);
  assert.ok(shrub.health > 40, `health ${shrub.health}`);
});

const fill = (shrub, row) => { for (const k in row.resources) shrub.res[k] = row.resources[k].max; };

test('#21 seedling becomes shrub after its tier ticks at optimal needs', () => {
  const { world, shrub, row } = setup();
  delete world.tileTypes.soil.flip_to; // base growth rate: no grass bonus (#37)
  delete row.temperature; // ...and no cold-night slowdown (#39)
  const ticks = row.growth.tiers[0].ticks;
  for (let i = 0; i < ticks - 1; i++) { fill(shrub, row); step(world); }
  assert.equal(shrub.tier, 0);
  fill(shrub, row); step(world);
  assert.equal(shrub.tier, 1);
  assert.equal(row.growth.tiers[shrub.tier].id, 'shrub');
});

test('#21 no growth below base; health holds between min and base, falls below min', () => {
  const { world, shrub, row } = setup();
  const g = row.growth;
  const setNeed = pct => { for (const k in row.resources) shrub.res[k] = (row.resources[k].max * pct) / 100; };
  shrub.health = 50;
  setNeed((g.min + g.base) / 2);
  assert.ok(needLevel(world, shrub) > g.min && needLevel(world, shrub) < g.base);
  healthSystem(world);
  assert.equal(shrub.health, 50, 'holds');
  const before = shrub.progress;
  setNeed(g.base - 1); step(world);
  assert.equal(shrub.progress, before, 'no growth below base');
  setNeed(g.min - 1); healthSystem(world);
  assert.ok(shrub.health < 50, 'falls below min');
});

test('#25 critical needs name each resource below min, and only those', () => {
  const { world, shrub, row } = setup();
  assert.deepEqual(criticalNeeds(world, shrub), []);
  shrub.res.water = 0;
  shrub.res.food = (row.resources.food.max * (row.growth.min - 1)) / 100;
  assert.deepEqual(criticalNeeds(world, shrub).sort(), ['food', 'water']);
});

test('#33 old shrubs seed, go stagnant (no seeding, no recovery), then die of age', () => {
  const data = loadData();
  data.tunables.day_phases = [{ id: 'day', share: 1, light: 1 }];
  const world = createWorld(data, 5);
  for (const t of world.grid) Object.assign(t, { moisture: 0, nutrients: 0 }); // seeds will not sprout
  const shrub = addBlock(world, 'shrub', 8, 6);
  const row = world.data.blocks.find(r => r.id === 'shrub');
  const life = row.growth.lifecycle;
  shrub.tier = row.growth.tiers.length - 1;
  const seeds = () => world.events.filter(e => e.type === 'produce').length;
  let ticks = 0;
  while (shrub.phase !== 'stagnant') { fill(shrub, row); step(world); ticks++; }
  const seededWhileReproducing = seeds();
  assert.ok(seededWhileReproducing > 0, 'seeded');
  shrub.health = 50;
  life.cycles = 1; // this test is about one round; #34 covers several
  while (blockAt(world, 8, 6) === shrub) { fill(shrub, row); step(world); ticks++; }
  assert.equal(seeds(), seededWhileReproducing, 'no seeds while stagnant');
  assert.ok(shrub.health <= 50, 'no recovery while stagnant');
  assert.equal(ticks, (life.reproduce_ticks + life.stagnant_ticks) * (life.cycles ?? 1) + 1);
  assert.ok(world.events.some(e => e.type === 'death' && e.cause === 'age'));
});

test('#34 a 2-cycle plant seeds twice (once per reproduce phase), then dies', () => {
  const data = loadData();
  data.tunables.day_phases = [{ id: 'day', share: 1, light: 1 }];
  const row = data.blocks.find(r => r.id === 'shrub');
  const tier = row.growth.tiers.at(-1);
  row.growth.lifecycle = { reproduce_ticks: 100, stagnant_ticks: 50, cycles: 2 };
  tier.produces.every_ticks = 100;
  const world = createWorld(data, 5);
  for (const t of world.grid) Object.assign(t, { moisture: 0, nutrients: 0 });
  const shrub = addBlock(world, 'shrub', 8, 6);
  shrub.tier = row.growth.tiers.length - 1;
  while (blockAt(world, 8, 6) === shrub) { fill(shrub, row); step(world); }
  assert.equal(world.events.filter(e => e.type === 'produce').length, 2);
  assert.equal(world.events.filter(e => e.type === 'phase' && e.phase === 'reproduce').length, 2);
});
