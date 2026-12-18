import { useMemo, useState } from 'react';
import { useData } from '../store';
import { EX_BY_ID } from '../data/exercises';
import { bestOf, e1rm, historyFor } from '../logic/progression';
import { fmtLoad, isPair, totalLoad } from '../logic/load';
import { fmtDuration, fmtLong, weekStart, addDays, today } from '../logic/dates';
import { Icon, LineChart, Sheet, Thumb } from '../components/ui';
import { ExerciseInfo } from '../components/ExerciseInfo';
import { deleteSession } from '../actions';
import { AskClaude } from '../components/AskClaude';
import { MuscleVolume } from '../components/MuscleVolume';

export function Progress() {
  const d = useData();
  const [exId, setExId] = useState<string | null>(null);
  const [tab, setTab] = useState<'ej' | 'ses'>('ej');
  const [ask, setAsk] = useState(false);

  const exIds = useMemo(() => {
    const seen = new Set<string>();
    for (const day of d.days) for (const it of day.items) seen.add(it.exId);
    for (const s of d.sessions) for (const e of s.entries) seen.add(e.exId);
    return [...seen];
  }, [d.days, d.sessions]);

  // sesiones por semana (últimas 8)
  const weeks = Array.from({ length: 8 }, (_, k) => addDays(weekStart(today()), -7 * (7 - k)));
  const perWeek = weeks.map((w) => d.sessions.filter((s) => s.date >= w && s.date < addDays(w, 7)).length);
  const maxW = Math.max(4, ...perWeek);

  return (
    <div className="screen">
      <h1 className="title">Progreso</h1>
      <div className="subtitle">{d.sessions.length} entrenamientos guardados</div>

      <button className="card hero tap section row between" style={{ width: '100%', textAlign: 'left' }} onClick={() => setAsk(true)}>
        <span><b style={{ fontSize: 17 }}>🤖 Preguntar a Claude</b><div className="small muted">Te digo cómo vas con tus datos delante</div></span>
        <Icon name="next" />
      </button>

      <div className="section card">
        <div className="small muted bold" style={{ marginBottom: 8 }}>Entrenamientos por semana</div>
        <div className="row" style={{ alignItems: 'flex-end', height: 90, gap: 6 }}>
          {perWeek.map((n, k) => (
            <div key={k} className="grow center">
              <div style={{ height: (n / maxW) * 70 + 2, background: n >= 4 ? 'var(--good)' : n ? 'var(--accent)' : 'var(--line)', borderRadius: 6 }} />
              <div className="tiny muted" style={{ marginTop: 4 }}>{n}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="section"><MuscleVolume /></div>

      <div className="seg section">
        <button className={tab === 'ej' ? 'on' : ''} onClick={() => setTab('ej')}>Ejercicios</button>
        <button className={tab === 'ses' ? 'on' : ''} onClick={() => setTab('ses')}>Historial</button>
      </div>

      {tab === 'ej' ? (
        <div className="stack section">
          {exIds.map((id) => {
            const ex = EX_BY_ID[id];
            if (!ex) return null;
            const h = historyFor(d.sessions, id);
            const b = h[0] && bestOf(h[0].sets);
            const first = h[h.length - 1] && bestOf(h[h.length - 1].sets);
            const diff = b && first && ex.mode === 'reps' ? b.weight - first.weight : 0;
            return (
              <button key={id} className="card tap" style={{ textAlign: 'left' }} onClick={() => setExId(id)}>
                <div className="ex-row">
                  <Thumb ex={ex} />
                  <div className="grow">
                    <div className="ex-name">{ex.name}</div>
                    <div className="small muted">
                      {!h.length ? 'Sin registros todavía' : ex.mode === 'reps' ? `${fmtLoad(ex, b!.weight)} × ${b!.reps} · ${h.length} sesiones` : `${b!.reps} ${ex.mode === 'time' ? 's' : 'reps'} · ${h.length} sesiones`}
                    </div>
                  </div>
                  {diff > 0 && <span className="pill good">+{String(diff).replace('.', ',')} kg{isPair(ex) ? ' c/u' : ''}</span>}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="stack section">
          {d.sessions.length === 0 && <p className="muted center">Aún no hay entrenamientos.</p>}
          {[...d.sessions].sort((a, b) => b.startedAt - a.startedAt).map((s) => {
            const day = d.days.find((x) => x.id === s.dayId);
            return (
              <details key={s.id}>
                <summary>
                  <span>{s.dayName ?? day?.name ?? 'Entrenamiento'} <span className="muted small">· {fmtLong(s.date)}</span></span>
                  <Icon name="down" size={18} />
                </summary>
                <div className="small muted">{s.endedAt ? fmtDuration(s.endedAt - s.startedAt) : ''}{s.feeling ? ` · ${['😵', '😮‍💨', '🙂', '💪', '🔥'][s.feeling - 1]}` : ''}</div>
                <div className="stack" style={{ marginTop: 8, gap: 6 }}>
                  {s.entries.filter((e) => e.sets.some((x) => x.done)).map((e) => {
                    const ex = EX_BY_ID[e.exId];
                    const done = e.sets.filter((x) => x.done);
                    return (
                      <div key={e.exId} className="small">
                        <b>{ex?.name}</b>{isPair(ex) ? <span className="muted"> (kg c/u)</span> : null}: {done.map((x) => (ex?.mode === 'reps' && x.weight != null ? `${String(x.weight).replace('.', ',')}×${x.reps}` : `${x.reps}${ex?.mode === 'time' ? 's' : ''}`)).join(', ')}
                        {e.note ? <span className="muted"> — {e.note}</span> : null}
                      </div>
                    );
                  })}
                </div>
                <button className="btn sm danger" style={{ marginTop: 10 }} onClick={() => confirm('¿Borrar este entrenamiento?') && deleteSession(s.id)}>
                  <Icon name="trash" size={16} /> Borrar
                </button>
              </details>
            );
          })}
        </div>
      )}

      <ExerciseSheet exId={exId} onClose={() => setExId(null)} />
      <AskClaude open={ask} onClose={() => setAsk(false)} />
    </div>
  );
}

function ExerciseSheet({ exId, onClose }: { exId: string | null; onClose: () => void }) {
  const d = useData();
  const [metric, setMetric] = useState<'peso' | 'e1rm'>('peso');
  if (!exId) return null;
  const ex = EX_BY_ID[exId];
  const h = historyFor(d.sessions, exId);
  const pts = [...h].reverse().map((e) => {
    const b = bestOf(e.sets);
    const y = ex.mode !== 'reps' ? Math.max(...e.sets.map((s) => s.reps ?? 0)) : metric === 'peso' ? b.weight : Math.round(Math.max(...e.sets.map((s) => e1rm(totalLoad(ex, s.weight), s.reps ?? 0))) * 10) / 10;
    return { x: e.date, y };
  });
  return (
    <Sheet open onClose={onClose}>
      <h2 style={{ fontSize: 20 }}>{ex.name}</h2>
      {ex.mode === 'reps' && (
        <div className="seg" style={{ marginTop: 12 }}>
          <button className={metric === 'peso' ? 'on' : ''} onClick={() => setMetric('peso')}>{isPair(ex) ? 'Peso c/u' : 'Peso'}</button>
          <button className={metric === 'e1rm' ? 'on' : ''} onClick={() => setMetric('e1rm')}>Fuerza estimada (1RM)</button>
        </div>
      )}
      <div className="card" style={{ marginTop: 12 }}>
        <LineChart series={[pts]} unit={ex.mode === 'reps' ? 'kg' : ex.mode === 'time' ? 's' : 'reps'} />
      </div>
      {ex.mode === 'reps' && isPair(ex) && <p className="tiny muted" style={{ marginTop: 6 }}>{metric === 'peso' ? 'Peso de cada mancuerna.' : 'Calculado con el total de las dos mancuernas.'}</p>}
      {metric === 'e1rm' && ex.mode === 'reps' && <p className="tiny muted" style={{ marginTop: 6 }}>1RM estimado = el peso que podrías levantar 1 vez, calculado con peso y reps. Sirve para comparar sesiones aunque cambies de reps.</p>}
      <div className="section-h" style={{ marginTop: 16 }}>Sesiones</div>
      <div className="stack" style={{ gap: 6 }}>
        {h.length === 0 && <p className="muted small">Todavía no lo has hecho.</p>}
        {h.slice(0, 12).map((e, k) => (
          <div key={k} className="row between small">
            <span className="muted">{fmtLong(e.date)}</span>
            <span className="bold">{e.sets.map((x) => (ex.mode === 'reps' ? `${String(x.weight ?? 0).replace('.', ',')}×${x.reps}` : `${x.reps}`)).join('  ')}</span>
          </div>
        ))}
      </div>
      <div className="section"><ExerciseInfo ex={ex} /></div>
    </Sheet>
  );
}
