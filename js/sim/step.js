// One sim tick. Each rule is a system: (world) => void, run in this order.
// New rules are added to SYSTEMS rather than written into step().
export const SYSTEMS = [];

export function step(world) {
  world.tick++;
  for (const system of SYSTEMS) system(world);
}
