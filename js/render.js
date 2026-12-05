// Draws the world. Reads state; never changes it.
import { tileType } from './sim/world.js';
import { phaseAt } from './sim/daynight.js';
import { blockRow, allBlocks, canPlace } from './sim/blocks.js';
import { screenToWorld } from './camera.js';
import { criticalNeeds } from './sim/plants.js';
import { previewNeeds } from './sim/preview.js';
import { mix, share } from './ui/views.js';
import { drawFx } from './fx.js';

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

  const mode = t.views.find(v => v.id === view.mode) ?? t.views[0];
  for (const tile of world.grid) {
    const type = tileType(world, tile);
    if (mode.tile) {
      ctx.fillStyle = mix(mode.low, mode.high, share(tile, mode.tile, type, mode.max));
    } else {
      // Standard view: wetter soil is darker.
      const wet = tile.moisture / type.max.moisture;
      ctx.fillStyle = shade(type.colour, 0.15 - wet * 0.3);
    }
    ctx.fillRect(tile.x * size, tile.y * size, size - 1, size - 1);
  }

  for (const block of allBlocks(world)) drawBlock(ctx, world, block, size, view);
  for (const c of world.creatures) drawCreature(ctx, world, c, size, view);

  // Night tint over the grid (standard view only: overlays must stay readable).
  if (!mode.tile) {
    ctx.fillStyle = `rgba(${t.night_tint_rgb}, ${dark})`;
    ctx.fillRect(0, 0, world.width * size, world.height * size);
  } else {
    for (const block of allBlocks(world)) drawBar(ctx, world, block, mode, size);
  }
  for (const c of world.creatures) drawGlow(ctx, world, c, size, view, dark);
  if (view.numbers) drawNumbers(ctx, world, mode, size);

  if (view.fx) drawFx(ctx, view.fx, size, t.death_particles);

  // Warnings sit above the night tint so they stay readable in the dark.
  for (const block of allBlocks(world)) drawWarnings(ctx, world, block, size, cam);

  if (view.dragging) drawGhost(ctx, world, cam, view, size);

  if (view.selected) {
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2 / cam.zoom;
    ctx.strokeRect(view.selected.x * size + 1, view.selected.y * size + 1, size - 3, size - 3);
  }
}

// #27 Bar under a plant for the view's resource.
function drawBar(ctx, world, block, mode, size) {
  const spec = blockRow(world, block.id).resources?.[mode.resource];
  if (!spec) return;
  const w = size * 0.7;
  const x = block.x * size + (size - w) / 2;
  const y = block.y * size + size * 0.82;
  ctx.fillStyle = '#000a';
  ctx.fillRect(x, y, w, size * 0.1);
  ctx.fillStyle = mode.high;
  ctx.fillRect(x, y, w * (block.res[mode.resource] / spec.max), size * 0.1);
}

