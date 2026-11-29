// Seeded random numbers (mulberry32) so a screenshot seed always stages the same yard.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [min, max) from a seeded generator. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of an array from a seeded generator. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}

/** Pick an integer in [min, max] from a seeded generator. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
