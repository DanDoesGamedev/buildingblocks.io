// Entry point: loads data, owns the frame loop, wires input and UI to the sim.
// Convention: content lives in data/*.json; sim rules in js/sim (pure, tested); drawing in js/render.js.
import { loadData } from './js/data.js';
import { tileAt } from './js/sim/world.js';
import { newGame } from './js/sim/opening.js';
import { serialize, deserialize } from './js/sim/save.js';
import { dayOf } from './js/sim/daynight.js';
import { render } from './js/render.js';
import { createClock, advance, setSpeed, speedOf } from './js/sim/clock.js';
import { step } from './js/sim/step.js';
import { blockAt, moveBlock, addBlock, blockRow, canDrag } from './js/sim/blocks.js';
import { updateTooltip } from './js/ui/tooltip.js';
import { buildViewButtons } from './js/ui/views.js';
import { updateInfoBar } from './js/ui/infobar.js';
import { createFx, puff, updateFx } from './js/fx.js';
import { createCamera, screenToTile, panBy, zoomAt, centreOn } from './js/camera.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');
const tip = document.getElementById('tip');
const data = await loadData();
const t = data.tunables;
const size = t.tile_size_px;

// ---- Save and load (#41): resume the last garden if there is one.
const SAVE_KEY = 'buildingblocks.save';
function loadSaved() {
  try { return deserialize(data, JSON.parse(localStorage.getItem(SAVE_KEY))); } catch { return null; }
}
function save() {
  try {
    if (world.collapsed) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify(serialize(world)));
  } catch { /* storage full or blocked: play on unsaved */ }
}
let world = loadSaved() ?? newGame(data, Date.now() >>> 0);
let savedDay = dayOf(world.tick, t);
addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);
const clock = createClock(t);
const cam = createCamera();
// view = per-frame UI state the renderer reads (never sim state).
const view = { dpr: devicePixelRatio, selected: null, hover: null, dragging: null, mode: 'standard', numbers: false, fx: createFx(), time: 0, mouse: { x: 0, y: 0 } };

function resize() {
  view.dpr = devicePixelRatio;
  canvas.width = innerWidth * view.dpr;
  canvas.height = innerHeight * view.dpr;
}
addEventListener('resize', resize);
resize();
centreOn(cam, (world.width * size) / 2, (world.height * size) / 2, innerWidth, innerHeight);

// ---- Keyboard: `keys` fire once on press; `held` is polled each frame (panning).
const keys = {};
const held = new Set();
for (let i = 0; i < t.speed_steps.length; i++) keys[`Digit${i}`] = () => setSpeed(clock, i);
const zoomCentre = steps => zoomAt(cam, steps, innerWidth / 2, innerHeight / 2, t);
keys.KeyQ = keys.PageDown = () => zoomCentre(-1);
keys.KeyE = keys.PageUp = () => zoomCentre(1);

// Overlay views (#27): one hotkey and one button per tunables.views row, plus a numbers toggle.
const markViews = buildViewButtons(
  document.getElementById('views'), t,
  id => { view.mode = id; markViews(view.mode, view.numbers); },
  () => { view.numbers = !view.numbers; markViews(view.mode, view.numbers); },
);
for (const v of t.views) keys[v.key] = () => { view.mode = v.id; markViews(view.mode, view.numbers); };
keys[t.numbers_key] = () => { view.numbers = !view.numbers; markViews(view.mode, view.numbers); };
markViews(view.mode, view.numbers);

addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea')) return;
  held.add(e.code);
  const handler = keys[e.code];
  if (handler && !e.repeat) handler(e);
  if (handler || e.code.startsWith('Key')) e.preventDefault();
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => held.clear());

function panFromKeys(dt) {
  const d = t.camera_pan_speed * dt;
  const dx = (held.has('KeyD') ? d : 0) - (held.has('KeyA') ? d : 0);
  const dy = (held.has('KeyS') ? d : 0) - (held.has('KeyW') ? d : 0);
  if (dx || dy) panBy(cam, dx, dy);
}

