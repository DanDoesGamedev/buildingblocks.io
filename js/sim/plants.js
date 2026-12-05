// Plant rules. Each export ending in System runs once per tick (see step.js).
import { clamp, tileAt, tileType } from './world.js';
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

// Need level: the emptiest resource as a percentage (0-100). The scarcest need limits the plant.
export function needLevel(world, block) {
  const row = blockRow(world, block.id);
  let lowest = 100;
  for (const [k, spec] of Object.entries(row.resources)) lowest = Math.min(lowest, (block.res[k] / spec.max) * 100);
  return lowest;
}

// #25 Critical needs: resources below the row's growth.min (where health starts to fall), or empty.
export function criticalNeeds(world, block) {
  if (!block.res) return [];
  const row = blockRow(world, block.id);
  const min = row.growth?.min ?? 0;
  return Object.entries(row.resources)
    .filter(([k, spec]) => block.res[k] <= 0 || (block.res[k] / spec.max) * 100 < min)
    .map(([k]) => k);
}

// #20 + #21 Health, using the row's growth thresholds when it has them:
//   need below min      -> health falls
//   need min..base      -> health holds
//   need base and above -> health recovers (not while stagnant, #33)
// A row without growth thresholds falls only when a resource is empty.
export function healthSystem(world) {
  const t = world.data.tunables;
  for (const block of allBlocks(world)) {
    if (block.health === undefined || !block.res) continue;
    const row = blockRow(world, block.id);
    const need = needLevel(world, block);
    const min = row.growth?.min ?? 0;
    const base = row.growth?.base ?? 0;
    let delta = 0;
    if (need <= 0 || need < min) delta = -t.health_loss_per_tick;
    else if (need >= base && block.phase !== 'stagnant') delta = t.health_gain_per_tick;
    block.health = clamp(block.health + delta, 0, row.max_health);
    if (block.health <= 0) kill(world, block);
  }
}

// #21 Growth. Rate is 0 below base and rises linearly to 1 at optimal; the tile's growth_mult scales it.
// A tier advances after its `ticks` at full rate. The last tier is the mature form: progress stops there.
export function growthRate(world, block) {
  const g = blockRow(world, block.id).growth;
  const need = needLevel(world, block);
  if (need < g.base) return 0;
  return Math.min(1, (need - g.base) / (g.optimal - g.base));
}

// #39 A row's temperature { min, max, outside_mult }: growth is multiplied by outside_mult
// while the tile is colder than min or warmer than max. No row field: no effect.
export function temperatureMult(world, block) {
  const range = blockRow(world, block.id).temperature;
  if (!range) return 1;
  const v = tileAt(world, block.x, block.y).temperature;
  return v < range.min || v > range.max ? range.outside_mult : 1;
}

export function growthSystem(world) {
  for (const block of allBlocks(world)) {
    const g = blockRow(world, block.id).growth;
    if (!g || !block.res) continue;
    const tier = g.tiers[block.tier];
    const mult = (tileType(world, tileAt(world, block.x, block.y)).growth_mult ?? 1) * temperatureMult(world, block);
    block.progress = Math.min(tier.ticks, block.progress + growthRate(world, block) * mult);
    if (block.progress >= tier.ticks - 1e-9 && block.tier < g.tiers.length - 1) {
      block.tier++;
      block.progress = 0;
      world.events.push({ type: 'grow', tick: world.tick, id: block.id, x: block.x, y: block.y, tier: block.tier, tierId: g.tiers[block.tier].id });
    }
  }
}

// #23 Death: the block is removed and its decay feeds the tile it stood on
// (row.decay_nutrients, else tunables.decay_nutrients_on_death), capped at the tile type's max.
export function kill(world, block, cause = 'starved') {
  removeBlock(world, block);
  const tile = tileAt(world, block.x, block.y);
  const row = blockRow(world, block.id);
  const decay = row.decay_nutrients ?? world.data.tunables.decay_nutrients_on_death;
  tile.nutrients = Math.min(tileType(world, tile).max.nutrients, tile.nutrients + decay);
  world.events.push({ type: 'death', tick: world.tick, id: block.id, x: block.x, y: block.y, cause });
}

// #33 Lifecycle, for rows with growth.lifecycle { reproduce_ticks, stagnant_ticks }:
//   growing   -> until the last growth tier
//   reproduce -> reproduce_ticks: the tier's `produces` rule runs
//   stagnant  -> stagnant_ticks: no reproducing, no health recovery, drains continue
//   then another reproduce/stagnant round while cycles remain (#34), else death from old age.
// Rows without lifecycle stay mature for ever (Tier 1 behaviour).
export function lifecycleSystem(world) {
  for (const block of allBlocks(world)) {
    const g = blockRow(world, block.id).growth;
    const life = g?.lifecycle;
    if (!life) continue;
    if (block.phase === undefined) block.phase = 'growing';
    if (block.phase === 'growing') {
      if (block.tier === g.tiers.length - 1) enterPhase(world, block, 'reproduce');
      continue;
    }
    block.phaseTicks++;
    if (block.phase === 'reproduce' && block.phaseTicks >= life.reproduce_ticks) enterPhase(world, block, 'stagnant');
    else if (block.phase === 'stagnant' && block.phaseTicks >= life.stagnant_ticks) {
      // #34 Activity cycles: lifecycle.cycles reproduce/stagnant rounds (default 1) before old age.
      block.cycle = (block.cycle ?? 1) + 1;
      if (block.cycle <= (life.cycles ?? 1)) enterPhase(world, block, 'reproduce');
      else kill(world, block, 'age');
    }
  }
}

export function enterPhase(world, block, phase) {
  block.phase = phase;
  block.phaseTicks = 0;
  world.events.push({ type: 'phase', tick: world.tick, phase, id: block.id, x: block.x, y: block.y });
}
