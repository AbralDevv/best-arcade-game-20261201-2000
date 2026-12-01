// Deterministic sfc32 pseudo-random generator for reproducible arcade runs and staged captures.

export function createSeededRng(seedValue) {
  let a = (seedValue >>> 0) || 0x9e3779b9;
  let b = (a ^ 0x85ebca6b) >>> 0;
  let c = (Math.imul(a, 0xc2b2ae35) ^ 0x27d4eb2f) >>> 0;
  let d = 1;

  function nextFloat() {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  }

  // Warm up state so adjacent seeds diverge cleanly from the first draw.
  for (let i = 0; i < 12; i += 1) nextFloat();

  return {
    next: nextFloat,
    range(min, max) {
      return min + nextFloat() * (max - min);
    },
    int(min, maxInclusive) {
      return min + Math.floor(nextFloat() * (maxInclusive - min + 1));
    },
    chance(probability) {
      return nextFloat() < probability;
    },
    pick(items) {
      return items[Math.floor(nextFloat() * items.length)];
    },
  };
}
