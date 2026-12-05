// Fixed-step clock: turns real time into whole sim ticks at ticks_per_second x speed.
// Pure (no DOM) so the step count can be tested.
// Float sums of frame times land just under whole numbers (0.9999...); count those as a tick.
const EPSILON = 1e-6;

export function createClock(t) {
  return { steps: t.speed_steps, speedIndex: 1, acc: 0, maxStepsPerFrame: t.max_ticks_per_frame };
}

export const speedOf = clock => clock.steps[clock.speedIndex];

export function setSpeed(clock, index) {
  if (index < 0 || index >= clock.steps.length) return;
  clock.speedIndex = index;
  if (speedOf(clock) === 0) clock.acc = 0;
}

// Runs step() as many times as the elapsed time allows; returns how many ran.
// Paused (speed 0) runs nothing. A long stall (tab hidden) is capped, not replayed.
export function advance(clock, dtSeconds, ticksPerSecond, step) {
  clock.acc += dtSeconds * ticksPerSecond * speedOf(clock);
  let n = 0;
  while (clock.acc >= 1 - EPSILON && n < clock.maxStepsPerFrame) {
    step();
    clock.acc -= 1;
    n++;
  }
  if (n === clock.maxStepsPerFrame) clock.acc = 0;
  else if (clock.acc < 0) clock.acc = 0;
  return n;
}
