import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock } from '../js/sim/blocks.js';
import { growthSystem, temperatureMult } from '../js/sim/plants.js';
import { lightSystem, phaseAt } from '../js/sim/daynight.js';
import { stageOf } from '../js/sim/stages.js';

test('#39 tile temperature follows the phase; night is very cold, day is warm', () => {
  const w = createWorld(loadData(), 1);
  const t = w.data.tunables;
  const at = id => { w.tick = [...Array(t.ticks_per_day).keys()].find(k => phaseAt(k, t).id === id); lightSystem(w); return w.grid[0].temperature; };
  assert.equal(stageOf(w, 'temperature', at('night')).id, 'very_cold');
  assert.equal(stageOf(w, 'temperature', at('day')).id, 'warm');
});

test('#39 night slows growth: same shrub, same needs, less progress per tick', () => {
  const progressIn = phaseId => {
    const w = createWorld(loadData(), 1);
    const t = w.data.tunables;
    w.tick = [...Array(t.ticks_per_day).keys()].find(k => phaseAt(k, t).id === phaseId);
    lightSystem(w);
    const s = addBlock(w, 'shrub', 3, 3);
    for (const k in s.res) s.res[k] = 100;
    growthSystem(w);
    return s.progress;
  };
  const day = progressIn('day');
  const night = progressIn('night');
  assert.ok(night < day, `night ${night} vs day ${day}`);
  const row = loadData().blocks.find(r => r.id === 'shrub');
  assert.ok(Math.abs(night / day - row.temperature.outside_mult) < 1e-9);
});

test('#39 rows without a temperature range are unaffected', () => {
  const w = createWorld(loadData(), 1);
  const s = addBlock(w, 'shrub', 1, 1);
  delete w.data.blocks.find(r => r.id === 'shrub').temperature;
  tileAt(w, 1, 1).temperature = -20;
  assert.equal(temperatureMult(w, s), 1);
});
