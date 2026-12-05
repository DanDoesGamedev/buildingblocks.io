// #32 Block event hooks. Each row in data/events.json is:
//   { id, block, trigger: { type, ... }, effect: { rule, ...params } }
// Triggers:
//   tick        { every }            every N ticks of the block's age
//   mtth        { ticks }            mean time to happen: chance 1/ticks per tick (seeded RNG)
//   life_phase  { phase }            the block enters a life phase ('reproduce', 'stagnant', 'death')
//   growth_tier { tier }             the block reaches a growth tier id
// tick and mtth may add `phase` to fire only while the block is in that life phase.
// Effects are named rule functions in EFFECTS; other modules add theirs with registerEffect().
import { clamp, tileAt, tileType } from './world.js';
import { allBlocks, blockAt, dropNear, removeBlock, addBlock, blockRow } from './blocks.js';

export const EFFECTS = {
  // Change one attribute of the block's tile, clamped to the tile type's range.
  add_tile(world, subject, p) {
    const tile = tileAt(world, subject.x, subject.y);
    const max = tileType(world, tile).max[p.attr] ?? Infinity;
    tile[p.attr] = clamp(tile[p.attr] + p.amount, 0, max);
  },
  // Drop a block on a random free tile within radius.
  spawn(world, subject, p) {
    dropNear(world, p.block, subject.x, subject.y, p.radius ?? 1);
  },
  // #35 Merge with an orthogonal neighbour { with, into, with_phase? }: both go, `into` takes the subject's tile.
  merge(world, subject, p) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const other = blockAt(world, subject.x + dx, subject.y + dy);
      if (!other || other.id !== p.with || (p.with_phase && other.phase !== p.with_phase)) continue;
      removeBlock(world, subject);
      removeBlock(world, other);
      addBlock(world, p.into, subject.x, subject.y);
      world.events.push({ type: 'merge', tick: world.tick, id: p.into, x: subject.x, y: subject.y, from: [other.x, other.y] });
      return;
    }
  },
};

export function registerEffect(name, fn) {
  EFFECTS[name] = fn;
}

function fire(world, row, subject) {
  const effect = EFFECTS[row.effect.rule];
  if (!effect) throw new Error(`events.json "${row.id}": unknown effect rule "${row.effect.rule}"`);
  effect(world, subject, row.effect);
  world.events.push({ type: 'hook', tick: world.tick, hook: row.id, x: subject.x, y: subject.y });
}

// Which sim event (from world.events) a phase/tier trigger listens to.
function matches(trigger, e) {
  if (trigger.type === 'life_phase') {
    return (e.type === 'phase' && e.phase === trigger.phase) || (trigger.phase === 'death' && e.type === 'death');
  }
  if (trigger.type === 'growth_tier') return e.type === 'grow' && e.tierId === trigger.tier;
  return false;
}

export function eventSystem(world) {
  const rows = world.data.events ?? [];
  if (!rows.length) return;
  const happened = world.events.filter(e => e.tick === world.tick);
  for (const row of rows) {
    const tr = row.trigger;
    if (tr.type === 'tick' || tr.type === 'mtth') {
      for (const block of allBlocks(world)) {
        if (block.id !== row.block || (tr.phase && block.phase !== tr.phase)) continue;
        if (tr.type === 'tick' ? block.age > 0 && block.age % tr.every === 0 : world.rng() < 1 / tr.ticks) {
          fire(world, row, block);
        }
      }
    } else {
      for (const e of happened) {
        if (e.id !== row.block || !matches(tr, e)) continue;
        // The subject is the live block, or (after death) the event's position.
        fire(world, row, blockAt(world, e.x, e.y) ?? e);
      }
    }
  }
}
