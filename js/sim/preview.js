// #40 Drop preview: how well would tile (x, y) suit this block? One entry per need, ok or not.
// Plants: a tile-fed resource is ok when the tile attribute is at least the row's growth.base;
// light is ok unless the tile is shaded. Seeds: their sprout_needs, with light judged by the
// brightest phase of the day (it will come). Each entry names the resource it feeds, for badges.
import { tileAt, tileType } from './world.js';
import { blockRow, canPlace } from './blocks.js';
import { check } from './conditions.js';

export function previewNeeds(world, block, x, y) {
  const tile = tileAt(world, x, y);
  if (!tile || !canPlace(world, block.id, x, y, block)) return null;
  const row = blockRow(world, block.id);
  const shaded = check(world, tile, 'shaded', true) && blockRow(world, block.id).shades !== true;
  const out = [];
  if (row.resources) {
    const base = row.growth?.base ?? 0;
    for (const [res, spec] of Object.entries(row.resources)) {
      const ok = spec.gain_from === 'light' ? !shaded : tile[spec.gain_from.replace(/^tile\./, '')] >= base;
      out.push({ resource: res, ok });
    }
  } else if (row.sprout_needs) {
    const into = blockRow(world, row.sprouts_into);
    const maxLight = Math.max(...world.data.tunables.day_phases.map(p => p.light));
    for (const [need, min] of Object.entries(row.sprout_needs)) {
      const ok = need === 'light' ? maxLight >= min : tile[need.replace(/^tile\./, '')] >= min;
      const res = Object.entries(into?.resources ?? {}).find(([, s]) => s.gain_from === need)?.[0] ?? need;
      out.push({ resource: res, ok });
    }
  }
  const bonus = tileType(world, tile).growth_mult ?? 1;
  return { needs: out, bonus };
}