// #27 Numbers per tile: the view's attribute, or moisture/nutrients in Standard.
function drawNumbers(ctx, world, mode, size) {
  ctx.font = `${size * 0.22}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const tile of world.grid) {
    const text = mode.tile === 'light' ? `${Math.round(tile.light * 100)}%`
      : mode.tile ? `${Math.round(tile[mode.tile])}`
      : `${Math.round(tile.moisture)}/${Math.round(tile.nutrients)}`;
    const cx = (tile.x + 0.5) * size;
    const cy = tile.y * size + size * 0.2;
    ctx.fillStyle = '#000b';
    ctx.fillText(text, cx + 1, cy + 1);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, cx, cy);
  }
}

// #25 Always-on warning: outline in warning_colour plus one lettered badge per critical resource.
function drawWarnings(ctx, world, block, size, cam) {
  const failing = criticalNeeds(world, block);
  if (!failing.length) return;
  const t = world.data.tunables;
  const cx = (block.x + 0.5) * size;
  const cy = (block.y + 0.5) * size;
  const r = (blockSize(world, block) * size) / 2;
  ctx.strokeStyle = t.warning_colour;
  ctx.lineWidth = 2.5 / Math.max(cam.zoom, 0.75);
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.stroke();
  const b = size * 0.16;
  failing.forEach((k, i) => {
    const bx = block.x * size + b + 1 + i * (b * 2 + 2);
    const by = block.y * size + b + 1;
    ctx.fillStyle = t.warning_colour;
    ctx.beginPath();
    ctx.arc(bx, by, b, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${b * 1.3}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.resource_badges[k] ?? '!', bx, by + 0.5);
  });
}

// Dragged block: target outline plus a translucent ghost at the cursor, red when the drop is invalid.
function drawGhost(ctx, world, cam, view, size) {
  const t = world.data.tunables;
  const block = view.dragging.block;
  const p = screenToWorld(cam, view.mouse.x, view.mouse.y);
  const tx = Math.floor(p.x / size);
  const ty = Math.floor(p.y / size);
  const ok = canPlace(world, block.id, tx, ty, block);
  ctx.strokeStyle = ok ? t.accent : t.warning_colour;
  ctx.lineWidth = 2 / cam.zoom;
  ctx.strokeRect(tx * size + 1, ty * size + 1, size - 3, size - 3);
  ctx.globalAlpha = 0.25;
  drawBlock(ctx, world, block, size, view, { x: block.x + 0.5, y: block.y + 0.5 });
  ctx.globalAlpha = 0.75;
  drawBlock(ctx, world, block, size, view, { x: p.x / size, y: p.y / size }, ok ? null : t.warning_colour);
  ctx.globalAlpha = 1;
  // #40 Preview: a tick or cross per need (lettered like the warnings), plus any growth bonus.
  const pv = ok && previewNeeds(world, block, tx, ty);
  if (!pv) return;
  const b = size * 0.15;
  ctx.font = `bold ${b * 1.2}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  pv.needs.forEach((need, i) => {
    // Pill wide enough for "W✓", stacked to the right of the target tile.
    const w = b * 3.4;
    const bx = (tx + 1) * size + 3 + w / 2;
    const by = ty * size + b + i * (b * 2 + 3);
    ctx.fillStyle = need.ok ? t.accent : t.warning_colour;
    ctx.beginPath();
    ctx.roundRect(bx - w / 2, by - b, w, b * 2, b);
    ctx.fill();
    ctx.fillStyle = '#0b1220';
    ctx.fillText(`${t.resource_badges[need.resource] ?? '?'}${need.ok ? '✓' : '✗'}`, bx, by + 0.5);
  });
  if (pv.bonus > 1) {
    ctx.fillStyle = t.accent;
    ctx.fillText(`+${Math.round((pv.bonus - 1) * 100)}%`, (tx + 0.5) * size, (ty + 1) * size + b);
  }
}

// #42 Creatures: a small capsule in the row colour, wiggling, offset per creature so a shared tile reads.
function drawCreature(ctx, world, c, size, view) {
  const row = world.data.creatures.find(r => r.id === c.id);
  const ox = ((c.uid * 37) % 7) / 7 - 0.43;
  const oy = ((c.uid * 53) % 5) / 5 - 0.4;
  const cx = (c.x + 0.5 + ox * 0.5) * size;
  const cy = (c.y + 0.5 + oy * 0.5) * size;
  const len = (row.size ?? 0.3) * size;
  const wig = Math.sin((view.time ?? 0) * 3 + c.uid) * 0.25;
  ctx.strokeStyle = row.colour;
  ctx.lineWidth = len * 0.28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - len / 2, cy);
  ctx.quadraticCurveTo(cx, cy + len * wig, cx + len / 2, cy);
  ctx.stroke();
}

// #43 Glowing creatures (Star Worm) shine through the dark: brighter the darker it is.
function drawGlow(ctx, world, c, size, view, dark) {
  const row = world.data.creatures.find(r => r.id === c.id);
  if (!row?.glow || dark <= 0.05) return;
  const cx = (c.x + 0.5) * size;
  const cy = (c.y + 0.5) * size;
  const r = size * (0.7 + 0.08 * Math.sin((view.time ?? 0) * 2 + c.uid));
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, row.colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = Math.min(1, dark * 1.4);
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
  drawCreature(ctx, world, c, size, view);
}

// Size (share of a tile) comes from the current growth tier, else the row.
export function blockSize(world, block) {
  const row = blockRow(world, block.id);
  return row.growth?.tiers[block.tier]?.size ?? row.size ?? 0.7;
}

export function drawBlock(ctx, world, block, size, view, at = null, colour = null) {
  if (block === view.dragging?.block && !at) return; // drawn as a ghost instead
  const row = blockRow(world, block.id);
  const cx = (at?.x ?? block.x + 0.5) * size;
  const cy = (at?.y ?? block.y + 0.5) * size;
  const r = (blockSize(world, block) * size) / 2;
  // Idle squish: each block breathes at idle_squish_hz, offset by uid so they don't pulse in step.
  // Taller when thinner, so the area stays about the same.
  const t = world.data.tunables;
  const s = t.idle_squish_amount * Math.sin(2 * Math.PI * t.idle_squish_hz * (view.time ?? 0) + block.uid * 1.7);
  const rx = r * (1 - s);
  const ry = r * (1 + s);
  ctx.fillStyle = colour ?? row.colour;
  ctx.beginPath();
  if (row.shape === 'square') ctx.rect(cx - rx, cy + r - ry * 2, rx * 2, ry * 2);
  else ctx.ellipse(cx, cy + r - ry, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
