import { useState } from 'react';
import { Icon } from '../../components/ui';
import { warmupSets } from '../../logic/warmup';
import type { Exercise } from '../../types';

/** Series de aproximación: no se guardan ni cuentan para la progresión */
export function WarmupCard({ ex, work, barKg, plates, increment, startOpen }: {
  ex: Exercise; work: number | null; barKg: number; plates: number[]; increment: number; startOpen: boolean;
}) {
  const sets = work ? warmupSets(ex, work, barKg, plates, increment) : [];
  const [done, setDone] = useState<number[]>([]);
  if (!work) {
    // primera vez: aún no hay peso de trabajo sobre el que calcular
    return (
      <details className="warmup" open={startOpen}>
        <summary><span>🔥 Calentamiento <span className="muted small">· no cuenta</span></span><Icon name="down" size={18} /></summary>
        <p className="small">Escribe el <b>peso de la serie 1</b> (abajo) y te calculo aquí las series de aproximación{ex.barbell ? ', con los discos de cada una' : ''}.</p>
        <p className="tiny muted" style={{ marginTop: 6 }}>
          Orientativo: {ex.barbell ? 'barra sola × 10, ~40 % × 5, ~60 % × 3, ~80 % × 2' : '~50 % × 8, ~75 % × 3'} del peso de trabajo.
        </p>
      </details>
    );
  }
  if (!sets.length) return null;
  return (
    <details className="warmup" open={startOpen}>
      <summary>
        <span>🔥 Calentamiento <span className="muted small">· {done.length}/{sets.length} · no cuenta</span></span>
        <Icon name="down" size={18} />
      </summary>
      <div className="stack" style={{ gap: 6 }}>
        {sets.map((s, k) => {
          const on = done.includes(k);
          return (
            <button key={k} className="row between" style={{ width: '100%', textAlign: 'left', opacity: on ? 0.55 : 1 }}
              onClick={() => setDone(on ? done.filter((x) => x !== k) : [...done, k])}>
              <span className="row" style={{ gap: 10 }}>
                <span className={`check ${on ? 'on' : ''}`}>{on && <Icon name="check" size={14} stroke={3} />}</span>
                <span><b>{s.label}</b> × {s.reps}{s.plates && <span className="muted small"> · discos: {s.plates}</span>}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>Descansa ~1 min entre aproximaciones y no las lleves al fallo. Sirven para preparar el cuerpo y la técnica antes de las series de verdad.</p>
    </details>
  );
}
