import { useMemo, useState } from 'react';
import { setState, useData } from '../store';
import { planWeek, upcomingSequence, type WeekCell } from '../logic/planner';
import { addDays, dayShort, parseISO, today, weekStart } from '../logic/dates';
import { actEmoji, AddActivity } from './AddActivity';
import { Icon } from './ui';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const KIND_LABEL = { lower: 'pierna', upper: 'torso', full: 'completo', other: '' } as const;

/** Semana de lunes a domingo: lo hecho, tus deportes y qué día de rutina encaja en cada hueco */
export function WeekView({ onStartDay }: { onStartDay: (dayId: string) => void }) {
  const d = useData();
  const t = today();
  const [offset, setOffset] = useState(0); // 0 = esta semana, 1 = la siguiente
  const [addFor, setAddFor] = useState<string | null>(null);

  // esta semana usa los días pendientes; la siguiente continúa donde acaba esta
  const thisWeek = weekStart(t);
  const weeks = useMemo(() => {
    const seq = upcomingSequence(d, 14);
    const w0 = planWeek(d, thisWeek, seq, t);
    const w1 = planWeek(d, addDays(thisWeek, 7), seq.slice(w0.used), t);
    return [w0, w1];
  }, [d, thisWeek, t]);
  const week = weeks[offset];
  const start = offset === 0 ? thisWeek : addDays(thisWeek, 7);
  const end = addDays(start, 6);
  const title = offset === 0 ? 'Esta semana' : 'Semana que viene';
  const range = `${parseISO(start).getDate()} ${MESES[parseISO(start).getMonth()]} – ${parseISO(end).getDate()} ${MESES[parseISO(end).getMonth()]}`;
  const target = d.settings.gymDaysPerWeek;

  return (
    <div className="card week">
      <div className="row between">
        <button className="icon-btn" disabled={offset === 0} onClick={() => setOffset(0)} aria-label="Esta semana"><Icon name="back" size={18} /></button>
        <div className="center">
          <div className="bold">{title}</div>
          <div className="tiny muted">{range}</div>
        </div>
        <button className="icon-btn" disabled={offset === 1} onClick={() => setOffset(1)} aria-label="Semana que viene"><Icon name="next" size={18} /></button>
      </div>

      <div className="stack" style={{ marginTop: 12, gap: 6 }}>
        {week.cells.map((c) => <WeekRow key={c.date} c={c} onAdd={() => setAddFor(c.date)} onStart={onStartDay} canStart={c.isToday && !d.active} />)}
      </div>

      <div className="row between" style={{ marginTop: 12 }}>
        <span className="small">Días de gimnasio por semana</span>
        <div className="seg" style={{ width: 180 }}>
          {[2, 3, 4, 5, 6].map((n) => (
            <button key={n} className={target === n ? 'on' : ''} onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, gymDaysPerWeek: n } }))}>{n}</button>
          ))}
        </div>
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>
        Las propuestas evitan el día del partido o del monte, separan los días de gimnasio y no ponen pierna justo antes de un deporte exigente. Toca un día para apuntar un deporte.
      </p>

      <AddActivity open={!!addFor} date={addFor ?? undefined} onClose={() => setAddFor(null)} />
    </div>
  );
}

function WeekRow({ c, onAdd, onStart, canStart }: { c: WeekCell; onAdd: () => void; onStart: (dayId: string) => void; canStart: boolean }) {
  const p = c.proposal;
  const tone = p?.level === 'avoid' ? 'var(--bad)' : p?.level === 'caution' ? 'var(--warn)' : 'var(--accent)';
  return (
    <div className={`week-row ${c.isToday ? 'today' : ''} ${c.past ? 'past' : ''}`}>
      <button className="week-day" onClick={onAdd} aria-label={`Añadir actividad el ${dayShort(c.date)}`}>
        <div className="tiny bold" style={{ textTransform: 'uppercase' }}>{c.isToday ? 'Hoy' : dayShort(c.date)}</div>
        <div className="small">{parseISO(c.date).getDate()}</div>
      </button>
      <div className="grow" style={{ minWidth: 0 }}>
        {c.sessions.map((s, k) => <div key={k} className="small bold" style={{ color: 'var(--good)' }}>✓ {s.name}</div>)}
        {p && (
          <div className="small">
            <span className="bold" style={{ color: tone }}>{p.name}</span>
            {KIND_LABEL[p.kind] && <span className="muted"> · {KIND_LABEL[p.kind]}</span>}
            <span className="muted"> · propuesto</span>
            {p.note && <div className="tiny" style={{ color: p.level === 'ok' ? 'var(--muted)' : tone }}>{p.note}</div>}
          </div>
        )}
        {c.acts.map((a) => (
          <div key={a.id} className="small">{actEmoji(a.type)} {a.type}{a.match ? ' · partido' : ''} <span className="muted">· {a.minutes} min</span></div>
        ))}
        {!c.sessions.length && !p && !c.acts.length && <div className="small muted">{c.past ? '—' : 'Descanso'}</div>}
      </div>
      {p && canStart && <button className="btn sm primary" onClick={() => onStart(p.dayId)}>Empezar</button>}
      {!c.past && !(p && canStart) && <button className="icon-btn" onClick={onAdd} aria-label="Añadir deporte"><Icon name="plus" size={16} /></button>}
    </div>
  );
}
