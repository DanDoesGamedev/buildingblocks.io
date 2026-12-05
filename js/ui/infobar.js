// #28 Info bar: phase, day (against the target, then sandbox), speed, plants alive, seeds.
import { phaseAt, dayOf } from '../sim/daynight.js';
import { countCategory } from '../sim/opening.js';

export function infoFields(world, speed) {
  const t = world.data.tunables;
  const day = dayOf(world.tick, t);
  return {
    phase: phaseAt(world.tick, t).id,
    day: world.goalTick === undefined ? `Day ${day} / ${t.target_days}` : `Day ${day} · sandbox`,
    speed: speed ? `${speed}×` : 'Paused',
    plants: countCategory(world, 'plant'),
    seeds: countCategory(world, 'seed'),
    creatures: world.creatures.length,
  };
}

const cap = s => s[0].toUpperCase() + s.slice(1);

export function updateInfoBar(el, world, speed) {
  const f = infoFields(world, speed);
  el.innerHTML = `<span>${cap(f.phase)}</span><span>${f.day}</span><span>${f.speed}</span>`
    + `<span>Plants ${f.plants}</span><span>Seeds ${f.seeds}</span><span>Creatures ${f.creatures}</span>`
    + `<span class="keys">0-3 speed · WASD/right-drag pan · Q/E zoom · Z X C V B views · N numbers</span>`;
}
