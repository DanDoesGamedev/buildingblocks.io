// #26 Hover tooltip: block stats if a block is under the cursor, else tile stats.
import { blockAt, blockRow } from '../sim/blocks.js';
import { tileType, tileAt } from '../sim/world.js';
import { growthRate, temperatureMult } from '../sim/plants.js';
import { stageOf } from '../sim/stages.js';

const OFFSET = 14;
const MARGIN = 8;

// Below-right of the cursor; flips left/up when it would leave the screen; never off the edges.
export function placeTooltip(mx, my, w, h, vw, vh) {
  let x = mx + OFFSET;
  let y = my + OFFSET;
  if (x + w > vw - MARGIN) x = mx - OFFSET - w;
  if (y + h > vh - MARGIN) y = my - OFFSET - h;
  x = Math.max(MARGIN, Math.min(x, vw - MARGIN - w));
  y = Math.max(MARGIN, Math.min(y, vh - MARGIN - h));
  return { x, y };
}

const n = v => Math.round(v);

export function tooltipLines(world, tile) {
  const block = blockAt(world, tile.x, tile.y);
  if (block) {
    const row = blockRow(world, block.id);
    const lines = [`<b>${row.name}</b>`];
    if (block.health !== undefined) lines.push(`Health ${n(block.health)} / ${row.max_health}`);
    for (const [k, spec] of Object.entries(row.resources ?? {})) lines.push(`${cap(k)} ${n(block.res[k])} / ${spec.max}`);
    if (row.growth) {
      const tier = row.growth.tiers[block.tier];
      const last = block.tier === row.growth.tiers.length - 1;
      const stage = block.phase && block.phase !== 'growing' ? block.phase : 'mature';
      lines.push(`Tier ${tier.id} · ${last ? stage : `growth ${n((block.progress / tier.ticks) * 100)}%`}`);
      if (row.growth.lifecycle) lines.push(`Age ${(block.age / world.data.tunables.ticks_per_day).toFixed(1)} days`);
      if (!last) lines.push(`Growth rate ${n(growthRate(world, block) * temperatureMult(world, block) * 100)}%`);
      if (temperatureMult(world, block) < 1) lines.push(`Too ${tileAt(world, block.x, block.y).temperature < row.temperature.min ? 'cold' : 'hot'}: growth ×${row.temperature.outside_mult}`);
    }
    if (row.sprouts_into) {
      lines.push(`Sprouting ${n((block.sprout / row.sprout_ticks) * 100)}%`);
      lines.push(`Expires in ${Math.max(0, row.expires_ticks - block.age)} ticks`);
    }
    return lines;
  }
  const type = tileType(world, tile);
  return [
    `<b>${type.name}</b> (${tile.x}, ${tile.y})`,
    `Moisture ${n(tile.moisture)} / ${type.max.moisture} ${stageText(world, 'moisture', tile.moisture)}`,
    `Nutrients ${n(tile.nutrients)} / ${type.max.nutrients}`,
    `Light ${n(tile.light * 100)}%`,
    `Temperature ${n(tile.temperature)}° ${stageText(world, 'temperature', tile.temperature)}`,
    ...(tile.decay > 0.5 ? [`Decaying ${n(tile.decay)}`] : []),
    ...creaturesOn(world, tile),
  ];
}

const cap = s => s[0].toUpperCase() + s.slice(1);

export function updateTooltip(el, world, view) {
  const tile = view.hover;
  if (!tile || view.dragging || view.mouseOut) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = tooltipLines(world, tile).join('<br>');
  const p = placeTooltip(view.mouse.x, view.mouse.y, el.offsetWidth, el.offsetHeight, innerWidth, innerHeight);
  el.style.transform = `translate(${p.x}px, ${p.y}px)`;
}

function stageText(world, attr, v) {
  const s = stageOf(world, attr, v);
  return s ? `<span class="stage">${s.icon} ${s.label}</span>` : '';
}

function creaturesOn(world, tile) {
  const names = world.creatures.filter(c => c.x === tile.x && c.y === tile.y)
    .map(c => world.data.creatures.find(r => r.id === c.id)?.name ?? c.id);
  return names.length ? [names.join(', ')] : [];
}
