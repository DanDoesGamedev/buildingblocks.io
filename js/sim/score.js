// Score and goal. The first build has a days-survived target (tunables.target_days);
// once reached the game keeps going as a sandbox. Peak plants is tracked for the summary.
import { countCategory } from './opening.js';

// Records the tick the target was reached (once) and the most plants alive at any tick.
export function scoreSystem(world) {
  const t = world.data.tunables;
  world.peakPlants = Math.max(world.peakPlants ?? 0, countCategory(world, 'plant'));
  if (world.goalTick === undefined && world.tick >= t.target_days * t.ticks_per_day) {
    world.goalTick = world.tick;
    world.events.push({ type: 'goal', tick: world.tick });
  }
}

export const daysSurvived = world => Math.floor(world.tick / world.data.tunables.ticks_per_day);
