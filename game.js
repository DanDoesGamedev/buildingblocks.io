// Entry point: loads data, owns the frame loop, wires input and UI to the sim.
// Convention: content lives in data/*.json; sim rules in js/sim (pure, tested); drawing in js/render.js.
import { loadData } from './js/data.js';
import { createWorld, tileAt } from './js/sim/world.js';
import { render } from './js/render.js';
import { createClock, advance, setSpeed, speedOf } from './js/sim/clock.js';
import { step } from './js/sim/step.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const data = await loadData();
const t = data.tunables;

let world = createWorld(data, Date.now() >>> 0);

// Static camera centred on the grid (pan and zoom come with #15).
const cam = { x: 0, y: 0, zoom: 1 };
const view = { dpr: devicePixelRatio };

function resize() {
  view.dpr = devicePixelRatio;
  canvas.width = innerWidth * view.dpr;
  canvas.height = innerHeight * view.dpr;
  const size = t.tile_size_px;
  cam.x = (world.width * size) / 2 - innerWidth / 2 / cam.zoom;
  cam.y = (world.height * size) / 2 - innerHeight / 2 / cam.zoom;
}
addEventListener('resize', resize);
resize();

const clock = createClock(t);
const hud = document.getElementById('hud');

// Hotkeys: each key maps to a handler. Speed: 0 pause, 1 = 1x, 2 = 2x, 3 = 4x.
const keys = {};
for (let i = 0; i < t.speed_steps.length; i++) keys[`Digit${i}`] = () => setSpeed(clock, i);
addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea')) return;
  const handler = keys[e.code];
  if (handler) { handler(e); e.preventDefault(); }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.25);
  last = now;
  advance(clock, dt, t.ticks_per_second, () => step(world));
  render(ctx, world, cam, view);
  hud.textContent = `tick ${world.tick} · ${speedOf(clock) ? speedOf(clock) + '×' : 'paused'}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for the console: bb.tile(3, 4)
window.bb = {
  get world() { return world; },
  tile: (x, y) => tileAt(world, x, y),
  clock,
};
