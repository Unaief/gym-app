import { useState } from 'react';
import { setState, useData } from '../../store';
import { EXERCISES, EX_BY_ID } from '../../data/exercises';
import { ExerciseList } from '../../components/ExerciseList';
import { ExerciseInfo } from '../../components/ExerciseInfo';
import { Sheet } from '../../components/ui';
import { Toggle } from '../../components/Toggle';
import type { ExSettings } from '../../types';

export function Catalog() {
  const [exOpen, setExOpen] = useState<string | null>(null);
  return (
    <>
      <h1 className="title" style={{ marginTop: 12 }}>Ejercicios</h1>
      <div className="subtitle">{EXERCISES.length} ejercicios · toca uno para ver cómo se hace</div>
      <ExerciseList onPick={(ex) => setExOpen(ex.id)} />
      <ExSettingsSheet exId={exOpen} onClose={() => setExOpen(null)} />
    </>
  );
}

function ExSettingsSheet({ exId, onClose }: { exId: string | null; onClose: () => void }) {
  const d = useData();
  if (!exId) return null;
  const ex = EX_BY_ID[exId];
  const cfg = d.exSettings[exId] ?? {};
  const upd = (p: Partial<ExSettings>) => setState((s) => ({ ...s, exSettings: { ...s.exSettings, [exId]: { ...cfg, ...p } } }));
  return (
    <Sheet open onClose={onClose}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>{ex.name}</h2>
      <ExerciseInfo ex={ex} openSteps />
      {ex.mode === 'reps' && (
        <div className="card section stack">
          <div className="bold">Ajustes del ejercicio</div>
          <div className="row between">
            <span className="small">Subida de peso cada vez</span>
            <div className="chips">
              {[1, 1.25, 2, 2.5, 5, 10].map((v) => (
                <button key={v} className={`chip ${(cfg.increment ?? ex.increment) === v ? 'on' : ''}`} style={{ padding: '6px 9px' }} onClick={() => upd({ increment: v })}>{String(v).replace('.', ',')}</button>
              ))}
            </div>
          </div>
          {ex.bodyweight && <Toggle label="Uso máquina asistida (el peso es ayuda)" on={!!cfg.assisted} onChange={(v) => upd({ assisted: v })} />}
          <div className="field">
            <label>Mis ajustes de máquina</label>
            <input value={cfg.note ?? ''} placeholder="Ej.: asiento 5" onChange={(e) => upd({ note: e.target.value })} />
          </div>
        </div>
      )}
    </Sheet>
  );
}
