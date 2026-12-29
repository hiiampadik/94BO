// Deterministická „náhoda“: stejný obsah se nalepí pokaždé stejně (build i hydratace).

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: string | number) {
  let a = typeof seed === 'number' ? seed : hash(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(r: () => number, min: number, max: number) {
  return min + r() * (max - min);
}

export function tilt(seed: string, max = 3) {
  const r = rng(seed);
  return +(between(r, -max, max)).toFixed(2);
}

export function pickFrom<T>(seed: string, list: readonly T[]): T {
  return list[hash(seed) % list.length];
}
