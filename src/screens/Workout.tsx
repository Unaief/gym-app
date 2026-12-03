import { useEffect, useRef, useState } from 'react';
import { useData } from '../store';
import { EX_BY_ID } from '../data/exercises';
import { addSet, discardSession, finishSession, removeSet, setEntryNote, suggestionFor, updateSet } from '../actions';
import { historyFor, fmtKg } from '../logic/progression';
import { fmtClock, relDay } from '../logic/dates';
import { ExPhotos, Icon, NumInput, Sheet, Thumb } from '../components/ui';
import { ExerciseInfo, MachineNote } from '../components/ExerciseInfo';
import { startRest, stopRest, useNow } from '../timer';
import { beep, keepAwake, unlockAudio } from '../sound';
import type { Exercise, Session } from '../types';
import { platesFor, fmtPlates } from '../logic/plates';
import { bestEver, recordsIn } from '../logic/records';
import { getState } from '../store';

export interface Summary {
  dayName: string;
  minutes: number;
  sets: number;
  volume: number;
  records: string[];
  deload?: boolean;
}

function buildSummary(s: Session): Summary {
  const d = getState();
  const recs = recordsIn(s, d.sessions, (id) => EX_BY_ID[id], (id) => !!d.exSettings[id]?.assisted);
  let sets = 0, volume = 0;
  for (const e of s.entries) for (const x of e.sets) if (x.done) {
    sets++;
    if (EX_BY_ID[e.exId]?.mode === 'reps') volume += (x.weight ?? 0) * (x.reps ?? 0) * (EX_BY_ID[e.exId]?.perSide ? 2 : 1);
  }
  return {
    dayName: s.dayName ?? d.days.find((x) => x.id === s.dayId)?.name ?? 'Entrenamiento',
    minutes: Math.round((Date.now() - s.startedAt) / 60000),
    sets, volume: Math.round(volume), records: recs.map((r) => r.text), deload: s.deload,
  };
}

export function Workout({ onClose }: { onClose: (summary?: Summary) => void }) {
  const d = useData();
  const s = d.active;
  const [idx, setIdx] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const now = useNow(1000);

  useEffect(() => {
    keepAwake(true);
    const onVis = () => document.visibilityState === 'visible' && keepAwake(true);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      keepAwake(false);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [idx]);

  if (!s) return null;
  const day = d.days.find((x) => x.id === s.dayId) ?? { id: s.dayId, name: s.dayName ?? 'Entrenamiento', focus: '', items: [] };
  const totalSets = s.entries.reduce((n, e) => n + e.sets.length, 0);
  const doneSets = s.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);

  return (
    <div className="app">
      <div className="wk-top">
        <div className="wk-top-in">
          <button className="btn sm" onClick={() => (idx == null ? onClose() : setIdx(null))} aria-label="Atrás">
            <Icon name="back" size={18} /> {idx == null ? 'Salir' : 'Lista'}
          </button>
          <div className="grow">
            <div className="bold">{day.name}</div>
            <div className="small muted"><span className="clock">{fmtClock((now - s.startedAt) / 1000)}</span> · {doneSets}/{totalSets} series</div>
          </div>
          <button className="btn sm primary" onClick={() => setFinishing(true)}>Terminar</button>
        </div>
        <div className="bar" style={{ maxWidth: 560, margin: '10px auto 0' }}><i style={{ width: `${(doneSets / Math.max(1, totalSets)) * 100}%` }} /></div>
      </div>

      <div className="screen wk-screen" style={{ paddingTop: 16 }}>
        {idx == null ? (
          <div className="stack">
            {s.entries.map((e, i) => {
              const ex = EX_BY_ID[e.exId];
              const done = e.sets.filter((x) => x.done).length;
              return (
                <button key={e.exId + i} className="card tap" style={{ textAlign: 'left' }} onClick={() => { unlockAudio(); setIdx(i); }}>
                  <div className="ex-row">
                    <Thumb ex={ex} />
                    <div className="grow">
                      <div className="ex-name">{i + 1}. {ex.name}</div>
                      <div className="progress-dots">{e.sets.map((x, j) => <span key={j} className={x.done ? 'on' : ''} />)}</div>
                    </div>
                    <span className={`check ${done === e.sets.length ? 'on' : ''}`}>{done === e.sets.length && <Icon name="check" size={16} stroke={3} />}</span>
                  </div>
                </button>
              );
            })}
            <button className="btn primary big" style={{ marginTop: 8 }} onClick={() => setFinishing(true)}>Terminar entrenamiento</button>
          </div>
        ) : (
          <ExerciseView key={idx} i={idx} onBack={() => setIdx(null)} onPrev={() => setIdx(Math.max(0, idx - 1))} onNext={() => (idx + 1 < s.entries.length ? setIdx(idx + 1) : setIdx(null))} />
        )}
      </div>

      <FinishSheet open={finishing} onClose={() => setFinishing(false)} doneSets={doneSets} onDone={(sum) => { stopRest(); onClose(sum); }} />
    </div>
  );
}

