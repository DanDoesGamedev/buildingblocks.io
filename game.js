// Entry point: loads data, owns the frame loop, wires input and UI to the sim.
// Convention: content lives in data/*.json; sim rules in js/sim (pure, tested); drawing in js/render.js.
import { loadData } from './js/data.js';
import { createWorld, tileAt } from './js/sim/world.js';
import { render } from './js/render.js';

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

function frame() {
  render(ctx, world, cam, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for the console: bb.tile(3, 4)
window.bb = {
  get world() { return world; },
  tile: (x, y) => tileAt(world, x, y),
};
