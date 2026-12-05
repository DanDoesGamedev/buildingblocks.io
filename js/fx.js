// #30 Visual effects only (never sim state): death puffs. Uses Math.random, not the sim RNG,
// so effects can never change a replay.
export const createFx = () => ({ particles: [] });

// Burst at a tile centre (tile units), coloured like the block that died.
export function puff(fx, x, y, colour, cfg) {
  for (let i = 0; i < cfg.count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = cfg.speed * (0.4 + Math.random() * 0.6);
    fx.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - cfg.speed * 0.3, life: cfg.life, max: cfg.life, colour });
  }
}

export function updateFx(fx, dt) {
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter(p => p.life > 0);
}

export function drawFx(ctx, fx, size, cfg) {
  for (const p of fx.particles) {
    ctx.globalAlpha = p.life / p.max;
    ctx.fillStyle = p.colour;
    const r = cfg.size * size * (0.5 + 0.5 * (p.life / p.max));
    ctx.fillRect(p.x * size - r, p.y * size - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}
