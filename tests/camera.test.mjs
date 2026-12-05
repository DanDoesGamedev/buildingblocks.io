import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.mjs';
import { createCamera, screenToTile, zoomAt, panBy, centreOn } from '../js/camera.js';

const t = loadData().tunables;
const size = t.tile_size_px;

test('#15 clicking a tile centre selects that tile at any zoom and pan', () => {
  const cam = createCamera();
  centreOn(cam, 400, 300, 1280, 720);
  for (const steps of [-10, -3, 0, 2, 5, 20]) {
    zoomAt(cam, steps, 640, 360, t);
    panBy(cam, 37, -12);
    for (const [tx, ty] of [[0, 0], [5, 7], [15, 11]]) {
      // Where does the centre of tile (tx, ty) land on screen?
      const sx = ((tx + 0.5) * size - cam.x) * cam.zoom;
      const sy = ((ty + 0.5) * size - cam.y) * cam.zoom;
      assert.deepEqual(screenToTile(cam, sx, sy, size), { x: tx, y: ty });
    }
  }
});

test('#15 zoom is clamped and keeps the point under the cursor fixed', () => {
  const cam = createCamera();
  zoomAt(cam, 100, 200, 100, t);
  assert.equal(cam.zoom, t.camera_zoom_max);
  zoomAt(cam, -100, 200, 100, t);
  assert.equal(cam.zoom, t.camera_zoom_min);
  const before = screenToTile(cam, 333, 222, 1);
  zoomAt(cam, 3, 333, 222, t);
  assert.deepEqual(screenToTile(cam, 333, 222, 1), before);
});
