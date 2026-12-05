// One sim tick: advance the tick, then run each rule (system) in this order.
// New rules get their own module and a place in SYSTEMS, not code in step().
import { lightSystem } from './daynight.js';
import { resourceSystem, healthSystem, growthSystem } from './plants.js';
import { produceSystem, seedSystem } from './seeds.js';
import { regenSystem } from './tiles.js';
import { guardSystem } from './opening.js';
import { scoreSystem } from './score.js';

export const SYSTEMS = [lightSystem, resourceSystem, healthSystem, growthSystem, produceSystem, seedSystem, regenSystem, guardSystem, scoreSystem];

export function step(world) {
  world.tick++;
  for (const system of SYSTEMS) system(world);
}
