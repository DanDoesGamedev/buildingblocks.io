// Plant rules. Each export ending in System runs once per tick (see step.js).
import { clamp, tileAt } from './world.js';
import { blockRow, allBlocks, removeBlock } from './blocks.js';

// Where a resource's gain comes from: "light" or "tile.<attribute>".
function sourceOf(spec) {
  return spec.gain_from === 'light' ? { light: true } : { attr: spec.gain_from.replace(/^tile\./, '') };
}

// #19 Resources. Gain first (the plant takes from its tile), then drain.
// Light is free; tile gains cost the tile `tile_cost` and scale down when the tile has less than that.
// A full resource takes nothing, so a full plant does not drain its tile.
export function resourceSystem(world) {
  for (const block of allBlocks(world)) {
    if (!block.res) continue;
    const row = blockRow(world, block.id);
    const tile = tileAt(world, block.x, block.y);
    for (const [k, spec] of Object.entries(row.resources)) {
      let v = block.res[k];
      if (v < spec.max) {
        const src = sourceOf(spec);
        if (src.light) {
          v += spec.gain * tile.light;
        } else {
          const take = Math.min(spec.tile_cost, tile[src.attr]);
          tile[src.attr] -= take;
          v += spec.gain * (take / spec.tile_cost);
        }
      }
      block.res[k] = clamp(v - spec.drain, 0, spec.max);
    }
  }
}

// #20 Health. Falls while any resource is empty; recovers while none are.
// At 0 the plant dies: it is removed and a 'death' event is queued for other rules and effects.
export function healthSystem(world) {
  const t = world.data.tunables;
  for (const block of allBlocks(world)) {
    if (block.health === undefined || !block.res) continue;
    const row = blockRow(world, block.id);
    const starving = Object.values(block.res).some(v => v <= 0);
    const delta = starving ? -t.health_loss_per_tick : t.health_gain_per_tick;
    block.health = clamp(block.health + delta, 0, row.max_health);
    if (block.health <= 0) kill(world, block);
  }
}

export function kill(world, block) {
  removeBlock(world, block);
  world.events.push({ type: 'death', tick: world.tick, id: block.id, x: block.x, y: block.y });
}
