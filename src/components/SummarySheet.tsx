import { Sheet } from './ui';
import type { Summary } from '../logic/summary';

/** Resumen al guardar un entrenamiento, con récords */
export function SummarySheet({ summary, onClose }: { summary: Summary | null; onClose: () => void }) {
  return (
    <Sheet open={!!summary} onClose={onClose}>
      {summary && (
        <div className="stack">
          <h2 style={{ fontSize: 24 }}>{summary.records.length ? '🏆 ¡Entrenamiento con récord!' : '💪 Entrenamiento guardado'}</h2>
          <div className="muted">{summary.dayName}{summary.deload ? ' · descarga' : ''}</div>
          <div className="row">
            <div className="stat"><div className="v">{summary.minutes}</div><div className="k">Minutos</div></div>
            <div className="stat"><div className="v">{summary.sets}</div><div className="k">Series</div></div>
            <div className="stat"><div className="v">{summary.volume >= 1000 ? `${(summary.volume / 1000).toFixed(1).replace('.', ',')} t` : `${summary.volume} kg`}</div><div className="k">Kilos movidos</div></div>
          </div>
          {summary.records.length > 0 ? (
            <div className="card" style={{ borderColor: 'rgba(61,220,132,.4)' }}>
              <div className="bold" style={{ marginBottom: 6 }}>Récords personales</div>
              {summary.records.map((r, k) => <div key={k} className="small">🏆 {r}</div>)}
            </div>
          ) : (
            <p className="small muted">Hoy no ha caído ningún récord. Es normal: no se bate marca todos los días. Lo que cuenta es la tendencia.</p>
          )}
          <button className="btn primary big" onClick={onClose}>Hecho</button>
        </div>
      )}
    </Sheet>
  );
}
