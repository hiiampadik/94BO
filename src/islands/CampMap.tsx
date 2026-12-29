import { useState } from 'react';

export interface MapShapeLite { id: string; sketch: string[]; focus: boolean }
export interface CampPoint {
  slug: string;
  number: number;
  title: string;
  district?: string;
  yearFrom: number;
  yearTo: number | null;
  yearsLabel: string;
  /** štítek */
  x: number;
  y: number;
  /** skutečná poloha */
  px: number;
  py: number;
  thumb?: { src: string; width: number; height: number };
}

const THIS_YEAR = 2021;

/** Mapa tábořišť s posuvníkem let. Aktivní tábořiště se zvýrazní, ostatní zešednou. */
export default function CampMap({ width, height, shapes, camps, base, brno }: {
  width: number; height: number; shapes: MapShapeLite[]; camps: CampPoint[]; base: string; brno: [number, number];
}) {
  const [year, setYear] = useState<number | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const activeOf = (c: CampPoint) => year === null || (year >= c.yearFrom && year <= (c.yearTo ?? (c.number === 21 ? THIS_YEAR : c.yearFrom + 5)));
  const current = year === null ? null : camps.find(activeOf);
  const shown = camps.find((c) => c.slug === hover) ?? current ?? null;

  return (
    <div className="cmap">
      <div className="cmap__stage">
        <svg viewBox={`0 0 ${width} ${height}`} className="cmap__svg" role="img" aria-label="Mapa tábořišť 94. oddílu v Česku a na Slovensku">
          <g className="cmap__land">
            {shapes.map((s) => s.sketch.map((d, i) => <path key={s.id + i} d={d} className={s.focus ? 'is-focus' : ''} />))}
          </g>
          <g className="cmap__leaders">
            {camps.map((c) => (
              <g key={c.slug}>
                <line x1={c.px} y1={c.py} x2={c.x} y2={c.y} />
                <circle cx={c.px} cy={c.py} r="3" />
              </g>
            ))}
          </g>
          <g className="cmap__brno" transform={`translate(${brno[0]} ${brno[1]})`}>
            <rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" />
            <text x="10" y="5">Brno</text>
          </g>
          {camps.map((c) => {
            const on = activeOf(c);
            return (
              <a key={c.slug} href={`${base}/tabory/${c.slug}`} aria-label={`${c.number}. ${c.title}, ${c.yearsLabel}`}
                 onMouseEnter={() => setHover(c.slug)} onMouseLeave={() => setHover(null)}
                 onFocus={() => setHover(c.slug)} onBlur={() => setHover(null)}>
                <g className={`cmap__pt${on ? ' is-on' : ''}${shown?.slug === c.slug ? ' is-hot' : ''}`} transform={`translate(${c.x} ${c.y})`}>
                  <circle r="13" />
                  <text y="5">{c.number}</text>
                </g>
              </a>
            );
          })}
        </svg>

        {shown && (
          <div className="cmap__card" style={{ left: `${(shown.x / width) * 100}%`, top: `${(shown.y / height) * 100}%` }}>
            {shown.thumb && <img src={shown.thumb.src} width={shown.thumb.width} height={shown.thumb.height} alt="" />}
            <p><strong>{shown.yearsLabel}</strong> {shown.title}</p>
            {shown.district && <p className="meta">okres {shown.district}</p>}
          </div>
        )}
      </div>

      <div className="cmap__controls">
        <label htmlFor="cmap-year" className="hand cmap__year">{year ?? 'všechny roky'}</label>
        <input id="cmap-year" type="range" min={1946} max={THIS_YEAR} step={1} value={year ?? 1946}
               onChange={(e) => setYear(Number(e.target.value))} aria-valuetext={year ? `rok ${year}` : 'všechny roky'} />
        <button type="button" className="btn" onClick={() => setYear(null)} disabled={year === null}>Všechny</button>
      </div>
    </div>
  );
}
