// Mapy se kreslí při buildu: Natural Earth (world-atlas) → d3-geo → rough.js („ručně kreslené“).
import { feature } from 'topojson-client';
import { geoConicConformal, geoPath, type GeoProjection } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import rough from 'roughjs';
import countries50 from 'world-atlas/countries-50m.json';
import countries110 from 'world-atlas/countries-110m.json';

type Country = Feature<Geometry, { name: string }>;

function countriesOf(topo: any): Country[] {
  return (feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>).features;
}

export interface MapShape {
  id: string;
  name: string;
  d: string;
  sketch: string[];
  focus: boolean;
}

export interface MapData {
  width: number;
  height: number;
  shapes: MapShape[];
  project: (lat: number, lon: number) => [number, number];
}

const gen = rough.generator();

function sketch(d: string, seed: number, roughness: number): string[] {
  return gen.toPaths(gen.path(d, { roughness, bowing: 0.6, seed, strokeWidth: 1, preserveVertices: false, maxRandomnessOffset: 1.2 })).map((p) => p.d);
}

function build(list: Country[], focusIds: string[], projection: GeoProjection, width: number, height: number, roughness: number): MapData {
  const path = geoPath(projection);
  const shapes = list
    .map((c, i) => {
      const d = path(c) ?? '';
      return { id: String(c.id), name: c.properties.name, d, sketch: d ? sketch(d, i + 7, roughness) : [], focus: focusIds.includes(String(c.id)) };
    })
    .filter((s) => s.d);
  return {
    width, height, shapes,
    project: (lat, lon) => {
      const p = projection([lon, lat]) ?? [0, 0];
      return [+p[0].toFixed(1), +p[1].toFixed(1)];
    },
  };
}

const cache = new Map<string, MapData>();
function memo(key: string, make: () => MapData): MapData {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
}

/** Česko + Slovensko s okolními státy ořezanými rámem. */
export function czskMap(width = 1000, fit?: [number, number][], ratio = 0.5): MapData {
  return memo(`czsk-${width}-${ratio}-${fit?.length ?? 0}`, () => czskMapRaw(width, fit, ratio));
}

function czskMapRaw(width: number, fit: [number, number][] | undefined, ratio: number): MapData {
  const all = countriesOf(countries50);
  const focusIds = ['203', '703'];
  const near = ['203', '703', '276', '616', '040', '348', '804'];
  const list = all.filter((c) => near.includes(String(c.id)));
  const focus = fit
    ? ({ type: 'Feature', properties: {}, geometry: { type: 'MultiPoint', coordinates: fit.map(([lat, lon]) => [lon, lat]) } } as Feature)
    : ({ type: 'FeatureCollection', features: all.filter((c) => focusIds.includes(String(c.id))) } as FeatureCollection);
  const projection = geoConicConformal().parallels([48.5, 51]).rotate([-17, 0]);
  const height = Math.round(width * ratio);
  const pad = fit ? 60 : 20;
  projection.fitExtent([[pad, pad], [width - pad, height - pad]], focus);
  return build(list, focusIds, projection, width, height, 1.1);
}

/** Evropa včetně Islandu. */
export function europeMap(width = 1000): MapData {
  return memo(`eu-${width}`, () => europeMapRaw(width));
}

function europeMapRaw(width: number): MapData {
  const all = countriesOf(countries110);
  const box = { type: 'Feature', properties: {}, geometry: { type: 'MultiPoint', coordinates: [[-25, 67.5], [28, 67.5], [-10, 37], [28, 37]] } } as Feature;
  const projection = geoConicConformal().parallels([40, 64]).rotate([-8, 0]);
  const height = Math.round(width * 0.82);
  projection.fitExtent([[10, 10], [width - 10, height - 10]], box);
  return build(all, ['203', '826', '352', '250', '528'], projection, width, height, 0.8);
}

/** Odsune překrývající se štítky od sebe (jednoduchá relaxace), skutečné polohy zůstanou. */
export function spreadLabels(pts: [number, number][], minDist: number, iterations = 200): [number, number][] {
  const out = pts.map(([x, y]) => [x, y] as [number, number]);
  for (let it = 0; it < iterations; it++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const dx = out[j][0] - out[i][0];
        const dy = out[j][1] - out[i][1];
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < minDist) {
          const push = (minDist - d) / 2;
          const ux = dx / d, uy = dy / d;
          out[i][0] -= ux * push; out[i][1] -= uy * push;
          out[j][0] += ux * push; out[j][1] += uy * push;
          moved = true;
        }
      }
      // pružina zpět ke skutečné poloze
      out[i][0] += (pts[i][0] - out[i][0]) * 0.02;
      out[i][1] += (pts[i][1] - out[i][1]) * 0.02;
    }
    if (!moved) break;
  }
  return out.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]);
}