function ExerciseView({ i, onPrev, onNext, onBack }: { i: number; onPrev: () => void; onNext: () => void; onBack: () => void }) {
  const d = useData();
  const s = d.active!;
  const entry = s.entries[i];
  const ex = EX_BY_ID[entry.exId];
  const day = d.days.find((x) => x.id === s.dayId) ?? { id: s.dayId, name: s.dayName ?? '', focus: '', items: [] };
  const item = day.items.find((x) => x.exId === entry.exId) ?? { exId: ex.id, sets: entry.sets.length, min: 8, max: 12, rest: 90 };
  const sg = suggestionFor(d, item);
  const hist = historyFor(d.sessions, ex.id);
  const last = hist[0];
  const cfg = d.exSettings[ex.id] ?? {};
  const [info, setInfo] = useState(false);
  const allDone = entry.sets.every((x) => x.done);
  const best = ex.mode !== 'power' ? bestEver(d.sessions, ex.id) : null;
  const record = !best ? null
    : ex.mode === 'time' ? `${best.reps} s`
    : ex.bodyweight && !best.weight ? `${best.reps} reps`
    : cfg.assisted ? null
    : `${fmtKg(best.weight)} × ${best.repsAtWeight}`;
  const curW = entry.sets.find((x) => !x.done)?.weight ?? entry.sets[0]?.weight ?? sg.weight;
  const plateInfo = ex.barbell && curW && curW >= d.settings.barKg ? fmtPlates(platesFor(curW, d.settings.barKg, d.settings.plates)) : null;
  const isLastEx = i === s.entries.length - 1;

  const weightLabel = ex.bodyweight ? (cfg.assisted ? 'Asist. kg' : 'Lastre kg') : 'Peso kg';
  const repLabel = ex.mode === 'time' ? 'Segundos' : 'Reps';
  const showWeight = ex.mode === 'reps';

  const toggle = (j: number) => {
    unlockAudio();
    const st = entry.sets[j];
    if (st.done) return updateSet(i, j, { done: false });
    updateSet(i, j, { done: true, reps: st.reps ?? sg.target, weight: showWeight ? st.weight ?? (ex.bodyweight ? 0 : null) : null });
    const willAllDone = entry.sets.every((x, k) => k === j || x.done);
    if (!(willAllDone && isLastEx)) startRest(item.rest, willAllDone ? 'Siguiente ejercicio' : `${ex.name} · serie ${j + 2}`);
  };

  return (
    <div className="stack">
      <div className="row between">
        <button className="icon-btn" onClick={onPrev} disabled={i === 0} aria-label="Anterior"><Icon name="back" /></button>
        <div className="center grow">
          <div className="tiny muted">EJERCICIO {i + 1} DE {s.entries.length}</div>
          <div className="bold" style={{ fontSize: 19, lineHeight: 1.2 }}>{ex.name}</div>
        </div>
        <button className="icon-btn" onClick={onNext} aria-label="Siguiente"><Icon name="next" /></button>
      </div>

      <ExPhotos ex={ex} />

      <div className={`sug ${sg.kind}`}>
        <div className="row between">
          <h3>{sg.title}</h3>
          <span className="pill">{fmtRest(item.rest)} descanso</span>
        </div>
        <p className="small" style={{ marginTop: 4, color: 'var(--muted)' }}>{sg.detail}</p>
        {last && (
          <p className="small" style={{ marginTop: 6 }}>
            <b>Última vez</b> ({relDay(last.date)}): {showWeight ? `${fmtKg(last.sets[0].weight)} · ` : ''}{last.sets.map((x) => x.reps).join(' / ')} {ex.mode === 'time' ? 's' : 'reps'}
          </p>
        )}
        {cfg.note && <p className="small" style={{ marginTop: 4 }}>⚙️ {cfg.note}</p>}
        {record && <p className="small" style={{ marginTop: 4 }}>🏆 Tu récord: {record}</p>}
        {plateInfo && <p className="small" style={{ marginTop: 4 }}>🏋️ Discos por lado: <b>{plateInfo}</b> <span className="muted">(barra {d.settings.barKg} kg)</span></p>}
      </div>

      {ex.mode !== 'power' && (
        <SetTimer ex={ex} target={ex.mode === 'time' ? sg.target : null} onStop={(sec) => {
          if (ex.mode !== 'time') return;
          const j = entry.sets.findIndex((x) => !x.done);
          if (j >= 0) updateSet(i, j, { reps: sec });
        }} />
      )}

      <div className="card">
        <div className={`set-grid head`} style={!showWeight ? { gridTemplateColumns: '30px 1fr 52px' } : undefined}>
          <div className="center">#</div>
          {showWeight && <div className="center">{weightLabel}</div>}
          <div className="center">{repLabel}{ex.perSide ? '/lado' : ''}</div>
          <div />
        </div>
        <div className="stack" style={{ marginTop: 8, gap: 8 }}>
          {entry.sets.map((st, j) => (
            <div key={j} className={`set-grid set-row ${st.done ? 'done' : ''}`} style={!showWeight ? { gridTemplateColumns: '30px 1fr 52px' } : undefined}>
              <div className="n">{j + 1}</div>
              {showWeight && (
                <NumInput value={st.weight} placeholder={ex.bodyweight ? '0' : 'kg'} onChange={(v) => updateSet(i, j, { weight: v })} />
              )}
              <NumInput value={st.reps} decimal={false} placeholder={String(sg.target)} onChange={(v) => updateSet(i, j, { reps: v })} />
              <button className={`done-btn ${st.done ? 'on' : ''}`} onClick={() => toggle(j)} aria-label="Serie hecha">
                <Icon name="check" stroke={3} />
              </button>
            </div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn sm" onClick={() => addSet(i)}><Icon name="plus" size={16} /> Serie</button>
          <button className="btn sm" onClick={() => removeSet(i)} disabled={entry.sets.length <= 1}><Icon name="minus" size={16} /> Serie</button>
          <div className="grow" />
          <button className="btn sm" onClick={() => setInfo(true)}><Icon name="info" size={16} /> Cómo se hace</button>
        </div>
      </div>

      {hist.length > 0 && (
        <details open>
          <summary>Tus últimas sesiones <Icon name="down" size={18} /></summary>
          <div className="stack" style={{ gap: 6 }}>
            {hist.slice(0, 6).map((h, k) => (
              <div key={k} className="row between small">
                <span className="muted">{relDay(h.date)}</span>
                <span className="bold">
                  {h.sets.map((x) => (showWeight ? `${String(x.weight ?? 0).replace('.', ',')}×${x.reps}` : `${x.reps}${ex.mode === 'time' ? 's' : ''}`)).join('  ·  ')}
                </span>
              </div>
            ))}
          </div>
          {showWeight && <div className="tiny muted" style={{ marginTop: 6 }}>Formato: kg × repeticiones de cada serie.</div>}
        </details>
      )}

      {allDone && (
        <button className="btn primary big" onClick={onNext}>{isLastEx ? 'Ver resumen' : 'Siguiente ejercicio'} <Icon name="next" /></button>
      )}

      <div className="field">
        <label>Nota de hoy</label>
        <input value={entry.note ?? ''} placeholder="Ej.: molestia leve en rodilla, técnica mejor…" onChange={(e) => setEntryNote(i, e.target.value)} />
      </div>
      <MachineNote exId={ex.id} />
      <button className="btn full" onClick={onBack}><Icon name="back" size={18} /> Volver a la lista de ejercicios</button>

      <Sheet open={info} onClose={() => setInfo(false)}>
        <h2 style={{ fontSize: 20, marginBottom: 12 }}>{ex.name}</h2>
        <ExerciseInfo ex={ex} showPhotos={false} openSteps />
      </Sheet>
    </div>
  );
}

const fmtRest = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`);

/** Cronómetro de serie. Con objetivo (planchas): cuenta atrás de 3 s y pita al llegar. Sin objetivo: cronómetro libre (tiempo bajo tensión). */
function SetTimer({ ex, target, onStop }: { ex: Exercise; target: number | null; onStop: (sec: number) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [result, setResult] = useState<number | null>(null);
  const now = useNow(100);
  const fired = useRef(false);
  const prep = 3;
  const elapsed = start ? (now - start) / 1000 - (target ? prep : 0) : 0;

  useEffect(() => {
    if (!start || !target) return;
    if (elapsed >= target && !fired.current) {
      fired.current = true;
      beep(990, 300, 2);
    }
  }, [elapsed, start, target]);

  useEffect(() => {
    if (!start || !target) return;
    const t = Math.ceil(-elapsed);
    if (elapsed < 0 && t >= 1 && t <= 3) beep(660, 90, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start && target ? Math.ceil(-elapsed) : 0]);

  const toggle = () => {
    unlockAudio();
    if (start) {
      const r = Math.max(0, Math.round(elapsed));
      setResult(r);
      setStart(null);
      onStop(r);
    } else {
      fired.current = false;
      setResult(null);
      stopRest();
      setStart(Date.now());
    }
  };

  const showing = start ? elapsed : result ?? 0;
  return (
    <div className="card row" style={{ gap: 14 }}>
      <button className={`btn ${start ? '' : 'primary'}`} style={{ minWidth: 112 }} onClick={toggle}>
        <Icon name={start ? 'x' : 'timer'} size={18} /> {start ? 'Parar' : target ? 'Empezar' : 'Cronómetro'}
      </button>
      <div className="grow">
        <div className="tul" style={{ fontSize: 28, fontWeight: 800 }}>
          {start && showing < 0 ? `${Math.ceil(-showing)}…` : fmtClock(showing)}
          {target ? <span className="muted" style={{ fontSize: 15, fontWeight: 600 }}> / {fmtClock(target)}</span> : null}
        </div>
        <div className="tiny muted">
          {target ? (ex.perSide ? 'Cuenta atrás de 3 s · pita al llegar · haz un lado y luego el otro' : 'Cuenta atrás de 3 s · pita al llegar al objetivo') : 'Opcional: mide cuánto dura la serie (tiempo bajo tensión)'}
        </div>
      </div>
    </div>
  );
}

function FinishSheet({ open, onClose, doneSets, onDone }: { open: boolean; onClose: () => void; doneSets: number; onDone: (s?: Summary) => void }) {
  const [feel, setFeel] = useState<number | undefined>();
  const faces = ['😵', '😮‍💨', '🙂', '💪', '🔥'];
  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 22 }}>¿Terminar entrenamiento?</h2>
      <p className="muted small" style={{ marginTop: 4 }}>{doneSets} series hechas. Las series sin marcar ✓ no se guardan.</p>
      <div className="section-h" style={{ marginTop: 16 }}>¿Qué tal te has sentido?</div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        {faces.map((f, k) => (
          <button key={k} className={`chip ${feel === k + 1 ? 'on' : ''}`} style={{ fontSize: 26, padding: '6px 10px' }} onClick={() => setFeel(k + 1)}>{f}</button>
        ))}
      </div>
      <button className="btn primary big" style={{ marginTop: 18 }} disabled={doneSets === 0} onClick={() => { const a = getState().active; const sum = a ? buildSummary(a) : undefined; finishSession(feel); onDone(sum); }}>
        Guardar entrenamiento
      </button>
      <button className="btn ghost danger full" style={{ marginTop: 8 }} onClick={() => { if (confirm('¿Descartar este entrenamiento? No se guardará nada.')) { discardSession(); onDone(); } }}>
        Descartar sin guardar
      </button>
    </Sheet>
  );
}
