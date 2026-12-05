// Camera maths. cam.x/cam.y = world point at the top-left of the screen; zoom = screen px per world px.
// Screen coordinates are CSS pixels (devicePixelRatio is applied only when drawing).
import { clamp } from './sim/world.js';

export const createCamera = () => ({ x: 0, y: 0, zoom: 1 });

export const screenToWorld = (cam, sx, sy) => ({ x: cam.x + sx / cam.zoom, y: cam.y + sy / cam.zoom });

export function screenToTile(cam, sx, sy, tileSize) {
  const p = screenToWorld(cam, sx, sy);
  return { x: Math.floor(p.x / tileSize), y: Math.floor(p.y / tileSize) };
}

// Move by a screen-space offset (so panning feels the same at every zoom).
export function panBy(cam, dxScreen, dyScreen) {
  cam.x += dxScreen / cam.zoom;
  cam.y += dyScreen / cam.zoom;
}

// Zoom by `steps` (+ in, - out) keeping the world point under (sx, sy) fixed.
export function zoomAt(cam, steps, sx, sy, t) {
  const before = screenToWorld(cam, sx, sy);
  cam.zoom = clamp(cam.zoom * (1 + t.camera_zoom_step) ** steps, t.camera_zoom_min, t.camera_zoom_max);
  cam.x = before.x - sx / cam.zoom;
  cam.y = before.y - sy / cam.zoom;
}

export function centreOn(cam, worldX, worldY, screenW, screenH) {
  cam.x = worldX - screenW / 2 / cam.zoom;
  cam.y = worldY - screenH / 2 / cam.zoom;
}
