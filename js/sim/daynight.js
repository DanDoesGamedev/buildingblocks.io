// Day/night: tunables.day_phases splits each day (ticks_per_day) into phases by share.
// MVP: every tile's light equals the current phase's light.

// Phase at a tick: { id, light, index }.
export function phaseAt(tick, t) {
  const pos = (tick % t.ticks_per_day) / t.ticks_per_day;
  let edge = 0;
  for (let i = 0; i < t.day_phases.length; i++) {
    edge += t.day_phases[i].share;
    if (pos < edge - 1e-9) return { ...t.day_phases[i], index: i };
  }
  const i = t.day_phases.length - 1;
  return { ...t.day_phases[i], index: i };
}

// Day 1 starts at tick 0.
export const dayOf = (tick, t) => Math.floor(tick / t.ticks_per_day) + 1;

// Sets each tile's light and (#39) base temperature from the current phase.
// Later tiers add proximity (fire) and weather on top of the base temperature.
export function lightSystem(world) {
  const phase = phaseAt(world.tick, world.data.tunables);
  for (const tile of world.grid) {
    tile.light = phase.light;
    tile.temperature = phase.temperature ?? 15;
  }
}
