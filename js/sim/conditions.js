// Shared condition format for data rows (tile flips, creature needs, ...):
//   { "<tile attribute>": { "min": n, "max": n, "stage": [ids] }, "near_plant": true, "shaded": true }
// Attribute rules may give min, max and/or stage (one of the listed stage ids, #38). allMet = every entry holds; anyMet = at least one does.
import { blockAt, blockRow } from './blocks.js';
import { stageOf } from './stages.js';

const SPECIAL = {
  // A plant on this tile or one of its 8 neighbours.
  near_plant(world, tile, want) {
    let found = false;
    for (let dy = -1; dy <= 1 && !found; dy++) {
      for (let dx = -1; dx <= 1 && !found; dx++) {
        const b = blockAt(world, tile.x + dx, tile.y + dy);
        if (b && b.category === 'plant') found = true;
      }
    }
    return found === want;
  },
  // A block whose row `shades` stands on this tile.
  shaded(world, tile, want) {
    const b = blockAt(world, tile.x, tile.y);
    return Boolean(b && blockRow(world, b.id).shades) === want;
  },
};

export function check(world, tile, key, rule) {
  if (SPECIAL[key]) return SPECIAL[key](world, tile, rule);
  const v = tile[key];
  if (v === undefined) throw new Error(`Unknown condition "${key}"`);
  if (rule.stage && !rule.stage.includes(stageOf(world, key, v)?.id)) return false;
  return (rule.min === undefined || v >= rule.min) && (rule.max === undefined || v <= rule.max);
}

export const allMet = (world, tile, conds = {}) => Object.entries(conds).every(([k, r]) => check(world, tile, k, r));
export const anyMet = (world, tile, conds = {}) => Object.entries(conds).some(([k, r]) => check(world, tile, k, r));
