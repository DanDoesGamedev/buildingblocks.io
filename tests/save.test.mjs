import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { step } from '../js/sim/step.js';
import { newGame } from '../js/sim/opening.js';
import { serialize, deserialize } from '../js/sim/save.js';

const snapshot = w => JSON.stringify({ tick: w.tick, grid: w.grid, blocks: [...w.blocks.values()].sort((a, b) => a.uid - b.uid) });

test('#41 a reloaded garden is the same garden, and plays on identically', () => {
  const data = loadData();
  const a = newGame(data, 77);
  for (let i = 0; i < 1500; i++) step(a);
  const text = JSON.stringify(serialize(a)); // what localStorage holds
  const b = deserialize(loadData(), JSON.parse(text));
  assert.equal(snapshot(b), snapshot(a), 'same state after load');
  for (let i = 0; i < 2000; i++) { step(a); step(b); }
  assert.equal(snapshot(b), snapshot(a), 'same future (RNG state restored)');
});

test('#41 unusable saves are refused; removed rows are dropped', () => {
  const data = loadData();
  const w = newGame(data, 3);
  const saved = serialize(w);
  assert.equal(deserialize(data, null), null);
  assert.equal(deserialize(data, { ...saved, v: 999 }), null);
  assert.equal(deserialize(data, { ...saved, width: 3 }), null);
  saved.blocks.push({ ...saved.blocks[0], id: 'deleted_row', x: 0, y: 0, uid: 999 });
  saved.grid[1].type = 'lava_from_the_future';
  const back = deserialize(data, saved);
  assert.equal([...back.blocks.values()].filter(b => b.id === 'deleted_row').length, 0);
  assert.equal(back.grid[1].type, 'soil');
});
