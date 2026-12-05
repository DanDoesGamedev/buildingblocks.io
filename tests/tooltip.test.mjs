import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createWorld, tileAt } from '../js/sim/world.js';
import { addBlock } from '../js/sim/blocks.js';
import { placeTooltip, tooltipLines } from '../js/ui/tooltip.js';

test('#26 tooltip never leaves the screen', () => {
  const [vw, vh, w, h] = [800, 600, 220, 120];
  for (const [mx, my] of [[0, 0], [799, 599], [790, 10], [10, 590], [400, 300], [-50, -50], [900, 700]]) {
    const p = placeTooltip(mx, my, w, h, vw, vh);
    assert.ok(p.x >= 0 && p.y >= 0 && p.x + w <= vw && p.y + h <= vh, `${mx},${my} -> ${p.x},${p.y}`);
  }
});

test('#26 block shows health, three resources, tier and growth; empty tile shows its attributes', () => {
  const world = createWorld(loadData(), 1);
  addBlock(world, 'shrub', 1, 1);
  const block = tooltipLines(world, tileAt(world, 1, 1)).join(' ');
  for (const word of ['Health', 'Energy', 'Water', 'Food', 'Tier seedling', 'growth']) assert.ok(block.includes(word), word);
  const tile = tooltipLines(world, tileAt(world, 2, 2)).join(' ');
  for (const word of ['Soil', 'Moisture', 'Nutrients', 'Light']) assert.ok(tile.includes(word), word);
});
