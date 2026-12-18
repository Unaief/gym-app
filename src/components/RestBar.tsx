import { addRest, stopRest, useRestTicker } from '../timer';
import { fmtClock } from '../logic/dates';
import { useData } from '../store';
import { audioReady } from '../sound';

/** Barra flotante del descanso entre series */
export function RestBar() {
  const r = useRestTicker();
  const d = useData();
  if (!r) return null;
  const left = Math.max(0, (r.endsAt - Date.now()) / 1000);
  const warn = d.settings.restWarn;
  // aviso también visual: por si el móvil está sin volumen o con la música alta
  const soon = (warn > 3 && r.total > warn && left <= warn) || left <= 3;
  const muted = d.settings.sound && !audioReady();
  return (
    <div className={`rest ${soon ? 'soon' : ''}`} data-testid="rest">
      <div className="row between">
        <div>
          <div className="tiny muted bold">{soon ? '¡PREPÁRATE! · ' : 'DESCANSO · '}{r.label}</div>
          <div className="time">{fmtClock(left)}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn sm" onClick={() => addRest(-15)}>−15</button>
          <button className="btn sm" onClick={() => addRest(15)}>+15</button>
          <button className="btn sm primary" onClick={stopRest}>Saltar</button>
        </div>
      </div>
      <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${(left / r.total) * 100}%` }} /></div>
      {muted && <div className="tiny" style={{ marginTop: 6, color: 'var(--warn)' }}>🔇 Toca la pantalla una vez para activar el sonido.</div>}
    </div>
  );
}
