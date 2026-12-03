import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Exercise } from '../types';

const BASE = import.meta.env.BASE_URL;
export const imgUrl = (folder: string, n: 0 | 1) => `${BASE}ex/${folder}/${n}.jpg`;

const P: Record<string, string> = {
  home: 'M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  body: 'M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 8h12M12 8v6M12 14l-4 8M12 14l4 8',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  check: 'M5 12.5 10 17 19 7',
  play: 'M7 4v16l13-8Z',
  x: 'M6 6l12 12M18 6 6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  timer: 'M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
  video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  info: 'M12 8h.01M11 12h1v5h1M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M5 12l7 7 7-7',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16v4Z',
  swap: 'M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
  flame: 'M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-6 6-6 9-1-1-2-2-2-4-2 2-3 5-3 7 0 4 4 7 9 7Z',
  dumbbell: 'M2 12h2M20 12h2M6 7v10M18 7v10M4 9v6M20 9v6M6 12h12',
};

export function Icon({ name, size = 22, stroke = 2 }: { name: string; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={P[name] ?? ''} />
    </svg>
  );
}

export function Thumb({ ex }: { ex: Exercise }) {
  if (!ex.img) return <div className="thumb"><Icon name="dumbbell" /></div>;
  return <img className="thumb" src={imgUrl(ex.img, 1)} alt="" loading="lazy" />;
}

/** Fotos por pasos: flechas o deslizar con el dedo */
export function ExPhotos({ ex }: { ex: Exercise }) {
  const [n, setN] = useState(0);
  const touch = useRef<number | null>(null);
  const total = 2;
  useEffect(() => setN(0), [ex.id]);
  if (!ex.img) {
    return (
      <div className="photos">
        <div className="nophoto">
          <Icon name="video" size={34} />
          <div className="small">No hay foto libre de derechos para este ejercicio. Pulsa <b>Ver vídeo</b> para verlo.</div>
        </div>
      </div>
    );
  }
  const go = (d: number) => setN((x) => Math.min(total - 1, Math.max(0, x + d)));
  return (
    <div
      className="photos"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      {Array.from({ length: total }, (_, k) => (
        <img key={k} src={imgUrl(ex.img!, k as 0 | 1)} alt={`Paso ${k + 1}`} style={{ opacity: n === k ? 1 : 0 }} draggable={false} />
      ))}
      <span className="pill lbl">Paso {n + 1} de {total} · {n === 0 ? 'inicio' : 'final'}</span>
      <button className="ph-arrow l" onClick={() => go(-1)} disabled={n === 0} aria-label="Paso anterior"><Icon name="back" /></button>
      <button className="ph-arrow r" onClick={() => go(1)} disabled={n === total - 1} aria-label="Paso siguiente"><Icon name="next" /></button>
      <div className="ph-dots">{Array.from({ length: total }, (_, k) => <i key={k} className={k === n ? 'on' : ''} />)}</div>
    </div>
  );
}

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <div className="grab" />
          <button className="sheet-x" onClick={onClose} aria-label="Cerrar"><Icon name="x" size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export interface Pt { x: string; y: number }

/** Gráfica de línea simple en SVG. series[0] = puntos, series[1] opcional (media) */
export function LineChart({ series, height = 160, unit = '' }: { series: Pt[][]; height?: number; unit?: string }) {
  const W = 340, H = height, pl = 36, pr = 10, pt = 12, pb = 22;
  const all = series.flat();
  if (all.length < 2) return <div className="muted small center" style={{ padding: 20 }}>Necesitas al menos 2 registros para ver la gráfica.</div>;
  const xs = Array.from(new Set(all.map((p) => p.x))).sort();
  let min = Math.min(...all.map((p) => p.y)), max = Math.max(...all.map((p) => p.y));
  if (max - min < 1) { min -= 0.5; max += 0.5; }
  const pad = (max - min) * 0.12; min -= pad; max += pad;
  const X = (x: string) => pl + (xs.indexOf(x) / Math.max(1, xs.length - 1)) * (W - pl - pr);
  const Y = (y: number) => pt + (1 - (y - min) / (max - min)) * (H - pt - pb);
  const ticks = [min + pad, (min + max) / 2, max - pad];
  const colors = ['var(--muted)', 'var(--accent)'];
  const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)).replace('.', ',');
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pl} x2={W - pr} y1={Y(t)} y2={Y(t)} stroke="var(--line)" strokeDasharray="3 4" />
          <text x={pl - 6} y={Y(t) + 4} fontSize="10" fill="var(--muted)" textAnchor="end">{fmt(t)}</text>
        </g>
      ))}
      <text x={pl} y={H - 4} fontSize="10" fill="var(--muted)">{short(xs[0])}</text>
      <text x={W - pr} y={H - 4} fontSize="10" fill="var(--muted)" textAnchor="end">{short(xs[xs.length - 1])}</text>
      {series.map((s, i) => {
        const pts = [...s].sort((a, b) => (a.x < b.x ? -1 : 1));
        const single = series.length === 1;
        const color = single ? 'var(--accent)' : colors[i] ?? 'var(--accent)';
        return (
          <g key={i}>
            <polyline fill="none" stroke={color} strokeWidth={i === 1 || single ? 2.5 : 1.5} points={pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ')} strokeLinejoin="round" />
            {(single || i === 0) && pts.map((p, j) => <circle key={j} cx={X(p.x)} cy={Y(p.y)} r={single ? 3 : 2} fill={color} />)}
          </g>
        );
      })}
      {unit && <text x={W - pr} y={pt + 2} fontSize="10" fill="var(--muted)" textAnchor="end">{unit}</text>}
    </svg>
  );
}
const short = (iso: string) => (iso ? `${+iso.slice(8, 10)}/${+iso.slice(5, 7)}` : '');

export function Ring({ value, max, children }: { value: number; max: number; children: ReactNode }) {
  const r = 52, c = 2 * Math.PI * r, p = Math.min(1, max ? value / max : 0);
  return (
    <div className="ring-wrap">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} stroke="var(--line)" strokeWidth="10" fill="none" />
        <circle cx="60" cy="60" r={r} stroke={p >= 1 ? 'var(--good)' : 'var(--accent)'} strokeWidth="10" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset .4s' }} />
      </svg>
      <div className="c">{children}</div>
    </div>
  );
}

export function NumInput({ value, onChange, step = 1, placeholder, decimal = true }: {
  value: number | null; onChange: (v: number | null) => void; step?: number; placeholder?: string; decimal?: boolean;
}) {
  const [txt, setTxt] = useState(value == null ? '' : String(value).replace('.', ','));
  useEffect(() => {
    const cur = parseFloat(txt.replace(',', '.'));
    if ((value == null && txt !== '') || (value != null && cur !== value)) setTxt(value == null ? '' : String(value).replace('.', ','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      inputMode={decimal ? 'decimal' : 'numeric'}
      value={txt}
      placeholder={placeholder}
      step={step}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const t = e.target.value.replace(/[^0-9.,-]/g, '');
        setTxt(t);
        const v = parseFloat(t.replace(',', '.'));
        onChange(t === '' || isNaN(v) ? null : v);
      }}
    />
  );
}

export function Toast({ text }: { text: string | null }) {
  if (!text) return null;
  return <div className="toast">{text}</div>;
}
