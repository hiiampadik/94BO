import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';

export interface TLEvent {
  year: number;
  text: string;
  kind: string;
  link?: string;
  page?: number;
  thumb?: { src: string; width: number; height: number; big: string };
}
export interface TLBan { from: number; to: number; label: string; note: string }

const KIND: Record<string, { label: string; color: string }> = {
  vznik: { label: 'Vznik', color: 'var(--c-red)' },
  zakaz: { label: 'Zákaz', color: 'var(--c-red)' },
  obnoveni: { label: 'Obnovení', color: 'var(--c-ochre)' },
  tabor: { label: 'Tábor', color: 'var(--c-green)' },
  vedeni: { label: 'Vedení', color: 'var(--c-blue)' },
  mezinarodni: { label: 'Svět', color: 'var(--c-sky)' },
  udalost: { label: 'Událost', color: 'var(--ink)' },
};

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Vodorovná osa řízená svislým scrollem: sekce je vysoká jako šířka osy,
 * uvnitř „sticky“ okno posouvá pás doleva.
 */
export default function Timeline({ from, to, bans, events, base }: { from: number; to: number; bans: TLBan[]; events: TLEvent[]; base: string }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const [open, setOpen] = useState<TLEvent | null>(null);
  const [year, setYear] = useState(from);

  const years = useMemo(() => Array.from({ length: to - from + 1 }, (_, i) => from + i), [from, to]);
  const byYear = useMemo(() => {
    const m = new Map<number, TLEvent[]>();
    for (const e of events) m.set(e.year, [...(m.get(e.year) ?? []), e]);
    return m;
  }, [events]);
  const banOf = (y: number) => bans.find((b) => y >= b.from && y <= b.to);

  useIso(() => {
    const measure = () => {
      if (!track.current) return;
      setDist(Math.max(0, track.current.scrollWidth - window.innerWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, (p) => -p * dist);
  useMotionValueEvent(x, 'change', (v) => {
    const cols = track.current?.querySelectorAll<HTMLElement>('[data-year]');
    if (!cols) return;
    const mid = -v + window.innerWidth * 0.35;
    for (const c of cols) {
      if (c.offsetLeft + c.offsetWidth > mid) { setYear(Number(c.dataset.year)); break; }
    }
  });

  const jump = (y: number) => {
    const col = track.current?.querySelector<HTMLElement>(`[data-year="${y}"]`);
    const top = section.current ? section.current.getBoundingClientRect().top + window.scrollY : 0;
    if (col) window.scrollTo({ top: top + Math.min(col.offsetLeft - 40, dist), behavior: 'smooth' });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const decades = years.filter((y) => y % 10 === 0);
  const ban = banOf(year);

  return (
    <section ref={section} className="tl" style={{ height: dist ? `calc(${dist}px + 100vh)` : undefined }}>
      <div className="tl__sticky">
        <div className="tl__head wrap">
          <p className="tl__now">
            <span className="display">{year}</span>
            {ban && <span className="stamp">{ban.label}</span>}
          </p>
          <nav className="tl__decades" aria-label="Skok na desetiletí">
            {decades.map((d) => (
              <button key={d} type="button" onClick={() => jump(d)} className={year >= d && year < d + 10 ? 'is-on' : ''}>
                {String(d).slice(2)}
              </button>
            ))}
          </nav>
        </div>

        <motion.div ref={track} className="tl__track" style={{ x }}>
          {years.map((y) => {
            const evs = byYear.get(y) ?? [];
            const b = banOf(y);
            return (
              <div key={y} data-year={y} className={`tl__year${evs.length ? ' has-events' : ''}${b ? ' is-ban' : ''}${b && b.from === y ? ' ban-start' : ''}`}>
                {y % 10 === 0 && <span className="tl__decade display" aria-hidden="true">{y}</span>}
                {b && b.from === y && <p className="tl__ban hand">{b.label} {b.from}–{b.to}<small>{b.note}</small></p>}
                <ol className="tl__events">
                  {evs.map((e, i) => {
                    const k = KIND[e.kind] ?? KIND.udalost;
                    return (
                      <li key={i} style={{ ['--k' as any]: k.color, ['--i' as any]: i }}>
                        <button type="button" className="tl__card" onClick={() => setOpen(e)}>
                          {e.thumb && <img src={e.thumb.src} width={e.thumb.width} height={e.thumb.height} alt="" loading="lazy" />}
                          <span className="tl__kind">{k.label}</span>
                          <span className="tl__text">{e.text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <span className="tl__tick">{y}</span>
              </div>
            );
          })}
        </motion.div>
      </div>

      {open && (
        <div className="tl__dialog" role="dialog" aria-modal="true" aria-label={`${open.year}: ${open.text}`} onClick={() => setOpen(null)}>
          <div className="tl__sheet" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="tl__close" onClick={() => setOpen(null)} aria-label="Zavřít">×</button>
            {open.thumb && <img src={open.thumb.big} alt="" />}
            <p className="display tl__sheet-year">{open.year}</p>
            <p className="tl__sheet-text">{open.text}</p>
            <p className="tl__sheet-links">
              {open.link && <a className="btn" href={base + open.link}>Otevřít →</a>}
              {open.page && <span className="meta">str. {open.page} v almanachu</span>}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
