import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock, allBlocks } from '../js/sim/blocks.js';
import { step } from '../js/sim/step.js';
import { kill } from '../js/sim/plants.js';

function world(rows) {
  const data = loadData();
  data.events = rows;
  data.tunables.day_phases = [{ id: 'day', share: 1, light: 1 }];
  const w = createWorld(data, 21);
  for (const t of w.grid) Object.assign(t, { moisture: 50, nutrients: 50 });
  return w;
}

test('#32 a new plant effect is just a row: tick trigger + add_tile', () => {
  const w = world([{ id: 'litter', block: 'shrub', trigger: { type: 'tick', every: 10 }, effect: { rule: 'add_tile', attr: 'nutrients', amount: 5 } }]);
  addBlock(w, 'shrub', 2, 2);
  const before = tileAt(w, 2, 2).nutrients;
  for (let i = 0; i < 9; i++) step(w);
  assert.equal(w.events.filter(e => e.type === 'hook').length, 0);
  step(w);
  assert.equal(w.events.filter(e => e.hook === 'litter').length, 1);
  assert.ok(tileAt(w, 2, 2).nutrients > before);
});

test('#32 growth_tier and life_phase death triggers', () => {
  const w = world([
    { id: 'bloom', block: 'shrub', trigger: { type: 'growth_tier', tier: 'shrub' }, effect: { rule: 'spawn', block: 'shrub_seed', radius: 1 } },
    { id: 'rot', block: 'shrub', trigger: { type: 'life_phase', phase: 'death' }, effect: { rule: 'add_tile', attr: 'moisture', amount: 20 } },
  ]);
  const s = addBlock(w, 'shrub', 5, 5);
  s.progress = w.data.blocks[0].growth.tiers[0].ticks; // reaches the next tier this tick
  step(w);
  assert.equal(allBlocks(w).filter(b => b.id === 'shrub_seed').length, 1, 'bloom spawned a seed');
  const m = tileAt(w, 5, 5).moisture;
  s.health = 0.1; for (const k in s.res) s.res[k] = 0;
  step(w);
  assert.ok(w.events.some(e => e.hook === 'rot'));
  assert.ok(tileAt(w, 5, 5).moisture > m - 1);
});

test('#32 mtth fires about once per mean time, deterministically', () => {
  const rows = [{ id: 'm', block: 'stone', trigger: { type: 'mtth', ticks: 50 }, effect: { rule: 'add_tile', attr: 'nutrients', amount: 0 } }];
  const count = () => {
    const w = world(rows);
    w.data.blocks.push({ id: 'stone', name: 'Stone', category: 'rock', colour: '#888888', placeable_on: ['soil'] });
    addBlock(w, 'stone', 1, 1); for (let i = 0; i < 5000; i++) step(w); return w.events.filter(e => e.hook === 'm').length; };
  const n = count();
  assert.ok(n > 60 && n < 140, `fired ${n} times, expected ~100`);
  assert.equal(count(), n, 'same seed, same result');
});

test('#32 an unknown effect rule fails loudly', () => {
  const w = world([{ id: 'bad', block: 'shrub', trigger: { type: 'tick', every: 1 }, effect: { rule: 'nope' } }]);
  addBlock(w, 'shrub', 1, 1);
  assert.throws(() => step(w), /unknown effect rule "nope"/);
});
