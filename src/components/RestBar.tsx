import { addRest, stopRest, useRestTicker } from '../timer';
import { fmtClock } from '../logic/dates';

/** Barra flotante del descanso entre series */
export function RestBar() {
  const r = useRestTicker();
  if (!r) return null;
  const left = Math.max(0, (r.endsAt - Date.now()) / 1000);
  return (
    <div className="rest">
      <div className="row between">
        <div>
          <div className="tiny muted bold">DESCANSO · {r.label}</div>
          <div className="time">{fmtClock(left)}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn sm" onClick={() => addRest(-15)}>−15</button>
          <button className="btn sm" onClick={() => addRest(15)}>+15</button>
          <button className="btn sm primary" onClick={stopRest}>Saltar</button>
        </div>
      </div>
      <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${(left / r.total) * 100}%` }} /></div>
    </div>
  );
}
