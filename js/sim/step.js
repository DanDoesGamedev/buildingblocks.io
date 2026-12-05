// One sim tick: advance the tick, then run each rule (system) in this order.
// New rules get their own module and a place in SYSTEMS, not code in step().
import { lightSystem } from './daynight.js';
import { resourceSystem, healthSystem, growthSystem, lifecycleSystem } from './plants.js';
import { produceSystem, seedSystem } from './seeds.js';
import { regenSystem, transitionSystem } from './tiles.js';
import { guardSystem } from './opening.js';
import { scoreSystem } from './score.js';
import { collapseSystem } from './collapse.js';
import { ageSystem } from './blocks.js';
import { eventSystem } from './events.js';
import { creatureSystem } from './creatures.js';
import { decaySystem } from './decay.js';

export const SYSTEMS = [
  lightSystem, ageSystem, resourceSystem, healthSystem, growthSystem, lifecycleSystem, produceSystem, seedSystem, regenSystem, transitionSystem,
  creatureSystem, decaySystem, eventSystem, guardSystem, scoreSystem, collapseSystem,
];

// A collapsed world is finished: it no longer ticks.
export function step(world) {
  if (world.collapsed) return;
  world.tick++;
  for (const system of SYSTEMS) system(world);
}
