// A tiny seeded random-number generator (mulberry32), so a screenshot
// pose can be reproduced exactly from a seed in the URL (?shot=play&seed=7).
// Gameplay uses the default stream; the shots module reseeds it.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A range helper on any rng function: [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array with an rng.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
