import { useEffect, useState } from 'react';
import { useData } from '../../store';
import { EX_BY_ID } from '../../data/exercises';
import { fmtClock } from '../../logic/dates';
import { remainingMinutes } from '../../logic/session';
import type { Summary } from '../../logic/summary';
import { Icon, Thumb } from '../../components/ui';
import { stopRest, useNow, useRest } from '../../timer';
import { keepAwake, unlockAudio } from '../../sound';
import { ExerciseView } from './ExerciseView';
import { FinishSheet } from './FinishSheet';

export function Workout({ onClose }: { onClose: (summary?: Summary) => void }) {
  const d = useData();
  const s = d.active;
  const rest = useRest();
  const [idx, setIdx] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const now = useNow(1000);

  // pantalla encendida mientras entrenas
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
  const dayName = s.dayName ?? d.days.find((x) => x.id === s.dayId)?.name ?? 'Entrenamiento';
  const totalSets = s.entries.reduce((n, e) => n + e.sets.length, 0);
  const doneSets = s.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
  const restLeft = rest ? Math.max(0, (rest.endsAt - now) / 1000) : 0;
  const left = remainingMinutes(d, s, restLeft);

  return (
    <div className="app">
      <div className="wk-top">
        <div className="wk-top-in">
          <button className="btn sm" onClick={() => (idx == null ? onClose() : setIdx(null))} aria-label="Atrás">
            <Icon name="back" size={18} /> {idx == null ? 'Salir' : 'Lista'}
          </button>
          <div className="grow">
            <div className="bold">{dayName}</div>
            <div className="small muted">
              <span className="clock">{fmtClock((now - s.startedAt) / 1000)}</span> · {doneSets}/{totalSets} series
              {doneSets < totalSets && <> · <span className="remaining">≈ {left} min restantes</span></>}
            </div>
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
                      {e.from && <div className="tiny" style={{ color: 'var(--info)' }}>Cambiado hoy</div>}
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
          <ExerciseView key={`${idx}-${s.entries[idx]?.exId}`} i={idx} onBack={() => setIdx(null)}
            onPrev={() => setIdx(Math.max(0, idx - 1))}
            onNext={() => (idx + 1 < s.entries.length ? setIdx(idx + 1) : setIdx(null))} />
        )}
      </div>

      <FinishSheet open={finishing} onClose={() => setFinishing(false)} doneSets={doneSets} onDone={(sum) => { stopRest(); onClose(sum); }} />
    </div>
  );
}
