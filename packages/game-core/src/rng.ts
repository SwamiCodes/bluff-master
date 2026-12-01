/**
 * Injectable randomness interface for deterministic tests and secure live shuffles.
 */
export interface RandomSource {
  /** Uniform float in [0, 1) */
  nextFloat(): number;
  /** Uniform integer in [0, maxExclusive) */
  nextInt(maxExclusive: number): number;
}

/**
 * Deterministic seeded PRNG (Mulberry32) for repeatable unit tests and CPU simulations.
 */
export function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  const nextFloat = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    nextFloat,
    nextInt(maxExclusive: number): number {
      if (maxExclusive <= 1) return 0;
      return Math.floor(nextFloat() * maxExclusive);
    },
  };
}

/**
 * Unbiased secure random source using Web Crypto `getRandomValues` when available.
 */
export function createSecureRandom(): RandomSource {
  const getUint32 = (): number => {
    if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      return buf[0] ?? 0;
    }
    return Math.floor(Math.random() * 4294967296) >>> 0;
  };

  const nextFloat = (): number => getUint32() / 4294967296;

  return {
    nextFloat,
    nextInt(maxExclusive: number): number {
      if (maxExclusive <= 1) return 0;
      // Rejection sampling to avoid modulo bias
      const limit = Math.floor(4294967296 / maxExclusive) * maxExclusive;
      let val = getUint32();
      while (val >= limit) {
        val = getUint32();
      }
      return val % maxExclusive;
    },
  };
}
