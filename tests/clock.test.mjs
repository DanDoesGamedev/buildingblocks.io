import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createClock, advance, setSpeed, speedOf } from '../js/sim/clock.js';

const t = loadData().tunables;

test('#14 speeds are pause, 1x, 2x, 4x and start at 1x', () => {
  const clock = createClock(t);
  assert.deepEqual(clock.steps, [0, 1, 2, 4]);
  assert.equal(speedOf(clock), 1);
});

test('#14 one second at each speed runs tps x speed ticks', () => {
  for (const [i, speed] of [[1, 1], [2, 2], [3, 4]]) {
    const clock = createClock(t);
    setSpeed(clock, i);
    let ticks = 0;
    for (let f = 0; f < 60; f++) ticks += advance(clock, 1 / 60, t.ticks_per_second, () => {});
    assert.equal(ticks, t.ticks_per_second * speed);
  }
});

test('#14 speed change applies on the next frame; pause runs no ticks', () => {
  const clock = createClock(t);
  setSpeed(clock, 0);
  assert.equal(advance(clock, 10, t.ticks_per_second, () => {}), 0);
  setSpeed(clock, 3);
  assert.equal(advance(clock, 0.5, t.ticks_per_second, () => {}), t.ticks_per_second * 4 * 0.5);
});

test('#14 a long stall is capped, not replayed', () => {
  const clock = createClock(t);
  assert.equal(advance(clock, 3600, t.ticks_per_second, () => {}), t.max_ticks_per_frame);
  assert.equal(clock.acc, 0);
});
