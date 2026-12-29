import { between, rng } from './seed';

/**
 * Organický uzavřený tvar (Catmull-Rom → kubické Béziery).
 * Výstup je v souřadnicích 0..1, aby šel použít jako clipPath s objectBoundingBox.
 */
export function blobPath(seed: string, opts: { points?: number; wobble?: number } = {}): string {
  const r = rng(seed);
  const n = opts.points ?? Math.round(between(r, 6, 9));
  const wobble = opts.wobble ?? 0.16;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + between(r, -0.2, 0.2);
    const rad = 0.5 - between(r, 0, wobble);
    pts.push([0.5 + Math.cos(a) * rad, 0.5 + Math.sin(a) * rad]);
  }
  const f = (v: number) => v.toFixed(4);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + 'Z';
}
