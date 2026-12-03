import { useState } from 'react';
import { useData } from '../store';
import { MAIN_GROUPS, OTHER_GROUPS, RANGE, avgSetsPerGroup, setsPerGroup, volumeTips } from '../logic/volume';
import { daysBetween, today, weekStart } from '../logic/dates';

/** Series por grupo muscular a la semana, con el rango recomendado */
export function MuscleVolume() {
  const d = useData();
  const [mode, setMode] = useState<'week' | 'avg'>('avg');
  const t = today();
  // semanas completas desde el primer entrenamiento (máx. 4) para no dividir de más al empezar
  const first = d.sessions.map((s) => s.date).sort()[0];
  const fullWeeks = first ? Math.min(4, Math.floor(daysBetween(weekStart(first), weekStart(t)) / 7)) : 0;
  const per = mode === 'week' ? setsPerGroup(d.sessions, weekStart(t), t) : fullWeeks ? avgSetsPerGroup(d.sessions, t, fullWeeks) : {};
  const groups = [...MAIN_GROUPS, ...OTHER_GROUPS];
  const max = Math.max(RANGE[1] + 4, ...groups.map((g) => per[g] ?? 0));
  const X = (v: number) => `${(v / max) * 100}%`;
  const tips = volumeTips(per);
  const empty = !Object.keys(per).length;

  return (
    <div className="card">
      <div className="row between">
        <div className="small muted bold">Series por músculo</div>
        <div className="seg" style={{ width: 190 }}>
          <button className={mode === 'avg' ? 'on' : ''} onClick={() => setMode('avg')}>Media {fullWeeks > 1 ? `${fullWeeks} sem` : 'semanal'}</button>
          <button className={mode === 'week' ? 'on' : ''} onClick={() => setMode('week')}>Esta semana</button>
        </div>
      </div>
      {empty ? (
        <p className="small muted" style={{ marginTop: 10 }}>{mode === 'avg' ? 'Necesitas al menos una semana completa entrenada.' : 'Aún no has entrenado esta semana.'}</p>
      ) : (
        <>
          <div className="stack" style={{ marginTop: 12, gap: 8 }}>
            {groups.map((g) => {
              const v = per[g] ?? 0;
              const main = MAIN_GROUPS.includes(g);
              const ok = !main || (v >= RANGE[0] && v <= RANGE[1] + 2);
              return (
                <div key={g} className="vol-row">
                  <div className="small" style={{ width: 118, flexShrink: 0 }}>{g}</div>
                  <div className="vol-track">
                    {main && <div className="vol-band" style={{ left: X(RANGE[0]), width: `calc(${X(RANGE[1])} - ${X(RANGE[0])})` }} />}
                    <div className="vol-bar" style={{ width: X(v), background: !main ? 'var(--muted)' : ok ? 'var(--accent)' : 'var(--warn)' }} />
                  </div>
                  <div className="small bold" style={{ width: 34, textAlign: 'right' }}>{String(v).replace('.', ',')}</div>
                </div>
              );
            })}
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            La franja marca {RANGE[0]}-{RANGE[1]} series semanales por grupo, un rango habitual para ganar músculo. Cuenta el músculo principal de cada ejercicio; los saltos y lanzamientos no cuentan.
          </p>
          <div className="stack" style={{ marginTop: 8, gap: 4 }}>
            {tips.map((x, k) => <div key={k} className="small" style={{ color: x.tone === 'good' ? 'var(--good)' : 'var(--warn)' }}>{x.text}</div>)}
          </div>
        </>
      )}
    </div>
  );
}
