import { useState } from 'react';
import { EXERCISES, EX_BY_ID } from '../data/exercises';
import { GROUPS } from '../data/extra';
import { Thumb } from './ui';
import type { Exercise } from '../types';

export function ExerciseList({ onPick, compact = false, recommended }: { onPick: (ex: Exercise) => void; compact?: boolean; recommended?: { id: string; why: string }[] }) {
  const [q, setQ] = useState('');
  const [g, setG] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  if (recommended && !all) {
    return (
      <div>
        <p className="small muted" style={{ marginBottom: 12 }}>Alternativas que trabajan lo mismo y son igual de buenas:</p>
        <div className="stack" style={{ gap: 8 }}>
          {recommended.filter((r) => EX_BY_ID[r.id]).map((r) => {
            const ex = EX_BY_ID[r.id];
            return (
              <button key={r.id} className="card tap" style={{ textAlign: 'left', padding: 12 }} onClick={() => onPick(ex)}>
                <div className="ex-row"><Thumb ex={ex} /><div className="grow"><div className="ex-name">{ex.name}</div><div className="small" style={{ color: 'var(--accent)' }}>{r.why}</div></div></div>
              </button>
            );
          })}
        </div>
        <button className="btn ghost full muted" style={{ marginTop: 10 }} onClick={() => setAll(true)}>Ver todos los ejercicios</button>
      </div>
    );
  }
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const list = EXERCISES.filter((ex) => (!g || ex.group === g) && (!q || norm(ex.name + ' ' + ex.muscles.join(' ') + ' ' + ex.equipment).includes(norm(q))));
  return (
    <div>
      <input className="search" placeholder="Buscar (ej.: pecho, polea, glúteo…)" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips" style={{ marginTop: 10 }}>
        <button className={`chip ${!g ? 'on' : ''}`} onClick={() => setG(null)}>Todos</button>
        {GROUPS.map((x) => <button key={x} className={`chip ${g === x ? 'on' : ''}`} onClick={() => setG(g === x ? null : x)}>{x}</button>)}
      </div>
      <div className="stack" style={{ marginTop: 12, gap: 8 }}>
        {list.length === 0 && <p className="muted center small">Nada con ese nombre.</p>}
        {list.map((ex) => (
          <button key={ex.id} className="card tap" style={{ textAlign: 'left', padding: compact ? 10 : 14 }} onClick={() => onPick(ex)}>
            <div className="ex-row"><Thumb ex={ex} /><div className="grow"><div className="ex-name">{ex.name}</div><div className="tiny muted">{ex.group} · {ex.muscles.join(', ')}</div></div></div>
          </button>
        ))}
      </div>
    </div>
  );
}
