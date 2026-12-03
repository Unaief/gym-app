import { useState } from 'react';
import { Sheet } from '../../components/ui';
import { discardSession, finishSession } from '../../actions';
import { getState } from '../../store';
import { buildSummary, type Summary } from '../../logic/summary';

const FACES = ['😵', '😮‍💨', '🙂', '💪', '🔥'];

export function FinishSheet({ open, onClose, doneSets, onDone }: { open: boolean; onClose: () => void; doneSets: number; onDone: (s?: Summary) => void }) {
  const [feel, setFeel] = useState<number | undefined>();
  const save = () => {
    const d = getState();
    const sum = d.active ? buildSummary(d, d.active) : undefined;
    finishSession(feel);
    onDone(sum);
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 22 }}>¿Terminar entrenamiento?</h2>
      <p className="muted small" style={{ marginTop: 4 }}>{doneSets} series hechas. Las series sin marcar ✓ no se guardan.</p>
      <div className="section-h" style={{ marginTop: 16 }}>¿Qué tal te has sentido?</div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        {FACES.map((f, k) => (
          <button key={k} className={`chip ${feel === k + 1 ? 'on' : ''}`} style={{ fontSize: 26, padding: '6px 10px' }} onClick={() => setFeel(k + 1)}>{f}</button>
        ))}
      </div>
      <button className="btn primary big" style={{ marginTop: 18 }} disabled={doneSets === 0} onClick={save}>Guardar entrenamiento</button>
      <button className="btn ghost danger full" style={{ marginTop: 8 }} onClick={() => { if (confirm('¿Descartar este entrenamiento? No se guardará nada.')) { discardSession(); onDone(); } }}>
        Descartar sin guardar
      </button>
    </Sheet>
  );
}
