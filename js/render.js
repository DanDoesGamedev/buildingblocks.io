// Draws the world. Reads state; never changes it.
import { tileType } from './sim/world.js';
import { phaseAt } from './sim/daynight.js';

// Lighten (f > 0) or darken (f < 0) a #rrggbb colour.
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => {
    const c = (n >> s) & 255;
    return Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f));
  };
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export function render(ctx, world, cam, view) {
  const t = world.data.tunables;
  const size = t.tile_size_px;
  const dpr = view.dpr;

  // Ease the drawn light toward the sim's phase light so phase changes fade.
  const target = phaseAt(world.tick, t).light;
  view.light = view.light === undefined ? target : view.light + (target - view.light) * 0.05;
  const dark = (1 - view.light) * t.night_tint_alpha;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = shade(t.background, -dark);
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // World space: one unit = one pixel at zoom 1.
  ctx.setTransform(cam.zoom * dpr, 0, 0, cam.zoom * dpr, -cam.x * cam.zoom * dpr, -cam.y * cam.zoom * dpr);

  for (const tile of world.grid) {
    const type = tileType(world, tile);
    // Standard view: wetter soil is darker.
    const wet = tile.moisture / type.max.moisture;
    ctx.fillStyle = shade(type.colour, 0.15 - wet * 0.3);
    ctx.fillRect(tile.x * size, tile.y * size, size - 1, size - 1);
  }

  // Night tint over the grid.
  ctx.fillStyle = `rgba(${t.night_tint_rgb}, ${dark})`;
  ctx.fillRect(0, 0, world.width * size, world.height * size);

  if (view.selected) {
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2 / cam.zoom;
    ctx.strokeRect(view.selected.x * size + 1, view.selected.y * size + 1, size - 3, size - 3);
  }
}
