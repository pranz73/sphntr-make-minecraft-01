// A tiny seeded random number generator (mulberry32): one integer seed gives the same island,
// the same buried gems and the same staged screenshot scenes every time.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number in [min, max]. */
export function pickInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One of the given values. */
export function pick(random, values) {
  return values[Math.floor(random() * values.length)];
}
