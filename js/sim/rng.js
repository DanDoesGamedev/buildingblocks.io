// Seeded random numbers so a world can be replayed from its seed (tests rely on this).
// mulberry32: small, fast, good enough for gameplay.
// rng.getState()/setState() let a save resume the exact same random sequence.
export function makeRng(seed) {
  let a = seed >>> 0;
  const rng = function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.getState = () => a;
  rng.setState = s => { a = s >>> 0; };
  return rng;
}

// Integer in [0, n).
export const randInt = (rng, n) => Math.floor(rng() * n);
