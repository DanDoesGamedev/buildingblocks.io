// One sim tick: advance the tick, then run each rule (system) in this order.
// New rules get their own module and a place in SYSTEMS, not code in step().
import { lightSystem } from './daynight.js';
import { resourceSystem } from './plants.js';

export const SYSTEMS = [lightSystem, resourceSystem];

export function step(world) {
  world.tick++;
  for (const system of SYSTEMS) system(world);
}