// ---- Mouse: left click selects a tile, right-drag pans, wheel zooms at the cursor.
const tileUnder = (sx, sy) => {
  const p = screenToTile(cam, sx, sy, size);
  return tileAt(world, p.x, p.y);
};
let rightDrag = null;
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  if (e.button === 2) {
    rightDrag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  } else if (e.button === 0) {
    const tile = tileUnder(e.clientX, e.clientY);
    view.selected = tile;
    // Press on a block picks it up; it follows the cursor as a ghost until release.
    const block = tile && blockAt(world, tile.x, tile.y);
    if (block && canDrag(world, block)) {
      view.dragging = { block };
      canvas.setPointerCapture(e.pointerId);
    }
  }
});
canvas.addEventListener('pointermove', e => {
  view.mouse = { x: e.clientX, y: e.clientY };
  view.hover = tileUnder(e.clientX, e.clientY);
  if (rightDrag) {
    panBy(cam, rightDrag.x - e.clientX, rightDrag.y - e.clientY);
    rightDrag = { x: e.clientX, y: e.clientY };
  }
});
canvas.addEventListener('pointerleave', () => { view.mouseOut = true; });
canvas.addEventListener('pointerenter', () => { view.mouseOut = false; });
canvas.addEventListener('pointerup', e => {
  if (e.button === 2) rightDrag = null;
  if (e.button === 0 && view.dragging) {
    // Invalid or occupied target: moveBlock refuses and the block stays where it was picked up.
    const tile = tileUnder(e.clientX, e.clientY);
    if (tile && moveBlock(world, view.dragging.block, tile.x, tile.y)) view.selected = tile;
    view.dragging = null;
  }
});
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  zoomAt(cam, -Math.sign(e.deltaY), e.clientX, e.clientY, t);
}, { passive: false });

// ---- Sim events the UI reacts to; cleared each frame so the list never grows.
const banner = document.getElementById('banner');
let bannerTimer = 0;
function showBanner(text) {
  banner.textContent = text;
  banner.hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { banner.hidden = true; }, t.banner_seconds * 1000);
}
function handleEvents() {
  for (const e of world.events) {
    if (e.type === 'goal') showBanner(`Day ${t.target_days} reached: your garden made it. Keep growing; it's a sandbox from here.`);
    if (e.type === 'death') puff(view.fx, e.x + 0.5, e.y + 0.5, blockRow(world, e.id).colour, t.death_particles);
    if (e.type === 'collapse') { showSummary(); save(); }
    if (e.type === 'guard') showBanner('Everything died, so one fresh shrub has sprouted on the best soil. This only happens once.');
  }
  world.events.length = 0;
}

// ---- Collapse summary and restart (#29)
const summary = document.getElementById('summary');
function showSummary() {
  const c = world.collapsed;
  summary.querySelector('.stats').innerHTML =
    `Days survived: <b>${c.days}</b><br>Peak plants: <b>${c.peak}</b><br>`
    + (c.goalReached ? `Reached the ${t.target_days}-day target.` : `Target was ${t.target_days} days.`);
  summary.hidden = false;
}
function restart() {
  world = newGame(data, Date.now() >>> 0);
  savedDay = dayOf(world.tick, t);
  save();
  setSpeed(clock, 1);
  Object.assign(view, { selected: null, dragging: null });
  summary.hidden = true;
}
summary.querySelector('button').onclick = restart;
document.getElementById('new-garden').onclick = () => { if (confirm('Start a new garden? This one will be lost.')) restart(); };
keys.KeyR = () => { if (world.collapsed) restart(); };

// ---- Frame loop
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.25);
  last = now;
  view.time = now / 1000;
  updateFx(view.fx, dt);
  panFromKeys(dt);
  advance(clock, dt, t.ticks_per_second, () => step(world));
  if (dayOf(world.tick, t) !== savedDay) { savedDay = dayOf(world.tick, t); save(); } // autosave each day
  render(ctx, world, cam, view);
  view.hover = tileUnder(view.mouse.x, view.mouse.y); // the world moves under a still cursor too
  updateTooltip(tip, world, view);
  updateInfoBar(hud, world, speedOf(clock));
  handleEvents();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for the console: bb.tile(3, 4)
window.bb = {
  get world() { return world; },
  tile: (x, y) => tileAt(world, x, y),
  block: (x, y) => blockAt(world, x, y),
  add: (id, x, y) => addBlock(world, id, x, y),
  save,
  clock,
  cam,
  view,
};
