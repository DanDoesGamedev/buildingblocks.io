// World state and tile model. Pure: no DOM, so tests can run it headless.
// Tile types come from data/tiles.json; feel constants from data/tunables.json.
import { makeRng } from './rng.js';
import { phaseAt } from './daynight.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createWorld(data, seed = 1) {
  const t = data.tunables;
  const tileTypes = Object.fromEntries(data.tiles.map(r => [r.id, r]));
  const rng = makeRng(seed);
  const width = t.grid_width;
  const height = t.grid_height;
  const type = data.tiles.find(r => r.placeable) ?? data.tiles[0];

  // Patchy start values: one smoothed noise field per attribute, scaled to +/- tile_start_jitter.
  const fields = Object.fromEntries(
    Object.keys(type.start).map(k => [k, patchyNoise(rng, width, height)])
  );

  const grid = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = { x, y, type: type.id, decay: 0, light: phaseAt(0, t).light, temperature: phaseAt(0, t).temperature ?? 15 };
      for (const [k, base] of Object.entries(type.start)) {
        const n = fields[k][y * width + x];
        tile[k] = clamp(base + n * t.tile_start_jitter, 0, type.max[k]);
      }
      grid.push(tile);
    }
  }

  return { data, tileTypes, rng, seed, width, height, grid, tick: 0, events: [], blocks: new Map(), nextUid: 1, creatures: [] };
}

export const inBounds = (world, x, y) => x >= 0 && y >= 0 && x < world.width && y < world.height;

export const tileAt = (world, x, y) => (inBounds(world, x, y) ? world.grid[y * world.width + x] : null);

export const tileType = (world, tile) => world.tileTypes[tile.type];

// Random values, box-blurred so neighbours are similar, then stretched to [-1, 1].
function patchyNoise(rng, w, h) {
  const raw = Array.from({ length: w * h }, () => rng());
  const out = raw.map((_, i) => {
    const x = i % w;
    const y = Math.floor(i / w);
    let sum = 0;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        sum += raw[ny * w + nx];
        n++;
      }
    }
    return sum / n;
  });
  const lo = Math.min(...out);
  const hi = Math.max(...out);
  return out.map(v => (hi > lo ? ((v - lo) / (hi - lo)) * 2 - 1 : 0));
}
