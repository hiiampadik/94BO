import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface PileItem {
  key: string;
  src: string;
  width: number;
  height: number;
  label: string;
  href: string;
  /** výchozí pozice v % plochy a natočení */
  x: number;
  y: number;
  r: number;
  /** šířka v rem */
  w: number;
  cutout?: boolean;
}

/** Hromada materiálů na stole. Kusy jde rozhrabat tažením, klik otevře sekci. */
export default function Pile({ items }: { items: PileItem[] }) {
  const area = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState(() => items.map((i) => i.key));
  const [moved, setMoved] = useState(false);
  const dragging = useRef(false);
  const reduce = useReducedMotion();
  // na úzkém displeji je z hromady posuvný balíček, tažení by bránilo scrollu
  const [canDrag] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches);

  const bringToFront = (key: string) => setOrder((o) => [...o.filter((k) => k !== key), key]);

  return (
    <div className="pile" ref={area}>
      {items.map((it, i) => (
        <motion.a
          key={it.key}
          href={it.href}
          className={`pile__item${it.cutout ? ' is-cutout' : ''}`}
          style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}rem`, zIndex: order.indexOf(it.key) + 1 }}
          initial={reduce ? false : { opacity: 0, y: -40, rotate: it.r * 3, scale: 1.08 }}
          animate={{ opacity: 1, y: 0, rotate: it.r, scale: 1 }}
          transition={{ delay: reduce ? 0 : 0.15 + i * 0.06, type: 'spring', stiffness: 160, damping: 18 }}
          drag={canDrag}
          dragConstraints={area}
          dragElastic={0.15}
          dragMomentum={!reduce}
          whileDrag={{ scale: 1.05, rotate: 0, cursor: 'grabbing' }}
          onPointerDown={() => bringToFront(it.key)}
          onDragStart={() => { dragging.current = true; setMoved(true); }}
          onDragEnd={() => { setTimeout(() => { dragging.current = false; }, 0); }}
          onClick={(e) => { if (dragging.current) e.preventDefault(); }}
          draggable={false}
        >
          <img src={it.src} width={it.width} height={it.height} alt="" draggable={false} loading={i < 6 ? 'eager' : 'lazy'} />
          <span className="pile__label">{it.label}</span>
        </motion.a>
      ))}
      <p className={`pile__hint hand${moved ? ' is-hidden' : ''}`} aria-hidden="true">rozhrab to ↓</p>
    </div>
  );
}
